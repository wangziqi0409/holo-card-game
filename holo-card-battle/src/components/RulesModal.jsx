import { KEYWORDS } from '../game/cards.js';
import { Modal } from '../ui.jsx';

export default function RulesModal({ open, onClose }) {
  return (
    <Modal open={open} className="rules">
      <div className="modal__title">规则说明</div>
      <div className="rules__body">
        <p><b>胜利条件：</b>把对手英雄的生命值打到 0。</p>
        <p><b>灵感：</b>每回合开始时灵感上限 +1（最多 10）并回满，打出卡牌需要消耗等同于费用的灵感。后手方额外获得一张 0 费的「灵感火花」。</p>
        <p><b>随从：</b>召唤当回合不能攻击（拥有冲锋除外），之后每回合可以攻击一次敌方随从或英雄。随从互相攻击时双方同时造成伤害。场上最多 7 个随从。</p>
        <p><b>法术：</b>所有「珍宝」题材的卡都是法术，打出后立即生效。</p>
        <p><b>英雄技能：</b>每回合可以花 2 点灵感使用一次，效果取决于牌组。</p>
        <p><b>抽牌：</b>每回合开始抽一张牌；手牌上限 10 张，多余的会被烧毁；牌库抽空后每次抽牌受到递增的疲劳伤害。</p>
        <p><b>关键词：</b></p>
        <ul className="rules__kw">
          {Object.values(KEYWORDS).map((k) => (
            <li key={k.name}><b>{k.name}</b>：{k.desc}</li>
          ))}
        </ul>
        <p><b>其他：</b>登场 = 打出时触发；遗言 = 阵亡时触发；冻结 = 下个回合无法攻击；沉默 = 移除所有关键词和特效。</p>
        <p className="muted"><b>操作：</b>点击手牌出牌，需要目标时再点击目标；点击可攻击的随从（绿色光圈）再点击敌方目标进行攻击；右键或 Esc 取消。悬停任意卡牌查看大图，触屏长按查看。</p>
      </div>
      <div className="result__actions">
        <button className="btn btn--gold" onClick={onClose}>知道了</button>
      </div>
    </Modal>
  );
}
