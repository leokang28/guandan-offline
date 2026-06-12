import { Rules } from '../game/Rules.js';

/**
 * 出牌区域渲染
 */
export class PlayArea {
  constructor() {
    this.playedCardsEl = document.getElementById('played-cards');
    this.lastPlayerNameEl = document.getElementById('last-player-name');
    this.lastPlayTypeEl = document.getElementById('last-play-type');
  }

  /**
   * 显示打出的牌
   */
  showPlayedCards(cards, type, playerName) {
    if (!this.playedCardsEl) return;

    this.clear();

    if (!cards || cards.length === 0) {
      return;
    }

    // 更新玩家名称和牌型
    if (this.lastPlayerNameEl) {
      this.lastPlayerNameEl.textContent = playerName ? `${playerName}:` : '';
    }

    if (this.lastPlayTypeEl && type) {
      this.lastPlayTypeEl.textContent = Rules.getTypeName(type.type);
      this.lastPlayTypeEl.style.color = '#f39c12';
    }

    // 渲染牌
    for (const card of cards) {
      const cardEl = card.toHTMLElement();
      cardEl.classList.add('card-play');
      this.playedCardsEl.appendChild(cardEl);
    }
  }

  /**
   * 显示"不要"
   */
  showPass(playerName) {
    if (!this.playedCardsEl) return;

    // 不清理之前的牌,只显示信息
    if (this.lastPlayerNameEl) {
      this.lastPlayerNameEl.textContent = playerName ? `${playerName}:` : '';
    }
    if (this.lastPlayTypeEl) {
      this.lastPlayTypeEl.textContent = '不要';
      this.lastPlayTypeEl.style.color = '#7f8c8d';
    }
  }

  /**
   * 清除出牌区域
   */
  clear() {
    if (this.playedCardsEl) {
      this.playedCardsEl.innerHTML = '';
    }
    if (this.lastPlayerNameEl) {
      this.lastPlayerNameEl.textContent = '';
    }
    if (this.lastPlayTypeEl) {
      this.lastPlayTypeEl.textContent = '';
    }
  }

  /**
   * 新一轮开始,清除区域
   */
  newRound() {
    this.clear();
  }
}
