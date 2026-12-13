/**
 * Complete 60-Card Museum Masterpiece Pool (CC0 Art Institute of Chicago)
 * Rarities: 7 PR · 10 UR · 13 SSR · 15 SR · 15 R
 * Themes: 神话 · 浮世绘 · 幻境 · 野兽 · 骑士 · 珍宝
 */

const RAW_CARDS = [
  // ==================== PR (7 cards) ====================
  ['hydra', '九头蛇与神明', 'HERCULES & HYDRA', 'Gustave Moreau', '神话', 345, 285, 'PR', 'rainbow-secret', 'hydra.jpg', ['#180b29', '#3b1557', '#f472b6', '#fde68a'], '九首灾厄吐息', '展开彩虹神域，每倒下一首便令全息威力倍增。'],
  ['fuji-storm', '赤雷富士·山下白雨', 'SHOWER BELOW THE SUMMIT', 'Katsushika Hokusai', '浮世绘', 335, 295, 'PR', 'rainbow-secret', 'fuji-storm.jpg', ['#240905', '#6b1c0e', '#fb923c', '#fef08a'], '赤岳落雷斩', '自富士赤峰劈下千钧惊雷，撕裂一切护盾。'],
  ['apollo-chariot', '太阳神阿波罗战车', 'CHARIOT OF THE SUN', 'Johann Michael Rottmayr', '神话', 350, 280, 'PR', 'gold-secret', 'apollo-chariot.jpg', ['#261404', '#6b3b09', '#fbbf24', '#fef9c3'], '烈日天穹降临', '驾驭黄金烈日战车横扫苍穹，灼烧敌方全员。'],
  ['gods-giants', '众神与巨人之战', 'BATTLE OF GODS & GIANTS', 'Joachim Wtewael', '神话', 340, 292, 'PR', 'rainbow-secret', 'gods-giants.jpg', ['#1e0d24', '#4f1d45', '#f43f5e', '#fde047'], '奥林匹斯神罚', '众神齐聚雷霆万钧，对敌阵降下毁灭神光。'],
  ['elgreco-ascension', '圣光苍穹升天', 'THE ASSUMPTION', 'El Greco', '神话', 355, 276, 'PR', 'gold-secret', 'elgreco-ascension.jpg', ['#0c1329', '#1e3a6e', '#38bdf8', '#fde68a'], '苍穹圣辉裁决', '金色云海破开天幕，赋予自身绝对圣光守护。'],
  ['day-of-god', '诸神之日·圣岛', 'MAHANA NO ATUA', 'Paul Gauguin', '幻境', 338, 288, 'PR', 'rainbow-secret', 'day-of-god.jpg', ['#1d0c24', '#5c1f49', '#fb7185', '#34d399'], '幻彩圣泉共振', '唤醒南太平洋远古图腾，引爆全彩光潮。'],
  ['astrolabe-gold', '星穹黄金星盘', 'CELESTIAL ASTROLABE', 'Islamic Golden Age', '珍宝', 342, 290, 'PR', 'gold-secret', 'astrolabe-gold.jpg', ['#1c1304', '#4d3308', '#f5c451', '#7dd3fc'], '星轨逆转天机', '转动黄金黄道星盘，改写暴击与先手命运。'],

  // ==================== UR (10 cards) ====================
  ['st-george', '圣乔治屠龙', 'SAINT GEORGE', 'Bernat Martorell', '神话', 320, 265, 'UR', 'gold-secret', 'st-george.jpg', ['#241706', '#4a2e08', '#fbbf24', '#fef08a'], '圣枪破龙击', '以中世纪纯金圣焰贯穿恶龙护甲，造成双倍伤害。'],
  ['archangel-michael', '大天使米迦勒裁决', 'ARCHANGEL MICHAEL', 'Guido Reni', '神话', 315, 272, 'UR', 'gold-secret', 'archangel-michael.jpg', ['#1e1024', '#4d1b3b', '#f43f5e', '#fde68a'], '炽天圣剑裁决', '展开双翼自云端降下神圣剑光，斩断暗影之力。'],
  ['water-lilies', '莫奈星光睡莲', 'WATER LILIES', 'Claude Monet', '幻境', 330, 255, 'UR', 'cosmos-holo', 'water-lilies.jpg', ['#081a24', '#164e63', '#38bdf8', '#c4b5fd'], '吉维尼光影池', '水面倒映星辰幻梦，令我方获得极高闪避与回复。'],
  ['iron-dragon', '冥铁机关神龙', 'ARTICULATED IRON DRAGON', 'School of Myochin', '野兽', 325, 268, 'UR', 'vstar-prism', 'iron-dragon.jpg', ['#10131a', '#293245', '#94a3b8', '#f5c451'], '千锻龙鳞绞杀', '百片明珍锻铁龙鳞齐鸣，碾碎敌方前排防御。'],
  ['pharaoh-mask', '法老黄金圣面', 'EGYPTIAN FUNERARY MASK', 'Ancient Egyptian', '珍宝', 328, 264, 'UR', 'gold-secret', 'pharaoh-mask.jpg', ['#241704', '#593909', '#fbbf24', '#38bdf8'], '尼罗王权诅咒', '青金石与纯金双眸睁开，震慑一切来犯之敌。'],
  ['golden-buddha', '降魔鎏金佛像', 'BUDDHA TRIUMPHING', 'Chola / Pala Master', '珍宝', 336, 258, 'UR', 'gold-secret', 'golden-buddha.jpg', ['#1e1305', '#4f320a', '#f59e0b', '#fef08a'], '不动明王金印', '结触地降魔印，反弹敌方暴击并净化全场。'],
  ['bewitched-mill', '魔幻水磨坊', 'THE BEWITCHED MILL', 'Franz Marc', '幻境', 312, 270, 'UR', 'vstar-prism', 'bewitched-mill.jpg', ['#140c29', '#381e63', '#c084fc', '#fb923c'], '晶棱魔境激流', '折射宝石般色彩洪流，令技能伤害穿透防线。'],
  ['kandinsky-cannons', '炮火狂想曲', 'IMPROVISATION NO.30', 'Vasily Kandinsky', '幻境', 308, 275, 'UR', 'rainbow-secret', 'kandinsky-cannons.jpg', ['#1f0b1c', '#4a1b3d', '#fb7185', '#fde047'], '抽象声波轰鸣', '狂暴几何色彩炸裂全场，造成高额范围爆伤。'],
  ['munch-scream', '呐喊·血色黄昏', 'THE SCREAM', 'Edvard Munch', '幻境', 305, 278, 'UR', 'cosmos-holo', 'munch-scream.jpg', ['#240c08', '#5e1f12', '#f97316', '#94a3b8'], '灵魂共振冲击', '撕裂寂静天际的惊啸，瞬间瓦解敌方护盾。'],
  ['monet-wheatstacks', '暮夏金麦垛', 'STACKS OF WHEAT', 'Claude Monet', '幻境', 322, 260, 'UR', 'gold-secret', 'monet-wheatstacks.jpg', ['#241608', '#5e3412', '#fbbf24', '#f472b6'], '落日金辉礼赞', '余晖镀满大地，持续提升全队攻防属性。'],

  // ==================== SSR (13 cards) ====================
  ['great-wave', '神奈川巨浪', 'THE GREAT WAVE', 'Katsushika Hokusai', '浮世绘', 310, 245, 'SSR', 'cosmos-holo', 'great-wave.jpg', ['#071629', '#123456', '#38bdf8', '#e0f2fe'], '百丈浮世涛', '卷起星尘巨浪席卷全场，重置敌方全部增益。'],
  ['flower-clouds', '幻梦星云花', 'FLOWER CLOUDS', 'Odilon Redon', '幻境', 290, 235, 'SSR', 'vstar-prism', 'flower-clouds.jpg', ['#13102b', '#2e225c', '#c084fc', '#f5d0fe'], '棱镜梦境折射', '令友方进入不可选中的幻彩星云，并回复生命。'],
  ['lion-hunt', '荒漠狮王狩猎', 'THE LION HUNT', 'Eugène Delacroix', '野兽', 300, 252, 'SSR', 'gold-secret', 'lion-hunt.jpg', ['#241106', '#5c2a0c', '#f59e0b', '#fed7aa'], '烈风狮群突袭', '沙漠狂风裹挟狮王利爪，连续撕裂对手防线。'],
  ['poets-garden', '梵高星月诗园', "THE POET'S GARDEN", 'Vincent van Gogh', '幻境', 295, 240, 'SSR', 'cosmos-holo', 'poets-garden.jpg', ['#0c1f17', '#1b4d3e', '#34d399', '#fde047'], '漩涡油彩共鸣', '浓烈金翠笔触化作风暴，大幅增强全队暴击率。'],
  ['gold-tourney', '鎏金御前骑士甲', 'ROYAL TOURNEY GARNITURE', '16th C. Royal Armory', '骑士', 320, 232, 'SSR', 'vstar-prism', 'gold-tourney.jpg', ['#17151c', '#3d3321', '#eab308', '#f8fafc'], '王者圣盾冲锋', '披挂御前鎏金全铠发起冲锋，兼具绝对防御。'],
  ['utamaro-goldfish', '游锦金鱼·浮世珍玩', 'GOLDFISH TREASURES', 'Kitagawa Utamaro', '浮世绘', 288, 242, 'SSR', 'cosmos-holo', 'utamaro-goldfish.jpg', ['#1f0b10', '#541822', '#fb7185', '#fef08a'], '朱鳞涟漪舞', '碧水红鲤化作幻影波纹，灵巧闪避并反击。'],
  ['botticelli-angels', '双翼圣母赞歌', 'VIRGIN & TWO ANGELS', 'Sandro Botticelli', '神话', 306, 236, 'SSR', 'gold-secret', 'botticelli-angels.jpg', ['#1b1124', '#47254d', '#f5c451', '#f5d0fe'], '文艺复兴圣咏', '双翼天使洒下金色花雨，回复巨量生命值。'],
  ['winged-figure', '白翼圣灵降临', 'WINGED FIGURE', 'Abbott H. Thayer', '神话', 298, 244, 'SSR', 'vstar-prism', 'winged-figure.jpg', ['#0f172a', '#1e3a5f', '#e2e8f0', '#7dd3fc'], '纯白羽翼庇护', '圣洁白羽展开光幕，抵挡致命一击并反伤。'],
  ['saint-martin', '白马圣骑士马丁', 'SAINT MARTIN', 'El Greco', '骑士', 304, 248, 'SSR', 'cosmos-holo', 'saint-martin.jpg', ['#0b1c1c', '#18423f', '#34d399', '#e2e8f0'], '圣袍白骏冲阵', '驾驭雪白战马斩裂披风，鼓舞全队士气暴涨。'],
  ['teutonic-shield', '条顿圣十字大盾', 'TEUTONIC PAVISE SHIELD', 'Teutonic Order', '骑士', 326, 224, 'SSR', 'vstar-prism', 'teutonic-shield.jpg', ['#12141a', '#2d3340', '#f8fafc', '#fbbf24'], '黑十字绝对壁垒', '竖起条顿骑士团巨盾，将敌方重击化为无形。'],
  ['turner-boats', '怒海渔帆', 'FISHING BOATS AT SEA', 'J.M.W. Turner', '幻境', 292, 246, 'SSR', 'cosmos-holo', 'turner-boats.jpg', ['#0a1924', '#1b3e52', '#38bdf8', '#fde68a'], '狂涛破雾远航', '迎着惊涛骇浪扬帆突进，蓄力打出浪涌重击。'],
  ['vangogh-portrait', '星空笔触自画像', 'SELF-PORTRAIT', 'Vincent van Gogh', '幻境', 296, 244, 'SSR', 'vstar-prism', 'vangogh-portrait.jpg', ['#081d26', '#164d5e', '#2dd4bf', '#fb923c'], '炽热灵魂凝视', '点彩笔触凝结意志，大幅强化技能暴击倍率。'],
  ['stained-glass', '教堂彩绘琉璃窗', 'STAINED GLASS WINDOW', 'John La Farge', '珍宝', 302, 238, 'SSR', 'rainbow-secret', 'stained-glass.jpg', ['#150c2b', '#311b63', '#38bdf8', '#f472b6'], '七彩圣光折射', '穿透千年彩玻的虹光，削弱敌方全属性防御。'],

  // ==================== SR (15 cards) ====================
  ['snow-cranes', '雪松双鹤', 'SNOW CRANES', 'Katsushika Hokusai', '浮世绘', 260, 210, 'SR', 'cosmos-holo', 'snow-cranes.jpg', ['#071d18', '#0d3b32', '#34d399', '#d1fae5'], '寒松瑞羽阵', '振翅洒下凛冬冰晶，大幅提升全队闪避与连击。'],
  ['tiger', '荒原猛虎', 'TIGER RESTING', 'Pierre Andrieu', '野兽', 270, 225, 'SR', 'regular-holo', 'tiger.jpg', ['#210c07', '#4f1d0f', '#fb923c', '#fed7aa'], '百兽怒啸', '震慑敌方前排，下次攻击无视防御并附带灼烧。'],
  ['moreau-inspiration', '圣域灵感缪斯', 'INSPIRATION', 'Gustave Moreau', '神话', 265, 218, 'SR', 'cosmos-holo', 'moreau-inspiration.jpg', ['#10152b', '#2b2459', '#a78bfa', '#fde68a'], '神谕竖琴咏叹', '奏响星辰竖琴，赋予下一次技能伤害大幅增幅。'],
  ['nocturne-gold', '蓝金港湾夜曲', 'NOCTURNE BLUE & GOLD', 'James McNeill Whistler', '幻境', 258, 215, 'SR', 'regular-holo', 'nocturne-gold.jpg', ['#06101f', '#102a47', '#38bdf8', '#fbbf24'], '月影金雾帷幕', '召唤海港夜雾隐匿身形，反弹部分敌方伤害。'],
  ['lion-rider', '狂狮突袭骑兵', 'HORSEMAN & LION', 'Eugène Delacroix', '野兽', 268, 228, 'SR', 'regular-holo', 'lion-rider.jpg', ['#241208', '#522611', '#f97316', '#fde68a'], '沙暴奔袭扑杀', '人兽交锋迸发烈焰战意，以狂暴攻势压制敌阵。'],
  ['samurai-blade', '绯铠江户武士', 'EDO SAMURAI', 'Edo Period Master', '骑士', 262, 226, 'SR', 'vstar-prism', 'samurai-blade.jpg', ['#1f0a0e', '#4d141d', '#f43f5e', '#fecdd3'], '居合瞬闪斩', '拔刀瞬间寒芒一闪，对单体目标触发高额暴击。'],
  ['snow-lancer', '雪原长枪轻骑', 'SNOW LANCER', 'Adolphe Schreyer', '骑士', 266, 222, 'SR', 'regular-holo', 'snow-lancer.jpg', ['#0f172a', '#26344d', '#93c5fd', '#f8fafc'], '暴雪枪骑突刺', '踏破凛冬风雪发起高速突袭，先手抢攻。'],
  ['elector-dagger', '选帝侯御用金匕', 'ELECTOR GILDED DAGGER', 'Wolf Paller', '珍宝', 252, 232, 'SR', 'gold-secret', 'elector-dagger.jpg', ['#1c1507', '#4a3510', '#f5c451', '#e2e8f0'], '鎏金暗刃绝杀', '镶金皇家短剑出鞘，专攻敌方弱点触发暴击。'],
  ['moorish-shield', '摩尔纹章骑兵盾', 'ADARGA SHIELD', 'Hispano-Moresque', '骑士', 278, 206, 'SR', 'regular-holo', 'moorish-shield.jpg', ['#1f130c', '#4a2b18', '#fb923c', '#fde68a'], '双心皮盾格挡', '精工皮革纹章盾卸去重击，稳守反击。'],
  ['monet-cliffwalk', '普维尔海崖清风', 'CLIFF WALK POURVILLE', 'Claude Monet', '幻境', 260, 214, 'SR', 'cosmos-holo', 'monet-cliffwalk.jpg', ['#091e24', '#174d59', '#67e8f9', '#86efac'], '海风轻拂疗愈', '蔚蓝海岸清风吹散疲惫，稳步回复生命。'],
  ['kandinsky-poplars', '双杨彩境', 'TWO POPLARS', 'Vasily Kandinsky', '幻境', 256, 220, 'SR', 'vstar-prism', 'kandinsky-poplars.jpg', ['#1a0e29', '#3d2266', '#c084fc', '#fde047'], '斑斓山谷回响', '冷暖色块激烈碰撞，附加额外折射伤害。'],
  ['storm-barks', '暴风雨夜归帆', 'BARKS IN THE STORM', 'Jules Dupré', '幻境', 264, 219, 'SR', 'regular-holo', 'storm-barks.jpg', ['#0d141c', '#223142', '#60a5fa', '#cbd5e1'], '雷云破浪斩', '在黑云压境中借风势猛攻，提高攻击力。'],
  ['diana-forest', '月神狄安娜秘林', 'DIANA & ACTAEON', 'Jacopo Bassano', '神话', 262, 221, 'SR', 'cosmos-holo', 'diana-forest.jpg', ['#0d1c16', '#1e4233', '#34d399', '#fef08a'], '银月猎手之箭', '自林荫深处射出月光箭矢，精准锁定目标。'],
  ['jupiter-venus', '宙斯与维纳斯', 'JUPITER & VENUS', 'Abraham Janssens', '神话', 268, 217, 'SR', 'regular-holo', 'jupiter-venus.jpg', ['#211014', '#4f2029', '#fb7185', '#fde68a'], '天界雷霆威仪', '唤来神王威压与爱神辉光，双效强化自身。'],
  ['royal-elephant', '皇家白象仪仗', 'MAHARAJA PROCESSION', 'Ghasi', '野兽', 282, 208, 'SR', 'gold-secret', 'royal-elephant.jpg', ['#1f1306', '#522f0c', '#fbbf24', '#f87171'], '巨象踏地重压', '盛装皇家战象稳步碾压，撼动整片战场。'],

  // ==================== R (15 cards) ====================
  ['knight-armor', '白银板甲骑士', 'FIELD ARMOR', 'Renaissance Armor', '骑士', 235, 178, 'R', 'reverse-holo', 'knight-armor.jpg', ['#0c1220', '#1e293b', '#94a3b8', '#e2e8f0'], '钢铁壁垒', '举起全身精钢甲胄，吸收本回合 60% 物理伤害。'],
  ['black-angel', '暗夜黑翼使者', 'LOST ANGEL', 'Odilon Redon', '幻境', 215, 196, 'R', 'reverse-holo', 'black-angel.jpg', ['#090910', '#1c1b29', '#818cf8', '#c7d2fe'], '永夜羽刃', '从暗影中展开黑翼突袭，对低血量目标处决。'],
  ['tenryu-ferry', '天龙川雾渡', 'TENRYU RIVER FERRY', 'Utagawa Hiroshige', '浮世绘', 225, 184, 'R', 'reverse-holo', 'tenryu-ferry.jpg', ['#0b1a24', '#1d3c4a', '#67e8f9', '#e0f2fe'], '晨雾扁舟渡', '借江面薄雾悄然穿行，化解敌方一次先手攻击。'],
  ['hamamatsu-pine', '滨松雪夜古松', 'HAMAMATSU WINTER PINE', 'Utagawa Hiroshige', '浮世绘', 228, 182, 'R', 'reverse-holo', 'hamamatsu-pine.jpg', ['#14181e', '#2d3748', '#fb923c', '#f1f5f9'], '古松篝火暖', '雪夜松下燃起篝火，稳步恢复自身生命值。'],
  ['moonrise-mist', '暮色升月幻林', 'MOONRISE', 'George Inness', '幻境', 222, 188, 'R', 'regular-holo', 'moonrise-mist.jpg', ['#12140d', '#2b331d', '#a3e635', '#fef08a'], '林间满月辉', '沐浴静谧月色，提升后续回合的技能命中率。'],
  ['tourney-steel', '铁血比武重铠', 'TOURNAMENT STEEL', 'Jörg T. Sorg', '骑士', 240, 180, 'R', 'reverse-holo', 'tourney-steel.jpg', ['#11141c', '#2a3040', '#cbd5e1', '#93c5fd'], '长枪破阵突', '低伏重铠手持骑枪冲刺，对正面敌人造成重击。'],
  ['omori-seaweed', '大森海岸风物', 'OMORI COAST', 'Utagawa Kuniyoshi', '浮世绘', 224, 185, 'R', 'reverse-holo', 'omori-seaweed.jpg', ['#0a1a21', '#1a3f4d', '#38bdf8', '#fde68a'], '潮汐拾贝斩', '借江户海潮起伏节奏发动连绵攻势。'],
  ['utamaro-lots', '江户福引抽签', 'DRAWING LOTS', 'Kitagawa Utamaro', '浮世绘', 220, 189, 'R', 'regular-holo', 'utamaro-lots.jpg', ['#1f1115', '#4a242e', '#fda4af', '#fef08a'], '吉签鸿运抽', '抽出上上吉签，本回合暴击率小幅提升。'],
  ['scarab-ring', '黄金圣甲虫秘戒', 'SCARAB BEZEL RING', 'Ancient Egyptian', '珍宝', 218, 192, 'R', 'regular-holo', 'scarab-ring.jpg', ['#1c1406', '#47340d', '#fbbf24', '#34d399'], '圣甲再生光', '佩戴古埃及护身戒，微弱汲取敌方生命。'],
  ['caesar-coin', '凯撒银币古章', 'CAESAR DENARIUS', 'Ancient Roman', '珍宝', 226, 186, 'R', 'reverse-holo', 'caesar-coin.jpg', ['#14161c', '#2d3340', '#e2e8f0', '#fbbf24'], '元老院敕令', '掷出古罗马银币，稳定打出精准伤害。'],
  ['athena-owl', '雅典娜猫头鹰古币', 'ATHENA TETRADRACHM', 'Ancient Greek', '珍宝', 224, 190, 'R', 'regular-holo', 'athena-owl.jpg', ['#111622', '#26344f', '#93c5fd', '#fde68a'], '智慧之枭瞳', '洞察敌方破绽，提升本次攻击穿透力。'],
  ['song-of-lark', '晨曦云雀之歌', 'SONG OF THE LARK', 'Jules Breton', '野兽', 228, 184, 'R', 'reverse-holo', 'song-of-lark.jpg', ['#1f150b', '#4a3118', '#fb923c', '#fef08a'], '拂晓晨歌振', '听见第一声云雀啼鸣，鼓舞精神加速出击。'],
  ['foot-pavise', '步战铁纹大盾', 'FOOT COMBAT PAVISE', '15th C. Armory', '骑士', 244, 174, 'R', 'reverse-holo', 'foot-pavise.jpg', ['#141418', '#2c2d38', '#cbd5e1', '#f87171'], '重盾固守阵', '稳扎步战阵脚，大幅减免受到的伤害。'],
  ['baselard-blade', '中世纪双刃短剑', 'MEDIEVAL BASELARD', '14th C. Armory', '骑士', 216, 195, 'R', 'reverse-holo', 'baselard-blade.jpg', ['#141218', '#302938', '#e2e8f0', '#fb923c'], '疾风双刃刺', '近身灵巧刺击，快速消耗对手血量。'],
  ['marseille-bay', '马赛海湾暮色', 'BAY OF MARSEILLE', 'Paul Cézanne', '幻境', 230, 182, 'R', 'reverse-holo', 'marseille-bay.jpg', ['#0a1929', '#193b5c', '#60a5fa', '#fcd34d'], '地中海蔚蓝波', '平静海湾映出夕阳，稳健输出并回复体力。'],

  // ==================== EXPANSION II (+16 cards -> 76 total) ====================
  ['phoenix-screen', '金箔樱枫凤凰屏', 'GOLD LEAF CHERRY & MAPLES', 'Tosa Mitsuoki', '浮世绘', 348, 286, 'PR', 'rainbow-secret', 'phoenix-screen.jpg', ['#261704', '#6b3e0a', '#fbbf24', '#fb7185'], '涅槃金箔烈焰', '金屏落英化作凤凰之火，涅槃复生灼尽敌阵。'],
  ['la-peri', '云端仙灵·佩里', 'LA PERI', 'Gustave Moreau', '神话', 344, 288, 'PR', 'gold-secret', 'la-peri.jpg', ['#150b29', '#3d1b63', '#f472b6', '#7dd3fc'], '天穹星莲庇佑', '仙灵御龙降临，魔免护盾加身并强化全手牌。'],
  ['medusa-gaze', '珀尔修斯与美杜莎', 'PERSEUS & MEDUSA', 'Paolo Farinati', '神话', 318, 274, 'UR', 'cosmos-holo', 'medusa-gaze.jpg', ['#12141c', '#2d3345', '#c084fc', '#fbbf24'], '石化凝视裁决', '高举蛇发魔首，瞬间冻结并震慑敌方全阵。'],
  ['water-spirit', '深海灵眸守护者', 'GUARDIAN SPIRIT OF WATERS', 'Odilon Redon', '幻境', 322, 266, 'UR', 'vstar-prism', 'water-spirit.jpg', ['#071624', '#143852', '#38bdf8', '#c4b5fd'], '潮汐镜影回溯', '深海之灵掀动时空波纹，令敌方强敌退回手牌。'],
  ['joust-armor', '黑钢重骑比武铠', 'ARMOR FOR THE JOUST', '16th C. Imperial Armory', '骑士', 326, 262, 'UR', 'gold-secret', 'joust-armor.jpg', ['#11131a', '#2c3140', '#f5c451', '#cbd5e1'], '铁骑突袭破阵', '披挂帝国比武重铠高速突击，复生不屈死战。'],
  ['osiris-statue', '奥西里斯冥界金像', 'PTAH-SOKAR-OSIRIS', 'Ancient Egyptian', '珍宝', 316, 260, 'UR', 'gold-secret', 'osiris-statue.jpg', ['#1f1404', '#543508', '#fbbf24', '#34d399'], '冥王复活圣谕', '以法老金像之力唤醒全手牌随从的古老力量。'],
  ['mirror-bronze', '古埃及青铜神镜', 'ANCIENT BRONZE MIRROR', 'Ancient Egyptian', '珍宝', 300, 240, 'SSR', 'vstar-prism', 'mirror-bronze.jpg', ['#1c1608', '#4a3812', '#fde047', '#7dd3fc'], '镜面幻身映照', '在青铜神镜中映出友方强者的完美镜像。'],
  ['hourglass-gold', '洛可可黄金时计', 'ROCOCO GOLD CLOCK', 'Jean Pierre Latz', '珍宝', 296, 238, 'SSR', 'gold-secret', 'hourglass-gold.jpg', ['#211506', '#57370c', '#fbbf24', '#e2e8f0'], '时计逆流回手', '拨回黄金指针，将敌方随从送回手牌并抽牌。'],
  ['dragon-ewer', '双龙戏珠青花执壶', 'PAIRED DRAGON EWER', 'Imperial Kiln', '珍宝', 298, 244, 'SSR', 'cosmos-holo', 'dragon-ewer.jpg', ['#08182b', '#143b66', '#38bdf8', '#e0f2fe'], '御窑龙泉夺心', '流光青花双龙缠绕，策反敌方低攻随从倒戈。'],
  ['knights-lances', '裂枪骑士团大会', 'KNIGHTS BREAKING LANCES', 'Lucas Cranach', '骑士', 294, 248, 'SSR', 'regular-holo', 'knights-lances.jpg', ['#1c140e', '#4a311e', '#fb923c', '#fde68a'], '裂枪突袭连斩', '骑枪交错冲锋突袭，瞬间撕裂敌方前排随从。'],
  ['wounded-leopard', '狂野雪原花豹', 'WILD LEOPARD', 'Meissen Master', '野兽', 268, 230, 'SR', 'regular-holo', 'wounded-leopard.jpg', ['#1f160d', '#4d361c', '#fb923c', '#fef08a'], '猎豹疾影突袭', '蓄势扑击敌方随从，并附带致命爪击。'],
  ['sphinx-guardian', '圣殿狮身人面像', 'SPHINX GUARDIAN', 'Ancient Egyptian', '野兽', 284, 214, 'SR', 'gold-secret', 'sphinx-guardian.jpg', ['#1e1608', '#4a3512', '#f5c451', '#cbd5e1'], '不朽石像复生', '以千年圣石之躯守护防线，倒下后再度复生。'],
  ['saint-lazare', '圣拉扎尔蒸汽幻站', 'GARE SAINT-LAZARE', 'Claude Monet', '幻境', 266, 222, 'SR', 'cosmos-holo', 'saint-lazare.jpg', ['#0e1724', '#263a54', '#93c5fd', '#e2e8f0'], '蒸汽迷雾魔免', '浓密铁道蒸汽遮蔽法术锁定，稳步积累灵感。'],
  ['roman-necklace', '古罗马赤金项链', 'ROMAN GOLD NECKLACE', 'Ancient Roman', '珍宝', 260, 220, 'SR', 'gold-secret', 'roman-necklace.jpg', ['#211206', '#542c0c', '#fbbf24', '#fb7185'], '赤金护体赐福', '为友方随从披挂皇家赤金，获守护与护盾。'],
  ['dragon-dish', '御赐蟠龙彩瓷盘', 'IMPERIAL DRAGON DISH', 'Ming / Qing Master', '珍宝', 240, 200, 'R', 'regular-holo', 'dragon-dish.jpg', ['#091a24', '#164257', '#38bdf8', '#fde047'], '龙纹破晓烈焰', '释放青瓷龙焰灼伤目标，若斩杀则抽牌护甲。'],
  ['siege-helmet', '铁壁攻城重盔', 'SIEGE HELMET', '17th C. Armory', '骑士', 248, 176, 'R', 'reverse-holo', 'siege-helmet.jpg', ['#10131a', '#262d3b', '#94a3b8', '#7dd3fc'], '重盔魔免铁壁', '厚重攻城钢盔隔绝敌方法术，坚守防线。'],
];

export const CARD_POOL = RAW_CARDS.map((c, idx) => ({
  id: c[0],
  number: `${String(idx + 1).padStart(3, '0')}/${String(RAW_CARDS.length).padStart(3, '0')}`,
  name: c[1],
  enName: c[2],
  artist: c[3],
  theme: c[4],
  hp: c[5],
  atk: c[6],
  rarity: c[7],
  defaultFoil: c[8],
  image: `./assets/cards/${c[9]}`,
  palette: c[10],
  skill: c[11],
  skillDesc: c[12],
}));
