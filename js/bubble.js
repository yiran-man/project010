/**
 * 泡泡管理模块
 * 定义 Bubble 类，管理泡泡的属性和行为
 */

class Bubble {
    /**
     * 构造函数
     * @param {string} color - 泡泡颜色
     * @param {number} x - 初始x坐标（可选）
     * @param {number} y - 初始y坐标（可选）
     */
    constructor(color, x = 0, y = 0) {
        this.color = color;
        this.x = x;
        this.y = y;
        this.radius = CONFIG.BUBBLE_RADIUS;
        
        this.col = -1;
        this.row = -1;
        
        this.state = BubbleState.STATIC;
        
        this.vx = 0;
        this.vy = 0;
        
        this.animationState = null;
        this.animationProgress = 0;
        this.animationDuration = 0;
        this.animationStartX = 0;
        this.animationStartY = 0;
        this.targetX = 0;
        this.targetY = 0;
        
        this.opacity = 1;
        this.scale = 1;
        this.rotation = 0;
        
        this.glowIntensity = 0;
        this.pulsePhase = Math.random() * Math.PI * 2;
    }

    /**
     * 更新泡泡状态
     * @param {number} deltaTime - 时间增量（毫秒）
     */
    update(deltaTime) {
        this.pulsePhase += deltaTime * 0.003;
        
        if (this.state === BubbleState.SHOOTING) {
            this.x += this.vx;
            this.y += this.vy;
        }
        
        if (this.state === BubbleState.FALLING) {
            this.vy += CONFIG.GRAVITY;
            this.y += this.vy;
            this.opacity = Math.max(0, 1 - this.y / (CONFIG.CANVAS_HEIGHT + this.radius * 2));
        }
        
        if (this.animationState && this.animationProgress < 1) {
            this.animationProgress += deltaTime / this.animationDuration;
            
            if (this.animationProgress > 1) {
                this.animationProgress = 1;
            }
            
            const t = this.animationProgress;
            
            switch (this.animationState) {
                case 'popping':
                    this.scale = 1 + Math.sin(t * Math.PI) * 0.5;
                    this.opacity = 1 - t;
                    break;
                    
                case 'falling':
                    const fallT = Utils.easeInQuad(t);
                    this.y = this.animationStartY + fallT * (CONFIG.CANVAS_HEIGHT + this.radius);
                    this.opacity = 1 - t;
                    this.rotation = t * Math.PI * 2;
                    break;
                    
                case 'moving':
                    const moveT = Utils.easeOutQuad(t);
                    this.x = Utils.lerp(this.animationStartX, this.targetX, moveT);
                    this.y = Utils.lerp(this.animationStartY, this.targetY, moveT);
                    break;
            }
            
            if (this.animationProgress >= 1) {
                this.animationState = null;
            }
        }
        
        if (this.state === BubbleState.POPPING) {
            this.glowIntensity = Math.sin(this.pulsePhase) * 0.5 + 0.5;
        }
    }

    /**
     * 发射泡泡
     * @param {number} angle - 发射角度（弧度）
     * @param {number} speed - 发射速度
     */
    shoot(angle, speed = CONFIG.BUBBLE_SPEED) {
        this.state = BubbleState.SHOOTING;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
    }

    /**
     * 开始消除动画
     */
    startPopAnimation() {
        this.state = BubbleState.POPPING;
        this.animationState = 'popping';
        this.animationProgress = 0;
        this.animationDuration = CONFIG.POP_DURATION;
    }

    /**
     * 开始掉落动画
     */
    startFallAnimation() {
        this.state = BubbleState.FALLING;
        this.animationState = 'falling';
        this.animationProgress = 0;
        this.animationDuration = CONFIG.FALL_DURATION;
        this.animationStartY = this.y;
        this.vy = 0;
    }

    /**
     * 开始移动动画
     * @param {number} targetX - 目标x坐标
     * @param {number} targetY - 目标y坐标
     */
    startMoveAnimation(targetX, targetY) {
        this.animationState = 'moving';
        this.animationProgress = 0;
        this.animationDuration = CONFIG.MOVE_DURATION;
        this.animationStartX = this.x;
        this.animationStartY = this.y;
        this.targetX = targetX;
        this.targetY = targetY;
    }

    /**
     * 检查泡泡是否与边界碰撞
     * @returns {string|null} 碰撞的边界 'left' | 'right' | 'top' | null
     */
    checkWallCollision() {
        if (this.x - this.radius <= 0) {
            return 'left';
        }
        if (this.x + this.radius >= CONFIG.CANVAS_WIDTH) {
            return 'right';
        }
        if (this.y - this.radius <= 0) {
            return 'top';
        }
        return null;
    }

    /**
     * 处理边界碰撞反弹
     * @param {string} wall - 碰撞的边界
     */
    handleWallCollision(wall) {
        switch (wall) {
            case 'left':
                this.x = this.radius;
                this.vx = Math.abs(this.vx);
                break;
            case 'right':
                this.x = CONFIG.CANVAS_WIDTH - this.radius;
                this.vx = -Math.abs(this.vx);
                break;
            case 'top':
                this.y = this.radius;
                break;
        }
    }

    /**
     * 检查是否超出画布底部
     * @returns {boolean} 是否超出
     */
    isOutOfBounds() {
        return this.y - this.radius > CONFIG.CANVAS_HEIGHT;
    }

    /**
     * 检查泡泡是否在指定位置
     * @param {number} x - x坐标
     * @param {number} y - y坐标
     * @returns {boolean} 是否在该位置
     */
    containsPoint(x, y) {
        return Utils.distance(this.x, this.y, x, y) <= this.radius;
    }

    /**
     * 克隆泡泡
     * @returns {Bubble} 新的泡泡对象
     */
    clone() {
        const bubble = new Bubble(this.color, this.x, this.y);
        bubble.col = this.col;
        bubble.row = this.row;
        bubble.state = this.state;
        return bubble;
    }

    /**
     * 转换为简单对象（用于保存）
     * @returns {Object} 简单对象
     */
    toJSON() {
        return {
            color: this.color,
            x: this.x,
            y: this.y,
            col: this.col,
            row: this.row
        };
    }
}

/**
 * 泡泡管理器
 * 管理当前发射中的泡泡和下一个泡泡
 */
class BubbleManager {
    constructor() {
        this.currentBubble = null;
        this.nextBubble = null;
        this.availableColors = [...CONFIG.COLORS];
    }

    /**
     * 初始化
     * @param {GridManager} gridManager - 网格管理器
     */
    initialize(gridManager) {
        const availableColors = gridManager.getAvailableColors();
        this.availableColors = availableColors.length > 0 
            ? availableColors 
            : CONFIG.COLORS.slice(0, 4);
        
        this.currentBubble = this.createRandomBubble();
        this.nextBubble = this.createRandomBubble();
    }

    /**
     * 创建随机颜色的泡泡
     * @param {number} x - x坐标
     * @param {number} y - y坐标
     * @returns {Bubble} 新泡泡
     */
    createRandomBubble(x = 0, y = 0) {
        const color = Utils.randomChoice(this.availableColors);
        return new Bubble(color, x, y);
    }

    /**
     * 切换到下一个泡泡
     * @param {GridManager} gridManager - 网格管理器
     * @returns {Bubble} 新的当前泡泡
     */
    switchToNextBubble(gridManager) {
        this.currentBubble = this.nextBubble;
        
        const availableColors = gridManager.getAvailableColors();
        if (availableColors.length > 0) {
            this.availableColors = availableColors;
        }
        
        this.nextBubble = this.createRandomBubble();
        
        return this.currentBubble;
    }

    /**
     * 发射当前泡泡
     * @param {number} angle - 发射角度
     */
    shootCurrentBubble(angle) {
        if (this.currentBubble && this.currentBubble.state === BubbleState.STATIC) {
            this.currentBubble.shoot(angle);
        }
    }

    /**
     * 检查当前泡泡是否正在飞行
     * @returns {boolean} 是否正在飞行
     */
    isBubbleFlying() {
        return this.currentBubble && this.currentBubble.state === BubbleState.SHOOTING;
    }

    /**
     * 获取发射点位置
     * @returns {Object} 包含 x, y 的位置对象
     */
    getShooterPosition() {
        return {
            x: CONFIG.CANVAS_WIDTH / 2,
            y: CONFIG.CANVAS_HEIGHT - CONFIG.SHOOTER_Y_OFFSET
        };
    }

    /**
     * 更新可用颜色
     * @param {GridManager} gridManager - 网格管理器
     */
    updateAvailableColors(gridManager) {
        const availableColors = gridManager.getAvailableColors();
        if (availableColors.length > 0) {
            this.availableColors = availableColors;
        }
    }

    /**
     * 序列化（用于保存）
     * @returns {Object} 序列化数据
     */
    serialize() {
        return {
            currentBubble: this.currentBubble ? this.currentBubble.toJSON() : null,
            nextBubble: this.nextBubble ? this.nextBubble.toJSON() : null,
            availableColors: this.availableColors
        };
    }

    /**
     * 反序列化
     * @param {Object} data - 序列化数据
     */
    deserialize(data) {
        if (!data) return;
        
        this.availableColors = data.availableColors || [...CONFIG.COLORS];
        
        if (data.currentBubble) {
            this.currentBubble = new Bubble(
                data.currentBubble.color,
                data.currentBubble.x,
                data.currentBubble.y
            );
            this.currentBubble.col = data.currentBubble.col;
            this.currentBubble.row = data.currentBubble.row;
        }
        
        if (data.nextBubble) {
            this.nextBubble = new Bubble(
                data.nextBubble.color,
                data.nextBubble.x,
                data.nextBubble.y
            );
        }
    }
}
