import { TEAMS, PLAYER_POSITIONS } from '../utils/Constants.js';

/**
 * 玩家类
 * 表示游戏中的一个玩家(人类或AI)
 */
export class Player {
  /**
   * @param {number} position - 玩家位置 (0-3)
   * @param {boolean} isHuman - 是否人类玩家
   * @param {string} name - 玩家名称
   */
  constructor(position, isHuman = false, name = '') {
    this.position = position;
    this.isHuman = isHuman;
    this.name = name || this.getDefaultName();
    this.team = this.getTeamByPosition(position);
    this.hand = [];       // 手牌
    this.finished = false; // 是否已出完牌
    this.rank = 0;        // 本局名次 (1-4)
  }

  /**
   * 获取默认名称
   */
  getDefaultName() {
    const names = {
      [PLAYER_POSITIONS.BOTTOM]: '玩家',
      [PLAYER_POSITIONS.RIGHT]: '右家AI',
      [PLAYER_POSITIONS.TOP]: '对家AI',
      [PLAYER_POSITIONS.LEFT]: '左家AI',
    };
    return names[this.position] || `玩家${this.position + 1}`;
  }

  /**
   * 根据位置获取队伍
   */
  getTeamByPosition(position) {
    // 0(下)和2(上)是A队, 1(右)和3(左)是B队
    return position % 2 === 0 ? TEAMS.A : TEAMS.B;
  }

  /**
   * 设置手牌
   */
  setHand(cards) {
    this.hand = cards || [];
    this.sortHand();
  }

  /**
   * 排序手牌
   */
  sortHand(levelCard) {
    this.hand.sort((a, b) => {
      const va = a.getValue(levelCard);
      const vb = b.getValue(levelCard);
      if (va !== vb) return vb - va; // 降序
      // 同点数按花色
      const suitOrder = ['spade', 'heart', 'club', 'diamond'];
      return suitOrder.indexOf(b.suit) - suitOrder.indexOf(a.suit);
    });
  }

  /**
   * 添加牌到手牌
   */
  addCards(cards) {
    if (Array.isArray(cards)) {
      this.hand.push(...cards);
    } else {
      this.hand.push(cards);
    }
  }

  /**
   * 移除手牌
   * @param {Array<Card>} cards - 要移除的牌
   */
  removeCards(cards) {
    const ids = new Set(cards.map(c => c.id));
    this.hand = this.hand.filter(c => !ids.has(c.id));
  }

  /**
   * 获取手牌数量
   */
  getCardCount() {
    return this.hand.length;
  }

  /**
   * 是否还有牌
   */
  hasCards() {
    return this.hand.length > 0;
  }

  /**
   * 标记为已出完
   */
  setFinished(rank) {
    this.finished = true;
    this.rank = rank;
  }

  /**
   * 重置状态
   */
  reset() {
    this.hand = [];
    this.finished = false;
    this.rank = 0;
  }

  /**
   * 查找手牌中最大的单张
   */
  findLargestCard(levelCard) {
    if (this.hand.length === 0) return null;
    return this.hand.reduce((max, card) => {
      return card.getValue(levelCard) > max.getValue(levelCard) ? card : max;
    });
  }

  /**
   * 查找手牌中最小的单张
   */
  findSmallestCard(levelCard) {
    if (this.hand.length === 0) return null;
    return this.hand.reduce((min, card) => {
      return card.getValue(levelCard) < min.getValue(levelCard) ? card : min;
    });
  }

  /**
   * 获取手牌中所有指定点数的牌
   */
  getCardsByRank(rank) {
    return this.hand.filter(c => c.rank === rank);
  }

  /**
   * 克隆玩家状态
   */
  clone() {
    const player = new Player(this.position, this.isHuman, this.name);
    player.hand = this.hand.map(c => c.clone());
    player.finished = this.finished;
    player.rank = this.rank;
    return player;
  }
}
