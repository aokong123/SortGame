class PlatformRenderer {
    render(ctx, platform, y, slotCount, isActive, scrollOffsetY) {
        const platY = y - scrollOffsetY;
        const x = LAYOUT.PLATFORM_LEFT;
        const w = LAYOUT.PLATFORM_WIDTH;
        const h = LAYOUT.PLATFORM_HEIGHT;

        // 平台主体 - 3D 斜面效果
        ctx.save();

        // 阴影
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        this._roundRect(ctx, x + 3, platY + 3, w, h, 8);
        ctx.fill();

        // 主体
        const bodyGrad = ctx.createLinearGradient(0, platY, 0, platY + h);
        bodyGrad.addColorStop(0, '#4a5568');
        bodyGrad.addColorStop(0.3, '#3d4a5c');
        bodyGrad.addColorStop(0.5, '#5a6a7e');
        bodyGrad.addColorStop(1, '#2d3748');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        this._roundRect(ctx, x, platY, w, h, 8);
        ctx.fill();

        // 顶面高光
        const highlightGrad = ctx.createLinearGradient(0, platY, 0, platY + 4);
        highlightGrad.addColorStop(0, 'rgba(255,255,255,0.25)');
        highlightGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = highlightGrad;
        ctx.beginPath();
        this._roundRect(ctx, x + 2, platY + 1, w - 4, 4, 4);
        ctx.fill();

        // 边框
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        this._roundRect(ctx, x, platY, w, h, 8);
        ctx.stroke();

        // 槽位（凹槽效果）
        const slotWidth = (w - LAYOUT.PLATFORM_SLOT_PADDING * 2) / slotCount;
        const slotH = LAYOUT.POTION_HEIGHT + 4;
        const slotY = platY + (h - slotH) / 2;

        for (let i = 0; i < slotCount; i++) {
            const slot = platform.slots[i];
            const slotX = x + LAYOUT.PLATFORM_SLOT_PADDING + slotWidth * i + (slotWidth - LAYOUT.POTION_WIDTH) / 2;

            // 槽位背景
            const slotGrad = ctx.createLinearGradient(0, slotY, 0, slotY + slotH);
            slotGrad.addColorStop(0, 'rgba(0,0,0,0.3)');
            slotGrad.addColorStop(1, 'rgba(0,0,0,0.1)');
            ctx.fillStyle = slotGrad;
            ctx.beginPath();
            this._roundRect(ctx, slotX - 2, slotY, LAYOUT.POTION_WIDTH + 4, slotH, 6);
            ctx.fill();

            // 活跃平台的空槽位发光
            if (isActive && slot.potionId === null && !slot.isStain) {
                ctx.strokeStyle = 'rgba(255,215,0,0.3)';
                ctx.lineWidth = 1;
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                this._roundRect(ctx, slotX - 2, slotY, LAYOUT.POTION_WIDTH + 4, slotH, 6);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            // 污渍
            if (slot.isStain && slot.color) {
                this._renderStain(ctx, slotX, slotY, slotH, slot.color);
            }
        }

        ctx.restore();
    }

    _renderStain(ctx, slotX, slotY, slotH, colorKey) {
        const colorInfo = COLORS[colorKey];
        if (!colorInfo) return;

        const cx = slotX + LAYOUT.POTION_WIDTH / 2;
        const cy = slotY + slotH - 5;

        // 不规则污渍形状
        ctx.fillStyle = colorInfo.hex;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        // 几个椭圆叠加形成不规则形状
        ctx.ellipse(cx - 5, cy - 3, 14, 6, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.ellipse(cx + 6, cy + 1, 12, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.ellipse(cx + 2, cy - 4, 10, 7, 0.1, 0, Math.PI * 2);
        ctx.fill();

        // 深色边缘
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 1, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 1;
    }

    _roundRect(ctx, x, y, w, h, r) {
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

    renderBottom(ctx) {
        const x = LAYOUT.PLATFORM_LEFT;
        const y = LAYOUT.BOTTOM_PLATFORM_Y;
        const w = LAYOUT.PLATFORM_WIDTH;
        const h = LAYOUT.BOTTOM_PLATFORM_HEIGHT;

        ctx.save();

        // 阴影
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        this._roundRect(ctx, x + 3, y + 3, w, h, 8);
        ctx.fill();

        // 蓝色主体
        const bodyGrad = ctx.createLinearGradient(0, y, 0, y + h);
        bodyGrad.addColorStop(0, '#3b5998');
        bodyGrad.addColorStop(0.3, '#2d4373');
        bodyGrad.addColorStop(0.6, '#4a69ad');
        bodyGrad.addColorStop(1, '#1e3264');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        this._roundRect(ctx, x, y, w, h, 8);
        ctx.fill();

        // 顶面高光
        const hlGrad = ctx.createLinearGradient(0, y, 0, y + 5);
        hlGrad.addColorStop(0, 'rgba(255,255,255,0.3)');
        hlGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hlGrad;
        ctx.beginPath();
        this._roundRect(ctx, x + 2, y + 1, w - 4, 5, 4);
        ctx.fill();

        // 蓝光边框
        ctx.strokeStyle = 'rgba(100,180,255,0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        this._roundRect(ctx, x, y, w, h, 8);
        ctx.stroke();

        // 发光区域（药瓶放置区）
        const glowW = 180;
        const glowX = (DESIGN_W - glowW) / 2;
        const glowGrad = ctx.createLinearGradient(0, y + 5, 0, y + h - 5);
        glowGrad.addColorStop(0, 'rgba(100,150,255,0.15)');
        glowGrad.addColorStop(1, 'rgba(100,150,255,0.05)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        this._roundRect(ctx, glowX, y + 5, glowW, h - 10, 6);
        ctx.fill();

        ctx.restore();
    }
}
