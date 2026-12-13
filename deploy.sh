#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Holo Card Shop — One-Click Debian VPS Deployment Script
#
# Usage:
#   ./deploy.sh                                 # Deploy to debain-vps on port 8088
#   PORT=9000 ./deploy.sh                       # Use custom port
#   DOMAIN=cards.example.com ./deploy.sh        # Bind domain on port 80 (HTTP)
#   SERVER=debian-vps ./deploy.sh               # Override SSH host alias
# ==============================================================================

SERVER="${SERVER:-debain-vps}"
SITE_NAME="${SITE_NAME:-holo-card-shop}"
REMOTE_DIR="${REMOTE_DIR:-/var/www/${SITE_NAME}}"
PORT="${PORT:-8088}"
DOMAIN="${DOMAIN:-}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC_DIR="${SCRIPT_DIR}/holo-card-shop"

if [[ ! -d "${SRC_DIR}" ]]; then
  echo "❌ 找不到目录: ${SRC_DIR}" >&2
  exit 1
fi

echo "==> [1/4] 检查 SSH 连接到 ${SERVER} ..."
if ! ssh -o BatchMode=yes -o ConnectTimeout=8 "${SERVER}" "true" 2>/dev/null; then
  echo "❌ 无法连接到 ${SERVER}。" >&2
  echo "   请确认已关闭本地 TUN 模式（或将服务器 IP 加入直连规则）后重试。" >&2
  exit 1
fi

echo "==> [2/4] 同步静态文件到 ${SERVER}:${REMOTE_DIR} ..."
ssh "${SERVER}" "mkdir -p '${REMOTE_DIR}'"
rsync -avz --delete \
  --exclude '.DS_Store' \
  --exclude '.git' \
  "${SRC_DIR}/" "${SERVER}:${REMOTE_DIR}/"

echo "==> [3/4] 配置 Nginx 并重载服务 ..."
if [[ -n "${DOMAIN}" ]]; then
  LISTEN_DIRECTIVE="listen 80;\n    listen [::]:80;"
  SERVER_NAME_LINE="server_name ${DOMAIN};"
else
  LISTEN_DIRECTIVE="listen ${PORT};\n    listen [::]:${PORT};"
  SERVER_NAME_LINE="server_name _;"
fi

NGINX_CONF="$(printf 'server {\n    %b\n    %s\n\n    root %s;\n    index index.html;\n\n    gzip on;\n    gzip_min_length 1024;\n    gzip_types text/plain text/css application/javascript application/json image/svg+xml;\n\n    location /assets/ {\n        expires 30d;\n        add_header Cache-Control "public, max-age=2592000";\n        try_files $uri =404;\n    }\n\n    location ~* \\.(html|js|css)$ {\n        add_header Cache-Control "no-cache";\n        try_files $uri =404;\n    }\n\n    location / {\n        try_files $uri $uri/ /index.html;\n    }\n}\n' "${LISTEN_DIRECTIVE}" "${SERVER_NAME_LINE}" "${REMOTE_DIR}")"

ssh "${SERVER}" "bash -s" <<EOF
set -euo pipefail

if ! command -v nginx >/dev/null 2>&1; then
  echo "    正在安装 nginx..."
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq nginx
fi

cat > /etc/nginx/sites-available/${SITE_NAME} <<'NGINX'
${NGINX_CONF}
NGINX

ln -sfn /etc/nginx/sites-available/${SITE_NAME} /etc/nginx/sites-enabled/${SITE_NAME}

# Set readable permissions
chown -R www-data:www-data "${REMOTE_DIR}" 2>/dev/null || true
chmod -R a+rX "${REMOTE_DIR}"

nginx -t
systemctl enable nginx >/dev/null 2>&1 || true
systemctl reload nginx || systemctl restart nginx

# Open firewall port if ufw is active and deploying on custom port
if [[ -z "${DOMAIN}" ]] && command -v ufw >/dev/null 2>&1; then
  if ufw status | grep -q "Status: active"; then
    ufw allow "${PORT}/tcp" >/dev/null 2>&1 || true
  fi
fi
EOF

echo "==> [4/4] 验证线上访问 ..."
if [[ -n "${DOMAIN}" ]]; then
  ACCESS_URL="http://${DOMAIN}/"
  CHECK_URL="http://127.0.0.1/"
  CHECK_HEADER="-H Host:${DOMAIN}"
else
  HOST_IP="$(ssh -G "${SERVER}" | awk '/^hostname / {print $2; exit}')"
  ACCESS_URL="http://${HOST_IP}:${PORT}/"
  CHECK_URL="http://127.0.0.1:${PORT}/"
  CHECK_HEADER=""
fi

HTTP_CODE="$(ssh "${SERVER}" "curl -s -o /dev/null -w '%{http_code}' ${CHECK_HEADER} '${CHECK_URL}'")"
if [[ "${HTTP_CODE}" == "200" ]]; then
  echo "✅ 部署成功！HTTP ${HTTP_CODE}"
  echo "🌐 访问地址: ${ACCESS_URL}"
  if [[ -n "${DOMAIN}" ]]; then
    echo "💡 如需开启 HTTPS，可在 VPS 上执行: certbot --nginx -d ${DOMAIN}"
  fi
else
  echo "⚠️  服务已配置，但本机健康检查返回 HTTP ${HTTP_CODE}，请检查 Nginx 日志: /var/log/nginx/error.log" >&2
  exit 1
fi
