class Background {
    constructor() {
        this.offscreen = null;
    }

    render(ctx, scale) {
        // 深色魔法工坊风格背景
        const w = DESIGN_W;
        const h = DESIGN_H;

        // 主背景渐变
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#1a1a3e');
        bgGrad.addColorStop(0.3, '#16213e');
        bgGrad.addColorStop(0.6, '#1a1a2e');
        bgGrad.addColorStop(1, '#0f0f1a');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // 石墙纹理 - 水平线条
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.lineWidth = 1;
        for (let y = 0; y < h; y += 40) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
            // 砖缝偏移
            if (y % 80 === 40) {
                ctx.beginPath();
                for (let x = w / 4; x < w; x += w / 2) {
                    ctx.moveTo(x, y);
                    ctx.lineTo(x, y + 40);
                }
                ctx.stroke();
            }
        }

        // 顶部光源
        const lightGrad = ctx.createRadialGradient(w / 2, 20, 20, w / 2, 0, 300);
        lightGrad.addColorStop(0, 'rgba(255,220,180,0.12)');
        lightGrad.addColorStop(0.5, 'rgba(255,180,100,0.03)');
        lightGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lightGrad;
        ctx.fillRect(0, 0, w, h);

        // 底部光晕
        const bottomGlow = ctx.createRadialGradient(w / 2, 580, 30, w / 2, 560, 200);
        bottomGlow.addColorStop(0, 'rgba(100,150,255,0.08)');
        bottomGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bottomGlow;
        ctx.fillRect(0, 450, w, 250);

        // 两侧暗角
        const vignetteGrad = ctx.createRadialGradient(w / 2, h / 2, w * 0.4, w / 2, h / 2, w * 0.75);
        vignetteGrad.addColorStop(0, 'rgba(0,0,0,0)');
        vignetteGrad.addColorStop(1, 'rgba(0,0,0,0.5)');
        ctx.fillStyle = vignetteGrad;
        ctx.fillRect(0, 0, w, h);
    }
}
