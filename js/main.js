(function () {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) {
        console.error('Canvas element not found');
        return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        console.error('Canvas 2D context not available');
        return;
    }

    const game = new Game(canvas, ctx);
    game.start();

    // 暴露到全局用于调试
    window.__game = game;
})();
