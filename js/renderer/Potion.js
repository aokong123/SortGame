class PotionRenderer {
    render(ctx, potion, scrollOffsetY) {
        if (!potion.visible) return;

        const w = LAYOUT.POTION_WIDTH;
        const h = LAYOUT.POTION_HEIGHT;

        const colorInfo = COLORS[potion.color];
        if (!colorInfo) return;

        const [r, g, b] = colorInfo.rgb;

        ctx.save();
        ctx.globalAlpha = potion.alpha;

        // 以瓶底中心为旋转锚点
        const anchorX = potion.x;
        const anchorY = potion.y;
        ctx.translate(anchorX, anchorY);
        ctx.scale(potion.scale, potion.scale);
        ctx.rotate(potion.wobbleAngle || 0);
        ctx.translate(-anchorX, -anchorY);

        const x = potion.x - w / 2;
        const y = potion.y - h;

        // 阴影
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(potion.x + 2, potion.y + 1, w * 0.35, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // ---- 锥形瓶路径 ----
        const neckW = w * 0.3;
        const neckH = h * 0.2;
        const bodyW = w;
        const bodyTopY = y + neckH;
        const bodyH = h - neckH;

        // 瓶身轮廓
        ctx.beginPath();
        // 瓶颈顶部
        ctx.moveTo(potion.x - neckW / 2, y);
        ctx.lineTo(potion.x + neckW / 2, y);
        // 瓶颈到瓶肩
        ctx.quadraticCurveTo(potion.x + neckW / 2, bodyTopY, potion.x + bodyW / 2, bodyTopY + 5);
        // 右侧直线
        ctx.lineTo(potion.x + bodyW / 2, potion.y - bodyW / 2);
        // 圆底
        ctx.arc(potion.x, potion.y - bodyW / 2, bodyW / 2, 0, Math.PI, false);
        // 左侧直线
        ctx.lineTo(potion.x - bodyW / 2, bodyTopY + 5);
        // 瓶肩到瓶颈
        ctx.quadraticCurveTo(potion.x - neckW / 2, bodyTopY, potion.x - neckW / 2, y);
        ctx.closePath();

        // 玻璃填充
        const bottleGrad = ctx.createLinearGradient(potion.x - w / 2, 0, potion.x + w / 2, 0);
        bottleGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.25)`);
        bottleGrad.addColorStop(0.15, `rgba(${r}, ${g}, ${b}, 0.6)`);
        bottleGrad.addColorStop(0.3, `rgba(${Math.min(r+60,255)}, ${Math.min(g+60,255)}, ${Math.min(b+60,255)}, 0.75)`);
        bottleGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.65)`);
        bottleGrad.addColorStop(0.75, `rgba(${Math.max(r-30,0)}, ${Math.max(g-30,0)}, ${Math.max(b-30,0)}, 0.6)`);
        bottleGrad.addColorStop(1, `rgba(${Math.max(r-50,0)}, ${Math.max(g-50,0)}, ${Math.max(b-50,0)}, 0.3)`);
        ctx.fillStyle = bottleGrad;
        ctx.fill();

        // 玻璃边框
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 玻璃高光（左侧细条）
        ctx.save();
        ctx.beginPath();
        const hlX = potion.x - bodyW / 2 + 6;
        const hlW = bodyW * 0.18;
        ctx.rect(hlX, bodyTopY + 5, hlW, bodyH - bodyW / 2 - 8);
        ctx.clip();

        const hlGrad = ctx.createLinearGradient(hlX, 0, hlX + hlW, 0);
        hlGrad.addColorStop(0, 'rgba(255,255,255,0.3)');
        hlGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hlGrad;
        ctx.beginPath();
        ctx.moveTo(potion.x - neckW / 2, y);
        ctx.lineTo(potion.x + neckW / 2, y);
        ctx.quadraticCurveTo(potion.x + neckW / 2, bodyTopY, potion.x + bodyW / 2, bodyTopY + 5);
        ctx.lineTo(potion.x + bodyW / 2, potion.y - bodyW / 2);
        ctx.arc(potion.x, potion.y - bodyW / 2, bodyW / 2, 0, Math.PI, false);
        ctx.lineTo(potion.x - bodyW / 2, bodyTopY + 5);
        ctx.quadraticCurveTo(potion.x - neckW / 2, bodyTopY, potion.x - neckW / 2, y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // ---- 液体 ----
        const liquidLevel = potion.y - bodyW / 2 + bodyW * 0.5;
        const liquidTop = liquidLevel + potion.liquidOffset;

        ctx.save();
        ctx.beginPath();
        // 液体剪裁区域：瓶身下半部
        ctx.moveTo(potion.x - bodyW / 2 + 2, liquidTop);
        ctx.lineTo(potion.x + bodyW / 2 - 2, liquidTop);
        ctx.lineTo(potion.x + bodyW / 2 - 2, potion.y);
        ctx.arc(potion.x, potion.y - bodyW / 2, bodyW / 2 - 2, -Math.PI * 0.3, Math.PI * 1.3, true);
        ctx.closePath();
        ctx.clip();

        // 液体填充
        const liquidGrad = ctx.createLinearGradient(0, liquidLevel, 0, potion.y);
        liquidGrad.addColorStop(0, `rgba(${Math.min(r+50,255)}, ${Math.min(g+50,255)}, ${Math.min(b+50,255)}, 0.9)`);
        liquidGrad.addColorStop(0.3, `rgba(${r}, ${g}, ${b}, 0.85)`);
        liquidGrad.addColorStop(0.7, `rgba(${Math.max(r-40,0)}, ${Math.max(g-40,0)}, ${Math.max(b-40,0)}, 0.8)`);
        liquidGrad.addColorStop(1, `rgba(${Math.max(r-70,0)}, ${Math.max(g-70,0)}, ${Math.max(b-70,0)}, 0.7)`);
        ctx.fillStyle = liquidGrad;
        ctx.fillRect(potion.x - bodyW / 2, liquidLevel - 2, bodyW, potion.y - liquidLevel + 3);

        // 液面上层
        ctx.beginPath();
        ctx.moveTo(potion.x - bodyW / 2 + 2, liquidTop);
        const lcx1 = potion.x - bodyW / 4;
        const lcx2 = potion.x + bodyW / 4;
        ctx.quadraticCurveTo(lcx1, liquidTop - 3 + potion.liquidOffset * 0.5, potion.x, liquidTop + potion.liquidOffset * 0.2);
        ctx.quadraticCurveTo(lcx2, liquidTop + 1 + potion.liquidOffset * 0.3, potion.x + bodyW / 2 - 2, liquidTop);
        ctx.lineTo(potion.x + bodyW / 2 - 2, potion.y);
        ctx.lineTo(potion.x - bodyW / 2 + 2, potion.y);
        ctx.closePath();
        ctx.fillStyle = `rgba(${Math.min(r+30,255)}, ${Math.min(g+30,255)}, ${Math.min(b+30,255)}, 0.75)`;
        ctx.fill();

        // 液面高光线
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(potion.x - bodyW / 2 + 6, liquidTop);
        ctx.quadraticCurveTo(lcx1, liquidTop - 3 + potion.liquidOffset * 0.5, potion.x, liquidTop + potion.liquidOffset * 0.2);
        ctx.quadraticCurveTo(lcx2, liquidTop + 1 + potion.liquidOffset * 0.3, potion.x + bodyW / 2 - 6, liquidTop);
        ctx.stroke();

        ctx.restore();

        // 瓶口
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.ellipse(potion.x, y + 2, neckW / 2, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
    }
}
