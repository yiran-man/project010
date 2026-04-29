/**
 * 主入口文件
 * 初始化游戏，绑定UI事件
 */

document.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    
    const canvas = document.getElementById('game-canvas');
    const nextCanvas = document.getElementById('next-canvas');
    
    game.initialize(canvas, nextCanvas);
    
    setupUI(game);
    checkSaveData(game);
});

/**
 * 设置UI事件绑定
 * @param {Game} game - 游戏实例
 */
function setupUI(game) {
    const startBtn = document.getElementById('start-btn');
    const continueBtn = document.getElementById('continue-btn');
    const levelSelectBtn = document.getElementById('level-select-btn');
    
    const backBtn = document.getElementById('back-btn');
    
    const pauseBtn = document.getElementById('pause-btn');
    const restartBtn = document.getElementById('restart-btn');
    
    const resumeBtn = document.getElementById('resume-btn');
    const pauseRestartBtn = document.getElementById('pause-restart-btn');
    const menuBtn = document.getElementById('menu-btn');
    
    const nextLevelBtn = document.getElementById('next-level-btn');
    const winRestartBtn = document.getElementById('win-restart-btn');
    const winMenuBtn = document.getElementById('win-menu-btn');
    
    const loseRestartBtn = document.getElementById('lose-restart-btn');
    const loseMenuBtn = document.getElementById('lose-menu-btn');
    
    if (startBtn) {
        startBtn.addEventListener('click', () => {
            game.startGame(1);
            game.showScreen('game-screen');
        });
    }
    
    if (continueBtn) {
        continueBtn.addEventListener('click', () => {
            game.continueGame();
            game.showScreen('game-screen');
        });
    }
    
    if (levelSelectBtn) {
        levelSelectBtn.addEventListener('click', () => {
            showLevelSelect(game);
            game.showScreen('level-screen');
        });
    }
    
    if (backBtn) {
        backBtn.addEventListener('click', () => {
            game.showScreen('start-screen');
        });
    }
    
    if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
            game.pauseGame();
        });
    }
    
    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            showConfirmDialog('确定要重新开始当前关卡吗？', () => {
                game.restartLevel();
            });
        });
    }
    
    if (resumeBtn) {
        resumeBtn.addEventListener('click', () => {
            game.resumeGame();
        });
    }
    
    if (pauseRestartBtn) {
        pauseRestartBtn.addEventListener('click', () => {
            game.restartLevel();
        });
    }
    
    if (menuBtn) {
        menuBtn.addEventListener('click', () => {
            game.goToMenu();
            checkSaveData(game);
        });
    }
    
    if (nextLevelBtn) {
        nextLevelBtn.addEventListener('click', () => {
            game.nextLevel();
        });
    }
    
    if (winRestartBtn) {
        winRestartBtn.addEventListener('click', () => {
            game.restartLevel();
        });
    }
    
    if (winMenuBtn) {
        winMenuBtn.addEventListener('click', () => {
            game.goToMenu();
            checkSaveData(game);
        });
    }
    
    if (loseRestartBtn) {
        loseRestartBtn.addEventListener('click', () => {
            game.restartLevel();
        });
    }
    
    if (loseMenuBtn) {
        loseMenuBtn.addEventListener('click', () => {
            game.goToMenu();
            checkSaveData(game);
        });
    }
    
    document.addEventListener('keydown', (e) => {
        switch (e.key) {
            case 'Escape':
                if (game.state === GameState.PLAYING) {
                    game.pauseGame();
                } else if (game.state === GameState.PAUSED) {
                    game.resumeGame();
                }
                break;
            case ' ':
            case 'Enter':
                if (game.state === GameState.PLAYING) {
                    game.shoot();
                }
                break;
        }
    });
}

/**
 * 显示关卡选择界面
 * @param {Game} game - 游戏实例
 */
function showLevelSelect(game) {
    const levelGrid = document.getElementById('level-grid');
    if (!levelGrid) return;
    
    levelGrid.innerHTML = '';
    
    const unlockedLevel = game.getUnlockedLevel();
    const totalLevels = Levels.getTotalLevels();
    
    for (let i = 1; i <= totalLevels; i++) {
        const levelBtn = document.createElement('button');
        levelBtn.className = 'level-btn';
        
        const config = Levels.getConfig(i);
        const isUnlocked = i <= unlockedLevel;
        const isCompleted = i < unlockedLevel;
        
        if (isCompleted) {
            levelBtn.classList.add('completed');
            levelBtn.textContent = '✓';
            levelBtn.title = `${config.name} - 已完成`;
        } else if (isUnlocked) {
            levelBtn.classList.add('unlocked');
            levelBtn.textContent = i;
            levelBtn.title = `${config.name} - ${config.description}`;
        } else {
            levelBtn.classList.add('locked');
            levelBtn.textContent = '🔒';
            levelBtn.title = '完成上一关解锁';
        }
        
        if (isUnlocked) {
            levelBtn.addEventListener('click', () => {
                game.startGame(i);
                game.showScreen('game-screen');
            });
        }
        
        levelGrid.appendChild(levelBtn);
    }
}

/**
 * 检查是否有存档并更新UI
 * @param {Game} game - 游戏实例
 */
function checkSaveData(game) {
    const continueBtn = document.getElementById('continue-btn');
    
    if (game.hasSaveData()) {
        if (continueBtn) {
            continueBtn.style.display = 'block';
        }
    } else {
        if (continueBtn) {
            continueBtn.style.display = 'none';
        }
    }
}

/**
 * 显示确认对话框
 * @param {string} message - 确认消息
 * @param {Function} onConfirm - 确认回调
 */
function showConfirmDialog(message, onConfirm) {
    if (window.confirm(message)) {
        if (onConfirm) {
            onConfirm();
        }
    }
}

/**
 * 显示简单的提示信息
 * @param {string} message - 提示消息
 */
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    
    Object.assign(toast.style, {
        position: 'fixed',
        top: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '12px 24px',
        borderRadius: '8px',
        zIndex: '1000',
        animation: 'fadeInOut 2s ease-in-out'
    });
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 2000);
}

/**
 * 添加动画样式
 */
function addAnimationStyles() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeInOut {
            0% { opacity: 0; transform: translateX(-50%) translateY(-20px); }
            20% { opacity: 1; transform: translateX(-50%) translateY(0); }
            80% { opacity: 1; transform: translateX(-50%) translateY(0); }
            100% { opacity: 0; transform: translateX(-50%) translateY(-20px); }
        }
    `;
    document.head.appendChild(style);
}

addAnimationStyles();
