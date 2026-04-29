/**
 * 工具函数模块
 * 包含常用的数学工具、几何计算等辅助函数
 */

const Utils = {
    /**
     * 计算两点之间的距离
     * @param {number} x1 - 第一个点的x坐标
     * @param {number} y1 - 第一个点的y坐标
     * @param {number} x2 - 第二个点的x坐标
     * @param {number} y2 - 第二个点的y坐标
     * @returns {number} 两点之间的距离
     */
    distance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    },

    /**
     * 计算从起点到终点的角度（弧度）
     * @param {number} x1 - 起点x坐标
     * @param {number} y1 - 起点y坐标
     * @param {number} x2 - 终点x坐标
     * @param {number} y2 - 终点y坐标
     * @returns {number} 角度（弧度）
     */
    angle(x1, y1, x2, y2) {
        return Math.atan2(y2 - y1, x2 - x1);
    },

    /**
     * 角度转弧度
     * @param {number} degrees - 角度值
     * @returns {number} 弧度值
     */
    toRadians(degrees) {
        return degrees * Math.PI / 180;
    },

    /**
     * 弧度转角度
     * @param {number} radians - 弧度值
     * @returns {number} 角度值
     */
    toDegrees(radians) {
        return radians * 180 / Math.PI;
    },

    /**
     * 限制数值在指定范围内
     * @param {number} value - 要限制的值
     * @param {number} min - 最小值
     * @param {number} max - 最大值
     * @returns {number} 限制后的值
     */
    clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    },

    /**
     * 随机选择数组中的一个元素
     * @param {Array} array - 输入数组
     * @returns {*} 随机选择的元素
     */
    randomChoice(array) {
        return array[Math.floor(Math.random() * array.length)];
    },

    /**
     * 生成随机整数
     * @param {number} min - 最小值（包含）
     * @param {number} max - 最大值（包含）
     * @returns {number} 随机整数
     */
    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    /**
     * 线性插值
     * @param {number} start - 起始值
     * @param {number} end - 结束值
     * @param {number} t - 插值参数 (0-1)
     * @returns {number} 插值结果
     */
    lerp(start, end, t) {
        return start + (end - start) * t;
    },

    /**
     * 缓动函数 -  easeOutQuad
     * @param {number} t - 时间参数 (0-1)
     * @returns {number} 缓动后的值
     */
    easeOutQuad(t) {
        return t * (2 - t);
    },

    /**
     * 缓动函数 - easeInOutQuad
     * @param {number} t - 时间参数 (0-1)
     * @returns {number} 缓动后的值
     */
    easeInOutQuad(t) {
        return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    },

    /**
     * 检查两个圆是否相交
     * @param {number} x1 - 第一个圆的x中心
     * @param {number} y1 - 第一个圆的y中心
     * @param {number} r1 - 第一个圆的半径
     * @param {number} x2 - 第二个圆的x中心
     * @param {number} y2 - 第二个圆的y中心
     * @param {number} r2 - 第二个圆的半径
     * @returns {boolean} 是否相交
     */
    circlesIntersect(x1, y1, r1, x2, y2, r2) {
        const dist = this.distance(x1, y1, x2, y2);
        return dist < r1 + r2;
    },

    /**
     * 获取六边形网格中相邻单元格的偏移量
     * 六边形网格中，奇数行和偶数行的邻居位置不同
     * @param {number} row - 当前行
     * @returns {Array} 相邻单元格的偏移量数组 [dx, dy]
     */
    getHexNeighbors(row) {
        if (row % 2 === 0) {
            // 偶数行
            return [
                [-1, 0],  // 左上
                [1, 0],   // 右上
                [-1, 1],  // 左
                [1, 1],   // 右
                [0, -1],  // 上
                [0, 1]    // 下
            ];
        } else {
            // 奇数行
            return [
                [-1, 0],  // 左上
                [1, 0],   // 右上
                [0, -1],  // 上左
                [0, 1],   // 下左
                [1, -1],  // 上右
                [1, 1]    // 下右
            ];
        }
    },

    /**
     * 将网格坐标转换为画布坐标
     * @param {number} col - 列索引
     * @param {number} row - 行索引
     * @returns {Object} 包含 x, y 坐标的对象
     */
    gridToCanvas(col, row) {
        const offsetX = row % 2 === 0 ? 0 : CONFIG.HORIZONTAL_SPACING / 2;
        const x = col * CONFIG.HORIZONTAL_SPACING + CONFIG.BUBBLE_RADIUS + offsetX;
        const y = row * CONFIG.VERTICAL_SPACING + CONFIG.BUBBLE_RADIUS;
        return { x, y };
    },

    /**
     * 将画布坐标转换为网格坐标
     * @param {number} x - 画布x坐标
     * @param {number} y - 画布y坐标
     * @returns {Object|null} 包含 col, row 的网格坐标，或 null 如果超出范围
     */
    canvasToGrid(x, y) {
        const row = Math.floor(y / CONFIG.VERTICAL_SPACING);
        const offsetX = row % 2 === 0 ? 0 : CONFIG.HORIZONTAL_SPACING / 2;
        const col = Math.floor((x - offsetX) / CONFIG.HORIZONTAL_SPACING);
        
        if (row >= 0 && row < CONFIG.ROWS && col >= 0 && col < CONFIG.COLS) {
            return { col, row };
        }
        return null;
    },

    /**
     * 保存游戏进度到 localStorage
     * @param {Object} gameData - 游戏数据对象
     */
    saveGame(gameData) {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(gameData));
        } catch (e) {
            console.warn('无法保存游戏进度:', e);
        }
    },

    /**
     * 从 localStorage 加载游戏进度
     * @returns {Object|null} 游戏数据对象，如果没有保存则返回 null
     */
    loadGame() {
        try {
            const data = localStorage.getItem(CONFIG.STORAGE_KEY);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.warn('无法加载游戏进度:', e);
            return null;
        }
    },

    /**
     * 保存已解锁的关卡
     * @param {number} level - 最高解锁的关卡
     */
    saveUnlockedLevel(level) {
        try {
            const current = localStorage.getItem(CONFIG.UNLOCKED_LEVELS_KEY);
            const unlocked = current ? Math.max(parseInt(current), level) : level;
            localStorage.setItem(CONFIG.UNLOCKED_LEVELS_KEY, unlocked.toString());
        } catch (e) {
            console.warn('无法保存关卡进度:', e);
        }
    },

    /**
     * 获取已解锁的最高关卡
     * @returns {number} 已解锁的最高关卡
     */
    getUnlockedLevel() {
        try {
            const data = localStorage.getItem(CONFIG.UNLOCKED_LEVELS_KEY);
            return data ? parseInt(data) : 1;
        } catch (e) {
            return 1;
        }
    },

    /**
     * 清除所有保存的游戏数据
     */
    clearGameData() {
        try {
            localStorage.removeItem(CONFIG.STORAGE_KEY);
            localStorage.removeItem(CONFIG.UNLOCKED_LEVELS_KEY);
        } catch (e) {
            console.warn('无法清除游戏数据:', e);
        }
    },

    /**
     * 格式化分数显示
     * @param {number} score - 分数值
     * @returns {string} 格式化后的分数字符串
     */
    formatScore(score) {
        return score.toLocaleString();
    }
};
