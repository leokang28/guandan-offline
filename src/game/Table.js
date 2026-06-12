import { Player } from './Player.js';
import { Deck } from './Deck.js';
import { Rules } from './Rules.js';
import { LevelSystem } from './LevelSystem.js';
import { AI } from './AI.js';
import { eventBus } from '../utils/EventBus.js';
import { GAME_STATES, EVENTS, PLAYER_POSITIONS, TEAMS, TRIBUTE_STATES } from '../utils/Constants.js';

/**
 * 牌桌类
 * 管理一局游戏的完整流程
 */
export class Table {
  constructor() {
    this.players = [];          // 4个玩家
    this.deck = new Deck();     // 牌组
    this.rules = null;          // 规则引擎
    this.levelSystem = new LevelSystem(); // 级牌系统
    this.ai = new AI(2);        // AI引擎

    this.currentState = GAME_STATES.IDLE;  // 当前状态
    this.currentPlayer = 0;     // 当前出牌玩家
    this.lastPlay = null;       // 上家出的牌型
    this.lastPlayer = null;     // 上家出牌玩家
    this.playHistory = [];      // 出牌历史
    this.passCount = 0;         // 连续不要次数
    this.roundWinner = null;    // 本轮赢家
    this.finishOrder = [];      // 出完牌的顺序

    // 上局结果记录 (用于进贡判定)
    this.lastRoundWinner = null;    // 上局获胜队伍
    this.lastRoundRanks = [];       // 上局名次 [pos1, pos2, pos3, pos4]
    this.isFirstRound = true;       // 是否是第一局

    // 进贡相关
    this.tributeState = TRIBUTE_STATES.NONE;
    this.tributeMap = new Map();      // 进贡映射 (进贡者 -> 还贡者)
    this.tributeCards = new Map();    // 进贡的牌
    this.returnCards = new Map();     // 还贡的牌
    this.pendingTributes = [];        // 待进贡的玩家
    this.pendingReturns = [];         // 待还贡的玩家

    this.initPlayers();
  }

  /**
   * 初始化玩家
   */
  initPlayers() {
    this.players = [
      new Player(PLAYER_POSITIONS.BOTTOM, true, '玩家'),   // 人类玩家
      new Player(PLAYER_POSITIONS.RIGHT, false, '右家AI'),
      new Player(PLAYER_POSITIONS.TOP, false, '对家AI'),
      new Player(PLAYER_POSITIONS.LEFT, false, '左家AI'),
    ];
  }

  /**
   * 开始新游戏
   */
  startGame() {
    this.reset();
    this.dealCards();

    // 判断是否需要进贡
    if (this.needTribute()) {
      this.startTributePhase();
    } else {
      this.startPlayPhase();
    }
  }

  /**
   * 重置牌桌
   */
  reset() {
    this.deck.reset();
    this.rules = new Rules(this.levelSystem.getCurrentLevel());
    this.ai.setRules(this.rules);
    this.currentState = GAME_STATES.IDLE;
    this.currentPlayer = 0;
    this.lastPlay = null;
    this.lastPlayer = null;
    this.playHistory = [];
    this.passCount = 0;
    this.roundWinner = null;
    this.finishOrder = [];

    // 注意: lastRoundWinner, lastRoundRanks, isFirstRound 不在reset中重置
    // 这些跨局状态由endRound设置,nextRound时保持

    // 进贡重置
    this.tributeState = TRIBUTE_STATES.NONE;
    this.tributeMap.clear();
    this.tributeCards.clear();
    this.returnCards.clear();
    this.pendingTributes = [];
    this.pendingReturns = [];

    // 重置玩家
    for (const player of this.players) {
      player.reset();
    }
  }

  /**
   * 发牌
   */
  dealCards() {
    const hands = this.deck.deal();

    for (let i = 0; i < 4; i++) {
      this.players[i].setHand(hands[i]);
      this.players[i].sortHand(this.levelSystem.getCurrentLevel());
    }

    this.currentState = GAME_STATES.DEALING;
    eventBus.emit(EVENTS.CARDS_DEALT, {
      players: this.players.map(p => ({
        position: p.position,
        cardCount: p.getCardCount(),
        isHuman: p.isHuman,
      })),
    });
  }

  /**
   * 判断是否需要进贡
   */
  needTribute() {
    // 第一局不需要进贡
    if (this.isFirstRound) {
      return false;
    }
    return true;
  }

  /**
   * 开始进贡阶段
   */
  startTributePhase() {
    this.currentState = GAME_STATES.TRIBUTE;
    this.tributeState = TRIBUTE_STATES.NEED_TRIBUTE;

    // 根据上局名次确定进贡关系
    // 规则: 下游给上游进贡，如果一方两人分别是上游和下游，则双下进贡
    const ranks = this.lastRoundRanks;

    // 确定上游(第1名)和下游(第4名)
    const upstreamPos = ranks[0];   // 第1名
    const downstreamPos = ranks[3]; // 第4名

    const upstreamTeam = this.players[upstreamPos].team;
    const downstreamTeam = this.players[downstreamPos].team;

    if (upstreamTeam === downstreamTeam) {
      // 双下情况: 输家两人各进贡一张给赢家两人
      const winnerTeam = upstreamTeam;
      const loserTeam = winnerTeam === TEAMS.A ? TEAMS.B : TEAMS.A;

      this.pendingTributes = this.players
        .filter(p => p.team === loserTeam)
        .map(p => p.position);
      this.pendingReturns = this.players
        .filter(p => p.team === winnerTeam)
        .map(p => p.position);
    } else {
      // 单下情况: 只有下游给上游进贡
      this.pendingTributes = [downstreamPos];
      this.pendingReturns = [upstreamPos];
    }

    // 抗贡检查: 如果进贡方玩家手中有两个大王，可以抗贡
    const canResistTribute = (player) => {
      const bigJokers = player.hand.filter(c => c.isBigJoker());
      return bigJokers.length >= 2;
    };

    // 过滤出可以抗贡的玩家
    const resistPlayers = this.pendingTributes.filter(pos => {
      return canResistTribute(this.players[pos]);
    });

    // 从进贡列表中移除抗贡玩家
    if (resistPlayers.length > 0) {
      this.pendingTributes = this.pendingTributes.filter(p => !resistPlayers.includes(p));
      // 移除对应的还贡者
      this.pendingReturns = this.pendingReturns.slice(0, this.pendingTributes.length);

      // 发送抗贡事件
      eventBus.emit(EVENTS.TRIBUTE_RESISTED, { resistPlayers });

      // 如果全部抗贡，跳过进贡阶段
      if (this.pendingTributes.length === 0) {
        this.tributeState = TRIBUTE_STATES.TRIBUTE_DONE;
        this.startReturnTributePhase();
        return;
      }
    }

    // 建立映射
    this.tributeMap.clear();
    for (let i = 0; i < this.pendingTributes.length; i++) {
      this.tributeMap.set(this.pendingTributes[i], this.pendingReturns[i]);
    }

    eventBus.emit(EVENTS.TRIBUTE_REQUIRED, {
      tributePlayers: this.pendingTributes,
      returnPlayers: this.pendingReturns,
    });
  }

  /**
   * 玩家进贡
   */
  playerTribute(playerPosition, card) {
    if (!this.pendingTributes.includes(playerPosition)) {
      return { success: false, message: '该玩家不需要进贡' };
    }

    const player = this.players[playerPosition];

    // 验证牌是否在手牌中
    const handCard = player.hand.find(c => c.id === card.id);
    if (!handCard) {
      return { success: false, message: '手牌中没有这张牌' };
    }

    // 移除手牌
    player.removeCards([handCard]);
    this.tributeCards.set(playerPosition, handCard);

    // 从待进贡列表移除
    this.pendingTributes = this.pendingTributes.filter(p => p !== playerPosition);

    // 检查是否所有进贡完成
    if (this.pendingTributes.length === 0) {
      this.tributeState = TRIBUTE_STATES.TRIBUTE_DONE;
      this.startReturnTributePhase();
    }

    return { success: true };
  }

  /**
   * 开始还贡阶段
   */
  startReturnTributePhase() {
    this.currentState = GAME_STATES.RETURN_TRIBUTE;
    this.tributeState = TRIBUTE_STATES.NEED_RETURN;

    eventBus.emit(EVENTS.RETURN_TRIBUTE_REQUIRED, {
      returnPlayers: this.pendingReturns,
      tributeMap: Array.from(this.tributeMap.entries()),
    });
  }

  /**
   * 玩家还贡
   */
  playerReturnTribute(playerPosition, card) {
    if (!this.pendingReturns.includes(playerPosition)) {
      return { success: false, message: '该玩家不需要还贡' };
    }

    const player = this.players[playerPosition];

    // 验证牌是否在手牌中
    const handCard = player.hand.find(c => c.id === card.id);
    if (!handCard) {
      return { success: false, message: '手牌中没有这张牌' };
    }

    // 移除手牌
    player.removeCards([handCard]);
    this.returnCards.set(playerPosition, handCard);

    // 从待还贡列表移除
    this.pendingReturns = this.pendingReturns.filter(p => p !== playerPosition);

    // 检查是否所有还贡完成
    if (this.pendingReturns.length === 0) {
      this.tributeState = TRIBUTE_STATES.RETURN_DONE;
      this.executeTributeExchange();
      this.startPlayPhase();
    }

    return { success: true };
  }

  /**
   * 执行进贡还贡交换
   */
  executeTributeExchange() {
    // 进贡者给还贡者
    for (const [tributePos, returnPos] of this.tributeMap.entries()) {
      const tributeCard = this.tributeCards.get(tributePos);
      const returnCard = this.returnCards.get(returnPos);

      if (tributeCard && returnCard) {
        // 还贡者收到进贡牌
        this.players[returnPos].addCards(tributeCard.clone());
        // 进贡者收到还贡牌
        this.players[tributePos].addCards(returnCard.clone());
      }
    }

    // 重新排序手牌
    for (const player of this.players) {
      player.sortHand(this.levelSystem.getCurrentLevel());
    }

    // 触发手牌更新事件，确保UI重新渲染
    eventBus.emit(EVENTS.CARDS_DEALT, {
      players: this.players.map(p => ({
        position: p.position,
        cardCount: p.getCardCount(),
        isHuman: p.isHuman,
      })),
    });
  }

  /**
   * AI自动进贡
   */
  aiAutoTribute(playerPosition) {
    const player = this.players[playerPosition];
    const card = this.ai.decideTribute(player, this.levelSystem.getCurrentLevel());

    if (card) {
      return this.playerTribute(playerPosition, card);
    }

    // 如果没有合适的牌,选最大的
    const largest = player.findLargestCard(this.levelSystem.getCurrentLevel());
    if (largest) {
      return this.playerTribute(playerPosition, largest);
    }

    return { success: false, message: 'AI无法选择进贡牌' };
  }

  /**
   * AI自动还贡
   */
  aiAutoReturnTribute(playerPosition) {
    const player = this.players[playerPosition];
    const card = this.ai.decideReturnTribute(player, this.levelSystem.getCurrentLevel());

    if (card) {
      return this.playerReturnTribute(playerPosition, card);
    }

    // 如果没有合适的牌,选最小的
    const smallest = player.findSmallestCard(this.levelSystem.getCurrentLevel());
    if (smallest) {
      return this.playerReturnTribute(playerPosition, smallest);
    }

    return { success: false, message: 'AI无法选择还贡牌' };
  }

  /**
   * 开始出牌阶段
   */
  startPlayPhase() {
    this.currentState = GAME_STATES.PLAYING;

    // 确定首家
    if (this.isFirstRound) {
      // 第一局: 从位置0（人类玩家）开始
      this.currentPlayer = 0;
    } else if (this.lastRoundWinner) {
      // 有进贡时: 还贡后的接收方（上游）先出
      // 无进贡时: 上局赢家先出
      if (this.tributeState === TRIBUTE_STATES.RETURN_DONE) {
        // 进贡后: 下游（进贡者）先出
        this.currentPlayer = this.pendingTributes[0] || 0;
      } else {
        // 无进贡: 上局上游先出
        this.currentPlayer = this.lastRoundRanks[0] || 0;
      }
    } else {
      this.currentPlayer = 0;
    }

    this.lastPlay = null;
    this.lastPlayer = null;
    this.passCount = 0;

    eventBus.emit(EVENTS.TURN_CHANGED, {
      currentPlayer: this.currentPlayer,
      isHuman: this.players[this.currentPlayer].isHuman,
    });

    // 如果是AI,自动出牌
    if (!this.players[this.currentPlayer].isHuman) {
      setTimeout(() => this.aiPlay(), 1000);
    }
  }

  /**
   * 玩家出牌
   */
  playerPlay(playerPosition, cards) {
    if (this.currentState !== GAME_STATES.PLAYING) {
      return { success: false, message: '不在出牌阶段' };
    }

    if (this.currentPlayer !== playerPosition) {
      return { success: false, message: '不是该玩家的回合' };
    }

    const player = this.players[playerPosition];

    // 验证牌是否在手牌中
    for (const card of cards) {
      const found = player.hand.find(c => c.id === card.id);
      if (!found) {
        return { success: false, message: '手牌中没有这张牌' };
      }
    }

    // 验证牌型
    const validation = this.rules.validatePlay(cards, this.lastPlay);
    if (!validation.valid) {
      return { success: false, message: validation.message };
    }

    // 移除手牌
    player.removeCards(cards);

    // 记录出牌
    const playRecord = {
      player: playerPosition,
      cards: cards.map(c => c.clone()),
      type: validation.type,
      timestamp: Date.now(),
    };
    this.playHistory.push(playRecord);

    // 更新状态
    if (cards.length > 0) {
      this.lastPlay = validation.type;
      this.lastPlayer = playerPosition;
      this.passCount = 0;
    } else {
      this.passCount++;
    }

    eventBus.emit(EVENTS.CARD_PLAYED, playRecord);

    // 检查玩家是否出完
    if (!player.hasCards()) {
      player.setFinished(this.finishOrder.length + 1);
      this.finishOrder.push(playerPosition);

      // 检查游戏是否结束
      if (this.checkRoundEnd()) {
        return { success: true, roundEnd: true };
      }
    }

    // 检查本轮是否结束 (三家都不要)
    if (this.passCount >= 3) {
      this.roundWinner = this.lastPlayer;
      this.passCount = 0;
      this.lastPlay = null;
      // 赢家继续出牌
      this.currentPlayer = this.lastPlayer;
    } else {
      // 下一家
      this.currentPlayer = (this.currentPlayer + 1) % 4;
      // 跳过已出完的玩家
      while (this.players[this.currentPlayer].finished) {
        this.currentPlayer = (this.currentPlayer + 1) % 4;
      }
    }

    eventBus.emit(EVENTS.TURN_CHANGED, {
      currentPlayer: this.currentPlayer,
      isHuman: this.players[this.currentPlayer].isHuman,
      lastPlay: this.lastPlay,
    });

    // AI自动出牌
    if (!this.players[this.currentPlayer].isHuman) {
      setTimeout(() => this.aiPlay(), 1200);
    }

    return { success: true };
  }

  /**
   * AI出牌
   */
  aiPlay() {
    if (this.currentState !== GAME_STATES.PLAYING) return;

    const player = this.players[this.currentPlayer];
    if (player.finished) {
      // 跳过已出完的AI
      this.currentPlayer = (this.currentPlayer + 1) % 4;
      while (this.players[this.currentPlayer].finished) {
        this.currentPlayer = (this.currentPlayer + 1) % 4;
      }

      eventBus.emit(EVENTS.TURN_CHANGED, {
        currentPlayer: this.currentPlayer,
        isHuman: this.players[this.currentPlayer].isHuman,
      });

      if (!this.players[this.currentPlayer].isHuman) {
        setTimeout(() => this.aiPlay(), 800);
      }
      return;
    }

    const gameState = {
      lastPlay: this.lastPlay,
      lastPlayer: this.lastPlayer,
      passCount: this.passCount,
      players: this.players,
    };

    const cards = this.ai.decidePlay(player, this.lastPlay, gameState);

    if (cards && cards.length > 0) {
      this.playerPlay(this.currentPlayer, cards);
    } else {
      // AI选择不要
      this.playerPlay(this.currentPlayer, []);
    }
  }

  /**
   * 检查回合是否结束
   */
  checkRoundEnd() {
    // 当有两个同队玩家出完时,回合结束
    const finishedTeams = {};
    for (const pos of this.finishOrder) {
      const team = this.players[pos].team;
      if (!finishedTeams[team]) finishedTeams[team] = [];
      finishedTeams[team].push(pos);
    }

    for (const teamPositions of Object.values(finishedTeams)) {
      if (teamPositions.length >= 2) {
        this.endRound(teamPositions);
        return true;
      }
    }

    // 或者3个玩家出完
    if (this.finishOrder.length >= 3) {
      this.endRound([]);
      return true;
    }

    return false;
  }

  /**
   * 结束回合
   */
  endRound(winningTeamPositions) {
    this.currentState = GAME_STATES.ROUND_END;

    // 确定所有名次
    for (let i = 0; i < 4; i++) {
      if (!this.players[i].finished) {
        this.players[i].setFinished(this.finishOrder.length + 1);
        this.finishOrder.push(i);
      }
    }

    // 确定胜负
    const winnerTeam = winningTeamPositions.length > 0
      ? this.players[winningTeamPositions[0]].team
      : this.players[this.finishOrder[0]].team;

    const loserTeam = winnerTeam === TEAMS.A ? TEAMS.B : TEAMS.A;

    // 找到各队的名次
    const teamAPlayers = this.players.filter(p => p.team === TEAMS.A);
    const teamBPlayers = this.players.filter(p => p.team === TEAMS.B);

    const winnerRank1 = this.finishOrder.find(pos => this.players[pos].team === winnerTeam);
    const winnerRank2 = this.finishOrder.findLast(pos => this.players[pos].team === winnerTeam);
    const loserRank1 = this.finishOrder.find(pos => this.players[pos].team === loserTeam);
    const loserRank2 = this.finishOrder.findLast(pos => this.players[pos].team === loserTeam);

    // 升级
    const levelResult = this.levelSystem.processLevelUp(
      winnerTeam,
      loserTeam,
      winnerRank1,
      winnerRank2,
      loserRank1,
      loserRank2
    );

    // 保存上局结果用于下局进贡
    this.lastRoundWinner = winnerTeam;
    this.lastRoundRanks = [...this.finishOrder];
    this.isFirstRound = false;

    eventBus.emit(EVENTS.ROUND_END, {
      finishOrder: this.finishOrder,
      winnerTeam,
      levelResult,
    });

    if (levelResult.isGameOver) {
      this.currentState = GAME_STATES.GAME_OVER;
      eventBus.emit(EVENTS.GAME_OVER, {
        winnerTeam,
        finalLevel: levelResult.newLevel,
      });
    }
  }

  /**
   * 获取当前玩家
   */
  getCurrentPlayer() {
    return this.players[this.currentPlayer];
  }

  /**
   * 获取玩家手牌 (用于显示)
   */
  getPlayerHand(position) {
    return this.players[position]?.hand || [];
  }

  /**
   * 获取游戏状态信息
   */
  getGameState() {
    return {
      state: this.currentState,
      currentPlayer: this.currentPlayer,
      lastPlay: this.lastPlay,
      lastPlayer: this.lastPlayer,
      passCount: this.passCount,
      finishOrder: this.finishOrder,
      levelInfo: {
        currentLevel: this.levelSystem.getCurrentLevel(),
        currentTeam: this.levelSystem.getCurrentLevelTeam(),
        teamALevel: this.levelSystem.getTeamLevel(TEAMS.A),
        teamBLevel: this.levelSystem.getTeamLevel(TEAMS.B),
      },
    };
  }
}
