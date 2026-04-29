/**
 * 碰撞检测模块
 * 负责检测发射泡泡与已有泡泡和边界的碰撞
 */

class CollisionDetector {
    /**
     * 构造函数
     * @param {GridManager} gridManager - 网格管理器
     */
    constructor(gridManager) {
        this.gridManager = gridManager;
    }

    /**
     * 检测发射中的泡泡是否与其他泡泡碰撞
     * @param {Bubble} shootingBubble - 发射中的泡泡
     * @returns {Bubble|null} 碰撞到的泡泡，如果没有则返回 null
     */
    checkBubbleCollision(shootingBubble) {
        const allBubbles = this.gridManager.getAllBubbles();
        
        for (const bubble of allBubbles) {
            if (bubble.state === BubbleState.STATIC || 
                bubble.state === BubbleState.POPPING) {
                
                const dist = Utils.distance(
                    shootingBubble.x, shootingBubble.y,
                    bubble.x, bubble.y
                );
                
                if (dist <= shootingBubble.radius + bubble.radius) {
                    return bubble;
                }
            }
        }
        
        return null;
    }

    /**
     * 检测发射中的泡泡是否与顶部碰撞
     * @param {Bubble} shootingBubble - 发射中的泡泡
     * @returns {boolean} 是否碰撞
     */
    checkTopCollision(shootingBubble) {
        return shootingBubble.y - shootingBubble.radius <= 0;
    }

    /**
     * 检测发射中的泡泡是否与左右边界碰撞
     * @param {Bubble} shootingBubble - 发射中的泡泡
     * @returns {string|null} 'left', 'right' 或 null
     */
    checkWallCollision(shootingBubble) {
        if (shootingBubble.x - shootingBubble.radius <= 0) {
            return 'left';
        }
        if (shootingBubble.x + shootingBubble.radius >= CONFIG.CANVAS_WIDTH) {
            return 'right';
        }
        return null;
    }

    /**
     * 处理边界碰撞反弹
     * @param {Bubble} bubble - 泡泡对象
     * @param {string} wall - 碰撞的边界 'left' 或 'right'
     */
    handleWallCollision(bubble, wall) {
        if (wall === 'left') {
            bubble.x = bubble.radius;
            bubble.vx = Math.abs(bubble.vx);
        } else if (wall === 'right') {
            bubble.x = CONFIG.CANVAS_WIDTH - bubble.radius;
            bubble.vx = -Math.abs(bubble.vx);
        }
    }

    /**
     * 找到放置发射泡泡的最佳网格位置
     * 当发射泡泡碰撞时，找到最合适的网格位置放置
     * @param {Bubble} shootingBubble - 发射中的泡泡
     * @param {Bubble} collidedBubble - 碰撞到的泡泡（可选）
     * @returns {Object|null} 最佳位置 {col, row}，如果没有则返回 null
     */
    findAttachmentPosition(shootingBubble, collidedBubble = null) {
        if (collidedBubble) {
            return this.findPositionNearBubble(shootingBubble, collidedBubble);
        }
        
        if (this.checkTopCollision(shootingBubble)) {
            return this.findPositionAtTop(shootingBubble);
        }
        
        return this.findClosestEmptyPosition(shootingBubble);
    }

    /**
     * 在碰撞泡泡附近找到最佳放置位置
     * @param {Bubble} shootingBubble - 发射中的泡泡
     * @param {Bubble} collidedBubble - 碰撞到的泡泡
     * @returns {Object|null} 最佳位置
     */
    findPositionNearBubble(shootingBubble, collidedBubble) {
        const col = collidedBubble.col;
        const row = collidedBubble.row;
        
        const neighborPositions = this.gridManager.getNeighborPositions(col, row);
        
        let bestPos = null;
        let minDist = Infinity;
        
        for (const pos of neighborPositions) {
            if (this.gridManager.isEmpty(pos.col, pos.row)) {
                const gridPos = Utils.gridToCanvas(pos.col, pos.row);
                const dist = Utils.distance(
                    shootingBubble.x, shootingBubble.y,
                    gridPos.x, gridPos.y
                );
                
                if (dist < minDist) {
                    minDist = dist;
                    bestPos = pos;
                }
            }
        }
        
        if (bestPos) {
            return bestPos;
        }
        
        return this.findClosestEmptyPosition(shootingBubble);
    }

    /**
     * 在顶部找到最佳放置位置
     * @param {Bubble} shootingBubble - 发射中的泡泡
     * @returns {Object|null} 最佳位置
     */
    findPositionAtTop(shootingBubble) {
        let bestCol = 0;
        let minDist = Infinity;
        
        for (let col = 0; col < CONFIG.COLS; col++) {
            if (this.gridManager.isEmpty(col, 0)) {
                const pos = Utils.gridToCanvas(col, 0);
                const dist = Math.abs(shootingBubble.x - pos.x);
                
                if (dist < minDist) {
                    minDist = dist;
                    bestCol = col;
                }
            }
        }
        
        if (this.gridManager.isEmpty(bestCol, 0)) {
            return { col: bestCol, row: 0 };
        }
        
        return this.findClosestEmptyPosition(shootingBubble);
    }

    /**
     * 找到离发射泡泡最近的空网格位置
     * @param {Bubble} shootingBubble - 发射中的泡泡
     * @returns {Object|null} 最近的空位置
     */
    findClosestEmptyPosition(shootingBubble) {
        let bestPos = null;
        let minDist = Infinity;
        
        for (let row = 0; row < CONFIG.ROWS; row++) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                if (this.gridManager.isEmpty(col, row)) {
                    const pos = Utils.gridToCanvas(col, row);
                    const dist = Utils.distance(
                        shootingBubble.x, shootingBubble.y,
                        pos.x, pos.y
                    );
                    
                    const neighbors = this.gridManager.getNeighbors(col, row);
                    if (neighbors.length > 0 || row === 0) {
                        if (dist < minDist) {
                            minDist = dist;
                            bestPos = { col, row };
                        }
                    }
                }
            }
        }
        
        if (bestPos) {
            return bestPos;
        }
        
        for (let row = CONFIG.ROWS - 1; row >= 0; row--) {
            for (let col = 0; col < CONFIG.COLS; col++) {
                if (this.gridManager.isEmpty(col, row)) {
                    const neighbors = this.gridManager.getNeighbors(col, row);
                    if (neighbors.length > 0 || row === 0) {
                        return { col, row };
                    }
                }
            }
        }
        
        return null;
    }

    /**
     * 预测发射轨迹
     * 用于显示瞄准线，预测泡泡会落在哪里
     * @param {number} startX - 起始x坐标
     * @param {number} startY - 起始y坐标
     * @param {number} angle - 发射角度
     * @param {number} maxSteps - 最大预测步数
     * @returns {Array} 轨迹点数组 [{x, y}, ...]
     */
    predictTrajectory(startX, startY, angle, maxSteps = 100) {
        const trajectory = [];
        let x = startX;
        let y = startY;
        let vx = Math.cos(angle) * CONFIG.BUBBLE_SPEED;
        let vy = Math.sin(angle) * CONFIG.BUBBLE_SPEED;
        
        const tempBubble = {
            x: startX,
            y: startY,
            radius: CONFIG.BUBBLE_RADIUS,
            vx: vx,
            vy: vy
        };
        
        trajectory.push({ x: startX, y: startY });
        
        for (let i = 0; i < maxSteps; i++) {
            tempBubble.x += tempBubble.vx;
            tempBubble.y += tempBubble.vy;
            
            if (this.checkWallCollision(tempBubble)) {
                this.handleWallCollision(tempBubble, this.checkWallCollision(tempBubble));
            }
            
            if (this.checkTopCollision(tempBubble)) {
                trajectory.push({ x: tempBubble.x, y: tempBubble.y });
                break;
            }
            
            const collision = this.checkBubbleCollision(tempBubble);
            if (collision) {
                trajectory.push({ x: tempBubble.x, y: tempBubble.y });
                break;
            }
            
            if (tempBubble.y > CONFIG.CANVAS_HEIGHT) {
                break;
            }
            
            if (i % 2 === 0) {
                trajectory.push({ x: tempBubble.x, y: tempBubble.y });
            }
        }
        
        return trajectory;
    }

    /**
     * 预测发射泡泡最终会附着的位置
     * @param {number} startX - 起始x坐标
     * @param {number} startY - 起始y坐标
     * @param {number} angle - 发射角度
     * @returns {Object|null} 预测的网格位置 {col, row}
     */
    predictAttachmentPosition(startX, startY, angle) {
        const trajectory = this.predictTrajectory(startX, startY, angle, 200);
        
        if (trajectory.length > 0) {
            const lastPoint = trajectory[trajectory.length - 1];
            const tempBubble = {
                x: lastPoint.x,
                y: lastPoint.y,
                radius: CONFIG.BUBBLE_RADIUS
            };
            
            return this.findClosestEmptyPosition(tempBubble);
        }
        
        return null;
    }
}
