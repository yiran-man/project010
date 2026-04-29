/**
 * 渲染系统模块
 * 负责Canvas绘制、动画渲染
 */

class Renderer {
    /**
     * 构造函数
     * @param {HTMLCanvasElement} canvas - 主画布元素
     * @param {HTMLCanvasElement} nextCanvas - 下一个泡泡预览画布
     */
    constructor(canvas, nextCanvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.nextCanvas = nextCanvas;
        this.nextCtx = nextCanvas.getContext('2d');
        
        this.trajectoryPoints = [];
        this.aimingAngle = -Math.PI / 2;
        
        this.particles = [];
        this.scorePopups = [];
    }

    /**
     * 清除主画布
     */
    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * 绘制单个泡泡
     * @param {Bubble} bubble - 泡泡对象
     */
    drawBubble(bubble) {
        if (!bubble) return;
        
        const { x, y, radius, color, opacity, scale, rotation } = bubble;
        
        this.ctx.save();
        this.ctx.globalAlpha = opacity;
        this.ctx.translate(x, y);
        
        if (rotation !== 0) {
            this.ctx.rotate(rotation);
        }
        
        if (scale !== 1) {
            this.ctx.scale(scale, scale);
        }
        
        const gradient = this.ctx.createRadialGradient(
            -radius * 0.3, -radius * 0.3, 0,
            0, 0, radius
        );
        
        gradient.addColorStop(0, this.lightenColor(color, 30));
        gradient.addColorStop(0.7, color);
        gradient.addColorStop(1, this.darkenColor(color, 30));
        
        this.ctx.beginPath();
        this.ctx.arc(0, 0, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = gradient;
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(-radius * 0.3, -radius * 0.3, radius * 0.3, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.fill();
        
        if (bubble.glowIntensity > 0) {
            this.ctx.beginPath();
            this.ctx.arc(0, 0, radius + 5, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(255, 255, 255, ${bubble.glowIntensity * 0.3})`;
            this.ctx.fill();
        }
        
        this.ctx.restore();
    }

    /**
     * 绘制网格中的所有泡泡
     * @param {GridManager} gridManager - 网格管理器
     */
    drawGrid(gridManager) {
        const allBubbles = gridManager.getAllBubbles();
        
        for (const bubble of allBubbles) {
            this.drawBubble(bubble);
        }
    }

    /**
     * 绘制发射中的泡泡
     * @param {Bubble} bubble - 发射中的泡泡
     */
    drawShootingBubble(bubble) {
        if (!bubble || bubble.state !== BubbleState.SHOOTING) return;
        this.drawBubble(bubble);
    }

    /**
     * 绘制发射器
     * @param {BubbleManager} bubbleManager - 泡泡管理器
     */
    drawShooter(bubbleManager) {
        const { x, y } = bubbleManager.getShooterPosition();
        const bubble = bubbleManager.currentBubble;
        
        if (bubble) {
            bubble.x = x;
            bubble.y = y;
            this.drawBubble(bubble);
        }
        
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(this.aimingAngle);
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.fillRect(-10, -20, 20, 40);
        
        this.ctx.restore();
    }

    /**
     * 绘制瞄准线和轨迹预测
     * @param {CollisionDetector} collisionDetector - 碰撞检测器
     * @param {BubbleManager} bubbleManager - 泡泡管理器
     */
    drawAimingLine(collisionDetector, bubbleManager) {
        if (!this.trajectoryPoints || this.trajectoryPoints.length < 2) return;
        
        const { x: startX, y: startY } = bubbleManager.getShooterPosition();
        
        this.ctx.save();
        this.ctx.setLineDash([5, 10]);
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.lineWidth = 2;
        
        this.ctx.beginPath();
        this.ctx.moveTo(this.trajectoryPoints[0].x, this.trajectoryPoints[0].y);
        
        for (let i = 1; i < this.trajectoryPoints.length; i++) {
            this.ctx.lineTo(this.trajectoryPoints[i].x, this.trajectoryPoints[i].y);
        }
        
        this.ctx.stroke();
        
        if (this.trajectoryPoints.length > 0) {
            const lastPoint = this.trajectoryPoints[this.trajectoryPoints.length - 1];
            this.ctx.setLineDash([]);
            this.ctx.beginPath();
            this.ctx.arc(lastPoint.x, lastPoint.y, CONFIG.BUBBLE_RADIUS, 0, Math.PI * 2);
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }
        
        this.ctx.restore();
    }

    /**
     * 绘制粒子效果
     */
    drawParticles() {
        for (const particle of this.particles) {
            this.ctx.save();
            this.ctx.globalAlpha = particle.life;
            this.ctx.fillStyle = particle.color;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }
    }

    /**
     * 绘制分数弹出效果
     */
    drawScorePopups() {
        for (const popup of this.scorePopups) {
            this.ctx.save();
            this.ctx.globalAlpha = popup.life;
            this.ctx.fillStyle = '#FFD700';
            this.ctx.font = 'bold 20px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`+${popup.score}`, popup.x, popup.y);
            this.ctx.restore();
        }
    }

    /**
     * 绘制下一个泡泡预览
     * @param {BubbleManager} bubbleManager - 泡泡管理器
     */
    drawNextBubble(bubbleManager) {
        const ctx = this.nextCtx;
        const canvas = this.nextCanvas;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (!bubbleManager.nextBubble) return;
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.min(centerX, centerY) * 0.8;
        const color = bubbleManager.nextBubble.color;
        
        const gradient = ctx.createRadialGradient(
            centerX - radius * 0.3, centerY - radius * 0.3, 0,
            centerX, centerY, radius
        );
        
        gradient.addColorStop(0, this.lightenColor(color, 30));
        gradient.addColorStop(0.7, color);
        gradient.addColorStop(1, this.darkenColor(color, 30));
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(centerX - radius * 0.3, centerY - radius * 0.3, radius * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fill();
    }

    /**
     * 创建消除粒子效果
     * @param {number} x - x坐标
     * @param {number} y - y坐标
     * @param {string} color - 颜色
     * @param {number} count - 粒子数量
     */
    createPopParticles(x, y, color, count = 12) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 / count) * i;
            const speed = 2 + Math.random() * 3;
            
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: color,
                size: 3 + Math.random() * 4,
                life: 1
            });
        }
    }

    /**
     * 创建分数弹出效果
     * @param {number} x - x坐标
     * @param {number} y - y坐标
     * @param {number} score - 分数
     */
    createScorePopup(x, y, score) {
        this.scorePopups.push({
            x: x,
            y: y,
            score: score,
            life: 1,
            vy: -2
        });
    }

    /**
     * 更新动画效果
     * @param {number} deltaTime - 时间增量
     */
    updateAnimations(deltaTime) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.1;
            p.life -= deltaTime / 500;
            
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
        
        for (let i = this.scorePopups.length - 1; i >= 0; i--) {
            const p = this.scorePopups[i];
            p.y += p.vy;
            p.life -= deltaTime / 800;
            
            if (p.life <= 0) {
                this.scorePopups.splice(i, 1);
            }
        }
    }

    /**
     * 更新瞄准角度和轨迹
     * @param {number} mouseX - 鼠标x坐标
     * @param {number} mouseY - 鼠标y坐标
     * @param {BubbleManager} bubbleManager - 泡泡管理器
     * @param {CollisionDetector} collisionDetector - 碰撞检测器
     */
    updateAiming(mouseX, mouseY, bubbleManager, collisionDetector) {
        const { x: shooterX, y: shooterY } = bubbleManager.getShooterPosition();
        
        const dx = mouseX - shooterX;
        const dy = mouseY - shooterY;
        
        let angle = Math.atan2(dy, dx);
        
        const minAngle = -Math.PI * 0.9;
        const maxAngle = -Math.PI * 0.1;
        angle = Utils.clamp(angle, minAngle, maxAngle);
        
        this.aimingAngle = angle;
        
        if (!bubbleManager.isBubbleFlying()) {
            this.trajectoryPoints = collisionDetector.predictTrajectory(
                shooterX, shooterY, angle, 150
            );
        }
    }

    /**
     * 绘制完整游戏画面
     * @param {GridManager} gridManager - 网格管理器
     * @param {BubbleManager} bubbleManager - 泡泡管理器
     * @param {CollisionDetector} collisionDetector - 碰撞检测器
     */
    render(gridManager, bubbleManager, collisionDetector) {
        this.clear();
        
        this.drawGrid(gridManager);
        
        if (bubbleManager.isBubbleFlying()) {
            this.drawShootingBubble(bubbleManager.currentBubble);
        } else {
            this.drawShooter(bubbleManager);
            this.drawAimingLine(collisionDetector, bubbleManager);
        }
        
        this.drawParticles();
        this.drawScorePopups();
        
        this.drawNextBubble(bubbleManager);
    }

    /**
     * 使颜色变亮
     * @param {string} color - 颜色值
     * @param {number} percent - 亮度百分比
     * @returns {string} 变亮后的颜色
     */
    lightenColor(color, percent) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return '#' + (
            0x1000000 +
            (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)
        ).toString(16).slice(1);
    }

    /**
     * 使颜色变暗
     * @param {string} color - 颜色值
     * @param {number} percent - 暗度百分比
     * @returns {string} 变暗后的颜色
     */
    darkenColor(color, percent) {
        return this.lightenColor(color, -percent);
    }

    /**
     * 清空所有动画效果
     */
    clearAnimations() {
        this.particles = [];
        this.scorePopups = [];
    }
}
