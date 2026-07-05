class UIRenderer {
    render(ctx, state, scrollState) {
        // 步数显示
        this._renderSteps(ctx, state);

        // 关卡指示
        this._renderLevel(ctx, state);

        // 滚动指示器
        this._renderScrollIndicator(ctx, scrollState);

        // 标题画面
        if (state.phase === 'title') {
            this._renderTitle(ctx);
        }

        // 游戏结束
        if (state.phase === 'gameOver') {
            this._renderGameOver(ctx, state);
        }

        // 游戏胜利
        if (state.phase === 'gameWin') {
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
