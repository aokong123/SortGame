class GameState {
    constructor() {
        this.reset();
    }

    reset() {
        // 游戏阶段: 'title' | 'playing' | 'animating' | 'validating' | 'levelClear' | 'gameOver' | 'gameWin'
        this.phase = 'title';

        // 关卡
        this.currentLevel = 0;
        this.slotCount = 3;

        // 步数
        this.totalSteps = TOTAL_STEPS;
        this.remainingSteps = TOTAL_STEPS;

        // 通关序列（隐藏）
        this.targetSequence = [];

        // 平台栈
        this.platforms = [];
        this.activePlatformIndex = 0;

        // 所有药瓶
        this.potions = [];
        this.bottomPotions = [];

        // 滚动状态
        this.scrollState = {
            offsetY: 0,
            velocity: 0,
            touching: false,
            lastTouchY: 0,
            maxScroll: 0,
        };

        // 大锅状态
        this.cauldron = {
            visible: true,
            y: LAYOUT.CAULDRON_TOP_Y,
            shakeX: 0,
            shakeY: 0,
            boilIntensity: 0,
            sinking: false,
            sinkProgress: 0,
        };

        // 宝箱
        this.chest = {
            visible: false,
            x: LAYOUT.CAULDRON_CENTER_X,
            y: 0,
            alpha: 1,
            scale: 1,
        };

        // 通关统计
        this.levelStats = [];
        // 奖励进度
        this.chestCount = 0;
        this.showFinalChest = false;
        // 负体验优化
        this.totalStepsUsed = 0;
        this.ddaIntervened = false;
        this.colorFailCount = {};
    }

    getActivePlatform() {
        if (this.platforms.length === 0) return null;
        return this.platforms[this.activePlatformIndex];
    }

    getPlatformY(index) {
        // 平台按创建顺序排列，最新的在最下方
        // index 0 是最老的平台，位置最高（可能被滚动到上方）
        const baseY = LAYOUT.SCROLL_BOTTOM - LAYOUT.PLATFORM_HEIGHT - 10;
        const offset = (this.platforms.length - 1 - index) * LAYOUT.PLATFORM_SPACING;
        return baseY - offset;
    }

    getNextEmptySlotIndex() {
        const platform = this.getActivePlatform();
        if (!platform) return -1;
        for (let i = 0; i < platform.slots.length; i++) {
            if (platform.slots[i].potionId === null && !platform.slots[i].isStain) {
                return i;
            }
        }
        return -1;
    }

    isPlatformFull() {
        const platform = this.getActivePlatform();
        if (!platform) return false;
        return platform.filledCount >= platform.slots.length;
    }

    getFilledCount() {
        const platform = this.getActivePlatform();
        if (!platform) return 0;
        return platform.filledCount;
    }
}

// 平台数据结构
class PlatformData {
    constructor(levelAttempt, slotCount) {
        this.levelAttempt = levelAttempt;
        this.slots = [];
        for (let i = 0; i < slotCount; i++) {
            this.slots.push({
                color: null,
                isCorrect: false,
                isStain: false,
                isCopy: false,
                potionId: null,
            });
        }
        this.filledCount = 0;
        this.y = 0;
        this.completed = false;
    }
}

// 药瓶数据结构
class PotionData {
    constructor(id, color) {
        this.id = id;
        this.color = color;
        // 视觉位置
        this.x = 0;
        this.y = 0;
        this.targetX = 0;
        this.targetY = 0;
        // 状态: 'idle' | 'jumping' | 'onPlatform' | 'shattering' | 'entering' | 'floating' | 'flyingToCauldron'
        this.state = 'idle';
        this.platformSlotIndex = -1;
        this.scale = 1.0;
        this.visible = true;
        this.alpha = 1.0;
        // 液体晃动
        this.liquidOffset = 0;
        this.liquidVelocity = 0;
        // 入场动画
        this.entering = false;
        // 瓶身晃动
        this.wobbleAngle = 0;
        this.wobbleVelocity = 0;
    }
}
