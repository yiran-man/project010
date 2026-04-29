/**
 * 关卡系统模块
 * 定义关卡配置、难度递增逻辑
 */

const Levels = {
    /**
     * 关卡配置
     * 每个关卡定义：
     * - name: 关卡名称
     * - rows: 初始泡泡行数
     * - colors: 使用的颜色数量
     * - shotsToDrop: 多少发射后下压
     * - description: 关卡描述
     */
    configs: [
        {
            id: 1,
            name: '初学者',
            rows: 3,
            colors: 4,
            shotsToDrop: 5,
            description: '简单上手，4种颜色',
            minMatch: 3
        },
        {
            id: 2,
            name: '进阶',
            rows: 4,
            colors: 5,
            shotsToDrop: 4,
            description: '更多泡泡，5种颜色',
            minMatch: 3
        },
        {
            id: 3,
            name: '专家',
            rows: 5,
            colors: 6,
            shotsToDrop: 3,
            description: '挑战模式，6种颜色',
            minMatch: 3
        }
    ],

    /**
     * 获取指定关卡的配置
     * @param {number} levelNumber - 关卡号（从1开始）
     * @returns {Object|null} 关卡配置
     */
    getConfig(levelNumber) {
        const index = levelNumber - 1;
        if (index >= 0 && index < this.configs.length) {
            return { ...this.configs[index] };
        }
        return null;
    },

    /**
     * 获取总关卡数
     * @returns {number} 总关卡数
     */
    getTotalLevels() {
        return this.configs.length;
    },

    /**
     * 检查是否是最后一关
     * @param {number} levelNumber - 当前关卡号
     * @returns {boolean} 是否是最后一关
     */
    isLastLevel(levelNumber) {
        return levelNumber >= this.configs.length;
    },

    /**
     * 生成关卡初始泡泡布局
     * @param {number} levelNumber - 关卡号
     * @param {GridManager} gridManager - 网格管理器
     */
    generateLevel(levelNumber, gridManager) {
        const config = this.getConfig(levelNumber);
        if (!config) return;
        
        gridManager.initializeGrid();
        
        const availableColors = CONFIG.COLORS.slice(0, config.colors);
        
        for (let row = 0; row < config.rows; row++) {
            const colsInRow = this.getColsInRow(row);
            
            for (let col = 0; col < colsInRow; col++) {
                if (Math.random() > 0.1) {
                    const color = Utils.randomChoice(availableColors);
                    const bubble = new Bubble(color);
                    gridManager.placeBubble(col, row, bubble);
                }
            }
        }
        
        this.ensurePossibleMatches(gridManager, availableColors);
    },

    /**
     * 获取指定行的列数
     * 六边形网格中，奇数行和偶数行的列数可能不同
     * @param {number} row - 行号
     * @returns {number} 列数
     */
    getColsInRow(row) {
        return CONFIG.COLS;
    },

    /**
     * 确保关卡中有可消除的组合
     * @param {GridManager} gridManager - 网格管理器
     * @param {Array} availableColors - 可用颜色数组
     */
    ensurePossibleMatches(gridManager, availableColors) {
        const eliminationManager = new EliminationManager(gridManager);
        
        if (eliminationManager.hasPossibleMatches()) {
            return;
        }
        
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                const bubble = gridManager.getBubble(col, row);
                if (bubble) {
                    const neighbors = gridManager.getNeighbors(col, row);
                    const sameColorNeighbors = neighbors.filter(n => n.color === bubble.color);
                    
                    if (sameColorNeighbors.length === 0) {
                        const targetColor = neighbors.length > 0 
                            ? neighbors[0].color 
                            : Utils.randomChoice(availableColors);
                        
                        bubble.color = targetColor;
                        return;
                    }
                }
            }
        }
    },

    /**
     * 生成随机关卡布局（用于无限模式）
     * @param {number} difficulty - 难度等级
     * @param {GridManager} gridManager - 网格管理器
     */
    generateRandomLevel(difficulty, gridManager) {
        gridManager.initializeGrid();
        
        const colors = Math.min(4 + difficulty, CONFIG.COLORS.length);
        const rows = Math.min(3 + difficulty, 6);
        const availableColors = CONFIG.COLORS.slice(0, colors);
        
        for (let row = 0; row < rows; row++) {
            const fillProbability = 0.7 + (difficulty * 0.05);
            
            for (let col = 0; col < CONFIG.COLS; col++) {
                if (Math.random() < fillProbability) {
                    const color = Utils.randomChoice(availableColors);
                    const bubble = new Bubble(color);
                    gridManager.placeBubble(col, row, bubble);
                }
            }
        }
    },

    /**
     * 检查关卡是否完成
     * @param {GridManager} gridManager - 网格管理器
     * @returns {boolean} 是否完成
     */
    isLevelComplete(gridManager) {
        return gridManager.isEmptyGrid();
    },

    /**
     * 计算关卡完成时的奖励分数
     * @param {number} levelNumber - 关卡号
     * @param {number} currentScore - 当前分数
     * @param {number} shotsUsed - 使用的发射次数
     * @returns {number} 奖励分数
     */
    calculateBonusScore(levelNumber, currentScore, shotsUsed) {
        const levelBonus = levelNumber * 100;
        const efficiencyBonus = Math.max(0, 500 - shotsUsed * 10);
        return levelBonus + efficiencyBonus;
    },

    /**
     * 获取关卡进度信息
     * @param {GridManager} gridManager - 网格管理器
     * @returns {Object} 进度信息
     */
    getProgress(gridManager) {
        const totalBubbles = gridManager.getAllBubbles().length;
        const totalSlots = CONFIG.ROWS * CONFIG.COLS;
        
        return {
            remainingBubbles: totalBubbles,
            totalSlots: totalSlots,
            progress: 1 - (totalBubbles / Math.max(1, totalSlots))
        };
    },

    /**
     * 序列化关卡数据
     * @param {number} levelNumber - 当前关卡
     * @param {number} score - 分数
     * @param {number} shotsCount - 发射计数
     * @param {GridManager} gridManager - 网格管理器
     * @returns {Object} 序列化数据
     */
    serialize(levelNumber, score, shotsCount, gridManager) {
        return {
            level: levelNumber,
            score: score,
            shotsCount: shotsCount,
            grid: gridManager.serialize()
        };
    },

    /**
     * 反序列化关卡数据
     * @param {Object} data - 序列化数据
     * @param {GridManager} gridManager - 网格管理器
     * @returns {Object} 恢复的关卡数据
     */
    deserialize(data, gridManager) {
        if (!data) return null;
        
        gridManager.deserialize(data.grid);
        
        return {
            level: data.level || 1,
            score: data.score || 0,
            shotsCount: data.shotsCount || 0
        };
    }
};
