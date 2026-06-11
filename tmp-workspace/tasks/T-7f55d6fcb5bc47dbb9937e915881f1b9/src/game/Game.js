import { Table } from './Table.js';
import { eventBus } from '../utils/EventBus.js';
import { GAME_STATES, EVENTS, PLAYER_POSITIONS } from '../utils/Constants.js';

/**
 * 游戏主控制器
 * 管理游戏生命周期和状态机
 */
export class Game {
  constructor() {
    this.table = new Table();
    this.state = GAME_STATES.IDLE;
    this.roundCount = 0;
    this.gameHistory = [];

    this.setupEventListeners();
  }

  /**
   * 设置事件监听
   */
  setupEventListeners() {
    // 监听牌局结束
    eventBus.on(EVENTS.ROUND_END, (data) => {
      this.onRoundEnd(data);
    });

    // 监听游戏结束
    eventBus.on(EVENTS.GAME_OVER, (data) => {
      this.onGameOver(data);
    });

    // 监听出牌
    eventBus.on(EVENTS.CARD_PLAYED, (data) => {
      this.onCardPlayed(data);
    });
  }

  /**
   * 开始游戏
   */
  start() {
    this.state = GAME_STATES.DEALING;
    this.roundCount = 0;
    this.gameHistory = [];
    this.table.startGame();
  }

  /**
   * 下一局
   */
  nextRound() {
    this.state = GAME_STATES.DEALING;
    this.table.startGame();
  }

  /**
   * 重置游戏
   */
  reset() {
    this.state = GAME_STATES.IDLE;
    this.roundCount = 0;
    this.gameHistory = [];
    this.table.levelSystem.reset();
    this.table.reset();
  }

  /**
   * 玩家选择牌
   */
  playerSelectCards(cardIds) {
    const player = this.table.players[PLAYER_POSITIONS.BOTTOM];
    for (const card of player.hand) {
      card.selected = cardIds.includes(card.id);
    }
  }

  /**
   * 玩家出牌
   */
  playerPlay(cardIds) {
    if (this.state !== GAME_STATES.PLAYING && this.table.currentState !== GAME_STATES.PLAYING) {
      return { success: false, message: '不在出牌阶段' };
    }

    const player = this.table.players[PLAYER_POSITIONS.BOTTOM];
    const cards = player.hand.filter(c => cardIds.includes(c.id));

    if (cards.length === 0) {
      return { success: false, message: '请选择要出的牌' };
    }

    const result = this.table.playerPlay(PLAYER_POSITIONS.BOTTOM, cards);
    return result;
  }

  /**
   * 玩家不要
   */
  playerPass() {
    if (this.table.currentState !== GAME_STATES.PLAYING) {
      return { success: false, message: '不在出牌阶段' };
    }

    // 首家不能不要 (lastPlay为null且passCount为0表示是首家)
    if (this.table.lastPlay === null && this.table.passCount === 0) {
      return { success: false, message: '首家必须出牌' };
    }

    const result = this.table.playerPlay(PLAYER_POSITIONS.BOTTOM, []);
    return result;
  }

  /**
   * 玩家进贡
   */
  playerTribute(cardId) {
    if (this.table.currentState !== GAME_STATES.TRIBUTE) {
      return { success: false, message: '不在进贡阶段' };
    }

    const player = this.table.players[PLAYER_POSITIONS.BOTTOM];
    const card = player.hand.find(c => c.id === cardId);

    if (!card) {
      return { success: false, message: '手牌中没有这张牌' };
    }

    return this.table.playerTribute(PLAYER_POSITIONS.BOTTOM, card);
  }

  /**
   * 玩家还贡
   */
  playerReturnTribute(cardId) {
    if (this.table.currentState !== GAME_STATES.RETURN_TRIBUTE) {
      return { success: false, message: '不在还贡阶段' };
    }

    const player = this.table.players[PLAYER_POSITIONS.BOTTOM];
    const card = player.hand.find(c => c.id === cardId);

    if (!card) {
      return { success: false, message: '手牌中没有这张牌' };
    }

    return this.table.playerReturnTribute(PLAYER_POSITIONS.BOTTOM, card);
  }

  /**
   * 处理AI进贡还贡
   */
  processAITribute() {
    if (this.table.currentState === GAME_STATES.TRIBUTE) {
      // 处理AI进贡
      for (const pos of this.table.pendingTributes) {
        if (!this.table.players[pos].isHuman) {
          this.table.aiAutoTribute(pos);
        }
      }
    } else if (this.table.currentState === GAME_STATES.RETURN_TRIBUTE) {
      // 处理AI还贡
      for (const pos of this.table.pendingReturns) {
        if (!this.table.players[pos].isHuman) {
          this.table.aiAutoReturnTribute(pos);
        }
      }
    }
  }

  /**
   * 获取提示
   */
  getHint() {
    const player = this.table.players[PLAYER_POSITIONS.BOTTOM];
    const validPlays = this.table.rules.findValidPlays(player.hand, this.table.lastPlay);

    if (validPlays.length === 0) {
      return null;
    }

    // 返回最小的一组
    validPlays.sort((a, b) => {
      const typeA = this.table.rules.identifyType(a);
      const typeB = this.table.rules.identifyType(b);
      const weightA = this.table.rules.getTypeWeight(typeA.type);
      const weightB = this.table.rules.getTypeWeight(typeB.type);
      if (weightA !== weightB) return weightA - weightB;
      return typeA.weight - typeB.weight;
    });

    return validPlays[0].map(c => c.id);
  }

  /**
   * 出牌回调
   */
  onCardPlayed(data) {
    // 可以在这里添加音效、动画触发等
  }

  /**
   * 回合结束回调
   */
  onRoundEnd(data) {
    this.roundCount++;
    this.gameHistory.push({
      round: this.roundCount,
      ...data,
    });

    this.state = GAME_STATES.ROUND_END;
  }

  /**
   * 游戏结束回调
   */
  onGameOver(data) {
    this.state = GAME_STATES.GAME_OVER;
  }

  /**
   * 获取当前状态
   */
  getState() {
    return {
      gameState: this.state,
      tableState: this.table.getGameState(),
      roundCount: this.roundCount,
    };
  }
}
