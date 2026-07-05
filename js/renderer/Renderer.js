class Renderer {
    constructor(ctx) {
        this.ctx = ctx;
        this.background = new Background();
        this.platform = new PlatformRenderer();
        this.potion = new PotionRenderer();
        this.cauldron = new CauldronRenderer();
        this.ui = new UIRenderer();
    }

    render(state, particles, scrollState) {
        const ctx = this.ctx;

        // 1. 背景
        this.background.render(ctx);

        // 2. 蒸汽粒子(后层) - 在大锅后面
        if (particles && particles.steam) {
            this._renderParticleGroup(ctx, particles.steam, true);
        }

        // 3. 滚动区域背景
        const scrollTop = LAYOUT.SCROLL_TOP;
        const scrollH = LAYOUT.SCROLL_HEIGHT;
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        this._roundRect(ctx, LAYOUT.PLATFORM_LEFT - 5, scrollTop, LAYOUT.PLATFORM_WIDTH + 10, scrollH, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        this._roundRect(ctx, LAYOUT.PLATFORM_LEFT - 5, scrollTop, LAYOUT.PLATFORM_WIDTH + 10, scrollH, 8);
        ctx.stroke();

        // 4-5. 滚动区域内容（clip）
        ctx.save();
        ctx.beginPath();
        ctx.rect(LAYOUT.PLATFORM_LEFT - 5, scrollTop, LAYOUT.PLATFORM_WIDTH + 10, scrollH);
        ctx.clip();

        const platforms = state.platforms;
        for (let i = 0; i < platforms.length; i++) {
            const platform = platforms[i];
            const platY = state.getPlatformY(i);
            const isActive = (i === state.activePlatformIndex);
            this.platform.render(ctx, platform, platY, state.slotCount, isActive, scrollState.offsetY);

            // 渲染平台上的药瓶
            for (let s = 0; s < platform.slots.length; s++) {
                const slot = platform.slots[s];
                if (slot.potionId !== null) {
                    const potion = state.potions.find(p => p.id === slot.potionId);
                    if (potion && potion.state === 'onPlatform') {
                        const slotWidth = (LAYOUT.PLATFORM_WIDTH - LAYOUT.PLATFORM_SLOT_PADDING * 2) / state.slotCount;
                        const sx = LAYOUT.PLATFORM_LEFT + LAYOUT.PLATFORM_SLOT_PADDING + slotWidth * s + slotWidth / 2;
                        const sy = platY + LAYOUT.PLATFORM_HEIGHT - 5 + scrollState.offsetY;

                        // 临时设置药瓶位置用于渲染
                        const origX = potion.x;
                        const origY = potion.y;
                        potion.x = sx;
                        potion.y = sy;
                        this.potion.render(ctx, potion, scrollState.offsetY);
                        potion.x = origX;
                        potion.y = origY;
                    }
                }
            }
        }

        ctx.restore();

        // 6. 大锅
        this.cauldron.render(ctx, state);

        // 7. 蒸汽粒子(前层)
        if (particles && particles.steam) {
            this._renderParticleGroup(ctx, particles.steam, false);
        }

        // 8. 底部平台
        this.platform.renderBottom(ctx);

        // 9. 底部药瓶
        for (const potion of state.bottomPotions) {
            if (potion.visible && potion.state === 'idle') {
                this.potion.render(ctx, potion, 0);
            }
        }

        // 10. 动画中的药瓶（跳跃、入场、浮空等）
        for (const potion of state.potions) {
            if (potion.visible &&
                (potion.state === 'jumping' || potion.state === 'entering' ||
                 potion.state === 'floating' || potion.state === 'flyingToCauldron' ||
                 potion.state === 'shattering')) {
                this.potion.render(ctx, potion, 0);
            }
        }

        // 11. 其他粒子效果
        if (particles) {
            if (particles.shatter) this._renderParticleGroup(ctx, particles.shatter, false);
            if (particles.splash) this._renderParticleGroup(ctx, particles.splash, false);
            if (particles.sparkle) this._renderParticleGroup(ctx, particles.sparkle, false);
        }

        // 12. UI
        this.ui.render(ctx, state, scrollState);
    }

    _renderParticleGroup(ctx, particles, behind) {
        for (const p of particles) {
            if (!p.active) continue;
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    _roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }
}
