// 掼蛋游戏常量定义

// 花色
export const SUITS = {
  SPADE: 'spade',      // 黑桃 ♠
  HEART: 'heart',      // 红桃 ♥
  CLUB: 'club',        // 梅花 ♣
  DIAMOND: 'diamond',  // 方块 ♦
};

// 花色显示
export const SUIT_SYMBOLS = {
  [SUITS.SPADE]: '♠',
  [SUITS.HEART]: '♥',
  [SUITS.CLUB]: '♣',
  [SUITS.DIAMOND]: '♦',
};

// 花色颜色
export const SUIT_COLORS = {
  [SUITS.SPADE]: 'black',
  [SUITS.CLUB]: 'black',
  [SUITS.HEART]: 'red',
  [SUITS.DIAMOND]: 'red',
};

// 点数
export const RANKS = {
  TWO: 2,
  THREE: 3,
  FOUR: 4,
  FIVE: 5,
  SIX: 6,
  SEVEN: 7,
  EIGHT: 8,
  NINE: 9,
  TEN: 10,
  JACK: 11,
  QUEEN: 12,
  KING: 13,
  ACE: 14,
};

// 点数显示
export const RANK_DISPLAY = {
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

// 特殊牌
export const SPECIAL_CARDS = {
  JOKER_SMALL: 'joker_small',  // 小王
  JOKER_BIG: 'joker_big',      // 大王
};

// 牌型
export const CARD_TYPES = {
  SINGLE: 'single',           // 单张
  PAIR: 'pair',               // 对子
  TRIPLE: 'triple',           // 三张
  TRIPLE_WITH_SINGLE: 'triple_with_single',   // 三带一
  TRIPLE_WITH_PAIR: 'triple_with_pair',       // 三带二
  STRAIGHT: 'straight',       // 顺子 (5张)
  STRAIGHT_PAIR: 'straight_pair', // 连对 (3+对)
  STRAIGHT_TRIPLE: 'straight_triple', // 钢板 (2+三连带)
  STRAIGHT_TRIPLE_WITH_WINGS: 'straight_triple_with_wings', // 飞机带翅膀
  BOMB_4: 'bomb_4',           // 四炸
  BOMB_6: 'bomb_6',           // 六炸
  BOMB_7: 'bomb_7',           // 七炸
  BOMB_8: 'bomb_8',           // 八炸
  BOMB_5: 'bomb_5',           // 五炸
  STRAIGHT_FLUSH: 'straight_flush', // 同花顺 (5张)
  FOUR_JOKER_BOMB: 'four_joker_bomb', // 四王 (四个王)
  JOKER_BOMB: 'joker_bomb',   // 王炸 (大王+小王)
};

// 牌型大小权重 (用于比较)
export const CARD_TYPE_WEIGHT = {
  [CARD_TYPES.SINGLE]: 1,
  [CARD_TYPES.PAIR]: 2,
  [CARD_TYPES.TRIPLE]: 3,
  [CARD_TYPES.TRIPLE_WITH_SINGLE]: 4,
  [CARD_TYPES.TRIPLE_WITH_PAIR]: 5,
  [CARD_TYPES.STRAIGHT]: 6,
  [CARD_TYPES.STRAIGHT_PAIR]: 7,
  [CARD_TYPES.STRAIGHT_TRIPLE]: 8,
  [CARD_TYPES.STRAIGHT_TRIPLE_WITH_WINGS]: 9,
  [CARD_TYPES.BOMB_4]: 10,
  [CARD_TYPES.BOMB_5]: 10,
  [CARD_TYPES.BOMB_6]: 11,
  [CARD_TYPES.BOMB_7]: 12,
  [CARD_TYPES.BOMB_8]: 13,
  [CARD_TYPES.STRAIGHT_FLUSH]: 14,
  [CARD_TYPES.FOUR_JOKER_BOMB]: 18,
  [CARD_TYPES.JOKER_BOMB]: 20,
};

// 游戏状态
export const GAME_STATES = {
  IDLE: 'idle',               // 空闲
  DEALING: 'dealing',         // 发牌中
  TRIBUTE: 'tribute',         // 进贡阶段
  RETURN_TRIBUTE: 'return_tribute', // 还贡阶段
  PLAYING: 'playing',         // 出牌阶段
  ROUND_END: 'round_end',     // 回合结束
  GAME_OVER: 'game_over',     // 游戏结束
};

// 玩家位置
export const PLAYER_POSITIONS = {
  BOTTOM: 0,  // 玩家
  RIGHT: 1,   // 右家
  TOP: 2,     // 对家
  LEFT: 3,    // 左家
};

// 队伍
export const TEAMS = {
  A: 'A',  // 玩家+对家
  B: 'B',  // 左家+右家
};

// 进贡状态
export const TRIBUTE_STATES = {
  NONE: 'none',
  NEED_TRIBUTE: 'need_tribute',
  TRIBUTE_DONE: 'tribute_done',
  NEED_RETURN: 'need_return',
  RETURN_DONE: 'return_done',
};

// 游戏配置
export const GAME_CONFIG = {
  TOTAL_CARDS: 108,           // 两副牌
  CARDS_PER_PLAYER: 27,       // 每人27张
  MIN_STRAIGHT_LENGTH: 5,     // 顺子最少5张
  MIN_STRAIGHT_PAIR_LENGTH: 3, // 连对最少3对
  MIN_STRAIGHT_TRIPLE_LENGTH: 2, // 钢板最少2个三连带
  MAX_LEVEL: 14,              // 最高级 (A)
};

// 事件名称
export const EVENTS = {
  GAME_STATE_CHANGE: 'game_state_change',
  CARDS_DEALT: 'cards_dealt',
  CARD_PLAYED: 'card_played',
  TURN_CHANGED: 'turn_changed',
  ROUND_END: 'round_end',
  LEVEL_UP: 'level_up',
  TRIBUTE_REQUIRED: 'tribute_required',
  RETURN_TRIBUTE_REQUIRED: 'return_tribute_required',
  TRIBUTE_RESISTED: 'tribute_resisted',
  GAME_OVER: 'game_over',
  CARDS_SELECTED: 'cards_selected',
  ERROR: 'error',
};
