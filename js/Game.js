class Game {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.state = new GameState();
        this.renderer = new Renderer(ctx);
        this.animManager = new AnimationManager();
        this.audio = new AudioManager();
        this.particles = new ParticleSystem();
        this.input = new InputManager(canvas);
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;

        // 绑定输入回调
        this.input.onPotionClick = (potion) => this.handlePotionClick(potion);
        this.input.onBackgroundClick = (x, y) => this.handleBackgroundClick(x, y);

        // 计时
        this.lastTime = 0;
        this.deltaTime = 0;

        // 调试模式 - 显示通关顺序（开发时可设为 true）
        this.debugMode = false;

        // 初始化
        this._resize();
    }

    _resize() {
        const parentW = window.innerWidth;
        const parentH = window.innerHeight;

        const scaleX = parentW / DESIGN_W;
        const scaleY = parentH / DESIGN_H;
        this.scale = Math.min(scaleX, scaleY);

        this.canvas.width = DESIGN_W * this.scale;
        this.canvas.height = DESIGN_H * this.scale;
        this.canvas.style.width = (DESIGN_W * this.scale) + 'px';
        this.canvas.style.height = (DESIGN_H * this.scale) + 'px';

        this.input.setScale(this.scale);
    }

    start() {
        this._resize();
        window.addEventListener('resize', () => this._resize());

        this.state.phase = 'title';
        this.lastTime = performance.now();
        this._loop();
    }

    _loop() {
        const now = performance.now();
        this.deltaTime = Math.min((now - this.lastTime) / 1000, 0.05); // cap dt at 50ms
        this.lastTime = now;

        this._update(this.deltaTime);
        this._render();

        requestAnimationFrame(() => this._loop());
    }

    _update(dt) {
        // 更新动画
        if (this.animManager.hasActiveAnimations) {
            this.animManager.update(dt);
        }

        // 液体晃动物理（持续衰减）
        for (const potion of this.state.potions) {
            if (potion.state === 'onPlatform' || potion.state === 'idle') {
                this._updateLiquidSlosh(potion, dt);
            }
        }

        // 更新滚动惯性
        const ss = this.state.scrollState;
        if (ss && !ss.touching) {
            ss.velocity *= Math.pow(SCROLL.FRICTION, dt * 60);
            ss.offsetY += ss.velocity * dt * 60;
            this._clampScroll();

            // 停止微小滚动
            if (Math.abs(ss.velocity) < 0.1) {
                ss.velocity = 0;
            }
        }

        // 更新最大滚动范围
        this._updateMaxScroll();

        // 更新蒸汽粒子
        this.particles.updateSteam(dt, this.state.cauldron);

        // 更新其他粒子
        this.particles.update(dt);

        // 更新输入引用
        this.input.setBottomPotionsRef(this.state.bottomPotions);
    }

    _render() {
        const ctx = this.ctx;
        ctx.save();
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        ctx.scale(this.scale, this.scale);

        this.renderer.render(this.state, this.particles, this.state.scrollState);

        // 调试：显示通关序列
        if (this.debugMode && this.state.targetSequence.length > 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(5, 60, 100, 25);
            ctx.fillStyle = '#fff';
            ctx.font = '12px sans-serif';
            ctx.fillText('答案: ' + this.state.targetSequence.map(c => COLORS[c].name).join(''), 10, 77);
        }

        ctx.restore();
    }

    // ==================== 游戏状态机 ====================

    handleBackgroundClick(x, y) {
        if (this.state.phase === 'title') {
            this._startGame();
        } else if (this.state.phase === 'gameOver' || this.state.phase === 'gameWin') {
            this._restart();
        }
    }

    handlePotionClick(potion) {
        if (this.state.phase !== 'playing') return;
        if (potion.state !== 'idle') return;
        if (this.state.remainingSteps <= 0) return;

        const nextSlot = this.state.getNextEmptySlotIndex();
        if (nextSlot < 0) return;

        const platform = this.state.getActivePlatform();
        if (!platform) return;

        // 消耗步数
        this.state.remainingSteps--;
        this.audio.playJump();

        // 检查步数警告
        if (this.state.remainingSteps <= 5 && this.state.remainingSteps > 0) {
            this.audio.playStepWarning();
        }

        // 计算目标位置（平台槽位中心）
        const platY = this.state.getPlatformY(this.state.activePlatformIndex);
        const slotWidth = (LAYOUT.PLATFORM_WIDTH - LAYOUT.PLATFORM_SLOT_PADDING * 2) / this.state.slotCount;
        const targetX = LAYOUT.PLATFORM_LEFT + LAYOUT.PLATFORM_SLOT_PADDING + slotWidth * nextSlot + slotWidth / 2;
        const targetY = platY + LAYOUT.PLATFORM_HEIGHT - 5;

        // 从底部移除
        const bottomIdx = this.state.bottomPotions.indexOf(potion);
        if (bottomIdx >= 0) {
            this.state.bottomPotions.splice(bottomIdx, 1);
        }

        // 进入动画阶段
        this.state.phase = 'animating';

        // 创建跳跃动画
        const jumpAnim = AnimFactory.createJump(
            potion,
            potion.x, potion.y,
            targetX, targetY,
            80
        );

        this.animManager.clear();
        this.animManager.enqueue(jumpAnim);
        this.animManager.start(() => {
            // 跳跃完成
            potion.state = 'onPlatform';
            potion.platformSlotIndex = nextSlot;
            platform.slots[nextSlot].potionId = potion.id;
            platform.slots[nextSlot].color = potion.color;
            platform.filledCount++;

            // 液体晃动初始冲击
            const impulse = (Math.random() > 0.5 ? 1 : -1) *
                (SLOSH.IMPULSE_MIN + Math.random() * (SLOSH.IMPULSE_MAX - SLOSH.IMPULSE_MIN));
            potion.liquidVelocity = impulse;
            // 瓶身晃动脉冲
            potion.wobbleVelocity = (Math.random() > 0.5 ? 1 : -1) * (0.03 + Math.random() * 0.05);

            if (this.state.isPlatformFull()) {
                // 进入校验阶段
                this._validatePlatform();
            } else {
                // 回到游戏阶段
                this.state.phase = 'playing';

                // 检查步数
                if (this.state.remainingSteps <= 0) {
                    this._gameOver();
                }
            }
        });
    }

    // ==================== 校验逻辑 ====================

    _validatePlatform() {
        this.state.phase = 'validating';
        const platform = this.state.getActivePlatform();
        const results = [];

        for (let i = 0; i < platform.slots.length; i++) {
            const slot = platform.slots[i];
            const isCorrect = slot.color === this.state.targetSequence[i] && !slot.isStain;
            results.push({ index: i, color: slot.color, isCorrect });
        }

        const allCorrect = results.every(r => r.isCorrect);

        if (allCorrect) {
            // 全部正确 → 通关动画
            this._levelClear(results);
        } else {
            // 有错误 → 破碎+推进
            this._shatterAndAdvance(results, platform);
        }
    }

    _shatterAndAdvance(results, platform) {
        this.animManager.clear();

        // 构建破碎动画序列
        const shatterAnims = [];
        const wrongPotions = [];

        for (const r of results) {
            if (r.isCorrect) continue;
            const slot = platform.slots[r.index];
            const potion = this.state.potions.find(p => p.id === slot.potionId);
            if (potion) {
                // 药瓶位置在槽位中心
                const slotWidth = (LAYOUT.PLATFORM_WIDTH - LAYOUT.PLATFORM_SLOT_PADDING * 2) / this.state.slotCount;
                const sx = LAYOUT.PLATFORM_LEFT + LAYOUT.PLATFORM_SLOT_PADDING + slotWidth * r.index + slotWidth / 2;
                const sy = platform.y + LAYOUT.PLATFORM_HEIGHT - 5;
                potion.x = sx;
                potion.y = sy;

                shatterAnims.push(AnimFactory.createShatter(potion, this.particles, this.audio));
                wrongPotions.push({ potion, color: potion.color, slotIndex: r.index });
            }
        }

        // 并行动画：所有错误药瓶同时破碎
        if (shatterAnims.length > 0) {
            this.animManager.enqueueParallel(shatterAnims);
        }

        // 破碎完成后处理（标记污渍 + 创建新平台）
        this.animManager.enqueue({
            duration: 200,
            onComplete: () => {
                // 标记污渍和正确
                for (const r of results) {
                    const slot = platform.slots[r.index];
                    if (r.isCorrect) {
                        slot.isCorrect = true;
                    } else {
                        slot.isStain = true;
                        slot.color = r.color;
                        slot.potionId = null;
                    }
                }

                // 记录旧 Y 用于上升动画
                this._riseOldYs = this.state.platforms.map(p => p.y);

                // 创建新平台
                const newPlatform = new PlatformData(this.state.platforms.length, this.state.slotCount);

                // 复制正确位置的瓶子 → 创建新 PotionData（不共享 potionId）
                for (const r of results) {
                    if (r.isCorrect) {
                        const copyId = `p_copy_${this.state.platforms.length}_${r.index}`;
                        const copyPotion = new PotionData(copyId, r.color);
                        copyPotion.state = 'onPlatform';
                        copyPotion.visible = true;
                        copyPotion.platformSlotIndex = r.index;
                        this.state.potions.push(copyPotion);

                        newPlatform.slots[r.index] = {
                            color: r.color,
                            isCorrect: true,
                            isStain: false,
                            isCopy: true,
                            potionId: copyId,
                        };
                        newPlatform.filledCount++;
                    }
                }

                this.state.platforms.push(newPlatform);
                this.state.activePlatformIndex = this.state.platforms.length - 1;
                platform.completed = true;

                // 计算目标 Y 位置
                this._riseNewYs = this.state.platforms.map((p, i) => this.state.getPlatformY(i));

                // 所有平台暂回旧 Y（待动画过渡），新平台从下方开始
                for (let i = 0; i < this.state.platforms.length; i++) {
                    this.state.platforms[i].y = (i < this._riseOldYs.length)
                        ? this._riseOldYs[i]
                        : this._riseOldYs[this._riseOldYs.length - 1] + LAYOUT.PLATFORM_SPACING;
                }

                this._updateMaxScroll();

                // 重新生成错误药瓶
                const reSpawnPotions = [];
                for (const wp of wrongPotions) {
                    wp.potion.visible = true;
                    wp.potion.alpha = 1;
                    wp.potion.scale = 1;
                    wp.potion.platformSlotIndex = -1;
                    wp.potion.state = 'idle';
                    reSpawnPotions.push(wp.potion);
                }
                this._spawnPotionsOnBottom(reSpawnPotions);
            },
        });

        // 平台上升动画（所有平台并行过渡到新 Y）
        this.animManager.enqueue({
            duration: ANIM.RISE_DURATION,
            easing: Easing.easeOutCubic,
            onUpdate: (t, et) => {
                if (!this._riseNewYs || !this._riseOldYs) return;
                for (let i = 0; i < this.state.platforms.length; i++) {
                    const startY = i < this._riseOldYs.length
                        ? this._riseOldYs[i]
                        : this._riseOldYs[this._riseOldYs.length - 1] + LAYOUT.PLATFORM_SPACING;
                    this.state.platforms[i].y = startY + (this._riseNewYs[i] - startY) * et;
                }
            },
            onComplete: () => {
                if (this._riseNewYs) {
                    for (let i = 0; i < this.state.platforms.length; i++) {
                        this.state.platforms[i].y = this._riseNewYs[i];
                    }
                }
            },
        });

        // 入场动画（错误药瓶从右侧滑入）
        this.animManager.enqueue({
            duration: ANIM.ENTER_DURATION,
            easing: Easing.easeOutCubic,
            onStart: () => {
                for (const wp of wrongPotions) {
                    wp.potion.state = 'entering';
                    wp.potion.x = LAYOUT.ENTRY_START_X;
                    wp.potion.visible = true;
                }
            },
            onUpdate: (t, et) => {
                for (const wp of wrongPotions) {
                    const potion = wp.potion;
                    // 计算底部目标位置
                    const idx = this.state.bottomPotions.indexOf(potion);
                    if (idx >= 0) {
                        const targetX = this._getBottomPotionX(idx, this.state.bottomPotions.length);
                        potion.x = LAYOUT.ENTRY_START_X + (targetX - LAYOUT.ENTRY_START_X) * et;
                    }
                }
            },
            onComplete: () => {
                for (const wp of wrongPotions) {
                    wp.potion.state = 'idle';
                    wp.potion.entering = false;
                    // 精确定位
                    const idx = this.state.bottomPotions.indexOf(wp.potion);
                    if (idx >= 0) {
                        wp.potion.x = this._getBottomPotionX(idx, this.state.bottomPotions.length);
                    }
                    wp.potion.y = LAYOUT.BOTTOM_PLATFORM_Y + LAYOUT.BOTTOM_PLATFORM_HEIGHT / 2 + LAYOUT.POTION_HEIGHT / 2 - 5;
                }
                this.state.phase = 'playing';

                // 检查步数
                if (this.state.remainingSteps <= 0) {
                    this._gameOver();
                }
            },
        });

        this.animManager.start();
    }

    // ==================== 关卡通关 ====================

    _levelClear(results) {
        this.state.phase = 'levelClear';
        const platform = this.state.getActivePlatform();
        platform.completed = true;

        // 记录关卡统计
        this.state.levelStats.push({
            level: this.state.currentLevel + 1,
            stepsUsed: this.state.totalSteps - this.state.remainingSteps,
            remainingSteps: this.state.remainingSteps,
        });

        const correctPotions = results.map(r => {
            const slot = platform.slots[r.index];
            return this.state.potions.find(p => p.id === slot.potionId);
        }).filter(Boolean);

        const centerX = DESIGN_W / 2;
        const cauldronMouthY = LAYOUT.CAULDRON_TOP_Y + 25;
        const floatY = LAYOUT.SCROLL_TOP + 60;

        this.animManager.clear();

        // 阶段1：药瓶放大浮空（并行）
        const enlargeAnims = correctPotions.map(potion => {
            const slotWidth = (LAYOUT.PLATFORM_WIDTH - LAYOUT.PLATFORM_SLOT_PADDING * 2) / this.state.slotCount;
            const sx = LAYOUT.PLATFORM_LEFT + LAYOUT.PLATFORM_SLOT_PADDING +
                slotWidth * potion.platformSlotIndex + slotWidth / 2;
            const sy = platform.y + LAYOUT.PLATFORM_HEIGHT - 5;
            potion.x = sx;
            potion.y = sy;
            return AnimFactory.createEnlarge(potion, floatY, 1.5);
        });
        this.animManager.enqueueParallel(enlargeAnims);

        // 停顿
        this.animManager.delay(200);

        // 阶段2：逐个投入大锅（串行）
        for (const potion of correctPotions) {
            this.animManager.enqueue(
                AnimFactory.createFlyToCauldron(potion, centerX, cauldronMouthY)
            );
            this.animManager.enqueue({
                duration: 100,
                onComplete: () => { this.audio.playDing(); },
            });
        }

        // 阶段3：停顿
        this.animManager.delay(ANIM.CLEAR_PAUSE);

        // 阶段4：大锅沸腾
        this.animManager.enqueue(
            AnimFactory.createBoil(this.state.cauldron, this.particles, this.audio)
        );

        // 阶段5：宝箱升起
        const chestRiseStart = cauldronMouthY + 10;
        const chestRiseEnd = cauldronMouthY - 60;
        this.animManager.enqueue(
            AnimFactory.createChestRise(this.state.chest, chestRiseStart, chestRiseEnd, this.particles)
        );
        this.animManager.enqueue({
            duration: 100,
            onComplete: () => { this.audio.playFanfare(); },
        });

        // 阶段6：宝箱展示
        this.animManager.delay(ANIM.CLEAR_CHEST_HOLD);

        // 阶段7：大锅从锅底下沉入地板
        this.animManager.enqueue(
            AnimFactory.createCauldronSink(this.state.cauldron)
        );

        // 阶段8：宝箱渐消
        this.animManager.enqueue(
            AnimFactory.createChestFade(this.state.chest)
        );

        // 阶段9：延迟
        this.animManager.delay(ANIM.CLEAR_DELAY);

        // 阶段10：大锅升起，进入下一关
        this.animManager.enqueue(
            AnimFactory.createCauldronRise(this.state.cauldron)
        );

        this.animManager.start(() => {
            // 进入下一关或胜利
            if (this.state.currentLevel + 1 >= TOTAL_LEVELS) {
                this._gameWin();
            } else {
                this.state.currentLevel++;
                this._initLevel();
                if (this.state.remainingSteps <= 0) {
                    this._gameOver();
                } else {
                    this._beginBottomEntry();
                }
            }
        });
    }

    // ==================== 关卡初始化 ====================

    _startGame() {
        this.audio.init();
        this.state.reset();
        this.state.currentLevel = 0;
        this._initLevel();
        this._beginBottomEntry();
    }

    _restart() {
        this.audio.init();
        this.state.reset();
        this.state.currentLevel = 0;
        this._initLevel();
        this._beginBottomEntry();
    }

    _beginBottomEntry() {
        this.state.phase = 'animating';
        this.animManager.clear();
        // 让所有底部药瓶可见并开始入场动画
        for (const p of this.state.bottomPotions) {
            p.visible = true;
        }
        const anim = AnimFactory.createEnter(
            this.state.bottomPotions[0], // 代表，onUpdate中处理所有
            0, 0
        );
        this.animManager.enqueue({
            duration: ANIM.ENTER_DURATION,
            easing: Easing.easeOutCubic,
            onStart: () => {
                for (const p of this.state.bottomPotions) {
                    p.state = 'entering';
                    p.visible = true;
                }
            },
            onUpdate: (t, et) => {
                for (let i = 0; i < this.state.bottomPotions.length; i++) {
                    const p = this.state.bottomPotions[i];
                    const targetX = this._getBottomPotionX(i, this.state.bottomPotions.length);
                    p.x = LAYOUT.ENTRY_START_X + (targetX - LAYOUT.ENTRY_START_X) * et;
                }
            },
            onComplete: () => {
                for (let i = 0; i < this.state.bottomPotions.length; i++) {
                    const p = this.state.bottomPotions[i];
                    p.x = this._getBottomPotionX(i, this.state.bottomPotions.length);
                    p.state = 'idle';
                }
                this.state.phase = 'playing';
                if (this.state.remainingSteps <= 0) {
                    this._gameOver();
                }
            },
        });
        this.animManager.start();
    }

    _initLevel() {
        const config = LEVEL_CONFIGS[this.state.currentLevel];
        this.state.slotCount = config.potionCount;

        // 生成通关序列
        this.state.targetSequence = this._generateTargetSequence();

        // 创建初始药瓶（乱序）
        const bottomOrder = this._shuffleArray([...this.state.targetSequence]);
        // 确保初始排列不与答案相同
        if (this._arraysEqual(bottomOrder, this.state.targetSequence)) {
            const temp = bottomOrder[0];
            bottomOrder[0] = bottomOrder[1];
            bottomOrder[1] = temp;
        }

        // 创建药瓶（初始不可见，后续通过入场动画显示）
        this.state.potions = [];
        this.state.bottomPotions = [];
        bottomOrder.forEach((color, i) => {
            const potion = new PotionData(`p_${i}`, color);
            potion.state = 'idle';
            potion.visible = false;
            this.state.potions.push(potion);
            this.state.bottomPotions.push(potion);
        });

        // 计算底部药瓶目标位置
        this._positionBottomPotions();
        // 初始位置设在右侧屏幕外
        for (const p of this.state.bottomPotions) {
            p.x = LAYOUT.ENTRY_START_X;
        }

        // 创建第一个平台
        this.state.platforms = [];
        const firstPlatform = new PlatformData(0, this.state.slotCount);
        this.state.platforms.push(firstPlatform);
        this.state.activePlatformIndex = 0;

        // 更新平台位置
        for (let i = 0; i < this.state.platforms.length; i++) {
            this.state.platforms[i].y = this.state.getPlatformY(i);
        }

        // 重置大锅
        this.state.cauldron.visible = true;
        this.state.cauldron.y = LAYOUT.CAULDRON_TOP_Y;
        this.state.cauldron.shakeX = 0;
        this.state.cauldron.shakeY = 0;
        this.state.cauldron.boilIntensity = 0;
        this.state.cauldron.sinkProgress = 0;
        this.state.chest.visible = false;

        // 重置滚动
        this.state.scrollState.offsetY = 0;
        this.state.scrollState.velocity = 0;
        this._updateMaxScroll();

        // 更新输入引用
        this.input.setBottomPotionsRef(this.state.bottomPotions);
        this.input.setScrollState(this.state.scrollState);
    }

    _positionBottomPotions() {
        const count = this.state.bottomPotions.length;
        for (let i = 0; i < count; i++) {
            this.state.bottomPotions[i].x = this._getBottomPotionX(i, count);
            this.state.bottomPotions[i].y = LAYOUT.BOTTOM_PLATFORM_Y + LAYOUT.BOTTOM_PLATFORM_HEIGHT / 2 + LAYOUT.POTION_HEIGHT / 2 - 5;
        }
    }

    _getBottomPotionX(index, total) {
        const maxWidth = LAYOUT.PLATFORM_WIDTH - 60;
        const availableWidth = Math.min(maxWidth, total * (LAYOUT.POTION_WIDTH + 8));
        const startX = (DESIGN_W - availableWidth) / 2;
        if (total === 1) return DESIGN_W / 2;
        const spacing = availableWidth / (total - 1);
        return startX + spacing * index;
    }

    _spawnPotionsOnBottom(potions) {
        this.state.bottomPotions = potions;
        this._positionBottomPotions();
        this.input.setBottomPotionsRef(this.state.bottomPotions);
    }

    // ==================== 工具函数 ====================

    _generateTargetSequence() {
        const shuffled = this._shuffleArray([...COLOR_KEYS]);
        return shuffled.slice(0, this.state.slotCount);
    }

    _shuffleArray(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    _arraysEqual(a, b) {
        if (a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) {
            if (a[i] !== b[i]) return false;
        }
        return true;
    }

    _updateLiquidSlosh(potion, dt) {
        const stiffness = SLOSH.STIFFNESS;
        const damping = SLOSH.DAMPING;
        const force = -stiffness * potion.liquidOffset - damping * potion.liquidVelocity;
        const acceleration = force;
        potion.liquidVelocity += acceleration * dt;
        potion.liquidOffset += potion.liquidVelocity * dt;
        potion.liquidOffset = Math.max(-SLOSH.MAX_OFFSET, Math.min(SLOSH.MAX_OFFSET, potion.liquidOffset));

        if (Math.abs(potion.liquidVelocity) < 0.01 && Math.abs(potion.liquidOffset) < 0.1) {
            potion.liquidVelocity = 0;
            potion.liquidOffset = 0;
        }

        // 瓶身晃动（与液体晃动相同的弹簧-阻尼模型，但参数不同）
        const wStiffness = 40;
        const wDamping = 6;
        const wForce = -wStiffness * (potion.wobbleAngle || 0) - wDamping * (potion.wobbleVelocity || 0);
        potion.wobbleVelocity = (potion.wobbleVelocity || 0) + wForce * dt;
        potion.wobbleAngle = (potion.wobbleAngle || 0) + potion.wobbleVelocity * dt;
        potion.wobbleAngle = Math.max(-0.08, Math.min(0.08, potion.wobbleAngle));

        if (Math.abs(potion.wobbleVelocity) < 0.005 && Math.abs(potion.wobbleAngle) < 0.001) {
            potion.wobbleVelocity = 0;
            potion.wobbleAngle = 0;
        }
    }

    _clampScroll() {
        const ss = this.state.scrollState;
        const maxScroll = ss.maxScroll;
        if (ss.offsetY < 0) {
            ss.offsetY += (0 - ss.offsetY) * SCROLL.RUBBER_BAND;
            ss.velocity *= 0.5;
        } else if (ss.offsetY > maxScroll) {
            ss.offsetY -= (ss.offsetY - maxScroll) * SCROLL.RUBBER_BAND;
            ss.velocity *= 0.5;
        }
    }

    _updateMaxScroll() {
        const n = this.state.platforms.length;
        const baseY = LAYOUT.SCROLL_BOTTOM - LAYOUT.PLATFORM_HEIGHT - 10;
        // 第一个平台顶部滚动到视口顶部(SCROLL_TOP)需要的偏移量
        const maxScroll = Math.max(0, (n - 1) * LAYOUT.PLATFORM_SPACING - (baseY - LAYOUT.SCROLL_TOP - LAYOUT.PLATFORM_HEIGHT));
        this.state.scrollState.maxScroll = maxScroll;
    }

    _gameOver() {
        this.state.phase = 'gameOver';
        this.animManager.clear();
    }

    _gameWin() {
        this.state.phase = 'gameWin';
        this.animManager.clear();
    }
}
