/**
 * 横屏检测与提示
 */
export class Orientation {
  constructor() {
    this.tipElement = document.getElementById('orientation-tip');
    this.gameContainer = document.getElementById('game-container');
    this.isLandscape = true;

    this.init();
  }

  init() {
    this.checkOrientation();
    window.addEventListener('resize', () => this.checkOrientation());
    window.addEventListener('orientationchange', () => this.checkOrientation());
  }

  checkOrientation() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    // 判断是否为横屏 (宽大于高)
    this.isLandscape = width > height;

    if (this.isLandscape) {
      this.hideTip();
    } else {
      // 只在移动端显示提示
      if (width < 768) {
        this.showTip();
      }
    }
  }

  showTip() {
    if (this.tipElement) {
      this.tipElement.classList.remove('hidden');
    }
  }

  hideTip() {
    if (this.tipElement) {
      this.tipElement.classList.add('hidden');
    }
  }

  isLandscapeMode() {
    return this.isLandscape;
  }
}
