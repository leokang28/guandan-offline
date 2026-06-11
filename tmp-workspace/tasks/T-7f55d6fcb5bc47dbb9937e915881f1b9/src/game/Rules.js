import { CARD_TYPES, RANKS, GAME_CONFIG, SPECIAL_CARDS } from '../utils/Constants.js';

/**
 * 规则引擎
 * 负责牌型识别、大小比较、合法性验证
 */
export class Rules {
  /**
   * @param {number} levelCard - 当前级牌点数
   */
  constructor(levelCard = RANKS.TWO) {
    this.levelCard = levelCard;
  }

  /**
   * 设置当前级牌
   */
  setLevelCard(level) {
    this.levelCard = level;
  }

  /**
   * 获取牌的真实点数值 (用于排序和比较)
   */
  getCardValue(card) {
    return card.getValue(this.levelCard);
  }

  /**
   * 按点数分组
   */
  groupByRank(cards) {
    const groups = {};
    for (const card of cards) {
      const key = card.rank;
      if (!groups[key]) groups[key] = [];
      groups[key].push(card);
    }
    return groups;
  }

  /**
   * 识别牌型
   * @param {Array<Card>} cards - 要打出的牌
   * @returns {Object|null} {type, weight, mainRank, cards} 或 null(非法牌型)
   */
  identifyType(cards) {
    if (!cards || cards.length === 0) return null;

    const count = cards.length;

    // 按点数排序
    const sorted = [...cards].sort((a, b) => this.getCardValue(a) - this.getCardValue(b));

    // 1. 王炸 (大王+小王)
    if (count === 2) {
      const hasBigJoker = sorted.some(c => c.isBigJoker());
      const hasSmallJoker = sorted.some(c => c.isSmallJoker());
      if (hasBigJoker && hasSmallJoker) {
        return {
          type: CARD_TYPES.JOKER_BOMB,
          weight: 999,
          mainRank: SPECIAL_CARDS.JOKER_BIG,
          cards: sorted,
        };
      }
    }

    // 1.5 四王 (四个王)
    if (count === 4) {
      const jokers = sorted.filter(c => c.isJoker());
      if (jokers.length === 4) {
        return {
          type: CARD_TYPES.FOUR_JOKER_BOMB,
          weight: 1000,
          mainRank: SPECIAL_CARDS.JOKER_BIG,
          cards: sorted,
        };
      }
    }

    // 按点数分组
    const groups = this.groupByRank(cards);
    const groupSizes = Object.values(groups).map(g => g.length).sort((a, b) => b - a);
    const uniqueRanks = Object.keys(groups).length;

    // 2. 单张
    if (count === 1) {
      return {
        type: CARD_TYPES.SINGLE,
        weight: this.getCardValue(sorted[0]),
        mainRank: sorted[0].rank,
        cards: sorted,
      };
    }

    // 3. 对子
    if (count === 2 && uniqueRanks === 1) {
      return {
        type: CARD_TYPES.PAIR,
        weight: this.getCardValue(sorted[0]),
        mainRank: sorted[0].rank,
        cards: sorted,
      };
    }

    // 4. 三张
    if (count === 3 && uniqueRanks === 1) {
      return {
        type: CARD_TYPES.TRIPLE,
        weight: this.getCardValue(sorted[0]),
        mainRank: sorted[0].rank,
        cards: sorted,
      };
    }

    // 5. 三带一
    if (count === 4 && groupSizes[0] === 3 && groupSizes[1] === 1) {
      const mainRank = Object.keys(groups).find(k => groups[k].length === 3);
      return {
        type: CARD_TYPES.TRIPLE_WITH_SINGLE,
        weight: this.getCardValue(groups[mainRank][0]),
        mainRank,
        cards: sorted,
      };
    }

    // 6. 三带二
    if (count === 5 && groupSizes[0] === 3 && groupSizes[1] === 2) {
      const mainRank = Object.keys(groups).find(k => groups[k].length === 3);
      return {
        type: CARD_TYPES.TRIPLE_WITH_PAIR,
        weight: this.getCardValue(groups[mainRank][0]),
        mainRank,
        cards: sorted,
      };
    }

    // 7. 炸弹 (4张及以上相同)
    if (uniqueRanks === 1 && count >= 4) {
      const bombTypes = {
        4: CARD_TYPES.BOMB_4,
        5: CARD_TYPES.BOMB_5,
        6: CARD_TYPES.BOMB_6,
        7: CARD_TYPES.BOMB_7,
        8: CARD_TYPES.BOMB_8,
      };
      return {
        type: bombTypes[count] || CARD_TYPES.BOMB_8,
        weight: this.getCardValue(sorted[0]) + count * 100, // 炸弹按张数优先
        mainRank: sorted[0].rank,
        cards: sorted,
      };
    }

    // 8. 顺子 (5张及以上连续单张)
    if (count >= GAME_CONFIG.MIN_STRAIGHT_LENGTH) {
      const straightResult = this.checkStraight(sorted);
      if (straightResult) {
        return {
          type: CARD_TYPES.STRAIGHT,
          weight: straightResult.weight,
          mainRank: straightResult.mainRank,
          cards: sorted,
        };
      }
    }

    // 9. 连对 (3对及以上连续对子)
    if (count >= GAME_CONFIG.MIN_STRAIGHT_PAIR_LENGTH * 2 && count % 2 === 0) {
      const straightPairResult = this.checkStraightPair(sorted);
      if (straightPairResult) {
        return {
          type: CARD_TYPES.STRAIGHT_PAIR,
          weight: straightPairResult.weight,
          mainRank: straightPairResult.mainRank,
          cards: sorted,
        };
      }
    }

    // 10. 钢板 (2个及以上连续三连带)
    if (count >= GAME_CONFIG.MIN_STRAIGHT_TRIPLE_LENGTH * 3 && count % 3 === 0) {
      const straightTripleResult = this.checkStraightTriple(sorted);
      if (straightTripleResult) {
        return {
          type: CARD_TYPES.STRAIGHT_TRIPLE,
          weight: straightTripleResult.weight,
          mainRank: straightTripleResult.mainRank,
          cards: sorted,
        };
      }
    }

    // 11. 同花顺 (5张同花色连续)
    if (count === GAME_CONFIG.MIN_STRAIGHT_LENGTH) {
      const flushResult = this.checkStraightFlush(sorted);
      if (flushResult) {
        return {
          type: CARD_TYPES.STRAIGHT_FLUSH,
          weight: flushResult.weight + 1000, // 同花顺比普通顺子大
          mainRank: flushResult.mainRank,
          cards: sorted,
        };
      }
    }

    // 12. 飞机带翅膀 (2+个三连 + 同数量单张/对子)
    if (count >= 8) {
      const planeResult = this.checkPlaneWithWings(sorted, groups, groupSizes);
      if (planeResult) {
        return {
          type: CARD_TYPES.STRAIGHT_TRIPLE_WITH_WINGS,
          weight: planeResult.weight,
          mainRank: planeResult.mainRank,
          cards: sorted,
        };
      }
    }

    return null; // 非法牌型
  }

  /**
   * 检查是否为顺子
   */
  checkStraight(cards) {
    if (cards.length < GAME_CONFIG.MIN_STRAIGHT_LENGTH) return null;

    // 不能有重复点数
    const ranks = cards.map(c => c.rank);
    if (new Set(ranks).size !== cards.length) return null;

    // 不能有2和王
    const hasInvalid = cards.some(c =>
      c.rank === RANKS.TWO || c.isJoker()
    );
    if (hasInvalid) return null;

    // 检查连续性
    const values = cards.map(c => this.getCardValue(c)).sort((a, b) => a - b);
    for (let i = 1; i < values.length; i++) {
      if (values[i] - values[i - 1] !== 1) return null;
    }

    return {
      weight: values[values.length - 1],
      mainRank: cards.find(c => this.getCardValue(c) === values[values.length - 1]).rank,
    };
  }

  /**
   * 检查是否为连对
   */
  checkStraightPair(cards) {
    const pairCount = cards.length / 2;
    if (pairCount < GAME_CONFIG.MIN_STRAIGHT_PAIR_LENGTH) return null;

    // 按点数分组
    const groups = this.groupByRank(cards);
    const groupEntries = Object.entries(groups);

    // 必须都是2张一组
    if (groupEntries.some(([_, g]) => g.length !== 2)) return null;

    // 不能有2和王
    const hasInvalid = cards.some(c =>
      c.rank === RANKS.TWO || c.isJoker()
    );
    if (hasInvalid) return null;

    // 检查连续性
    const values = groupEntries.map(([_, g]) => this.getCardValue(g[0])).sort((a, b) => a - b);
    for (let i = 1; i < values.length; i++) {
      if (values[i] - values[i - 1] !== 1) return null;
    }

    return {
      weight: values[values.length - 1],
      mainRank: groupEntries.find(([_, g]) => this.getCardValue(g[0]) === values[values.length - 1])[0],
    };
  }

  /**
   * 检查是否为钢板 (连续三连带)
   */
  checkStraightTriple(cards) {
    const tripleCount = cards.length / 3;
    if (tripleCount < GAME_CONFIG.MIN_STRAIGHT_TRIPLE_LENGTH) return null;

    // 按点数分组
    const groups = this.groupByRank(cards);
    const groupEntries = Object.entries(groups);

    // 必须都是3张一组
    if (groupEntries.some(([_, g]) => g.length !== 3)) return null;

    // 不能有2和王
    const hasInvalid = cards.some(c =>
      c.rank === RANKS.TWO || c.isJoker()
    );
    if (hasInvalid) return null;

    // 检查连续性
    const values = groupEntries.map(([_, g]) => this.getCardValue(g[0])).sort((a, b) => a - b);
    for (let i = 1; i < values.length; i++) {
      if (values[i] - values[i - 1] !== 1) return null;
    }

    return {
      weight: values[values.length - 1],
      mainRank: groupEntries.find(([_, g]) => this.getCardValue(g[0]) === values[values.length - 1])[0],
    };
  }

  /**
   * 检查是否为同花顺
   */
  checkStraightFlush(cards) {
    if (cards.length !== 5) return null;

    // 必须同花色
    const suits = cards.map(c => c.suit);
    if (new Set(suits).size !== 1) return null;

    // 不能有王
    if (cards.some(c => c.isJoker())) return null;

    // 检查顺子
    const straightResult = this.checkStraight(cards);
    if (straightResult) {
      return straightResult;
    }

    return null;
  }

  /**
   * 检查是否为飞机带翅膀
   * 规则: 2+个连续三连 + 同数量单张/对子
   */
  checkPlaneWithWings(cards, groups, groupSizes) {
    // 找出所有三连
    const triples = Object.entries(groups).filter(([_, g]) => g.length === 3);
    if (triples.length < 2) return null;

    // 检查三连是否连续
    const tripleValues = triples.map(([_, g]) => this.getCardValue(g[0])).sort((a, b) => a - b);
    let maxConsecutive = 1;
    let currentConsecutive = 1;
    let maxEndValue = tripleValues[0];
    let maxEndIndex = 0;

    for (let i = 1; i < tripleValues.length; i++) {
      if (tripleValues[i] - tripleValues[i - 1] === 1) {
        currentConsecutive++;
        if (currentConsecutive > maxConsecutive) {
          maxConsecutive = currentConsecutive;
          maxEndValue = tripleValues[i];
          maxEndIndex = i;
        }
      } else {
        currentConsecutive = 1;
      }
    }

    if (maxConsecutive < 2) return null;

    // 获取主三连的牌 (连续的maxConsecutive个三连)
    const startIndex = maxEndIndex - maxConsecutive + 1;
    const mainTripleValues = tripleValues.slice(startIndex, maxEndIndex + 1);

    // 不能有2和王在三连中
    const mainCards = [];
    for (const [rank, group] of triples) {
      const gv = this.getCardValue(group[0]);
      if (mainTripleValues.includes(gv)) {
        mainCards.push(...group);
      }
    }
    if (mainCards.some(c => c.rank === RANKS.TWO || c.isJoker())) return null;

    // 检查翅膀数量是否匹配
    const wingCount = cards.length - maxConsecutive * 3;
    // 翅膀可以是单张(maxConsecutive张)或对子(maxConsecutive*2张)
    if (wingCount !== maxConsecutive && wingCount !== maxConsecutive * 2) return null;

    return {
      weight: maxEndValue,
      mainRank: maxEndValue,
    };
  }

  /**
   * 比较两个牌型的大小
   * @param {Object} typeA - 牌型A
   * @param {Object} typeB - 牌型B
   * @returns {number} 1: A大, -1: B大, 0: 相等
   */
  compareTypes(typeA, typeB) {
    if (!typeA || !typeB) return 0;

    // 不同类型
    const weightA = this.getTypeWeight(typeA.type);
    const weightB = this.getTypeWeight(typeB.type);

    if (weightA !== weightB) {
      return weightA > weightB ? 1 : -1;
    }

    // 同类型比较主牌点数
    if (typeA.weight !== typeB.weight) {
      return typeA.weight > typeB.weight ? 1 : -1;
    }

    return 0;
  }

  /**
   * 获取牌型权重
   */
  getTypeWeight(type) {
    const weights = {
      [CARD_TYPES.SINGLE]: 1,
      [CARD_TYPES.PAIR]: 2,
      [CARD_TYPES.TRIPLE]: 3,
      [CARD_TYPES.TRIPLE_WITH_SINGLE]: 4,
      [CARD_TYPES.TRIPLE_WITH_PAIR]: 5,
      [CARD_TYPES.STRAIGHT]: 6,
      [CARD_TYPES.STRAIGHT_PAIR]: 7,
      [CARD_TYPES.STRAIGHT_TRIPLE]: 8,
      [CARD_TYPES.STRAIGHT_TRIPLE_WITH_WINGS]: 9,
      [CARD_TYPES.BOMB_4]: 10,
      [CARD_TYPES.BOMB_5]: 10,
      [CARD_TYPES.BOMB_6]: 11,
      [CARD_TYPES.BOMB_7]: 12,
      [CARD_TYPES.BOMB_8]: 13,
      [CARD_TYPES.STRAIGHT_FLUSH]: 16,
      [CARD_TYPES.FOUR_JOKER_BOMB]: 18,
      [CARD_TYPES.JOKER_BOMB]: 20,
    };
    return weights[type] || 0;
  }

  /**
   * 验证出牌是否合法
   * @param {Array<Card>} playedCards - 要打出的牌
   * @param {Object} lastPlay - 上家出的牌型 (null表示首家或新一轮)
   * @returns {Object} {valid: boolean, type: Object, message: string}
   */
  validatePlay(playedCards, lastPlay = null) {
    // 不出牌 (过)
    if (!playedCards || playedCards.length === 0) {
      if (!lastPlay) {
        return { valid: false, type: null, message: '首家必须出牌' };
      }
      return { valid: true, type: null, message: '过' };
    }

    // 识别牌型
    const currentType = this.identifyType(playedCards);
    if (!currentType) {
      return { valid: false, type: null, message: '非法牌型' };
    }

    // 首家出牌
    if (!lastPlay) {
      return { valid: true, type: currentType, message: 'OK' };
    }

    // 必须出相同牌型 (炸弹可以压非炸弹)
    const currentWeight = this.getTypeWeight(currentType.type);
    const lastWeight = this.getTypeWeight(lastPlay.type);

    // 炸弹可以压任何非炸弹 (炸弹权重 >= 10)
    if (currentWeight >= 10 && lastWeight < 10) {
      return { valid: true, type: currentType, message: 'OK' };
    }

    // 都是炸弹或都不是炸弹,比较权重
    if (currentWeight !== lastWeight) {
      return { valid: false, type: currentType, message: '牌型不匹配' };
    }

    // 同类型比较大小
    const compareResult = this.compareTypes(currentType, lastPlay);
    if (compareResult <= 0) {
      return { valid: false, type: currentType, message: '牌不够大' };
    }

    return { valid: true, type: currentType, message: 'OK' };
  }

  /**
   * 查找能压过上家的牌
   * @param {Array<Card>} handCards - 手牌
   * @param {Object} lastPlay - 上家出的牌型
   * @returns {Array<Array<Card>>} 所有可行的出牌方案
   */
  findValidPlays(handCards, lastPlay) {
    if (!lastPlay) {
      // 首家,可以出任意合法牌型
      return this.findAllValidTypes(handCards);
    }

    const results = [];
    const lastWeight = this.getTypeWeight(lastPlay.type);

    // 遍历所有可能的出牌组合
    const allCombinations = this.getAllCombinations(handCards);

    for (const combo of allCombinations) {
      const type = this.identifyType(combo);
      if (!type) continue;

      const currentWeight = this.getTypeWeight(type.type);

      // 炸弹可以压非炸弹 (炸弹权重 >= 10)
      if (currentWeight >= 10 && lastWeight < 10) {
        results.push(combo);
        continue;
      }

      // 同类型且更大
      if (currentWeight === lastWeight && this.compareTypes(type, lastPlay) > 0) {
        results.push(combo);
      }
    }

    return results;
  }

  /**
   * 查找所有合法牌型 (首家出牌)
   */
  findAllValidTypes(handCards) {
    const results = [];
    const allCombinations = this.getAllCombinations(handCards);

    for (const combo of allCombinations) {
      const type = this.identifyType(combo);
      if (type) {
        results.push(combo);
      }
    }

    return results;
  }

  /**
   * 获取所有可能的出牌组合 (优化版,只取合理组合)
   */
  getAllCombinations(cards) {
    const results = [];
    const n = cards.length;

    // 限制组合数量,避免爆炸
    if (n > 20) {
      // 只取单张、对子、三张、炸弹
      this.addBasicCombinations(cards, results);
    } else {
      // 生成1-8张的所有组合
      const maxComboSize = Math.min(8, n);
      for (let size = 1; size <= maxComboSize; size++) {
        this.combinations(cards, size, 0, [], results);
      }
    }

    return results;
  }

  /**
   * 添加基础组合 (单张、对子、三张、炸弹)
   */
  addBasicCombinations(cards, results) {
    // 单张
    for (const card of cards) {
      results.push([card]);
    }

    // 按点数分组
    const groups = this.groupByRank(cards);

    // 对子、三张、炸弹
    for (const group of Object.values(groups)) {
      for (let size = 2; size <= group.length && size <= 8; size++) {
        this.combinations(group, size, 0, [], results);
      }
    }
  }

  /**
   * 组合生成器
   */
  combinations(arr, k, start, current, results) {
    if (current.length === k) {
      results.push([...current]);
      return;
    }

    for (let i = start; i < arr.length; i++) {
      current.push(arr[i]);
      this.combinations(arr, k, i + 1, current, results);
      current.pop();
    }
  }

  /**
   * 查找最小可出牌 (用于AI)
   */
  findMinimumPlay(handCards, lastPlay) {
    const validPlays = this.findValidPlays(handCards, lastPlay);
    if (validPlays.length === 0) return null;

    // 按牌型权重和主牌点数排序,找最小的
    validPlays.sort((a, b) => {
      const typeA = this.identifyType(a);
      const typeB = this.identifyType(b);

      const weightDiff = this.getTypeWeight(typeA.type) - this.getTypeWeight(typeB.type);
      if (weightDiff !== 0) return weightDiff;

      return typeA.weight - typeB.weight;
    });

    return validPlays[0];
  }

  /**
   * 查找所有炸弹
   */
  findAllBombs(handCards) {
    const bombs = [];
    const groups = this.groupByRank(handCards);

    for (const [rank, group] of Object.entries(groups)) {
      if (group.length >= 4) {
        // 4张、6张、8张炸弹
        for (let size = 4; size <= group.length && size <= 8; size += 2) {
          this.combinations(group, size, 0, [], bombs);
        }
      }
    }

    // 王炸
    const bigJokers = handCards.filter(c => c.isBigJoker());
    const smallJokers = handCards.filter(c => c.isSmallJoker());
    if (bigJokers.length > 0 && smallJokers.length > 0) {
      bombs.push([bigJokers[0], smallJokers[0]]);
    }

    return bombs;
  }

  /**
   * 判断是否为炸弹
   */
  isBomb(cards) {
    const type = this.identifyType(cards);
    if (!type) return false;
    return this.getTypeWeight(type.type) >= 9;
  }

  /**
   * 获取牌型名称
   */
  static getTypeName(type) {
    const names = {
      [CARD_TYPES.SINGLE]: '单张',
      [CARD_TYPES.PAIR]: '对子',
      [CARD_TYPES.TRIPLE]: '三张',
      [CARD_TYPES.TRIPLE_WITH_SINGLE]: '三带一',
      [CARD_TYPES.TRIPLE_WITH_PAIR]: '三带二',
      [CARD_TYPES.STRAIGHT]: '顺子',
      [CARD_TYPES.STRAIGHT_PAIR]: '连对',
      [CARD_TYPES.STRAIGHT_TRIPLE]: '钢板',
      [CARD_TYPES.STRAIGHT_TRIPLE_WITH_WINGS]: '飞机',
      [CARD_TYPES.BOMB_4]: '四炸',
      [CARD_TYPES.BOMB_5]: '五炸',
      [CARD_TYPES.BOMB_6]: '六炸',
      [CARD_TYPES.BOMB_7]: '七炸',
      [CARD_TYPES.BOMB_8]: '八炸',
      [CARD_TYPES.STRAIGHT_FLUSH]: '同花顺',
      [CARD_TYPES.FOUR_JOKER_BOMB]: '四王',
      [CARD_TYPES.JOKER_BOMB]: '王炸',
    };
    return names[type] || '未知';
  }
}
