import { Game } from './game/Game.js';
import { Renderer } from './ui/Renderer.js';
import { Orientation } from './ui/Orientation.js';

/**
 * 掼蛋离线版 - 入口文件
 */
class GuandanApp {
  constructor() {
    this.game = null;
    this.renderer = null;
    this.orientation = null;
  }

  init() {
    // 初始化横屏检测
    this.orientation = new Orientation();

    // 初始化游戏
    this.game = new Game();

    // 初始化渲染器
    this.renderer = new Renderer(this.game);

    console.log('🃏 掼蛋离线版已加载');
  }
}

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
  const app = new GuandanApp();
  app.init();
});
