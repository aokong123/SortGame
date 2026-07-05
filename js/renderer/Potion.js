class PotionRenderer {
    render(ctx, potion, scrollOffsetY) {
        if (!potion.visible) return;

        const x = potion.x - LAYOUT.POTION_WIDTH / 2;
        const y = potion.y - LAYOUT.POTION_HEIGHT;
        const w = LAYOUT.POTION_WIDTH;
        const h = LAYOUT.POTION_HEIGHT;

        ctx.save();
        ctx.globalAlpha = potion.alpha;
        ctx.translate(potion.x, potion.y - LAYOUT.POTION_HEIGHT / 2);
        ctx.scale(potion.scale, potion.scale);
        ctx.translate(-potion.x, -(potion.y - LAYOUT.POTION_HEIGHT / 2));

        const colorInfo = COLORS[potion.color];
        if (!colorInfo) { ctx.restore(); return; }

        const [r, g, b] = colorInfo.rgb;

        // 阴影
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        this._roundRect(ctx, x + 2, y + 2, w, h, 8);

        // 瓶身主体 - 玻璃效果
        const bottleGrad = ctx.createLinearGradient(x, 0, x + w, 0);
        bottleGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.3)`);
        bottleGrad.addColorStop(0.15, `rgba(${r}, ${g}, ${b}, 0.7)`);
        bottleGrad.addColorStop(0.3, `rgba(${Math.min(r+60,255)}, ${Math.min(g+60,255)}, ${Math.min(b+60,255)}, 0.8)`);
        bottleGrad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.75)`);
        bottleGrad.addColorStop(0.7, `rgba(${Math.max(r-30,0)}, ${Math.max(g-30,0)}, ${Math.max(b-30,0)}, 0.7)`);
        bottleGrad.addColorStop(0.85, `rgba(${r}, ${g}, ${b}, 0.55)`);
        bottleGrad.addColorStop(1, `rgba(${Math.max(r-50,0)}, ${Math.max(g-50,0)}, ${Math.max(b-50,0)}, 0.35)`);
        ctx.fillStyle = bottleGrad;
        this._roundRect(ctx, x, y, w, h, 8);
        ctx.fill();

        // 玻璃边框
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 1.5;
        this._roundRect(ctx, x, y, w, h, 8);
        ctx.stroke();

        // 玻璃高光
        const hlGrad = ctx.createLinearGradient(x, 0, x + w * 0.4, 0);
        hlGrad.addColorStop(0, 'rgba(255,255,255,0.35)');
        hlGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hlGrad;
        this._roundRect(ctx, x + 4, y + 4, w * 0.35, h - 8, 6);
        ctx.fill();

        // 液体（带晃动效果）
        const liquidLevel = y + h * 0.65;
        const liquidTop = liquidLevel + potion.liquidOffset;

        ctx.save();
        ctx.beginPath();
        ctx.rect(x + 3, liquidTop, w - 6, y + h - liquidTop - 3);
        ctx.clip();

        // 液体渐变
        const liquidGrad = ctx.createLinearGradient(0, liquidLevel, 0, y + h);
        liquidGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.85)`);
        liquidGrad.addColorStop(0.3, `rgba(${Math.min(r+40,255)}, ${Math.min(g+40,255)}, ${Math.min(b+40,255)}, 0.9)`);
        liquidGrad.addColorStop(0.7, `rgba(${Math.max(r-30,0)}, ${Math.max(g-30,0)}, ${Math.max(b-30,0)}, 0.8)`);
        liquidGrad.addColorStop(1, `rgba(${Math.max(r-60,0)}, ${Math.max(g-60,0)}, ${Math.max(b-60,0)}, 0.7)`);
        ctx.fillStyle = liquidGrad;
        this._roundRect(ctx, x + 3, liquidLevel - 2, w - 6, h - 2, 6);
        ctx.fill();

        // 液面波动
        ctx.beginPath();
        ctx.moveTo(x + 3, liquidTop);
        const cx1 = x + w / 4;
        const cx2 = x + w * 3 / 4;
        ctx.quadraticCurveTo(cx1, liquidTop - 3 + potion.liquidOffset * 0.5, x + w / 2, liquidTop + potion.liquidOffset * 0.2);
        ctx.quadraticCurveTo(cx2, liquidTop + 1 + potion.liquidOffset * 0.3, x + w - 3, liquidTop);
        ctx.lineTo(x + w - 3, y + h - 3);
        ctx.lineTo(x + 3, y + h - 3);
        ctx.closePath();

        ctx.fillStyle = `rgba(${Math.min(r+30,255)}, ${Math.min(g+30,255)}, ${Math.min(b+30,255)}, 0.8)`;
        ctx.fill();

        // 液面高光
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 6, liquidTop);
        ctx.quadraticCurveTo(cx1, liquidTop - 3 + potion.liquidOffset * 0.5, x + w / 2, liquidTop + potion.liquidOffset * 0.2);
        ctx.quadraticCurveTo(cx2, liquidTop + 1 + potion.liquidOffset * 0.3, x + w - 6, liquidTop);
        ctx.stroke();

        ctx.restore();

        // 瓶口
        const neckGrad = ctx.createLinearGradient(0, y, 0, y + 8);
        neckGrad.addColorStop(0, 'rgba(255,255,255,0.2)');
        neckGrad.addColorStop(1, 'rgba(255,255,255,0.05)');
        ctx.fillStyle = neckGrad;
        this._roundRect(ctx, x + w * 0.2, y, w * 0.6, 6, 3);
        ctx.fill();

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
