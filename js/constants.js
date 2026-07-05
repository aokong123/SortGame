// 设计基准尺寸
const DESIGN_W = 390;
const DESIGN_H = 700;

// 颜色定义
const COLORS = {
    red:    { name: '红', hex: '#E74C3C', rgb: [231, 76, 60] },
    orange: { name: '橙', hex: '#F39C12', rgb: [243, 156, 18] },
    yellow: { name: '黄', hex: '#F1C40F', rgb: [241, 196, 15] },
    green:  { name: '绿', hex: '#2ECC71', rgb: [46, 204, 113] },
    cyan:   { name: '青', hex: '#1ABC9C', rgb: [26, 188, 156] },
    blue:   { name: '蓝', hex: '#3498DB', rgb: [52, 152, 219] },
    purple: { name: '紫', hex: '#9B59B6', rgb: [155, 89, 182] },
};

const COLOR_KEYS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple'];

// 关卡配置：药瓶数依次 3,4,4,5,5,6
const LEVEL_CONFIGS = [
    { potionCount: 3 },
    { potionCount: 4 },
    { potionCount: 4 },
    { potionCount: 5 },
    { potionCount: 5 },
    { potionCount: 6 },
];

const TOTAL_LEVELS = LEVEL_CONFIGS.length;
const TOTAL_STEPS = 65;

// 布局坐标 (390x700 设计空间)
const LAYOUT = {
    // 大锅
    CAULDRON_CENTER_X: 195,
    CAULDRON_TOP_Y: 65,
    CAULDRON_WIDTH: 140,
    CAULDRON_HEIGHT: 90,
    CAULDRON_RIM_Y: 75,
    // 步数显示
    STEPS_Y: 188,
    // 滚动区域
    SCROLL_TOP: 200,
    SCROLL_BOTTOM: 540,
    SCROLL_HEIGHT: 340,
    // 平台
    PLATFORM_LEFT: 30,
    PLATFORM_WIDTH: 330,
    PLATFORM_HEIGHT: 85,
    PLATFORM_SLOT_PADDING: 25,
    PLATFORM_SPACING: 100,
    // 底部平台
    BOTTOM_PLATFORM_Y: 555,
    BOTTOM_PLATFORM_HEIGHT: 65,
    // 药瓶
    POTION_WIDTH: 44,
    POTION_HEIGHT: 60,
    // 入场起始 X（右侧屏幕外）
    ENTRY_START_X: 420,
};

// 动画时长 (ms)
const ANIM = {
    JUMP_DURATION: 400,
    ENTER_DURATION: 500,
    SHATTER_DURATION: 350,
    RISE_DURATION: 400,
    CLEAR_ENLARGE: 600,
    CLEAR_FLY_TO_CAULDRON: 300,
    CLEAR_PAUSE: 200,
    CLEAR_BOIL: 800,
    CLEAR_CHEST_RISE: 500,
    CLEAR_CHEST_HOLD: 400,
    CLEAR_SINK: 500,
    CLEAR_FADE: 300,
    CLEAR_DELAY: 500,
    CLEAR_CAULDRON_RISE: 500,
};

// 液体晃动物理
const SLOSH = {
    STIFFNESS: 60,
    DAMPING: 8,
    MAX_OFFSET: 8,
    IMPULSE_MIN: 3,
    IMPULSE_MAX: 6,
};

// 滚动物理
const SCROLL = {
    FRICTION: 0.95,
    RUBBER_BAND: 0.3,
    CLICK_THRESHOLD: 10,
};

// 粒子
const PARTICLES = {
    STEAM_COUNT: 30,
    SHATTER_COUNT: 20,
    SPLASH_COUNT: 15,
    SPARKLE_COUNT: 25,
    MAX_TOTAL: 300,
};
