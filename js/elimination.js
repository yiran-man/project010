/**
 * 消除和掉落逻辑模块
 * 核心算法：同色连通检测、悬空掉落检测
 */

class EliminationManager {
    /**
     * 构造函数
     * @param {GridManager} gridManager - 网格管理器
     */
    constructor(gridManager) {
        this.gridManager = gridManager;
        this.poppingBubbles = [];
        this.fallingBubbles = [];
    }

    /**
     * 检查从指定位置开始是否有可消除的泡泡
     * 使用深度优先搜索(DFS)找到所有连通的同色泡泡
     * @param {number} col - 起始列
     * @param {number} row - 起始行
     * @returns {Array} 可消除的泡泡数组
     */
    findMatchingBubbles(col, row) {
        const startBubble = this.gridManager.getBubble(col, row);
        if (!startBubble) return [];
        
        const targetColor = startBubble.color;
        const visited = new Set();
        const matchGroup = [];
        
        const stack = [{ col, row }];
        
        while (stack.length > 0) {
            const { col: c, row: r } = stack.pop();
            const key = `${c},${r}`;
            
            if (visited.has(key)) continue;
            
            const bubble = this.gridManager.getBubble(c, r);
            if (!bubble) continue;
            
            if (bubble.color === targetColor) {
                visited.add(key);
                matchGroup.push(bubble);
                
                const neighbors = this.gridManager.getNeighborPositions(c, r);
                for (const neighbor of neighbors) {
                    const nKey = `${neighbor.col},${neighbor.row}`;
                    if (!visited.has(nKey)) {
                        stack.push(neighbor);
                    }
                }
            }
        }
        
        if (matchGroup.length >= CONFIG.MIN_MATCH_COUNT) {
            return matchGroup;
        }
        
        return [];
    }

    /**
     * 开始消除动画
     * @param {Array} bubbles - 要消除的泡泡数组
     */
    startElimination(bubbles) {
        this.poppingBubbles = bubbles;
        
        for (const bubble of bubbles) {
            bubble.startPopAnimation();
        }
        
        return bubbles.length;
    }

    /**
     * 从网格中移除已消除的泡泡
     * @param {Array} bubbles - 已消除的泡泡数组
     */
    removeEliminatedBubbles(bubbles) {
        for (const bubble of bubbles) {
            this.gridManager.removeBubble(bubble.col, bubble.row);
        }
    }

    /**
     * 找到所有悬空的泡泡（不与顶部相连的泡泡）
     * 使用广度优先搜索(BFS)从顶部开始标记所有连接的泡泡
     * 未被标记的就是悬空的
     * @returns {Array} 悬空的泡泡数组
     */
    findFloatingBubbles() {
        const connected = new Set();
        const queue = [];
        
        for (let col = 0; col < CONFIG.COLS; col++) {
            const bubble = this.gridManager.getBubble(col, 0);
            if (bubble) {
                const key = `${col},0`;
                connected.add(key);
                queue.push({ col, row: 0 });
            }
        }
        
        while (queue.length > 0) {
            const { col, row } = queue.shift();
            const neighbors = this.gridManager.getNeighborPositions(col, row);
            
            for (const neighbor of neighbors) {
                const key = `${neighbor.col},${neighbor.row}`;
                if (!connected.has(key)) {
                    const bubble = this.gridManager.getBubble(neighbor.col, neighbor.row);
                    if (bubble) {
                        connected.add(key);
                        queue.push(neighbor);
                    }
                }
            }
        }
        
        const floating = [];
        const allBubbles = this.gridManager.getAllBubbles();
        
        for (const bubble of allBubbles) {
            const key = `${bubble.col},${bubble.row}`;
            if (!connected.has(key)) {
                floating.push(bubble);
            }
        }
        
        return floating;
    }

    /**
     * 开始掉落动画
     * @param {Array} bubbles - 要掉落的泡泡数组
     */
    startFalling(bubbles) {
        this.fallingBubbles = bubbles;
        
        for (const bubble of bubbles) {
            bubble.startFallAnimation();
            this.gridManager.removeBubble(bubble.col, bubble.row);
        }
        
        return bubbles.length;
    }

    /**
     * 检查是否有动画正在进行
     * @returns {boolean} 是否有动画进行中
     */
    hasActiveAnimations() {
        const allBubbles = this.gridManager.getAllBubbles();
        
        for (const bubble of allBubbles) {
            if (bubble.animationState) {
                return true;
            }
        }
        
        return false;
    }

    /**
     * 执行完整的消除和掉落流程
     * @param {number} col - 新放置泡泡的列
     * @param {number} row - 新放置泡泡的行
     * @returns {Object} 包含消除数量和掉落数量的对象
     */
    executeEliminationAndFall(col, row) {
        const matchedBubbles = this.findMatchingBubbles(col, row);
        let eliminatedCount = 0;
        let droppedCount = 0;
        
        if (matchedBubbles.length > 0) {
            eliminatedCount = matchedBubbles.length;
            this.removeEliminatedBubbles(matchedBubbles);
            
            const floatingBubbles = this.findFloatingBubbles();
            if (floatingBubbles.length > 0) {
                droppedCount = floatingBubbles.length;
                for (const bubble of floatingBubbles) {
                    this.gridManager.removeBubble(bubble.col, bubble.row);
                }
            }
            
            return {
                eliminated: eliminatedCount,
                dropped: droppedCount,
                eliminatedBubbles: matchedBubbles,
                droppedBubbles: floatingBubbles
            };
        }
        
        return {
            eliminated: 0,
            dropped: 0,
            eliminatedBubbles: [],
            droppedBubbles: []
        };
    }

    /**
     * 计算得分
     * @param {number} eliminatedCount - 消除的泡泡数量
     * @param {number} droppedCount - 掉落的泡泡数量
     * @returns {number} 总得分
     */
    calculateScore(eliminatedCount, droppedCount) {
        const eliminationScore = eliminatedCount * CONFIG.ELIMINATION_SCORE;
        const dropScore = droppedCount * CONFIG.DROP_SCORE;
        return eliminationScore + dropScore;
    }

    /**
     * 使用广度优先搜索找到所有连通的同色泡泡
     * 备用实现，与 DFS 功能相同
     * @param {number} startCol - 起始列
     * @param {number} startRow - 起始行
     * @returns {Array} 连通的泡泡数组
     */
    findMatchingBubblesBFS(startCol, startRow) {
        const startBubble = this.gridManager.getBubble(startCol, startRow);
        if (!startBubble) return [];
        
        const targetColor = startBubble.color;
        const visited = new Set();
        const matchGroup = [];
        const queue = [{ col: startCol, row: startRow }];
        
        visited.add(`${startCol},${startRow}`);
        
        while (queue.length > 0) {
            const { col, row } = queue.shift();
            const bubble = this.gridManager.getBubble(col, row);
            
            if (bubble && bubble.color === targetColor) {
                matchGroup.push(bubble);
                
                const neighbors = this.gridManager.getNeighborPositions(col, row);
                for (const neighbor of neighbors) {
                    const key = `${neighbor.col},${neighbor.row}`;
                    if (!visited.has(key)) {
                        visited.add(key);
                        queue.push(neighbor);
                    }
                }
            }
        }
        
        return matchGroup.length >= CONFIG.MIN_MATCH_COUNT ? matchGroup : [];
    }

    /**
     * 检查两个泡泡是否相邻
     * @param {Bubble} bubble1 - 第一个泡泡
     * @param {Bubble} bubble2 - 第二个泡泡
     * @returns {boolean} 是否相邻
     */
    areAdjacent(bubble1, bubble2) {
        if (!bubble1 || !bubble2) return false;
        
        const neighbors = this.gridManager.getNeighborPositions(bubble1.col, bubble1.row);
        
        for (const neighbor of neighbors) {
            if (neighbor.col === bubble2.col && neighbor.row === bubble2.row) {
                return true;
            }
        }
        
        return false;
    }

    /**
     * 获取所有颜色组（用于分析）
     * @returns {Object} 以颜色为键的泡泡分组
     */
    getColorGroups() {
        const groups = {};
        const allBubbles = this.gridManager.getAllBubbles();
        
        for (const bubble of allBubbles) {
            if (!groups[bubble.color]) {
                groups[bubble.color] = [];
            }
            groups[bubble.color].push(bubble);
        }
        
        return groups;
    }

    /**
     * 检查是否有可消除的组合
     * @returns {boolean} 是否存在可消除的组合
     */
    hasPossibleMatches() {
        const colorGroups = this.getColorGroups();
        
        for (const color in colorGroups) {
            const bubbles = colorGroups[color];
            if (bubbles.length >= CONFIG.MIN_MATCH_COUNT) {
                for (const bubble of bubbles) {
                    const matches = this.findMatchingBubbles(bubble.col, bubble.row);
                    if (matches.length >= CONFIG.MIN_MATCH_COUNT) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    }
}
