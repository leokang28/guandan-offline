import { HandCards } from './HandCards.js';
import { PlayArea } from './PlayArea.js';
import { PlayerAvatar } from './PlayerAvatar.js';
import { Animations } from './Animations.js';
import { LevelSystem } from '../game/LevelSystem.js';
import { PLAYER_POSITIONS, GAME_STATES, EVENTS, TEAMS } from '../utils/Constants.js';
import { eventBus } from '../utils/EventBus.js';

/**
 * 游戏渲染器
 * 整合所有UI组件,响应游戏状态变化
 */
export class Renderer {
  constructor(game) {
    this.game = game;
    this.table = game.table;

    this.handCards = new HandCards();
    this.playArea = new PlayArea();
    this.playerAvatar = new PlayerAvatar();

    // DOM元素
    this.currentLevelEl = document.getElementById('current-level');
    this.teamALevelEl = document.getElementById('team-a-level');
    this.teamBLevelEl = document.getElementById('team-b-level');
    this.gameStatusEl = document.getElementById('game-status');
    this.startScreen = document.getElementById('start-screen');
    this.tributeModal = document.getElementById('tribute-modal');
    this.gameoverModal = document.getElementById('gameover-modal');
    this.tributeCardsEl = document.getElementById('tribute-cards');
    this.tributeTitleEl = document.getElementById('tribute-title');
    this.tributeDescEl = document.getElementById('tribute-desc');
    this.gameoverResultEl = document.querySelector('.gameover-result');

    // 按钮
    this.btnPlay = document.getElementById('btn-play');
    this.btnPass = document.getElementById('btn-pass');
    this.btnHint = document.getElementById('btn-hint');
    this.btnStart = document.getElementById('btn-start');
    this.btnNextGame = document.getElementById('btn-next-game');
    this.btnConfirmTribute = document.getElementById('btn-confirm-tribute');

    this.setupEventListeners();
    this.setupUIListeners();
  }

  /**
   * 设置游戏事件监听
   */
  setupEventListeners() {
    eventBus.on(EVENTS.CARDS_DEALT, () => {
      this.onCardsDealt();
    });

    eventBus.on(EVENTS.CARD_PLAYED, (data) => {
      this.onCardPlayed(data);
    });

    eventBus.on(EVENTS.TURN_CHANGED, (data) => {
      this.onTurnChanged(data);
    });

    eventBus.on(EVENTS.TRIBUTE_REQUIRED, (data) => {
      this.onTributeRequired(data);
    });

    eventBus.on(EVENTS.RETURN_TRIBUTE_REQUIRED, (data) => {
      this.onReturnTributeRequired(data);
    });

    eventBus.on(EVENTS.ROUND_END, (data) => {
      this.onRoundEnd(data);
    });

    eventBus.on(EVENTS.GAME_OVER, (data) => {
      this.onGameOver(data);
    });

    eventBus.on(EVENTS.LEVEL_UP, (data) => {
      this.updateLevelInfo();
    });
  }

  /**
   * 设置UI事件监听
   */
  setupUIListeners() {
    // 开始游戏
    this.btnStart?.addEventListener('click', () => {
      this.startScreen?.classList.add('hidden');
      this.game.start();
    });

    // 出牌
    this.btnPlay?.addEventListener('click', () => {
      const selectedIds = this.handCards.getSelectedIds();
      if (selectedIds.length === 0) {
        this.showMessage('请选择要出的牌');
        return;
      }

      const result = this.game.playerPlay(selectedIds);
      if (!result.success) {
        this.showMessage(result.message);
        Animations.errorAnimation(this.handCards.container);
      } else {
        this.handCards.clearSelection();
      }
    });

    // 不要
    this.btnPass?.addEventListener('click', () => {
      const result = this.game.playerPass();
      if (!result.success) {
        this.showMessage(result.message);
      }
    });

    // 提示
    this.btnHint?.addEventListener('click', () => {
      const hint = this.game.getHint();
      if (hint) {
        this.handCards.setSelected(hint);
        this.handCards.highlightCards(hint);
      } else {
        this.showMessage('没有可出的牌,建议不要');
      }
    });

    // 下一局
    this.btnNextGame?.addEventListener('click', () => {
      this.gameoverModal?.classList.add('hidden');
      this.playArea.clear();
      this.playerAvatar.reset();
      this.game.nextRound();
    });

    // 确认进贡/还贡
    this.btnConfirmTribute?.addEventListener('click', () => {
      const selectedIds = this.handCards.getSelectedIds();
      if (selectedIds.length !== 1) {
        this.showMessage('请选择一张牌');
        return;
      }

      const state = this.table.currentState;
      let result;

      if (state === GAME_STATES.TRIBUTE) {
        result = this.game.playerTribute(selectedIds[0]);
      } else if (state === GAME_STATES.RETURN_TRIBUTE) {
        result = this.game.playerReturnTribute(selectedIds[0]);
      }

      if (result && !result.success) {
        this.showMessage(result.message);
      } else {
        this.tributeModal?.classList.add('hidden');
        this.handCards.clearSelection();
      }
    });

    // 手牌选择变化
    this.handCards.onSelectionChange = (ids) => {
      this.updateButtonStates();
    };
  }

  /**
   * 发牌后渲染
   */
  onCardsDealt() {
    // 更新玩家信息
    for (let i = 0; i < 4; i++) {
      const player = this.table.players[i];
      this.playerAvatar.updatePlayerInfo(i, player);
      this.playerAvatar.updateCardCount(i, player.getCardCount());
    }

    // 渲染玩家手牌
    const humanPlayer = this.table.players[PLAYER_POSITIONS.BOTTOM];
    this.handCards.render(humanPlayer.hand);

    // 更新级牌信息
    this.updateLevelInfo();

    this.gameStatusEl.textContent = '发牌完成';
  }

  /**
   * 出牌后渲染
   */
  onCardPlayed(data) {
    const player = this.table.players[data.player];

    if (data.cards.length === 0) {
      // 不要
      this.playArea.showPass(player.name);
      this.playerAvatar.showPass(data.player);
    } else {
      // 出牌
      this.playArea.showPlayedCards(data.cards, data.type, player.name);
      this.playerAvatar.updateCardCount(data.player, player.getCardCount());

      // 如果是人类玩家出牌，从手牌UI中移除已出的牌
      if (player.isHuman) {
        const playedCardIds = data.cards.map(c => c.id);
        this.handCards.removePlayedCards(playedCardIds);
      }
    }

    // 更新按钮状态
    this.updateButtonStates();
  }

  /**
   * 回合变化
   */
  onTurnChanged(data) {
    const isHumanTurn = data.isHuman;
    const currentPlayer = data.currentPlayer;

    // 高亮当前玩家
    this.playerAvatar.setActivePlayer(currentPlayer);

    // 更新游戏状态
    if (isHumanTurn) {
      this.gameStatusEl.textContent = '请出牌';
      this.handCards.setEnabled(true);
    } else {
      const player = this.table.players[currentPlayer];
      this.gameStatusEl.textContent = `${player.name}思考中...`;
      this.handCards.setEnabled(false);
    }

    // 更新按钮状态
    this.updateButtonStates();

    // 清除pass显示
    if (this.table.passCount === 0) {
      this.playerAvatar.hideAllPass();
    }
  }

  /**
   * 进贡阶段
   */
  onTributeRequired(data) {
    const isHumanTribute = data.tributePlayers.includes(PLAYER_POSITIONS.BOTTOM);

    if (isHumanTribute) {
      this.tributeTitleEl.textContent = '进贡';
      this.tributeDescEl.textContent = '请选择一张最大的牌进贡';
      this.showTributeSelection();
    } else {
      // AI自动进贡
      setTimeout(() => {
        this.game.processAITribute();
      }, 800);
    }
  }

  /**
   * 还贡阶段
   */
  onReturnTributeRequired(data) {
    const isHumanReturn = data.returnPlayers.includes(PLAYER_POSITIONS.BOTTOM);

    if (isHumanReturn) {
      this.tributeTitleEl.textContent = '还贡';
      this.tributeDescEl.textContent = '请选择一张牌还贡';
      this.showTributeSelection();
    } else {
      // AI自动还贡
      setTimeout(() => {
        this.game.processAITribute();
      }, 800);
    }
  }

  /**
   * 显示进贡/还贡选择
   */
  showTributeSelection() {
    const humanPlayer = this.table.players[PLAYER_POSITIONS.BOTTOM];
    this.handCards.render(humanPlayer.hand);
    this.tributeModal?.classList.remove('hidden');
  }

  /**
   * 回合结束
   */
  onRoundEnd(data) {
    const { winnerTeam, levelResult, finishOrder } = data;

    // 显示名次
    for (let i = 0; i < finishOrder.length; i++) {
      const pos = finishOrder[i];
      this.playerAvatar.showFinished(pos, i + 1);
    }

    // 更新级牌信息
    this.updateLevelInfo();

    this.gameStatusEl.textContent = `本局结束 - ${winnerTeam === TEAMS.A ? '我方' : '对方'}获胜,升${levelResult.levelsUp}级`;
  }

  /**
   * 游戏结束
   */
  onGameOver(data) {
    const { winnerTeam, finalLevel } = data;

    const winnerText = winnerTeam === TEAMS.A ? '我方' : '对方';
    const levelText = LevelSystem.getLevelDisplay(finalLevel);

    if (this.gameoverResultEl) {
      this.gameoverResultEl.innerHTML = `
        <div class="winner">${winnerText}获胜!</div>
        <p>打到了${levelText}级</p>
      `;
    }

    this.gameoverModal?.classList.remove('hidden');
    this.gameStatusEl.textContent = '游戏结束';
  }

  /**
   * 更新级牌显示
   */
  updateLevelInfo() {
    const levelSystem = this.table.levelSystem;
    const currentLevel = levelSystem.getCurrentLevel();
    const teamALevel = levelSystem.getTeamLevel(TEAMS.A);
    const teamBLevel = levelSystem.getTeamLevel(TEAMS.B);

    if (this.currentLevelEl) {
      this.currentLevelEl.textContent = LevelSystem.getLevelDisplay(currentLevel);
    }
    if (this.teamALevelEl) {
      this.teamALevelEl.textContent = LevelSystem.getLevelDisplay(teamALevel);
    }
    if (this.teamBLevelEl) {
      this.teamBLevelEl.textContent = LevelSystem.getLevelDisplay(teamBLevel);
    }
  }

  /**
   * 更新按钮状态
   */
  updateButtonStates() {
    const isHumanTurn = this.table.currentPlayer === PLAYER_POSITIONS.BOTTOM;
    const isPlaying = this.table.currentState === GAME_STATES.PLAYING;
    const hasSelection = this.handCards.getSelectedIds().length > 0;
    const hasLastPlay = this.table.lastPlay !== null;

    if (this.btnPlay) {
      this.btnPlay.disabled = !isHumanTurn || !isPlaying || !hasSelection;
    }
    if (this.btnPass) {
      this.btnPass.disabled = !isHumanTurn || !isPlaying || !hasLastPlay;
    }
    if (this.btnHint) {
      this.btnHint.disabled = !isHumanTurn || !isPlaying;
    }
  }

  /**
   * 显示消息提示
   */
  showMessage(message) {
    // 创建临时消息元素
    const msgEl = document.createElement('div');
    msgEl.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(0, 0, 0, 0.8);
      color: #fff;
      padding: 12px 24px;
      border-radius: 8px;
      font-size: 16px;
      z-index: 1000;
      pointer-events: none;
    `;
    msgEl.textContent = message;
    document.body.appendChild(msgEl);

    setTimeout(() => {
      msgEl.remove();
    }, 1500);
  }

  /**
   * 渲染完整游戏状态
   */
  render() {
    // 更新所有玩家信息
    for (let i = 0; i < 4; i++) {
      const player = this.table.players[i];
      this.playerAvatar.updatePlayerInfo(i, player);
      this.playerAvatar.updateCardCount(i, player.getCardCount());
    }

    // 渲染玩家手牌
    const humanPlayer = this.table.players[PLAYER_POSITIONS.BOTTOM];
    this.handCards.render(humanPlayer.hand);

    // 更新级牌信息
    this.updateLevelInfo();

    // 更新按钮状态
    this.updateButtonStates();
  }
}
