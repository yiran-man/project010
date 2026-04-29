/**
 * 网格管理模块
 * 负责管理六边形网格的布局、泡泡的放置和移除
 */

class GridManager {
    constructor() {
        this.grid = [];
        this.initializeGrid();
    }

    /**
     * 初始化网格
     * 创建一个二维数组表示网格，每个元素为 null 表示空位置
     */
    initializeGrid() {
        this.grid = [];
        for (let row = 0; row < CONFIG.ROWS; row++) {
            this.grid[row] = [];
            for (let col = 0; col < CONFIG.COLS; col++) {
                this.grid[row][col] = null;
            }
        }
    }

    /**
     * 在指定位置放置泡泡
     * @param {number} col - 列索引
     * @param {number} row - 行索引
     * @param {Bubble} bubble - 泡泡对象
     * @returns {boolean} 是否成功放置
     */
    placeBubble(col, row, bubble) {
        if (this.isValidPosition(col, row)) {
            this.grid[row][col] = bubble;
            bubble.col = col;
            bubble.row = row;
            bubble.state = BubbleState.STATIC;
            const pos = Utils.gridToCanvas(col, row);
            bubble.x = pos.x;
            bubble.y = pos.y;
            return true;
        }
        return false;
    }

    /**
     * 从网格中移除泡泡
     * @param {number} col - 列索引
     * @param {number} row - 行索引
     * @returns {Bubble|null} 被移除的泡泡，如果位置为空则返回 null
     */
    removeBubble(col, row) {
        if (this.isValidPosition(col, row) && this.grid[row][col]) {
            const bubble = this.grid[row][col];
            this.grid[row][col] = null;
            return bubble;
        }
        return null;
    }

    /**
     * 获取指定位置的泡泡
     * @param {number} col - 列索引
     * @param {number} row - 行索引
     * @returns {Bubble|null} 泡泡对象，如果位置为空则返回 null
     */
    getBubble(col, row) {
        if (this.isValidPosition(col, row)) {
            return this.grid[row][col];
        }
        return null;
    }

    /**
     * 检查位置是否在网格范围内
     * @param {number} col - 列索引
     * @param {number} row - 行索引
     * @returns {boolean} 是否在有效范围内
     */
    isValidPosition(col, row) {
        return col >= 0 && col < CONFIG.COLS && row >= 0 && row < CONFIG.ROWS;
    }

    /**
     * 检查位置是否为空
     * @param {number} col - 列索引
     * @param {number} row - 行索引
     * @returns {boolean} 是否为空
     */
    isEmpty(col, row) {
        return this.isValidPosition(col, row) && this.grid[row][col] === null;
    }

    /**
     * 获取指定位置的所有相邻泡泡
     * @param {number} col - 列索引
     * @param {number} row - 行索引
     * @returns {Array} 相邻泡泡对象数组
     */
    getNeighbors(col, row) {
        const neighbors = [];
        const offsets = Utils.getHexNeighbors(row);
        
        for (const [dc, dr] of offsets) {
            const newCol = col + dc;
            const newRow = row + dr;
            
            if (this.isValidPosition(newCol, newRow)) {
                const bubble = this.grid[newRow][newCol];
                if (bubble) {
                    neighbors.push(bubble);
                }
            }
        }
        
        return neighbors;
    }

    /**
     * 获取指定位置的所有相邻网格坐标
     * @param {number} col - 列索引
     * @param {number} row - 行索引
     * @returns {Array} 相邻网格坐标数组 [{col, row}, ...]
     */
    getNeighborPositions(col, row) {
        const positions = [];
        const offsets = Utils.getHexNeighbors(row);
        
        for (const [dc, dr] of offsets) {
            const newCol = col + dc;
            const newRow = row + dr;
            
            if (this.isValidPosition(newCol, newRow)) {
                positions.push({ col: newCol, row: newRow });
            }
        }
        
        return positions;
    }

    /**
     * 找到放置发射泡泡的最佳网格位置
     * 当发射的泡泡与已有泡泡碰撞时，找到合适的网格位置放置
     * @param {number} x - 碰撞点的x坐标
     * @param {number} y - 碰撞点的y坐标
     * @returns {Object|null} 最佳位置 {col, row}，如果没有可用位置则返回 null
     */
    findBestGridPosition(x, y) {
        let bestPos = null;
        let minDist = Infinity;
        
        for (let row = 0; row < CONFIG.ROWS; row++) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                if (this.isEmpty(col, row)) {
                    const pos = Utils.gridToCanvas(col, row);
                    const dist = Utils.distance(x, y, pos.x, pos.y);
                    
                    const neighbors = this.getNeighbors(col, row);
                    if (neighbors.length > 0 || row === 0) {
                        if (dist < minDist) {
                            minDist = dist;
                            bestPos = { col, row };
                        }
                    }
                }
            }
        }
        
        return bestPos;
    }

    /**
     * 找到离指定坐标最近的空网格位置
     * @param {number} x - x坐标
     * @param {number} y - y坐标
     * @returns {Object|null} 最近的空位置 {col, row}
     */
    findClosestEmptyPosition(x, y) {
        let bestPos = null;
        let minDist = Infinity;
        
        for (let row = 0; row < CONFIG.ROWS; row++) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                if (this.isEmpty(col, row)) {
                    const pos = Utils.gridToCanvas(col, row);
                    const dist = Utils.distance(x, y, pos.x, pos.y);
                    
                    if (dist < minDist) {
                        minDist = dist;
                        bestPos = { col, row };
                    }
                }
            }
        }
        
        return bestPos;
    }

    /**
     * 将所有泡泡向下移动一行
     * 用于每发射5个泡泡后的下压机制
     * @returns {boolean} 如果有泡泡触底则返回 true（游戏结束）
     */
    pushDown() {
        let hitBottom = false;
        
        for (let row = CONFIG.ROWS - 1; row >= 0; row--) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                const bubble = this.grid[row][col];
                if (bubble) {
                    if (row + 1 >= CONFIG.ROWS) {
                        hitBottom = true;
                    } else if (this.isEmpty(col, row + 1)) {
                        this.grid[row][col] = null;
                        this.grid[row + 1][col] = bubble;
                        bubble.row = row + 1;
                        const pos = Utils.gridToCanvas(col, row + 1);
                        bubble.targetX = pos.x;
                        bubble.targetY = pos.y;
                        bubble.animationState = 'moving';
                        bubble.animationProgress = 0;
                    }
                }
            }
        }
        
        return hitBottom;
    }

    /**
     * 获取网格中所有泡泡
     * @returns {Array} 所有泡泡对象数组
     */
    getAllBubbles() {
        const bubbles = [];
        for (let row = 0; row < CONFIG.ROWS; row++) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                if (this.grid[row][col]) {
                    bubbles.push(this.grid[row][col]);
                }
            }
        }
        return bubbles;
    }

    /**
     * 检查网格是否为空
     * @returns {boolean} 网格是否为空
     */
    isEmptyGrid() {
        for (let row = 0; row < CONFIG.ROWS; row++) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                if (this.grid[row][col]) {
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * 检查最后一行是否有泡泡
     * @returns {boolean} 最后一行是否有泡泡
     */
    hasBubblesInLastRow() {
        const lastRow = CONFIG.ROWS - 1;
        for (let col = 0; col < CONFIG.COLS; col++) {
            if (this.grid[lastRow][col]) {
                return true;
            }
        }
        return false;
    }

    /**
     * 统计指定颜色的泡泡数量
     * @param {string} color - 颜色值
     * @returns {number} 数量
     */
    countBubblesByColor(color) {
        let count = 0;
        for (let row = 0; row < CONFIG.ROWS; row++) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                if (this.grid[row][col] && this.grid[row][col].color === color) {
                    count++;
                }
            }
        }
        return count;
    }

    /**
     * 获取当前可用的颜色（网格中存在的颜色）
     * @returns {Array} 颜色数组
     */
    getAvailableColors() {
        const colors = new Set();
        for (let row = 0; row < CONFIG.ROWS; row++) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                if (this.grid[row][col]) {
                    colors.add(this.grid[row][col].color);
                }
            }
        }
        return Array.from(colors);
    }

    /**
     * 序列化网格数据（用于保存）
     * @returns {Array} 网格数据数组
     */
    serialize() {
        const data = [];
        for (let row = 0; row < CONFIG.ROWS; row++) {
            data[row] = [];
            for (let col = 0; col < CONFIG.COLS; col++) {
                const bubble = this.grid[row][col];
                data[row][col] = bubble ? { color: bubble.color } : null;
            }
        }
        return data;
    }

    /**
     * 从数据反序列化网格
     * @param {Array} data - 网格数据
     */
    deserialize(data) {
        this.initializeGrid();
        if (!data) return;
        
        for (let row = 0; row < data.length && row < CONFIG.ROWS; row++) {
            for (let col = 0; col < data[row].length && col < CONFIG.COLS; col++) {
                if (data[row][col]) {
                    const bubble = new Bubble(data[row][col].color);
                    this.placeBubble(col, row, bubble);
                }
            }
        }
    }
}
