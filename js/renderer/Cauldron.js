class CauldronRenderer {
    render(ctx, state) {
        if (!state.cauldron.visible) return;

        const cx = LAYOUT.CAULDRON_CENTER_X + state.cauldron.shakeX;
        const baseY = state.cauldron.y + state.cauldron.shakeY;
        const w = LAYOUT.CAULDRON_WIDTH;
        const h = LAYOUT.CAULDRON_HEIGHT;
        const sinkProgress = state.cauldron.sinkProgress || 0;

        // 锅身主体高度（含下沉偏移）
        const bodyTop = baseY + 20;
        const bodyBottom = baseY + h;

        ctx.save();

        // --- 锅口部分（始终可见，在 mask 上方） ---
        const rimWidth = w * 0.9;
        const rimY = baseY + 18;

        // 锅口内壁
        const rimGrad = ctx.createRadialGradient(cx, rimY, rimWidth * 0.05, cx, rimY - 3, rimWidth * 0.45);
        rimGrad.addColorStop(0, '#2a1a0a');
        rimGrad.addColorStop(0.4, '#1a0a00');
        rimGrad.addColorStop(0.7, '#0a0500');
        rimGrad.addColorStop(1, '#000000');
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.ellipse(cx, rimY, rimWidth / 2, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // 锅口外缘
        const rimOuterGrad = ctx.createLinearGradient(0, rimY - 10, 0, rimY + 10);
        rimOuterGrad.addColorStop(0, '#c8b898');
        rimOuterGrad.addColorStop(0.3, '#a89878');
        rimOuterGrad.addColorStop(0.5, '#d8c8a8');
        rimOuterGrad.addColorStop(0.7, '#887868');
        rimOuterGrad.addColorStop(1, '#685848');
        ctx.strokeStyle = rimOuterGrad;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(cx, rimY, rimWidth / 2 + 1, 12, 0, 0, Math.PI * 2);
        ctx.stroke();

        // 锅沿高光
        ctx.strokeStyle = 'rgba(255,240,220,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, rimY, rimWidth / 2 - 2, -Math.PI * 0.7, -Math.PI * 0.3);
        ctx.stroke();

        ctx.restore();

        // --- 锅身 + 地板 mask：锅身在下层，mask 在上层盖住锅底 ---
        ctx.save();

        // 锅身主体（会随 sinkProgress 向下位移）
        const sinkOffset = sinkProgress * (h + 40);
        const renderBodyTop = bodyTop + sinkOffset;
        const renderBodyBottom = bodyBottom + sinkOffset;

        // 锅身 - 金属质感
        const bodyGrad = ctx.createLinearGradient(0, renderBodyTop, 0, renderBodyBottom);
        bodyGrad.addColorStop(0, '#5a4a3a');
        bodyGrad.addColorStop(0.15, '#8a7a6a');
        bodyGrad.addColorStop(0.3, '#6b5b4b');
        bodyGrad.addColorStop(0.5, '#9a8a7a');
        bodyGrad.addColorStop(0.7, '#4a3a2a');
        bodyGrad.addColorStop(1, '#3a2a1a');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        this._cauldronPath(ctx, cx, renderBodyTop, w, h - 20, w * 0.65);
        ctx.fill();

        // 锅身边框
        ctx.strokeStyle = 'rgba(200,170,130,0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        this._cauldronPath(ctx, cx, renderBodyTop, w, h - 20, w * 0.65);
        ctx.stroke();

        // 把手
        this._drawHandle(ctx, cx - w / 2 - 5, renderBodyTop + 20, -1);
        this._drawHandle(ctx, cx + w / 2 + 5, renderBodyTop + 20, 1);

        // 锅脚
        for (let i = -1; i <= 1; i++) {
            this._drawFoot(ctx, cx + i * w * 0.22, renderBodyBottom);
        }

        // 地板 mask：盖在锅底位置，遮住下沉的锅体
        const floorY = bodyBottom;
        const floorGrad = ctx.createLinearGradient(0, floorY - 15, 0, floorY + 40);
        floorGrad.addColorStop(0, 'rgba(26,26,46,0)');
        floorGrad.addColorStop(0.3, 'rgba(26,26,46,0.9)');
        floorGrad.addColorStop(0.5, '#1a1a2e');
        floorGrad.addColorStop(1, '#16213e');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, floorY - 15, DESIGN_W, 80);

        // 地板纹理线
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, floorY);
        ctx.lineTo(DESIGN_W, floorY);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(200,180,150,0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, floorY + 1);
        ctx.lineTo(DESIGN_W, floorY + 1);
        ctx.stroke();

        ctx.restore();

        // 宝箱渲染
        if (state.chest.visible) {
            this._renderChest(ctx, state);
        }
    }

    _drawHandle(ctx, x, y, dir) {
        ctx.strokeStyle = '#6a5a4a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, 12, -Math.PI / 2 * dir, Math.PI / 2 * dir);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(200,180,150,0.4)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    _drawFoot(ctx, x, y) {
        const footGrad = ctx.createLinearGradient(0, y, 0, y + 10);
        footGrad.addColorStop(0, '#5a4a3a');
        footGrad.addColorStop(1, '#2a1a0a');
        ctx.fillStyle = footGrad;
        ctx.beginPath();
        ctx.moveTo(x - 6, y);
        ctx.lineTo(x + 6, y);
        ctx.lineTo(x + 3, y + 10);
        ctx.lineTo(x - 3, y + 10);
        ctx.closePath();
        ctx.fill();
    }

    _cauldronPath(ctx, cx, topY, w, h, bottomW) {
        const halfTop = w / 2;
        const halfBottom = bottomW / 2;
        ctx.beginPath();
        ctx.moveTo(cx - halfTop, topY);
        ctx.lineTo(cx + halfTop, topY);
        ctx.quadraticCurveTo(cx + halfTop + 5, topY + h * 0.5, cx + halfBottom, topY + h);
        ctx.quadraticCurveTo(cx, topY + h + 5, cx - halfBottom, topY + h);
        ctx.quadraticCurveTo(cx - halfTop - 5, topY + h * 0.5, cx - halfTop, topY);
        ctx.closePath();
    }

    _renderChest(ctx, state) {
        const chest = state.chest;
        const cx = LAYOUT.CAULDRON_CENTER_X;
        const cy = chest.y;

        ctx.save();
        ctx.globalAlpha = chest.alpha;
        ctx.translate(cx, cy);
        ctx.scale(chest.scale, chest.scale);

        const cw = 50;
        const ch = 35;

        const boxGrad = ctx.createLinearGradient(0, -ch / 2, 0, ch / 2);
        boxGrad.addColorStop(0, '#8B6914');
        boxGrad.addColorStop(0.3, '#DAA520');
        boxGrad.addColorStop(0.6, '#B8860B');
        boxGrad.addColorStop(1, '#6B4E0A');
        ctx.fillStyle = boxGrad;
        this._roundRect(ctx, -cw / 2, -ch / 2, cw, ch, 5);
        ctx.fill();

        const lidGrad = ctx.createLinearGradient(0, -ch / 2 - 6, 0, -ch / 2 + 8);
        lidGrad.addColorStop(0, '#DAA520');
        lidGrad.addColorStop(0.5, '#F0C040');
        lidGrad.addColorStop(1, '#B8860B');
        ctx.fillStyle = lidGrad;
        this._roundRect(ctx, -cw / 2 - 2, -ch / 2 - 6, cw + 4, 14, 5);
        ctx.fill();

        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(0, -ch / 2, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        this._roundRect(ctx, -cw / 2, -ch / 2, cw, ch, 5);
        ctx.stroke();

        ctx.restore();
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
