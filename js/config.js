/**
 * 游戏配置常量
 * 定义游戏中使用的所有常量参数
 */

const CONFIG = {
    // 泡泡基础配置
    BUBBLE_RADIUS: 20,
    BUBBLE_DIAMETER: 40,
    
    // 六边形网格配置
    ROWS: 12,
    COLS: 10,
    HORIZONTAL_SPACING: 40,
    VERTICAL_SPACING: 35,
    
    // 颜色配置 (8种颜色)
    COLORS: [
        '#FF6B6B', // 红色
        '#4ECDC4', // 青色
        '#45B7D1', // 蓝色
        '#96CEB4', // 绿色
        '#FFEAA7', // 黄色
        '#DDA0DD', // 紫色
        '#F0E68C', // 金色
        '#FF8C42'  // 橙色
    ],
    
    // 游戏物理参数
    BUBBLE_SPEED: 8,
    GRAVITY: 0.5,
    FALL_SPEED: 5,
    
    // 游戏规则
    MIN_MATCH_COUNT: 3,
    SHOTS_TO_DROP: 5,
    ELIMINATION_SCORE: 10,
    DROP_SCORE: 5,
    
    // 动画参数
    POP_DURATION: 300,
    FALL_DURATION: 500,
    MOVE_DURATION: 300,
    
    // 画布配置
    CANVAS_WIDTH: 400,
    CANVAS_HEIGHT: 600,
    SHOOTER_Y_OFFSET: 60,
    
    // 关卡配置
    TOTAL_LEVELS: 3,
    
    // localStorage 键名
    STORAGE_KEY: 'bubble_shooter_save',
    UNLOCKED_LEVELS_KEY: 'bubble_shooter_unlocked'
};

/**
 * 游戏状态枚举
 */
const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    WIN: 'win',
    LOSE: 'lose'
};

/**
 * 泡泡状态枚举
 */
const BubbleState = {
    STATIC: 'static',
    SHOOTING: 'shooting',
    POPPING: 'popping',
    FALLING: 'falling'
};
