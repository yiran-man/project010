/**
 * 游戏核心逻辑模块
 * 整合所有子模块，管理游戏状态和流程
 */

class Game {
    /**
     * 构造函数
     */
    constructor() {
        this.canvas = null;
        this.nextCanvas = null;
        this.gridManager = null;
        this.bubbleManager = null;
        this.collisionDetector = null;
        this.eliminationManager = null;
        this.renderer = null;
        this.inputManager = null;
        
        this.state = GameState.MENU;
        this.currentLevel = 1;
        this.score = 0;
        this.shotsCount = 0;
        this.shotsSinceDrop = 0;
        
        this.lastTime = 0;
        this.animationFrameId = null;
        this.isPaused = false;
        
        this.pendingElimination = null;
        this.eliminationPhase = 'none';
        this.animationStartTime = 0;
    }

    /**
     * 初始化游戏
     * @param {HTMLCanvasElement} canvas - 主画布
     * @param {HTMLCanvasElement} nextCanvas - 下一个泡泡画布
     */
    initialize(canvas, nextCanvas) {
        this.canvas = canvas;
        this.nextCanvas = nextCanvas;
        
        this.canvas.width = CONFIG.CANVAS_WIDTH;
        this.canvas.height = CONFIG.CANVAS_HEIGHT;
        
        this.gridManager = new GridManager();
        this.bubbleManager = new BubbleManager();
        this.collisionDetector = new CollisionDetector(this.gridManager);
        this.eliminationManager = new EliminationManager(this.gridManager);
        this.renderer = new Renderer(this.canvas, this.nextCanvas);
        this.inputManager = new InputManager(this.canvas);
        
        this.setupEventHandlers();
    }

    /**
     * 设置事件处理器
     */
    setupEventHandlers() {
        this.inputManager.setOnMouseMove((x, y) => {
            if (this.state === GameState.PLAYING && !this.bubbleManager.isBubbleFlying()) {
                this.renderer.updateAiming(
                    x, y, this.bubbleManager, this.collisionDetector
                );
            }
        });
        
        this.inputManager.setOnAim((x, y) => {
            if (this.state === GameState.PLAYING && !this.bubbleManager.isBubbleFlying()) {
                this.renderer.updateAiming(
                    x, y, this.bubbleManager, this.collisionDetector
                );
            }
        });
        
        this.inputManager.setOnShoot((x, y) => {
            if (this.state === GameState.PLAYING) {
                this.shoot();
            }
        });
    }

    /**
     * 开始新游戏
     * @param {number} level - 关卡号
     */
    startGame(level = 1) {
        this.currentLevel = level;
        this.score = 0;
        this.shotsCount = 0;
        this.shotsSinceDrop = 0;
        
        this.pendingElimination = null;
        this.eliminationPhase = 'none';
        this.animationStartTime = 0;
        
        Levels.generateLevel(level, this.gridManager);
        this.bubbleManager.initialize(this.gridManager);
        
        this.state = GameState.PLAYING;
        this.renderer.clearAnimations();
        
        this.updateUI();
        this.startGameLoop();
        
        this.saveProgress();
    }

    /**
     * 继续游戏（从存档）
     */
    continueGame() {
        const savedData = Utils.loadGame();
        if (savedData) {
            const restored = Levels.deserialize(savedData, this.gridManager);
            if (restored) {
                this.currentLevel = restored.level;
                this.score = restored.score;
                this.shotsCount = restored.shotsCount;
            }
            
            this.pendingElimination = null;
            this.eliminationPhase = 'none';
            this.animationStartTime = 0;
            
            this.bubbleManager.initialize(this.gridManager);
            
            this.state = GameState.PLAYING;
            this.renderer.clearAnimations();
            
            this.updateUI();
            this.startGameLoop();
        }
    }

    /**
     * 发射泡泡
     */
    shoot() {
        if (this.bubbleManager.isBubbleFlying()) return;
        if (this.eliminationPhase !== 'none') return;
        
        const { x: shooterX, y: shooterY } = this.bubbleManager.getShooterPosition();
        const angle = this.inputManager.calculateShootAngle(shooterX, shooterY);
        
        this.bubbleManager.shootCurrentBubble(angle);
        this.shotsCount++;
        this.shotsSinceDrop++;
        
        this.updateUI();
    }

    /**
     * 游戏主循环
     * @param {number} timestamp - 时间戳
     */
    gameLoop(timestamp) {
        if (this.state !== GameState.PLAYING) {
            this.animationFrameId = requestAnimationFrame((t) => this.gameLoop(t));
            return;
        }
        
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;
        
        this.update(deltaTime);
        this.render();
        
        this.animationFrameId = requestAnimationFrame((t) => this.gameLoop(t));
    }

    /**
     * 启动游戏循环
     */
    startGameLoop() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }
        this.lastTime = performance.now();
        this.animationFrameId = requestAnimationFrame((t) => this.gameLoop(t));
    }

    /**
     * 更新游戏状态
     * @param {number} deltaTime - 时间增量
     */
    update(deltaTime) {
        if (this.bubbleManager.isBubbleFlying()) {
            this.updateShootingBubble();
        }
        
        if (this.pendingElimination) {
            this.processElimination(deltaTime);
        }
        
        const allBubbles = this.gridManager.getAllBubbles();
        for (const bubble of allBubbles) {
            bubble.update(deltaTime);
        }
        
        if (this.bubbleManager.currentBubble) {
            this.bubbleManager.currentBubble.update(deltaTime);
        }
        if (this.bubbleManager.nextBubble) {
            this.bubbleManager.nextBubble.update(deltaTime);
        }
        
        this.renderer.updateAnimations(deltaTime);
    }

    /**
     * 更新发射中的泡泡
     */
    updateShootingBubble() {
        const bubble = this.bubbleManager.currentBubble;
        if (!bubble || bubble.state !== BubbleState.SHOOTING) return;
        
        const wallCollision = this.collisionDetector.checkWallCollision(bubble);
        if (wallCollision) {
            this.collisionDetector.handleWallCollision(bubble, wallCollision);
        }
        
        const bubbleCollision = this.collisionDetector.checkBubbleCollision(bubble);
        const topCollision = this.collisionDetector.checkTopCollision(bubble);
        
        if (bubbleCollision || topCollision) {
            const attachPos = this.collisionDetector.findAttachmentPosition(
                bubble, bubbleCollision
            );
            
            if (attachPos) {
                this.gridManager.placeBubble(attachPos.col, attachPos.row, bubble);
                
                this.pendingElimination = {
                    col: attachPos.col,
                    row: attachPos.row,
                    phase: 'check'
                };
                this.eliminationPhase = 'check';
            } else {
                this.bubbleManager.switchToNextBubble(this.gridManager);
            }
        }
    }

    /**
     * 处理消除流程
     * @param {number} deltaTime - 时间增量
     */
    processElimination(deltaTime) {
        if (!this.pendingElimination) return;
        
        const { col, row, phase } = this.pendingElimination;
        
        if (phase === 'check') {
            const result = this.eliminationManager.executeEliminationAndFall(col, row);
            
            if (result.eliminated > 0) {
                const pos = Utils.gridToCanvas(col, row);
                const centerX = pos.x;
                const centerY = pos.y;
                
                const eliminatedBubble = result.eliminatedBubbles?.[0];
                const color = eliminatedBubble?.color || CONFIG.COLORS[0];
                
                this.renderer.createPopParticles(centerX, centerY, color, result.eliminated * 5);
                
                const scoreGain = this.eliminationManager.calculateScore(
                    result.eliminated, result.dropped
                );
                this.score += scoreGain;
                
                if (scoreGain > 0) {
                    this.renderer.createScorePopup(centerX, centerY, scoreGain);
                }
                
                this.pendingElimination.phase = 'animate';
                this.eliminationPhase = 'animate';
                this.animationStartTime = performance.now();
                
                this.updateUI();
            } else {
                this.finishElimination();
            }
        } else if (phase === 'animate') {
            const animationDuration = 400;
            const elapsed = performance.now() - this.animationStartTime;
            
            if (elapsed >= animationDuration) {
                this.finishElimination();
            }
        }
    }

    /**
     * 完成消除流程
     */
    finishElimination() {
        this.bubbleManager.switchToNextBubble(this.gridManager);
        
        if (this.shotsSinceDrop >= CONFIG.SHOTS_TO_DROP) {
            this.shotsSinceDrop = 0;
            const hitBottom = this.gridManager.pushDown();
            
            if (hitBottom || this.gridManager.hasBubblesInLastRow()) {
                this.gameOver();
                return;
            }
        }
        
        if (Levels.isLevelComplete(this.gridManager)) {
            this.levelComplete();
            return;
        }
        
        this.pendingElimination = null;
        this.eliminationPhase = 'none';
        
        this.saveProgress();
    }

    /**
     * 渲染游戏画面
     */
    render() {
        this.renderer.render(
            this.gridManager,
            this.bubbleManager,
            this.collisionDetector
        );
    }

    /**
     * 关卡完成
     */
    levelComplete() {
        this.state = GameState.WIN;
        
        Utils.saveUnlockedLevel(this.currentLevel + 1);
        
        document.getElementById('win-level').textContent = this.currentLevel;
        document.getElementById('win-score').textContent = Utils.formatScore(this.score);
        
        this.showScreen('win-screen');
        
        Utils.clearGameData();
    }

    /**
     * 游戏结束
     */
    gameOver() {
        this.state = GameState.LOSE;
        
        document.getElementById('lose-level').textContent = this.currentLevel;
        document.getElementById('lose-score').textContent = Utils.formatScore(this.score);
        
        this.showScreen('lose-screen');
        
        Utils.clearGameData();
    }

    /**
     * 暂停游戏
     */
    pauseGame() {
        if (this.state === GameState.PLAYING) {
            this.state = GameState.PAUSED;
            this.showScreen('pause-screen');
        }
    }

    /**
     * 恢复游戏
     */
    resumeGame() {
        if (this.state === GameState.PAUSED) {
            this.state = GameState.PLAYING;
            this.showScreen('game-screen');
        }
    }

    /**
     * 重新开始当前关卡
     */
    restartLevel() {
        this.startGame(this.currentLevel);
        this.showScreen('game-screen');
    }

    /**
     * 下一关
     */
    nextLevel() {
        if (!Levels.isLastLevel(this.currentLevel)) {
            this.startGame(this.currentLevel + 1);
            this.showScreen('game-screen');
        } else {
            this.showScreen('start-screen');
        }
    }

    /**
     * 返回主菜单
     */
    goToMenu() {
        this.state = GameState.MENU;
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }
        this.showScreen('start-screen');
    }

    /**
     * 显示指定界面
     * @param {string} screenId - 界面ID
     */
    showScreen(screenId) {
        const screens = document.querySelectorAll('.screen');
        screens.forEach(screen => {
            screen.classList.remove('active');
        });
        
        const targetScreen = document.getElementById(screenId);
        if (targetScreen) {
            targetScreen.classList.add('active');
        }
    }

    /**
     * 更新UI显示
     */
    updateUI() {
        const levelDisplay = document.getElementById('level-display');
        const scoreDisplay = document.getElementById('score-display');
        const shotsDisplay = document.getElementById('shots-display');
        
        if (levelDisplay) {
            levelDisplay.textContent = this.currentLevel;
        }
        if (scoreDisplay) {
            scoreDisplay.textContent = Utils.formatScore(this.score);
        }
        if (shotsDisplay) {
            const remaining = CONFIG.SHOTS_TO_DROP - this.shotsSinceDrop;
            shotsDisplay.textContent = remaining;
        }
    }

    /**
     * 保存游戏进度
     */
    saveProgress() {
        const saveData = Levels.serialize(
            this.currentLevel,
            this.score,
            this.shotsCount,
            this.gridManager
        );
        Utils.saveGame(saveData);
    }

    /**
     * 检查是否有存档
     * @returns {boolean} 是否有存档
     */
    hasSaveData() {
        return Utils.loadGame() !== null;
    }

    /**
     * 获取已解锁的最高关卡
     * @returns {number} 已解锁的最高关卡
     */
    getUnlockedLevel() {
        return Utils.getUnlockedLevel();
    }
}
