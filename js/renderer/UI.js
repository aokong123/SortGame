class UIRenderer {
    render(ctx, state, scrollState) {
        // 步数显示
        this._renderSteps(ctx, state);

        // 关卡指示
        this._renderLevel(ctx, state);

        // 奖励进度条
        this._renderProgressBar(ctx, state);

        // 滚动指示器
        this._renderScrollIndicator(ctx, scrollState);

        // 通关大宝箱
        if (state.showFinalChest) {
            this._renderFinalChest(ctx, state);
        }

        // 标题画面
        if (state.phase === 'title') {
            this._renderTitle(ctx);
        }

        // 游戏结束
        if (state.phase === 'gameOver') {
            this._renderGameOver(ctx, state);
        }

        // 游戏胜利（大宝箱模式下不显示旧的胜利画面）
        if (state.phase === 'gameWin' && !state.showFinalChest) {
            this._renderGameWin(ctx, state);
        }
    }

    _renderSteps(ctx, state) {
        const x = DESIGN_W / 2;
        const y = LAYOUT.STEPS_Y;

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 剩余步数标签
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '13px "Microsoft YaHei", sans-serif';
        ctx.fillText('剩余步数', x, y);

        // 步数数值
        const stepsColor = state.remainingSteps <= 5 ? '#E74C3C' : state.remainingSteps <= 10 ? '#F39C12' : '#FFFFFF';
        ctx.fillStyle = stepsColor;
        ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
        ctx.fillText(state.remainingSteps.toString(), x, y + 24);

        ctx.restore();
    }

    _renderLevel(ctx, state) {
        const x = DESIGN_W - 20;
        const y = 20;

        ctx.save();
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '14px "Microsoft YaHei", sans-serif';
        ctx.fillText(`第 ${state.currentLevel + 1} / ${TOTAL_LEVELS} 关`, x, y);
        ctx.fillText(`药瓶数: ${state.slotCount}`, x, y + 18);
        ctx.restore();
    }

    _renderProgressBar(ctx, state) {
        const barY = LAYOUT.CAULDRON_TOP_Y + LAYOUT.CAULDRON_HEIGHT + 3;
        const barW = 130;
        const barX = (DESIGN_W - barW) / 2;
        const chestSize = 14;
        const gap = (barW - chestSize * 6) / 5;

        for (let i = 0; i < TOTAL_LEVELS; i++) {
            const cx = barX + i * (chestSize + gap) + chestSize / 2;
            const cy = barY + chestSize / 2;
            const earned = i < state.chestCount;

            ctx.save();
            const boxW = chestSize * 0.75;
            const boxH = chestSize * 0.5;
            const boxY = cy + 2;

            if (earned) {
                const grad = ctx.createLinearGradient(0, boxY - boxH, 0, boxY);
                grad.addColorStop(0, '#FFD700');
                grad.addColorStop(1, '#B8860B');
                ctx.fillStyle = grad;
            } else {
                ctx.fillStyle = 'rgba(255,255,255,0.1)';
            }
            this._roundRect(ctx, cx - boxW / 2, boxY - boxH, boxW, boxH, 2);
            ctx.fill();

            if (earned) {
                ctx.strokeStyle = '#FFD700';
                ctx.lineWidth = 0.8;
                this._roundRect(ctx, cx - boxW / 2, boxY - boxH, boxW, boxH, 2);
                ctx.stroke();
                ctx.fillStyle = '#FFF';
                ctx.beginPath();
                ctx.arc(cx, boxY - boxH + 1, 1.5, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.strokeStyle = 'rgba(255,255,255,0.15)';
                ctx.lineWidth = 0.8;
                this._roundRect(ctx, cx - boxW / 2, boxY - boxH, boxW, boxH, 2);
                ctx.stroke();
            }

            const lidW = boxW + 3;
            const lidH = 4;
            const lidY = boxY - boxH;
            ctx.fillStyle = earned ? '#F0C040' : 'rgba(255,255,255,0.06)';
            this._roundRect(ctx, cx - lidW / 2, lidY - lidH, lidW, lidH, 1.5);
            ctx.fill();

            ctx.restore();
        }
    }

    _renderFinalChest(ctx, state) {
        // 半透明遮罩
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);

        const cx = DESIGN_W / 2;
        const cy = DESIGN_H / 2;

        // 大宝箱
        const cw = 80;
        const ch = 55;

        // 光芒
        const glowGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 80);
        glowGrad.addColorStop(0, 'rgba(255,215,0,0.4)');
        glowGrad.addColorStop(1, 'rgba(255,215,0,0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 80, 0, Math.PI * 2);
        ctx.fill();

        // 箱体
        const boxGrad = ctx.createLinearGradient(0, cy - ch / 2, 0, cy + ch / 2);
        boxGrad.addColorStop(0, '#8B6914');
        boxGrad.addColorStop(0.3, '#DAA520');
        boxGrad.addColorStop(0.6, '#B8860B');
        boxGrad.addColorStop(1, '#6B4E0A');
        ctx.fillStyle = boxGrad;
        this._roundRect(ctx, cx - cw / 2, cy - ch / 2, cw, ch, 8);
        ctx.fill();

        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 3;
        this._roundRect(ctx, cx - cw / 2, cy - ch / 2, cw, ch, 8);
        ctx.stroke();

        // 箱盖
        const lidGrad = ctx.createLinearGradient(0, cy - ch / 2 - 12, 0, cy - ch / 2 + 10);
        lidGrad.addColorStop(0, '#DAA520');
        lidGrad.addColorStop(0.5, '#F0C040');
        lidGrad.addColorStop(1, '#B8860B');
        ctx.fillStyle = lidGrad;
        this._roundRect(ctx, cx - cw / 2 - 4, cy - ch / 2 - 12, cw + 8, 22, 8);
        ctx.fill();
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        this._roundRect(ctx, cx - cw / 2 - 4, cy - ch / 2 - 12, cw + 8, 22, 8);
        ctx.stroke();

        // 锁扣
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(cx, cy - ch / 2, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.stroke();

        // "恭喜通关！" 文字
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('恭喜通关！', cx, cy + ch / 2 + 35);

        // 点击提示
        const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 600);
        ctx.fillStyle = `rgba(255,255,255,${0.4 + pulse * 0.3})`;
        ctx.font = '14px "Microsoft YaHei", sans-serif';
        ctx.fillText('点击屏幕重新开始', cx, cy + ch / 2 + 62);
    }

    _renderScrollIndicator(ctx, scrollState) {
        const maxScroll = scrollState.maxScroll;
        if (maxScroll <= 0) return;

        const barX = DESIGN_W - 6;
        const barTop = LAYOUT.SCROLL_TOP + 5;
        const barH = LAYOUT.SCROLL_HEIGHT - 10;
        const visibleRatio = Math.min(1, LAYOUT.SCROLL_HEIGHT / (LAYOUT.SCROLL_HEIGHT + maxScroll));
        const thumbH = Math.max(20, barH * visibleRatio);
        const scrollRatio = scrollState.offsetY / maxScroll;
        const thumbY = barTop + (barH - thumbH) * scrollRatio;

        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        this._roundRect(ctx, barX, barTop, 4, barH, 2);

        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        this._roundRect(ctx, barX, thumbY, 4, thumbH, 2);
    }

    _renderTitle(ctx) {
        ctx.save();

        // 半透明遮罩
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);

        // 标题
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
        ctx.fillText('炼金药瓶排序谜题', DESIGN_W / 2, DESIGN_H / 2 - 60);

        // 副标题
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = '15px "Microsoft YaHei", sans-serif';
        ctx.fillText('按正确顺序排列药瓶', DESIGN_W / 2, DESIGN_H / 2 - 20);
        ctx.fillText('炼制传说中的魔法药剂', DESIGN_W / 2, DESIGN_H / 2 + 5);

        // 提示
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '14px "Microsoft YaHei", sans-serif';
        ctx.fillText('点击屏幕开始游戏', DESIGN_W / 2, DESIGN_H / 2 + 55);

        // 脉冲动画用时间在 render 循环中控制
        const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 800);
        ctx.fillStyle = `rgba(255,215,0,${0.4 + pulse * 0.4})`;
        ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
        ctx.fillText('▼ 点击开始 ▼', DESIGN_W / 2, DESIGN_H / 2 + 95);

        ctx.restore();
    }

    _renderGameOver(ctx, state) {
        ctx.save();

        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = '#E74C3C';
        ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
        ctx.fillText('炼金失败', DESIGN_W / 2, DESIGN_H / 2 - 40);

        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = '16px "Microsoft YaHei", sans-serif';
        ctx.fillText('步数已耗尽，药剂炼制失败…', DESIGN_W / 2, DESIGN_H / 2);
        ctx.fillText(`到达第 ${state.currentLevel + 1} 关`, DESIGN_W / 2, DESIGN_H / 2 + 28);

        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '14px "Microsoft YaHei", sans-serif';
        ctx.fillText('点击屏幕重新开始', DESIGN_W / 2, DESIGN_H / 2 + 70);

        ctx.restore();
    }

    _renderGameWin(ctx, state) {
        ctx.save();

        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
        ctx.fillText('🎉 炼金大成功！', DESIGN_W / 2, DESIGN_H / 2 - 40);

        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = '16px "Microsoft YaHei", sans-serif';
        ctx.fillText('所有药剂已炼制完成！', DESIGN_W / 2, DESIGN_H / 2);
        ctx.fillText(`剩余步数: ${state.remainingSteps}`, DESIGN_W / 2, DESIGN_H / 2 + 25);

        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '14px "Microsoft YaHei", sans-serif';
        ctx.fillText('点击屏幕重新开始', DESIGN_W / 2, DESIGN_H / 2 + 70);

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
