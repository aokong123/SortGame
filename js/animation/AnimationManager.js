// 缓动函数库
const Easing = {
    linear: (t) => t,
    easeInQuad: (t) => t * t,
    easeOutQuad: (t) => t * (2 - t),
    easeInOutQuad: (t) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
    easeOutCubic: (t) => (--t) * t * t + 1,
    easeOutBack: (t) => {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    easeOutBounce: (t) => {
        const n1 = 7.5625;
        const d1 = 2.75;
        if (t < 1 / d1) return n1 * t * t;
        else if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
        else if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
        else return n1 * (t -= 2.625 / d1) * t + 0.984375;
    },
    easeInElastic: (t) => {
        if (t === 0 || t === 1) return t;
        return -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 10.75) * (2 * Math.PI) / 3);
    },
};

class AnimationManager {
    constructor() {
        this.sequence = [];
        this.currentIndex = -1;
        this.running = false;
        this.currentStepStartTime = 0;
        this.parallelSteps = [];
        this.parallelRemaining = 0;
        this._onCompleteCallback = null;
    }

    get isAnimating() {
        return this.running || this.currentIndex < this.sequence.length - 1;
    }

    get hasActiveAnimations() {
        return this.running;
    }

    // 添加单个动画步骤
    enqueue(animStep) {
        this.sequence.push({ type: 'single', ...animStep });
    }

    // 添加并行动画组
    enqueueParallel(animSteps) {
        this.sequence.push({ type: 'parallel', steps: animSteps });
    }

    // 添加延迟
    delay(ms) {
        this.sequence.push({ type: 'single', duration: ms });
    }

    // 开始执行队列
    start(onAllComplete) {
        this._onCompleteCallback = onAllComplete || null;
        this.currentIndex = -1;
        this.running = true;
        this._advanceToNext();
    }

    _advanceToNext() {
        this.currentIndex++;
        if (this.currentIndex >= this.sequence.length) {
            this.running = false;
            if (this._onCompleteCallback) {
                const cb = this._onCompleteCallback;
                this._onCompleteCallback = null;
                cb();
            }
            return;
        }
        this.currentStepStartTime = performance.now();
        const step = this.sequence[this.currentIndex];

        if (step.type === 'parallel') {
            this.parallelSteps = step.steps.map(s => ({
                ...s,
                startTime: performance.now(),
                completed: false,
            }));
            this.parallelRemaining = this.parallelSteps.length;

            // 调用所有子步骤的 onStart
            for (const ps of this.parallelSteps) {
                if (ps.onStart) ps.onStart();
            }

            if (step.onStart) step.onStart();
        } else {
            if (step.onStart) step.onStart();
        }
    }

    update(dt) {
        if (!this.running) return;

        const now = performance.now();
        const step = this.sequence[this.currentIndex];
        if (!step) return;

        if (step.type === 'parallel') {
            let allDone = true;
            for (const ps of this.parallelSteps) {
                if (ps.completed) continue;
                const elapsed = now - ps.startTime;
                const rawProgress = Math.min(1, elapsed / ps.duration);
                const easing = ps.easing || Easing.linear;
                const easedProgress = easing(rawProgress);

                if (ps.onUpdate) {
                    ps.onUpdate(rawProgress, easedProgress);
                }

                if (rawProgress >= 1) {
                    ps.completed = true;
                    this.parallelRemaining--;
                    if (ps.onComplete) ps.onComplete();
                } else {
                    allDone = false;
                }
            }

            if (allDone) {
                if (step.onComplete) step.onComplete();
                this._advanceToNext();
            }
        } else {
            const elapsed = now - this.currentStepStartTime;
            const duration = step.duration || 0;
            const rawProgress = Math.min(1, duration > 0 ? elapsed / duration : 1);
            const easing = step.easing || Easing.linear;
            const easedProgress = easing(rawProgress);

            if (step.onUpdate) {
                step.onUpdate(rawProgress, easedProgress);
            }

            if (rawProgress >= 1) {
                if (step.onComplete) step.onComplete();
                this._advanceToNext();
            }
        }
    }

    clear() {
        this.sequence = [];
        this.currentIndex = -1;
        this.running = false;
        this.parallelSteps = [];
        this.parallelRemaining = 0;
        this._onCompleteCallback = null;
    }

    // 立即跳到结束
    skipToEnd() {
        while (this.running) {
            const step = this.sequence[this.currentIndex];
            if (!step) break;
            if (step.type === 'parallel') {
                for (const ps of this.parallelSteps) {
                    if (!ps.completed) {
                        const easing = ps.easing || Easing.linear;
                        if (ps.onUpdate) ps.onUpdate(1, easing(1));
                        if (ps.onComplete) ps.onComplete();
                        ps.completed = true;
                    }
                }
                if (step.onComplete) step.onComplete();
            } else {
                const easing = step.easing || Easing.linear;
                if (step.onUpdate) step.onUpdate(1, easing(1));
                if (step.onComplete) step.onComplete();
            }
            this._advanceToNext();
        }
    }
}
