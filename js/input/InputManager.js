class InputManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;

        // 触摸状态
        this.touchActive = false;
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.touchCurrentX = 0;
        this.touchCurrentY = 0;
        this.touchStartTime = 0;
        this.totalMovement = 0;
        this.scrolling = false;

        // 回调
        this.onPotionClick = null;
        this.onBackgroundClick = null;
        this.onScroll = null;

        // 滚动状态引用（来自 GameState）
        this.scrollState = null;

        this._bindEvents();
    }

    setScale(scale) {
        this.scale = scale;
    }

    setScrollState(scrollState) {
        this.scrollState = scrollState;
    }

    _bindEvents() {
        // 触摸事件
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this._handleStart(touch.clientX, touch.clientY);
        }, { passive: false });

        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this._handleMove(touch.clientX, touch.clientY);
        }, { passive: false });

        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this._handleEnd();
        }, { passive: false });

        this.canvas.addEventListener('touchcancel', (e) => {
            this._handleEnd();
        });

        // 鼠标事件（桌面调试）
        this.canvas.addEventListener('mousedown', (e) => {
            this._handleStart(e.clientX, e.clientY);
        });

        this.canvas.addEventListener('mousemove', (e) => {
            if (this.touchActive) {
                this._handleMove(e.clientX, e.clientY);
            }
        });

        this.canvas.addEventListener('mouseup', (e) => {
            this._handleEnd();
        });

        this.canvas.addEventListener('mouseleave', (e) => {
            this._handleEnd();
        });
    }

    _screenToWorld(screenX, screenY) {
        const canvasRect = this.canvas.getBoundingClientRect();
        const sx = (screenX - canvasRect.left) / this.scale;
        const sy = (screenY - canvasRect.top) / this.scale;
        return { x: sx, y: sy };
    }

    _handleStart(screenX, screenY) {
        this.touchActive = true;
        this.touchStartX = screenX;
        this.touchStartY = screenY;
        this.touchCurrentX = screenX;
        this.touchCurrentY = screenY;
        this.touchStartTime = performance.now();
        this.totalMovement = 0;
        this.scrolling = false;

        if (this.scrollState) {
            this.scrollState.touching = true;
            this.scrollState.lastTouchY = screenY;
            this.scrollState.velocity = 0;
        }
    }

    _handleMove(screenX, screenY) {
        if (!this.touchActive) return;

        const dx = screenX - this.touchCurrentX;
        const dy = screenY - this.touchCurrentY;
        this.touchCurrentX = screenX;
        this.touchCurrentY = screenY;
        this.totalMovement += Math.abs(dx) + Math.abs(dy);

        // 滚动
        if (this.scrollState && this.totalMovement > SCROLL.CLICK_THRESHOLD) {
            this.scrolling = true;
            const scrollDy = screenY - this.scrollState.lastTouchY;
            this.scrollState.offsetY -= scrollDy;
            this.scrollState.velocity = -scrollDy / 16; // 近似速度
            this.scrollState.lastTouchY = screenY;

            // 橡皮筋
            this._clampScroll();
        }
    }

    _handleEnd() {
        if (!this.touchActive) return;

        const duration = performance.now() - this.touchStartTime;
        const isQuickTap = duration < 300 && this.totalMovement < SCROLL.CLICK_THRESHOLD;

        if (this.scrollState) {
            this.scrollState.touching = false;
        }

        if (isQuickTap && !this.scrolling) {
            // 这是一个点击
            const world = this._screenToWorld(this.touchStartX, this.touchStartY);
            this._handleClick(world.x, world.y);
        }

        this.touchActive = false;
        this.scrolling = false;
    }

    _handleClick(worldX, worldY) {
        // 检查是否点击了底部药瓶
        if (this.onPotionClick) {
            const hit = this._hitTestBottomPotions(worldX, worldY);
            if (hit) {
                this.onPotionClick(hit);
                return;
            }
        }

        // 否则作为背景点击
        if (this.onBackgroundClick) {
            this.onBackgroundClick(worldX, worldY);
        }
    }

    _hitTestBottomPotions(worldX, worldY) {
        if (!this._bottomPotionsRef) return null;

        for (const potion of this._bottomPotionsRef) {
            if (!potion.visible || potion.state !== 'idle') continue;
            const left = potion.x - LAYOUT.POTION_WIDTH / 2;
            const top = potion.y - LAYOUT.POTION_HEIGHT;
            const right = left + LAYOUT.POTION_WIDTH;
            const bottom = potion.y;
            if (worldX >= left && worldX <= right && worldY >= top && worldY <= bottom) {
                return potion;
            }
        }
        return null;
    }

    setBottomPotionsRef(ref) {
        this._bottomPotionsRef = ref;
    }

    _clampScroll() {
        const ss = this.scrollState;
        if (!ss) return;
        const maxScroll = ss.maxScroll;
        if (ss.offsetY < 0) {
            ss.offsetY += (0 - ss.offsetY) * SCROLL.RUBBER_BAND;
            ss.velocity *= 0.5;
        } else if (ss.offsetY > maxScroll) {
            ss.offsetY -= (ss.offsetY - maxScroll) * SCROLL.RUBBER_BAND;
            ss.velocity *= 0.5;
        }
    }
}
