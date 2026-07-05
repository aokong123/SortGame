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
    updateSteam(dt, cauldronState) {
        if (!cauldronState.visible || (cauldronState.sinking && cauldronState.sinkProgress > 0.5)) {
            // 关停所有蒸汽粒子
            for (const p of this.steam) {
                if (p.active) { p.alpha -= 3 * dt; if (p.alpha <= 0) p.active = false; }
            }
            return;
        }

        const cx = LAYOUT.CAULDRON_CENTER_X + cauldronState.shakeX;
        const baseY = cauldronState.y + cauldronState.shakeY;
        const emitRate = 0.8 + cauldronState.boilIntensity * 3;

        for (const p of this.steam) {
            if (p.active) {
                p.update(dt);
                // 向上飘动
                p.vy += (-20 - cauldronState.boilIntensity * 40) * dt;
                p.vx += (Math.random() - 0.5) * 30 * dt;
                // 大小减小
                p.size += 5 * dt;
                if (p.y < baseY - 60 || p.life > p.maxLife) {
                    p.active = false;
                }
            } else if (Math.random() < emitRate * dt) {
                const x = cx + (Math.random() - 0.5) * LAYOUT.CAULDRON_WIDTH * 0.8;
                const y = baseY + 15 + Math.random() * 5;
                p.init(
                    x, y,
                    (Math.random() - 0.5) * 20,
                    -20 - Math.random() * 30,
                    6 + Math.random() * 12,
                    'rgba(200,200,210,0.5)',
                    1500 + Math.random() * 1000
                );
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
