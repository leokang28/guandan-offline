import { Card } from './Card.js';
import { SUITS, RANKS, SPECIAL_CARDS, GAME_CONFIG } from '../utils/Constants.js';

/**
 * 牌组类
 * 管理两副牌的发牌、洗牌等
 */
export class Deck {
  constructor() {
    this.cards = [];      // 所有牌
    this.discardPile = []; // 弃牌堆
    this.init();
  }

  /**
   * 初始化两副牌
   */
  init() {
    this.cards = [];

    // 创建两副牌
    for (let deckId = 1; deckId <= 2; deckId++) {
      // 四种花色的2-A
      for (const suit of Object.values(SUITS)) {
        for (const rank of Object.values(RANKS)) {
          this.cards.push(new Card(suit, rank, deckId));
        }
      }

      // 大小王
      this.cards.push(new Card('joker', SPECIAL_CARDS.JOKER_SMALL, deckId));
      this.cards.push(new Card('joker', SPECIAL_CARDS.JOKER_BIG, deckId));
    }

    // 验证牌数
    if (this.cards.length !== GAME_CONFIG.TOTAL_CARDS) {
      console.warn(`牌数异常: ${this.cards.length}, 应为 ${GAME_CONFIG.TOTAL_CARDS}`);
    }
  }

  /**
   * 洗牌 (Fisher-Yates算法)
   */
  shuffle() {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  /**
   * 发牌给4个玩家
   * @returns {Array<Array<Card>>} 4个玩家的手牌
   */
  deal() {
    this.shuffle();

    const hands = [[], [], [], []];

    // 每人27张
    for (let i = 0; i < GAME_CONFIG.CARDS_PER_PLAYER; i++) {
      for (let p = 0; p < 4; p++) {
        const card = this.cards.pop();
        if (card) {
          hands[p].push(card);
        }
      }
    }

    return hands;
  }

  /**
   * 获取剩余牌数
   */
  remaining() {
    return this.cards.length;
  }

  /**
   * 重置牌组
   */
  reset() {
    this.discardPile = [];
    this.init();
  }

  /**
   * 添加牌到弃牌堆
   */
  addToDiscard(cards) {
    if (Array.isArray(cards)) {
      this.discardPile.push(...cards);
    } else {
      this.discardPile.push(cards);
    }
  }

  /**
   * 创建测试牌组 (用于调试)
   */
  static createTestDeck() {
    const deck = new Deck();
    // 可以在这里设置特定的牌序用于测试
    return deck;
  }
}
