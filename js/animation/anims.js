// 动画辅助函数
class AnimFactory {
    // 药瓶从底部跳跃到平台槽位
    static createJump(potion, startX, startY, endX, endY, peakHeight) {
        const duration = ANIM.JUMP_DURATION;
        const dx = endX - startX;
        const dy = endY - startY;
        const peak = peakHeight || 80;

        return {
            duration,
            easing: Easing.easeOutQuad,
            onStart: () => {
                potion.state = 'jumping';
                potion.x = startX;
                potion.y = startY;
            },
            onUpdate: (t, et) => {
                // 水平匀速，垂抛物线
                potion.x = startX + dx * et;
                const parabola = Math.sin(t * Math.PI);
                potion.y = startY + dy * t - peak * parabola;
                // 飞行中仅液体随抛物线晃动，瓶身不晃（着陆后才晃）
                potion.liquidVelocity = 3 * parabola;
            },
            onComplete: () => {
                potion.x = endX;
                potion.y = endY;
                // 着陆冲击 → 液体晃动 + 瓶身晃动
                const impulse = (Math.random() > 0.5 ? 1 : -1) *
                    (SLOSH.IMPULSE_MIN + Math.random() * (SLOSH.IMPULSE_MAX - SLOSH.IMPULSE_MIN));
                potion.liquidVelocity = impulse;
                potion.wobbleVelocity = (Math.random() > 0.5 ? 1 : -1) * (0.04 + Math.random() * 0.06);
            },
        };
    }

    // 药瓶从右侧入场到蓝色平台
    static createEnter(potion, targetX, targetY) {
        const startX = LAYOUT.ENTRY_START_X;
        const duration = ANIM.ENTER_DURATION;

        return {
            duration,
            easing: Easing.easeOutCubic,
            onStart: () => {
                potion.state = 'entering';
                potion.x = startX;
                potion.y = targetY;
                potion.visible = true;
                potion.alpha = 1;
            },
            onUpdate: (t, et) => {
                potion.x = startX + (targetX - startX) * et;
            },
            onComplete: () => {
                potion.x = targetX;
                potion.y = targetY;
                potion.state = 'idle';
                potion.entering = false;
            },
        };
    }

    // 药瓶破碎
    static createShatter(potion, particleSystem, audio) {
        const duration = ANIM.SHATTER_DURATION;

        return {
            duration,
            onStart: () => {
                potion.state = 'shattering';
                if (audio) audio.playShatter();
                if (particleSystem) {
                    particleSystem.emitShatter(potion.x, potion.y - 10, potion.color);
                }
            },
            onUpdate: (t, et) => {
                potion.alpha = 1 - et;
                potion.scale = 1 - et * 0.5;
                // 震动
                const shake = Math.sin(t * 20) * (1 - t) * 4;
                potion.x += shake;
                potion.y += shake * 0.5;
            },
            onComplete: () => {
                potion.visible = false;
                potion.alpha = 1;
                potion.scale = 1;
                potion.state = 'idle';
            },
        };
    }

    // 平台上升
    static createRise(platform, startY, endY, duration) {
        return {
            duration: duration || ANIM.RISE_DURATION,
            easing: Easing.easeOutCubic,
            onUpdate: (t, et) => {
                platform.y = startY + (endY - startY) * et;
            },
            onComplete: () => {
                platform.y = endY;
            },
        };
    }

    // 药瓶放大浮空（通关序列第1阶段）
    static createEnlarge(potion, endY, targetScale) {
        const startX = potion.x;
        const startY = potion.y;
        const startScale = potion.scale;

        return {
            duration: ANIM.CLEAR_ENLARGE,
            easing: Easing.easeOutBack,
            onStart: () => {
                potion.state = 'floating';
            },
            onUpdate: (t, et) => {
                potion.scale = startScale + (targetScale - startScale) * et;
                potion.y = startY + (endY - startY) * et;
            },
        };
    }

    // 药瓶飞入大锅（通关序列第2阶段）
    static createFlyToCauldron(potion, cauldronX, cauldronY) {
        const startX = potion.x;
        const startY = potion.y;

        return {
            duration: ANIM.CLEAR_FLY_TO_CAULDRON,
            easing: Easing.easeInQuad,
            onStart: () => {
                potion.state = 'flyingToCauldron';
            },
            onUpdate: (t, et) => {
                const midX = (startX + cauldronX) / 2;
                const midY = Math.min(startY, cauldronY) - 60;
                // 二次贝塞尔
                const x = (1 - et) * (1 - et) * startX + 2 * (1 - et) * et * midX + et * et * cauldronX;
                const y = (1 - et) * (1 - et) * startY + 2 * (1 - et) * et * midY + et * et * cauldronY;
                potion.x = x;
                potion.y = y;
                potion.scale = 1.5 - 0.5 * et;
            },
            onComplete: () => {
                potion.visible = false;
                potion.state = 'idle';
                potion.scale = 1;
            },
        };
    }

    // 大锅下沉（整体向下位移，被地板 mask 遮住）
    static createCauldronSink(cauldronState) {
        const startY = LAYOUT.CAULDRON_TOP_Y;
        const endY = LAYOUT.CAULDRON_TOP_Y + LAYOUT.CAULDRON_HEIGHT + 40;
        return {
            duration: ANIM.CLEAR_SINK,
            easing: Easing.easeInQuad,
            onStart: () => {
                cauldronState.sinking = true;
                cauldronState.sinkProgress = 0;
            },
            onUpdate: (t, et) => {
                cauldronState.sinkProgress = et;
                cauldronState.y = startY + (endY - startY) * et;
            },
            onComplete: () => {
                cauldronState.sinkProgress = 1;
                cauldronState.y = endY;
                cauldronState.visible = false;
            },
        };
    }

    // 大锅升起
    static createCauldronRise(cauldronState) {
        const startY = LAYOUT.CAULDRON_TOP_Y + LAYOUT.CAULDRON_HEIGHT + 40;
        const endY = LAYOUT.CAULDRON_TOP_Y;
        return {
            duration: ANIM.CLEAR_CAULDRON_RISE,
            easing: Easing.easeOutBounce,
            onStart: () => {
                cauldronState.visible = true;
                cauldronState.sinking = false;
                cauldronState.y = startY;
                cauldronState.sinkProgress = 1;
            },
            onUpdate: (t, et) => {
                cauldronState.sinkProgress = 1 - et;
                cauldronState.y = startY + (endY - startY) * et;
            },
            onComplete: () => {
                cauldronState.y = endY;
                cauldronState.sinkProgress = 0;
                cauldronState.boilIntensity = 0;
                cauldronState.shakeX = 0;
                cauldronState.shakeY = 0;
            },
        };
    }

    // 大锅沸腾
    static createBoil(cauldronState, particleSystem, audio) {
        return {
            duration: ANIM.CLEAR_BOIL,
            onStart: () => {
                cauldronState.boilIntensity = 1;
                if (audio) audio.playBubble();
            },
            onUpdate: (t, et) => {
                const intensity = Math.sin(t * 15) * (1 - t);
                cauldronState.shakeX = intensity * 4;
                cauldronState.shakeY = intensity * 2;
                cauldronState.boilIntensity = 1 - t * 0.5;
            },
            onComplete: () => {
                cauldronState.shakeX = 0;
                cauldronState.shakeY = 0;
                cauldronState.boilIntensity = 0;
            },
        };
    }

    // 宝箱升起
    static createChestRise(chestState, startY, endY, particleSystem) {
        return {
            duration: ANIM.CLEAR_CHEST_RISE,
            easing: Easing.easeOutCubic,
            onStart: () => {
                chestState.visible = true;
                chestState.y = startY;
                chestState.alpha = 1;
                chestState.scale = 0.5;
                if (particleSystem) {
                    particleSystem.emitSparkle(
                        LAYOUT.CAULDRON_CENTER_X, startY, 10
                    );
                }
            },
            onUpdate: (t, et) => {
                chestState.y = startY + (endY - startY) * et;
                chestState.scale = 0.5 + 0.5 * et;
                // 间断发光芒
                if (Math.random() < 0.1 && particleSystem) {
                    particleSystem.emitSparkle(
                        LAYOUT.CAULDRON_CENTER_X + (Math.random() - 0.5) * 30,
                        chestState.y,
                        1
                    );
                }
            },
            onComplete: () => {
                chestState.y = endY;
                chestState.scale = 1;
            },
        };
    }

    // 宝箱渐消
    static createChestFade(chestState) {
        return {
            duration: ANIM.CLEAR_FADE,
            onUpdate: (t, et) => {
                chestState.alpha = 1 - et;
            },
            onComplete: () => {
                chestState.visible = false;
                chestState.alpha = 1;
            },
        };
    }
}
