/**
 * 输入控制模块
 * 处理鼠标、触摸等用户输入
 */

class InputManager {
    /**
     * 构造函数
     * @param {HTMLCanvasElement} canvas - 画布元素
     */
    constructor(canvas) {
        this.canvas = canvas;
        this.isMouseDown = false;
        this.mouseX = 0;
        this.mouseY = 0;
        this.touchId = null;
        
        this.onShoot = null;
        this.onAim = null;
        this.onMouseMove = null;
        
        this.lastShootTime = 0;
        this.shootCooldown = 300;
        
        this.setupEventListeners();
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.canvas.addEventListener('mouseleave', (e) => this.handleMouseLeave(e));
        
        this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
        this.canvas.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
        this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e));
        this.canvas.addEventListener('touchcancel', (e) => this.handleTouchEnd(e));
    }

    /**
     * 获取画布相对坐标
     * @param {number} clientX - 客户端x坐标
     * @param {number} clientY - 客户端y坐标
     * @returns {Object} 包含 x, y 的画布坐标
     */
    getCanvasCoordinates(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }

    /**
     * 处理鼠标移动
     * @param {MouseEvent} e - 鼠标事件
     */
    handleMouseMove(e) {
        const coords = this.getCanvasCoordinates(e.clientX, e.clientY);
        this.mouseX = coords.x;
        this.mouseY = coords.y;
        
        if (this.onMouseMove) {
            this.onMouseMove(this.mouseX, this.mouseY);
        }
        
        if (this.isMouseDown && this.onAim) {
            this.onAim(this.mouseX, this.mouseY);
        }
    }

    /**
     * 处理鼠标按下
     * @param {MouseEvent} e - 鼠标事件
     */
    handleMouseDown(e) {
        e.preventDefault();
        this.isMouseDown = true;
        
        const coords = this.getCanvasCoordinates(e.clientX, e.clientY);
        this.mouseX = coords.x;
        this.mouseY = coords.y;
        
        if (this.onAim) {
            this.onAim(this.mouseX, this.mouseY);
        }
    }

    /**
     * 处理鼠标抬起
     * @param {MouseEvent} e - 鼠标事件
     */
    handleMouseUp(e) {
        if (this.isMouseDown) {
            this.isMouseDown = false;
            this.tryShoot();
        }
    }

    /**
     * 处理鼠标离开
     * @param {MouseEvent} e - 鼠标事件
     */
    handleMouseLeave(e) {
        this.isMouseDown = false;
    }

    /**
     * 处理触摸开始
     * @param {TouchEvent} e - 触摸事件
     */
    handleTouchStart(e) {
        e.preventDefault();
        
        if (this.touchId === null && e.touches.length > 0) {
            const touch = e.touches[0];
            this.touchId = touch.identifier;
            this.isMouseDown = true;
            
            const coords = this.getCanvasCoordinates(touch.clientX, touch.clientY);
            this.mouseX = coords.x;
            this.mouseY = coords.y;
            
            if (this.onAim) {
                this.onAim(this.mouseX, this.mouseY);
            }
        }
    }

    /**
     * 处理触摸移动
     * @param {TouchEvent} e - 触摸事件
     */
    handleTouchMove(e) {
        e.preventDefault();
        
        for (let i = 0; i < e.touches.length; i++) {
            const touch = e.touches[i];
            if (touch.identifier === this.touchId) {
                const coords = this.getCanvasCoordinates(touch.clientX, touch.clientY);
                this.mouseX = coords.x;
                this.mouseY = coords.y;
                
                if (this.onMouseMove) {
                    this.onMouseMove(this.mouseX, this.mouseY);
                }
                
                if (this.isMouseDown && this.onAim) {
                    this.onAim(this.mouseX, this.mouseY);
                }
                break;
            }
        }
    }

    /**
     * 处理触摸结束
     * @param {TouchEvent} e - 触摸事件
     */
    handleTouchEnd(e) {
        for (let i = 0; i < e.changedTouches.length; i++) {
            const touch = e.changedTouches[i];
            if (touch.identifier === this.touchId) {
                this.touchId = null;
                if (this.isMouseDown) {
                    this.isMouseDown = false;
                    this.tryShoot();
                }
                break;
            }
        }
    }

    /**
     * 尝试发射（检查冷却时间）
     */
    tryShoot() {
        const now = Date.now();
        if (now - this.lastShootTime >= this.shootCooldown) {
            this.lastShootTime = now;
            if (this.onShoot) {
                this.onShoot(this.mouseX, this.mouseY);
            }
        }
    }

    /**
     * 获取当前鼠标位置
     * @returns {Object} 包含 x, y 的对象
     */
    getMousePosition() {
        return {
            x: this.mouseX,
            y: this.mouseY
        };
    }

    /**
     * 重置输入状态
     */
    reset() {
        this.isMouseDown = false;
        this.touchId = null;
    }

    /**
     * 计算发射角度
     * @param {number} shooterX - 发射器x坐标
     * @param {number} shooterY - 发射器y坐标
     * @returns {number} 发射角度（弧度）
     */
    calculateShootAngle(shooterX, shooterY) {
        const dx = this.mouseX - shooterX;
        const dy = this.mouseY - shooterY;
        
        let angle = Math.atan2(dy, dx);
        
        const minAngle = -Math.PI * 0.9;
        const maxAngle = -Math.PI * 0.1;
        angle = Utils.clamp(angle, minAngle, maxAngle);
        
        return angle;
    }

    /**
     * 设置射击回调
     * @param {Function} callback - 回调函数 (x, y) => void
     */
    setOnShoot(callback) {
        this.onShoot = callback;
    }

    /**
     * 设置瞄准回调
     * @param {Function} callback - 回调函数 (x, y) => void
     */
    setOnAim(callback) {
        this.onAim = callback;
    }

    /**
     * 设置鼠标移动回调
     * @param {Function} callback - 回调函数 (x, y) => void
     */
    setOnMouseMove(callback) {
        this.onMouseMove = callback;
    }
}
