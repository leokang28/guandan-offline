/**
 * 动画效果管理
 */
export class Animations {
  /**
   * 创建出牌动画
   */
  static playCardAnimation(cards, fromElement, toElement) {
    if (!cards || !toElement) return;

    // 简单的淡入动画
    cards.forEach((card, index) => {
      setTimeout(() => {
        card.classList.add('card-play');
      }, index * 50);
    });
  }

  /**
   * 创建发牌动画
   */
  static dealCardAnimation(cardElement, delay = 0) {
    return new Promise((resolve) => {
      setTimeout(() => {
        if (cardElement) {
          cardElement.classList.add('card-deal');
        }
        resolve();
      }, delay);
    });
  }

  /**
   * 创建提示动画 (牌抖动)
   */
  static hintAnimation(cardElements) {
    cardElements.forEach((card) => {
      card.style.animation = 'none';
      card.offsetHeight; // 触发重排
      card.style.animation = 'shake 0.5s ease-in-out';

      setTimeout(() => {
        card.style.animation = '';
      }, 500);
    });
  }

  /**
   * 创建胜利动画
   */
  static victoryAnimation(element) {
    if (!element) return;

    element.style.animation = 'none';
    element.offsetHeight;
    element.style.animation = 'pulse 1s ease-in-out 3';
  }

  /**
   * 创建错误提示动画
   */
  static errorAnimation(element) {
    if (!element) return;

    element.style.animation = 'none';
    element.offsetHeight;
    element.style.animation = 'shake 0.4s ease-in-out';

    setTimeout(() => {
      element.style.animation = '';
    }, 400);
  }

  /**
   * 淡入效果
   */
  static fadeIn(element, duration = 300) {
    if (!element) return;

    element.style.opacity = '0';
    element.style.transition = `opacity ${duration}ms ease`;

    requestAnimationFrame(() => {
      element.style.opacity = '1';
    });
  }

  /**
   * 淡出效果
   */
  static fadeOut(element, duration = 300) {
    if (!element) return;

    element.style.transition = `opacity ${duration}ms ease`;
    element.style.opacity = '0';

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve();
      }, duration);
    });
  }

  /**
   * 添加CSS动画样式
   */
  static injectStyles() {
    if (document.getElementById('game-animations')) return;

    const style = document.createElement('style');
    style.id = 'game-animations';
    style.textContent = `
      @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
      }

      @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.05); }
      }

      @keyframes slideIn {
        from { transform: translateY(-20px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }

      @keyframes bounce {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-10px); }
      }
    `;
    document.head.appendChild(style);
  }
}

// 注入动画样式
Animations.injectStyles();
