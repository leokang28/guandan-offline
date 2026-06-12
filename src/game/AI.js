import { Rules } from './Rules.js';
import { PLAYER_POSITIONS, CARD_TYPES } from '../utils/Constants.js';

/**
 * AI策略引擎
 * 为机器人玩家提供出牌决策
 */
export class AI {
  /**
   * @param {number} difficulty - 难度 1-3 (简单/中等/困难)
   */
  constructor(difficulty = 2) {
    this.difficulty = difficulty;
    this.rules = null;
  }

  /**
   * 设置规则引擎
   */
  setRules(rules) {
    this.rules = rules;
  }

  /**
   * AI决策出牌
   * @param {Player} player - 当前AI玩家
   * @param {Object} lastPlay - 上家出的牌型
   * @param {Object} gameState - 游戏状态信息
   * @returns {Array<Card>|null} 要出的牌, null表示不要
   */
  decidePlay(player, lastPlay, gameState) {
    if (!this.rules) {
      throw new Error('AI需要先设置Rules引擎');
    }

    const handCards = player.hand;

    // 如果只剩一张牌,直接出
    if (handCards.length === 1) {
      if (!lastPlay) {
        return handCards;
      }
      const validation = this.rules.validatePlay(handCards, lastPlay);
      if (validation.valid) {
        return handCards;
      }
      return null;
    }

    // 根据难度选择策略
    switch (this.difficulty) {
      case 1:
        return this.easyStrategy(player, lastPlay, gameState);
      case 3:
        return this.hardStrategy(player, lastPlay, gameState);
      case 2:
      default:
        return this.mediumStrategy(player, lastPlay, gameState);
    }
  }

  /**
   * 简单策略 - 随机出能压的牌,优先小牌
   */
  easyStrategy(player, lastPlay, gameState) {
    const validPlays = this.rules.findValidPlays(player.hand, lastPlay);

    if (validPlays.length === 0) {
      return null; // 要不起
    }

    // 随机选择一个
    const index = Math.floor(Math.random() * validPlays.length);
    return validPlays[index];
  }

  /**
   * 中等策略 - 合理出牌,考虑队友
   */
  mediumStrategy(player, lastPlay, gameState) {
    const validPlays = this.rules.findValidPlays(player.hand, lastPlay);

    if (validPlays.length === 0) {
      return null;
    }

    // 分析局势
    const isTeammateLeading = this.isTeammateLeading(player, gameState);
    const isLastPlayer = this.isLastPlayerInRound(player, gameState);
    const handSize = player.hand.length;

    // 给每种方案打分
    const scoredPlays = validPlays.map(play => {
      const type = this.rules.identifyType(play);
      let score = 0;

      // 基础分: 牌越小越好
      score -= type.weight * 2;
      score -= this.rules.getTypeWeight(type.type) * 5;

      // 如果是队友领先且不是最后一家,尽量不出
      if (isTeammateLeading && !isLastPlayer) {
        score -= 50;
      }

      // 如果是最后一家,必须压
      if (isLastPlayer && lastPlay) {
        score += 30;
      }

      // 手牌少时尽量出完
      if (handSize <= 3) {
        score += 40;
      }

      // 优先出非炸弹
      if (this.rules.isBomb(play)) {
        score -= 20;
      }

      // 优先出顺子等组合牌
      if (type.type === CARD_TYPES.STRAIGHT ||
          type.type === CARD_TYPES.STRAIGHT_PAIR ||
          type.type === CARD_TYPES.STRAIGHT_TRIPLE) {
        score += 10;
      }

      return { play, score };
    });

    // 按分数排序
    scoredPlays.sort((a, b) => b.score - a.score);

    // 如果队友领先且不是必须,有概率选择不要
    if (isTeammateLeading && !isLastPlayer && !lastPlay) {
      if (Math.random() < 0.3) {
        // 找最小的牌出
        return scoredPlays[scoredPlays.length - 1]?.play || validPlays[0];
      }
    }

    return scoredPlays[0].play;
  }

  /**
   * 困难策略 - 更精细的牌权管理和配合
   */
  hardStrategy(player, lastPlay, gameState) {
    const validPlays = this.rules.findValidPlays(player.hand, lastPlay);

    if (validPlays.length === 0) {
      return null;
    }

    const isTeammateLeading = this.isTeammateLeading(player, gameState);
    const isLastPlayer = this.isLastPlayerInRound(player, gameState);
    const handSize = player.hand.length;
    const teammateFinished = this.hasTeammateFinished(player, gameState);

    // 如果队友已经出完,尽量保住名次
    if (teammateFinished) {
      // 尽量出完,不要保守
      const scoredPlays = validPlays.map(play => {
        const type = this.rules.identifyType(play);
        let score = 0;

        // 优先能快速出完的牌型
        score -= this.rules.getTypeWeight(type.type) * 3;
        score -= type.weight;

        // 手牌越少越激进
        if (handSize <= 5) {
          score += 50;
        }

        return { play, score };
      });

      scoredPlays.sort((a, b) => b.score - a.score);
      return scoredPlays[0].play;
    }

    // 正常策略 (比中等更精细)
    const scoredPlays = validPlays.map(play => {
      const type = this.rules.identifyType(play);
      let score = 0;

      // 牌权价值评估
      const playWeight = this.rules.getTypeWeight(type.type);

      // 基础: 越小越好
      score -= type.weight * 3;
      score -= playWeight * 4;

      // 队友领先时
      if (isTeammateLeading) {
        if (!isLastPlayer) {
          // 不是最后一家,尽量让队友过
          score -= 80;
        }
      }

      // 最后一家必须压
      if (isLastPlayer && lastPlay) {
        score += 50;
      }

      // 手牌管理
      if (handSize <= 2) {
        score += 60;
      } else if (handSize <= 5) {
        score += 30;
      }

      // 炸弹保留策略 (除非必须)
      if (this.rules.isBomb(play)) {
        const bombs = this.rules.findAllBombs(player.hand);
        if (bombs.length > 1) {
          score -= 10; // 有多个炸弹可以出一个
        } else {
          score -= 40; // 唯一炸弹,尽量保留
        }
      }

      // 组合牌优先出
      if (type.type === CARD_TYPES.STRAIGHT) {
        score += 15;
      } else if (type.type === CARD_TYPES.STRAIGHT_PAIR) {
        score += 20;
      } else if (type.type === CARD_TYPES.STRAIGHT_TRIPLE) {
        score += 25;
      }

      // 三带二比三带一好 (消耗对子)
      if (type.type === CARD_TYPES.TRIPLE_WITH_PAIR) {
        score += 5;
      }

      return { play, score };
    });

    scoredPlays.sort((a, b) => b.score - a.score);

    // 队友领先且有选择时,30%概率不要
    if (isTeammateLeading && !isLastPlayer && lastPlay && scoredPlays.length > 1) {
      if (Math.random() < 0.3) {
        return null;
      }
    }

    return scoredPlays[0].play;
  }

  /**
   * 进贡决策 - 选择最大的牌进贡
   */
  decideTribute(player, levelCard) {
    if (player.hand.length === 0) return null;

    // 按点数排序,选最大的非级牌
    const sorted = [...player.hand].sort((a, b) => b.getValue(levelCard) - a.getValue(levelCard));

    // 优先选大王、小王、A、K等大牌
    // 但避免选红桃级牌(最大的牌)
    for (const card of sorted) {
      if (card.suit === 'heart' && card.rank === levelCard) {
        continue; // 跳过红桃级牌
      }
      return card;
    }

    // 如果只有红桃级牌,那就选它
    return sorted[0];
  }

  /**
   * 还贡决策 - 选择最小的牌还贡
   */
  decideReturnTribute(player, levelCard) {
    if (player.hand.length === 0) return null;

    // 按点数排序,选最小的
    const sorted = [...player.hand].sort((a, b) => a.getValue(levelCard) - b.getValue(levelCard));

    // 优先选3、4等小牌,单张优先
    return sorted[0];
  }

  /**
   * 判断队友是否领先当前轮
   */
  isTeammateLeading(player, gameState) {
    if (!gameState || !gameState.lastPlay) return false;

    const lastPlayer = gameState.lastPlayer;
    if (lastPlayer === undefined || lastPlayer === null) return false;

    // 判断上家出牌的人是否是队友
    const teammatePos = (player.position + 2) % 4;
    return lastPlayer === teammatePos;
  }

  /**
   * 判断是否为当前轮最后一家
   */
  isLastPlayerInRound(player, gameState) {
    if (!gameState) return false;
    // 简化判断:如果已经有两家不要了,当前是最后一家
    return gameState.passCount >= 2;
  }

  /**
   * 判断队友是否已出完
   */
  hasTeammateFinished(player, gameState) {
    if (!gameState || !gameState.players) return false;

    const teammatePos = (player.position + 2) % 4;
    const teammate = gameState.players[teammatePos];
    return teammate && teammate.finished;
  }

  /**
   * 分析手牌结构
   */
  analyzeHand(player, levelCard) {
    const hand = player.hand;
    const groups = this.rules.groupByRank(hand);

    const analysis = {
      totalCards: hand.length,
      singles: [],
      pairs: [],
      triples: [],
      bombs: [],
      jokers: [],
    };

    for (const [rank, cards] of Object.entries(groups)) {
      const count = cards.length;
      if (count === 1) {
        analysis.singles.push({ rank, cards });
      } else if (count === 2) {
        analysis.pairs.push({ rank, cards });
      } else if (count === 3) {
        analysis.triples.push({ rank, cards });
      } else if (count >= 4) {
        analysis.bombs.push({ rank, cards, count });
      }
    }

    // 统计王
    analysis.jokers = hand.filter(c => c.isJoker());

    return analysis;
  }
}
