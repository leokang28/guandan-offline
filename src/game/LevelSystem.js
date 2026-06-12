import { RANKS, GAME_CONFIG } from '../utils/Constants.js';

/**
 * 级牌系统
 * 管理两队的当前级牌和升级逻辑
 */
export class LevelSystem {
  constructor() {
    // 两队初始级牌都是2
    this.teamLevels = {
      'A': RANKS.TWO,
      'B': RANKS.TWO,
    };
    // 当前打哪个队的级牌 (由上一局赢家决定)
    this.currentLevelTeam = 'A';
  }

  /**
   * 获取指定队伍的当前级牌
   * @param {string} team - 队伍 A 或 B
   */
  getTeamLevel(team) {
    return this.teamLevels[team];
  }

  /**
   * 获取当前正在打的级牌
   */
  getCurrentLevel() {
    return this.teamLevels[this.currentLevelTeam];
  }

  /**
   * 获取当前打级牌的队伍
   */
  getCurrentLevelTeam() {
    return this.currentLevelTeam;
  }

  /**
   * 设置当前打级牌的队伍
   */
  setCurrentLevelTeam(team) {
    this.currentLevelTeam = team;
  }

  /**
   * 队伍升级
   * @param {string} team - 队伍
   * @param {number} levels - 升几级
   * @returns {boolean} 是否达到最高级
   */
  levelUp(team, levels = 1) {
    const currentLevel = this.teamLevels[team];
    const newLevel = currentLevel + levels;

    if (newLevel >= GAME_CONFIG.MAX_LEVEL) {
      this.teamLevels[team] = GAME_CONFIG.MAX_LEVEL;
      return true; // 达到最高级
    }

    this.teamLevels[team] = newLevel;
    return false;
  }

  /**
   * 根据胜负情况升级
   * @param {string} winnerTeam - 获胜队伍
   * @param {string} loserTeam - 失败队伍
   * @param {number} winnerRank1 - 获胜方第一名玩家位置
   * @param {number} winnerRank2 - 获胜方第二名玩家位置
   * @param {number} loserRank1 - 失败方第一名玩家位置
   * @param {number} loserRank2 - 失败方第二名玩家位置
   * @returns {Object} 升级结果
   */
  processLevelUp(winnerTeam, loserTeam, winnerRank1, winnerRank2, loserRank1, loserRank2) {
    // 确定名次顺序
    const finishOrder = [winnerRank1, winnerRank2, loserRank1, loserRank2];

    let levelsUp = 0;
    let isGameOver = false;

    // 判断是哪种类型的胜利
    if (finishOrder[0] === winnerRank1 && finishOrder[1] === winnerRank2) {
      // 一二名都是获胜方 - 双下 (升3级)
      levelsUp = 3;
    } else if (
      (finishOrder[0] === winnerRank1 && finishOrder[1] === loserRank1) ||
      (finishOrder[0] === winnerRank2 && finishOrder[1] === loserRank1) ||
      (finishOrder[0] === winnerRank1 && finishOrder[1] === loserRank2) ||
      (finishOrder[0] === winnerRank2 && finishOrder[1] === loserRank2)
    ) {
      // 一三名 - 升2级
      levelsUp = 2;
    } else {
      // 一四名 - 升1级
      levelsUp = 1;
    }

    // 执行升级
    const reachedMax = this.levelUp(winnerTeam, levelsUp);

    if (reachedMax) {
      isGameOver = true;
    }

    // 下一局由获胜方打级牌
    this.setCurrentLevelTeam(winnerTeam);

    return {
      winnerTeam,
      levelsUp,
      newLevel: this.getTeamLevel(winnerTeam),
      isGameOver,
      finishOrder,
    };
  }

  /**
   * 重置级牌系统
   */
  reset() {
    this.teamLevels = {
      'A': RANKS.TWO,
      'B': RANKS.TWO,
    };
    this.currentLevelTeam = 'A';
  }

  /**
   * 获取级牌显示
   */
  static getLevelDisplay(level) {
    const displayMap = {
      [RANKS.TWO]: '2',
      [RANKS.THREE]: '3',
      [RANKS.FOUR]: '4',
      [RANKS.FIVE]: '5',
      [RANKS.SIX]: '6',
      [RANKS.SEVEN]: '7',
      [RANKS.EIGHT]: '8',
      [RANKS.NINE]: '9',
      [RANKS.TEN]: '10',
      [RANKS.JACK]: 'J',
      [RANKS.QUEEN]: 'Q',
      [RANKS.KING]: 'K',
      [RANKS.ACE]: 'A',
    };
    return displayMap[level] || String(level);
  }
}
