class Particle {
    constructor() {
        this.active = false;
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.size = 3;
        this.alpha = 1;
        this.color = '#ffffff';
        this.life = 0;
        this.maxLife = 1000;
        this.decay = 0.02;
    }

    init(x, y, vx, vy, size, color, life) {
        this.active = true;
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.size = size;
        this.alpha = 1;
        this.color = color;
        this.life = 0;
        this.maxLife = life || 1000;
        this.decay = 1 / this.maxLife;
    }

    update(dt) {
        if (!this.active) return;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life += dt;
        this.alpha = Math.max(0, 1 - this.life * this.decay);
        if (this.life >= this.maxLife) {
            this.active = false;
        }
    }
}

class ParticleSystem {
    constructor() {
        this.pool = [];
        this.steam = [];
        this.shatter = [];
        this.splash = [];
        this.sparkle = [];

        // 预分配粒子池
        for (let i = 0; i < PARTICLES.MAX_TOTAL; i++) {
            this.pool.push(new Particle());
        }

        // 蒸汽（持续）
        for (let i = 0; i < PARTICLES.STEAM_COUNT; i++) {
            const p = this._acquire();
            if (p) {
                p.active = false;
                this.steam.push(p);
            }
        }

        // 碎片
        for (let i = 0; i < PARTICLES.SHATTER_COUNT; i++) {
            const p = this._acquire();
            if (p) {
                p.active = false;
                this.shatter.push(p);
            }
        }

        // 涂料飞溅
        for (let i = 0; i < PARTICLES.SPLASH_COUNT; i++) {
            const p = this._acquire();
            if (p) {
                p.active = false;
                this.splash.push(p);
            }
        }

        // 光芒
        for (let i = 0; i < PARTICLES.SPARKLE_COUNT; i++) {
            const p = this._acquire();
            if (p) {
                p.active = false;
                this.sparkle.push(p);
            }
        }
    }

    _acquire() {
        for (const p of this.pool) {
            if (!p.active) return p;
        }
        return null;
    }

    // 蒸汽粒子更新
    updateSteam(dt, cauldronState, gamePhase) {
        // 大锅不可见或非游戏阶段时停止蒸汽
        if (!cauldronState.visible || gamePhase === 'title' || gamePhase === 'gameOver' || gamePhase === 'gameWin') {
            for (const p of this.steam) { p.active = false; }
            this._steamTimer = 0;
            return;
        }

        const cx = LAYOUT.CAULDRON_CENTER_X + cauldronState.shakeX;
        const baseY = cauldronState.y + cauldronState.shakeY;
        const activeCount = this.steam.filter(p => p.active).length;
        const maxActive = Math.floor(PARTICLES.STEAM_COUNT * 0.5);

        // 更新现有粒子
        for (const p of this.steam) {
            if (!p.active) continue;
            p.update(dt);
            p.vy += (-10 - cauldronState.boilIntensity * 15) * dt;
            p.vx += (Math.random() - 0.5) * 10 * dt;
            p.size += 2 * dt;
            if (p.y < baseY - 40 || p.life > p.maxLife) {
                p.active = false;
            }
        }

        // 用时间累加器保证最低发射频率，避免概率波动导致粒子消失
        if (!this._steamTimer) this._steamTimer = 0;
        const boilBonus = cauldronState.boilIntensity > 0.1 ? cauldronState.boilIntensity * 0.5 : 0;
        const emitInterval = 1 / (0.6 + boilBonus); // 正常约1.7秒一个，沸腾时更快
        this._steamTimer += dt;

        if (this._steamTimer >= emitInterval && activeCount < maxActive) {
            this._steamTimer = 0;
            // 找一个空闲粒子
            for (const p of this.steam) {
                if (!p.active) {
                    p.init(
                        cx + (Math.random() - 0.5) * LAYOUT.CAULDRON_WIDTH * 0.6,
                        baseY + 12 + Math.random() * 3,
                        (Math.random() - 0.5) * 8,
                        -10 - Math.random() * 15,
                        3 + Math.random() * 6,
                        'rgba(200,200,210,0.25)',
                        1000 + Math.random() * 600
                    );
                    break;
                }
            }
        }
    }

    // 碎片爆发
    emitShatter(x, y, colorKey) {
        const colorInfo = COLORS[colorKey];
        const color = colorInfo ? colorInfo.hex : '#ffffff';

        for (const p of this.shatter) {
            if (p.active) continue;
            const angle = Math.random() * Math.PI * 2;
            const speed = 80 + Math.random() * 200;
            p.init(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed - 100 - Math.random() * 100,
                2 + Math.random() * 5,
                color,
                400 + Math.random() * 300
            );
            // 碎片受重力
            p._gravity = true;
        }

        // 也触发涂料飞溅
        this.emitSplash(x, y, colorKey);
    }

    // 涂料飞溅
    emitSplash(x, y, colorKey) {
        const colorInfo = COLORS[colorKey];
        const color = colorInfo ? colorInfo.hex : '#ffffff';

        for (const p of this.splash) {
            if (p.active) continue;
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.6;
            const speed = 30 + Math.random() * 80;
            p.init(
                x, y - 5,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                3 + Math.random() * 6,
                color,
                500 + Math.random() * 400
            );
            p._gravity = true;
        }
    }

    // 光芒爆发
    emitSparkle(x, y, count) {
        let emitted = 0;
        for (const p of this.sparkle) {
            if (p.active) continue;
            if (emitted >= count) break;
            const angle = Math.random() * Math.PI * 2;
            const speed = 20 + Math.random() * 50;
            p.init(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed - 20,
                2 + Math.random() * 4,
                '#FFD700',
                600 + Math.random() * 500
            );
            emitted++;
        }
    }

    // 更新所有粒子系统
    update(dt) {
        // 只更新活动的碎片/飞溅/光芒粒子
        for (const p of this.shatter) {
            if (!p.active) continue;
            p.update(dt);
            if (p._gravity) p.vy += 400 * dt; // 重力
        }
        for (const p of this.splash) {
            if (!p.active) continue;
            p.update(dt);
            if (p._gravity) p.vy += 200 * dt;
        }
        for (const p of this.sparkle) {
            if (!p.active) continue;
            p.update(dt);
            p.vy -= 10 * dt; // 光芒微微上升
            p.size -= 2 * dt; // 光芒缩小
        }
    }
}
