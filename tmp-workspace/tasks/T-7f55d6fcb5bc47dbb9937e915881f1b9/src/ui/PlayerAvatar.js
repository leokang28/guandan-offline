import { PLAYER_POSITIONS, TEAMS } from '../utils/Constants.js';

/**
 * 玩家头像/状态渲染
 */
export class PlayerAvatar {
  constructor() {
    this.avatars = {
      [PLAYER_POSITIONS.BOTTOM]: document.querySelector('#player-bottom .avatar'),
      [PLAYER_POSITIONS.RIGHT]: document.querySelector('#player-right .avatar'),
      [PLAYER_POSITIONS.TOP]: document.querySelector('#player-top .avatar'),
      [PLAYER_POSITIONS.LEFT]: document.querySelector('#player-left .avatar'),
    };

    this.containers = {
      [PLAYER_POSITIONS.BOTTOM]: document.getElementById('player-bottom'),
      [PLAYER_POSITIONS.RIGHT]: document.getElementById('player-right'),
      [PLAYER_POSITIONS.TOP]: document.getElementById('player-top'),
      [PLAYER_POSITIONS.LEFT]: document.getElementById('player-left'),
    };

    this.cardCounts = {
      [PLAYER_POSITIONS.BOTTOM]: document.querySelector('#player-bottom .count'),
      [PLAYER_POSITIONS.RIGHT]: document.querySelector('#player-right .count'),
      [PLAYER_POSITIONS.TOP]: document.querySelector('#player-top .count'),
      [PLAYER_POSITIONS.LEFT]: document.querySelector('#player-left .count'),
    };
  }

  /**
   * 更新玩家信息
   */
  updatePlayerInfo(position, player) {
    const container = this.containers[position];
    if (!container) return;

    const nameEl = container.querySelector('.avatar-name');
    const roleEl = container.querySelector('.avatar-role');

    if (nameEl) nameEl.textContent = player.name;
    if (roleEl) {
      const isTeammate = player.team === TEAMS.A;
      roleEl.textContent = isTeammate ? '队友' : '对手';
      roleEl.style.background = isTeammate ? 'rgba(231, 76, 60, 0.3)' : 'rgba(52, 152, 219, 0.3)';
    }
  }

  /**
   * 更新手牌数量
   */
  updateCardCount(position, count) {
    const countEl = this.cardCounts[position];
    if (countEl) {
      countEl.textContent = count;
    }
  }

  /**
   * 设置当前活动玩家高亮
   */
  setActivePlayer(position) {
    // 清除所有高亮
    for (const container of Object.values(this.containers)) {
      if (container) container.classList.remove('active');
    }

    // 设置当前高亮
    const container = this.containers[position];
    if (container) {
      container.classList.add('active');
    }
  }

  /**
   * 显示"不要"指示
   */
  showPass(position) {
    const container = this.containers[position];
    if (!container) return;

    // 创建或更新pass指示
    let passEl = container.querySelector('.pass-indicator');
    if (!passEl) {
      passEl = document.createElement('div');
      passEl.className = 'pass-indicator';
      container.appendChild(passEl);
    }

    passEl.textContent = '不要';
    passEl.style.display = 'block';

    // 2秒后隐藏
    setTimeout(() => {
      if (passEl) passEl.style.display = 'none';
    }, 2000);
  }

  /**
   * 隐藏所有pass指示
   */
  hideAllPass() {
    const passEls = document.querySelectorAll('.pass-indicator');
    passEls.forEach(el => {
      el.style.display = 'none';
    });
  }

  /**
   * 显示玩家已出完
   */
  showFinished(position, rank) {
    const container = this.containers[position];
    if (!container) return;

    const avatarImg = container.querySelector('.avatar-img');
    if (avatarImg) {
      avatarImg.style.borderColor = '#f39c12';
      avatarImg.innerHTML = `<span style="font-size: 20px;">第${rank}名</span>`;
    }
  }

  /**
   * 重置所有状态
   */
  reset() {
    for (const container of Object.values(this.containers)) {
      if (!container) continue;
      container.classList.remove('active');

      const passEl = container.querySelector('.pass-indicator');
      if (passEl) passEl.style.display = 'none';

      const avatarImg = container.querySelector('.avatar-img');
      if (avatarImg) {
        avatarImg.style.borderColor = '';
      }
    }

    this.hideAllPass();
  }
}
