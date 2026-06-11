import { SUITS, RANKS, SPECIAL_CARDS, SUIT_SYMBOLS, RANK_DISPLAY, SUIT_COLORS } from '../utils/Constants.js';

/**
 * 扑克牌类
 * 表示一张掼蛋游戏中的牌
 */
export class Card {
  /**
   * @param {string} suit - 花色
   * @param {number|string} rank - 点数或特殊牌标识
   * @param {number} deckId - 牌组编号(1或2,区分两副牌)
   */
  constructor(suit, rank, deckId = 1) {
    this.suit = suit;           // 花色
    this.rank = rank;           // 点数
    this.deckId = deckId;       // 所属牌组(1或2)
    this.id = `${suit}_${rank}_${deckId}`; // 唯一标识
    this.selected = false;      // 是否被选中
  }

  /**
   * 判断是否为大小王
   */
  isJoker() {
    return this.rank === SPECIAL_CARDS.JOKER_SMALL || this.rank === SPECIAL_CARDS.JOKER_BIG;
  }

  /**
   * 判断是否为大王
   */
  isBigJoker() {
    return this.rank === SPECIAL_CARDS.JOKER_BIG;
  }

  /**
   * 判断是否为小王
   */
  isSmallJoker() {
    return this.rank === SPECIAL_CARDS.JOKER_SMALL;
  }

  /**
   * 获取牌面显示文本
   */
  getDisplay() {
    if (this.isJoker()) {
      return this.isBigJoker() ? '大王' : '小王';
    }
    return RANK_DISPLAY[this.rank] || String(this.rank);
  }

  /**
   * 获取花色符号
   */
  getSuitSymbol() {
    if (this.isJoker()) {
      return this.isBigJoker() ? '🃏' : '🃟';
    }
    return SUIT_SYMBOLS[this.suit] || '';
  }

  /**
   * 获取颜色 (red/black)
   */
  getColor() {
    if (this.isJoker()) {
      return 'joker';
    }
    return SUIT_COLORS[this.suit] || 'black';
  }

  /**
   * 获取牌的点数数值 (用于排序和比较)
   * @param {number} levelCard - 当前级牌点数
   */
  getValue(levelCard = RANKS.TWO) {
    // 大王最大
    if (this.isBigJoker()) return 17;
    // 小王次之
    if (this.isSmallJoker()) return 16;
    // 级牌 (红桃级牌最大)
    if (this.rank === levelCard) {
      return this.suit === SUITS.HEART ? 15 : 14;
    }

    // 普通牌点数映射
    const valueMap = {
      [RANKS.ACE]: 13,
      [RANKS.KING]: 12,
      [RANKS.QUEEN]: 11,
      [RANKS.JACK]: 10,
      [RANKS.TEN]: 9,
      [RANKS.NINE]: 8,
      [RANKS.EIGHT]: 7,
      [RANKS.SEVEN]: 6,
      [RANKS.SIX]: 5,
      [RANKS.FIVE]: 4,
      [RANKS.FOUR]: 3,
      [RANKS.THREE]: 2,
      [RANKS.TWO]: 1,
    };

    return valueMap[this.rank] || 0;
  }

  /**
   * 比较两张牌的大小
   * @param {Card} other - 另一张牌
   * @param {number} levelCard - 当前级牌
   * @returns {number} -1: 小于, 0: 等于, 1: 大于
   */
  compareTo(other, levelCard = RANKS.TWO) {
    const thisValue = this.getValue(levelCard);
    const otherValue = other.getValue(levelCard);

    if (thisValue > otherValue) return 1;
    if (thisValue < otherValue) return -1;

    // 点数相同,按花色排序
    const suitOrder = [SUITS.SPADE, SUITS.HEART, SUITS.CLUB, SUITS.DIAMOND];
    const thisSuitIndex = suitOrder.indexOf(this.suit);
    const otherSuitIndex = suitOrder.indexOf(other.suit);

    if (thisSuitIndex > otherSuitIndex) return 1;
    if (thisSuitIndex < otherSuitIndex) return -1;

    // 完全相同,按deckId
    return this.deckId - other.deckId;
  }

  /**
   * 判断两张牌点数是否相同
   */
  sameRank(other) {
    return this.rank === other.rank;
  }

  /**
   * 克隆牌
   */
  clone() {
    const card = new Card(this.suit, this.rank, this.deckId);
    card.selected = this.selected;
    return card;
  }

  /**
   * 序列化
   */
  toJSON() {
    return {
      suit: this.suit,
      rank: this.rank,
      deckId: this.deckId,
    };
  }

  /**
   * 反序列化
   */
  static fromJSON(data) {
    return new Card(data.suit, data.rank, data.deckId);
  }

  /**
   * 创建HTML元素
   */
  toHTMLElement() {
    const div = document.createElement('div');
    div.className = `card ${this.getColor()}`;
    div.dataset.cardId = this.id;

    if (this.isJoker()) {
      div.innerHTML = `
        <span class="card-rank">${this.getDisplay()}</span>
        <span class="card-suit">${this.getSuitSymbol()}</span>
      `;
    } else {
      div.innerHTML = `
        <span class="card-rank">${this.getDisplay()}</span>
        <span class="card-suit">${this.getSuitSymbol()}</span>
      `;
    }

    if (this.selected) {
      div.classList.add('selected');
    }

    return div;
  }
}
