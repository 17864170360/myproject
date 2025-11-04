<template>
  <div class="fluid-simulation-container">
    <div class="canvas-wrapper">
      <canvas ref="fluidCanvas" id="fluidCanvas"></canvas>
    </div>
    <div class="control-panel">
      <h3>流体物理模拟控制面板</h3>
      
      <div class="control-group">
        <label>粒子数量: {{ particleCount }}</label>
        <input type="range" v-model="particleCount" min="100" max="200" step="10" @change="resetSimulation">
      </div>
      
      <div class="control-group">
        <label>粒子粘性: {{ particleViscosity.toFixed(2) }}</label>
        <input type="range" v-model="particleViscosity" min="0.1" max="1" step="0.05">
      </div>
      
      <div class="control-group">
        <label>障碍物弹性: {{ obstacleRestitution.toFixed(2) }}</label>
        <input type="range" v-model="obstacleRestitution" min="0" max="1" step="0.05">
      </div>
      
      <div class="control-group">
        <label>重力加速度: {{ gravity.y.toFixed(2) }}</label>
        <input type="range" v-model="gravity.y" min="-1" max="1" step="0.05">
      </div>
      
      <div class="control-group">
        <label>粒子密度: {{ particleDensity }}</label>
        <input type="range" v-model="particleDensity" min="5" max="20" step="1">
      </div>
      
      <div class="control-group">
        <label>
          <input type="checkbox" v-model="isGravityEnabled"> 启用重力
        </label>
      </div>
      
      <div class="control-group">
        <label>
          <input type="checkbox" v-model="isBuoyancyEnabled"> 启用浮力
        </label>
      </div>
      
      <div class="control-group">
        <label>障碍物类型:</label>
        <button @click="setObstacleType('rectangle')" :class="{ active: obstacleType === 'rectangle' }">矩形</button>
        <button @click="setObstacleType('circle')" :class="{ active: obstacleType === 'circle' }">圆形</button>
      </div>
      
      <div class="control-group">
        <button @click="addObstacle" class="btn-primary">添加障碍物</button>
        <button @click="removeObstacle" class="btn-secondary">删除选中障碍物</button>
        <button @click="clearObstacles" class="btn-danger">清除所有障碍物</button>
      </div>
      
      <div class="control-group">
        <button @click="resetSimulation" class="btn-primary">重置模拟</button>
      </div>
    </div>
  </div>
</template>

<script>
import Matter from 'matter-js';

export default {
  name: 'FluidSimulation',
  data() {
    return {
      // 物理引擎相关
      engine: null,
      render: null,
      world: null,
      particles: [],
      obstacles: [],
      selectedObstacle: null,
      
      // 配置参数
      particleCount: 150,
      particleViscosity: 0.5,
      obstacleRestitution: 0.3,
      gravity: { x: 0, y: 0.5 },
      particleDensity: 10,
      
      // 状态开关
      isGravityEnabled: true,
      isBuoyancyEnabled: false,
      
      // 障碍物类型
      obstacleType: 'rectangle',
      
      // 鼠标交互
      mouse: null,
      mouseConstraint: null,
      isDrawingParticles: false,
      
      // 画布尺寸
      canvasWidth: 1200,
      canvasHeight: 800
    };
  },
  mounted() {
    this.initSimulation();
    this.setupEventListeners();
  },
  beforeDestroy() {
    this.cleanupSimulation();
  },
  methods: {
    initSimulation() {
      // 创建引擎
      this.engine = Matter.Engine.create();
      this.world = this.engine.world;
      
      // 设置重力
      this.world.gravity.x = this.gravity.x;
      this.world.gravity.y = this.isGravityEnabled ? this.gravity.y : 0;
      
      // 创建渲染器
      this.render = Matter.Render.create({
        canvas: this.$refs.fluidCanvas,
        engine: this.engine,
        options: {
          width: this.canvasWidth,
          height: this.canvasHeight,
          wireframes: false,
          background: '#1a1a2e'
        }
      });
      
      // 创建鼠标约束
      this.mouse = Matter.Mouse.create(this.$refs.fluidCanvas);
      this.mouseConstraint = Matter.MouseConstraint.create(this.engine, {
        mouse: this.mouse,
        constraint: {
          stiffness: 0.2,
          render: { visible: false }
        }
      });
      Matter.World.add(this.world, this.mouseConstraint);
      
      // 创建边界
      this.createBoundaries();
      
      // 创建粒子
      this.createParticles();
      
      // 运行引擎
      Matter.Engine.run(this.engine);
      Matter.Render.run(this.render);
      
      // 自定义更新循环
      Matter.Events.on(this.engine, 'afterUpdate', this.updateSimulation);
    },
    
    createBoundaries() {
      // 创建地面（液面）
      const ground = Matter.Bodies.rectangle(this.canvasWidth / 2, this.canvasHeight - 20, this.canvasWidth, 40, {
        isStatic: true,
        restitution: 0.3,
        friction: 0.5,
        render: { fillStyle: '#16213e' }
      });
      Matter.World.add(this.world, ground);
      
      // 创建左右墙壁
      const leftWall = Matter.Bodies.rectangle(20, this.canvasHeight / 2, 40, this.canvasHeight, {
        isStatic: true,
        restitution: 0.3,
        friction: 0.5,
        render: { fillStyle: '#0f3460' }
      });
      Matter.World.add(this.world, leftWall);
      
      const rightWall = Matter.Bodies.rectangle(this.canvasWidth - 20, this.canvasHeight / 2, 40, this.canvasHeight, {
        isStatic: true,
        restitution: 0.3,
        friction: 0.5,
        render: { fillStyle: '#0f3460' }
      });
      Matter.World.add(this.world, rightWall);
      
      // 创建天花板
      const ceiling = Matter.Bodies.rectangle(this.canvasWidth / 2, 20, this.canvasWidth, 40, {
        isStatic: true,
        restitution: 0.3,
        friction: 0.5,
        render: { fillStyle: '#0f3460' }
      });
      Matter.World.add(this.world, ceiling);
    },
    
    createParticles() {
      this.particles = [];
      
      for (let i = 0; i < this.particleCount; i++) {
        const particle = Matter.Bodies.circle(
          Math.random() * (this.canvasWidth - 200) + 100,
          Math.random() * (this.canvasHeight - 300) + 100,
          Math.random() * 5 + 3,
          {
            mass: Math.random() * 0.5 + 0.3,
            restitution: 0.1,
            friction: 0.01,
            frictionAir: this.particleViscosity,
            density: this.particleDensity / 1000,
            render: {
              fillStyle: this.getParticleColor(0),
              strokeStyle: '#ffffff',
              lineWidth: 1
            }
          }
        );
        
        this.particles.push(particle);
        Matter.World.add(this.world, particle);
      }
    },
    
    addObstacle() {
      let obstacle;
      const x = Math.random() * (this.canvasWidth - 200) + 100;
      const y = Math.random() * (this.canvasHeight - 200) + 100;
      
      if (this.obstacleType === 'rectangle') {
        obstacle = Matter.Bodies.rectangle(x, y, 80, 80, {
          restitution: this.obstacleRestitution,
          friction: 0.5,
          frictionAir: 0,
          render: {
            fillStyle: '#e94560',
            strokeStyle: '#ffffff',
            lineWidth: 2
          }
        });
      } else {
        obstacle = Matter.Bodies.circle(x, y, 40, {
          restitution: this.obstacleRestitution,
          friction: 0.5,
          frictionAir: 0,
          render: {
            fillStyle: '#e94560',
            strokeStyle: '#ffffff',
            lineWidth: 2
          }
        });
      }
      
      this.obstacles.push(obstacle);
      Matter.World.add(this.world, obstacle);
    },
    
    removeObstacle() {
      if (this.obstacles.length > 0) {
        const obstacle = this.obstacles.pop();
        Matter.World.remove(this.world, obstacle);
      }
    },
    
    clearObstacles() {
      this.obstacles.forEach(obstacle => {
        Matter.World.remove(this.world, obstacle);
      });
      this.obstacles = [];
    },
    
    setObstacleType(type) {
      this.obstacleType = type;
    },
    
    resetSimulation() {
      // 清除所有粒子
      this.particles.forEach(particle => {
        Matter.World.remove(this.world, particle);
      });
      
      // 重新创建粒子
      this.createParticles();
    },
    
    updateSimulation() {
      // 应用粘性聚合和挤压避让
      this.applyViscosity();
      this.applyCollisionAvoidance();
      
      // 更新粒子颜色
      this.particles.forEach(particle => {
        const speed = Math.sqrt(particle.velocity.x * particle.velocity.x + particle.velocity.y * particle.velocity.y);
        particle.render.fillStyle = this.getParticleColor(speed);
      });
      
      // 应用浮力
      if (this.isBuoyancyEnabled) {
        this.applyBuoyancy();
      }
      
      // 检查粒子是否撞击地面（液面）
      this.checkLiquidCollision();
    },
    
    applyViscosity() {
      // 简单的粘性模拟：相邻粒子相互牵引
      for (let i = 0; i < this.particles.length; i++) {
        for (let j = i + 1; j < this.particles.length; j++) {
          const p1 = this.particles[i];
          const p2 = this.particles[j];
          
          const distance = Matter.Vector.magnitude(Matter.Vector.sub(p2.position, p1.position));
          
          if (distance < 20) {
            const force = Matter.Vector.mult(
              Matter.Vector.normalise(Matter.Vector.sub(p2.position, p1.position)),
              (20 - distance) * 0.001
            );
            
            Matter.Body.applyForce(p1, p1.position, force);
            Matter.Body.applyForce(p2, p2.position, Matter.Vector.neg(force));
          }
        }
      }
    },
    
    applyCollisionAvoidance() {
      // 挤压避让：避免粒子重叠
      for (let i = 0; i < this.particles.length; i++) {
        for (let j = i + 1; j < this.particles.length; j++) {
          const p1 = this.particles[i];
          const p2 = this.particles[j];
          
          const distance = Matter.Vector.magnitude(Matter.Vector.sub(p2.position, p1.position));
          const minDistance = p1.circleRadius + p2.circleRadius;
          
          if (distance < minDistance && distance > 0) {
            const overlap = minDistance - distance;
            const correction = Matter.Vector.mult(
              Matter.Vector.normalise(Matter.Vector.sub(p2.position, p1.position)),
              overlap / 2
            );
            
            Matter.Body.setPosition(p1, Matter.Vector.sub(p1.position, correction));
            Matter.Body.setPosition(p2, Matter.Vector.add(p2.position, correction));
          }
        }
      }
    },
    
    applyBuoyancy() {
      // 简单的浮力模拟
      const liquidLevel = this.canvasHeight - 50;
      const buoyancyForce = 0.05;
      
      this.particles.forEach(particle => {
        if (particle.position.y > liquidLevel) {
          Matter.Body.applyForce(particle, particle.position, { x: 0, y: -buoyancyForce });
        }
      });
    },
    
    checkLiquidCollision() {
      // 检查粒子是否撞击地面（液面）
      const liquidLevel = this.canvasHeight - 30;
      
      this.particles.forEach(particle => {
        if (particle.position.y > liquidLevel && particle.velocity.y > 0) {
          // 产生溅起效果
          this.createSplashParticles(particle.position.x, particle.position.y);
        }
      });
    },
    
    createSplashParticles(x, y) {
      // 创建临时溅起粒子
      const splashCount = Math.floor(Math.random() * 3) + 2;
      
      for (let i = 0; i < splashCount; i++) {
        const splashParticle = Matter.Bodies.circle(x, y, Math.random() * 2 + 1, {
          mass: 0.1,
          restitution: 0.5,
          friction: 0.1,
          frictionAir: 0.5,
          render: {
            fillStyle: '#00d4ff',
            strokeStyle: '#ffffff',
            lineWidth: 1
          }
        });
        
        // 赋予随机向上的速度
        Matter.Body.setVelocity(splashParticle, {
          x: (Math.random() - 0.5) * 5,
          y: -Math.random() * 3 - 1
        });
        
        Matter.World.add(this.world, splashParticle);
        
        // 一段时间后移除溅起粒子
        setTimeout(() => {
          Matter.World.remove(this.world, splashParticle);
        }, 1000);
      }
    },
    
    getParticleColor(speed) {
      // 根据速度动态改变粒子颜色
      const maxSpeed = 5;
      const normalizedSpeed = Math.min(speed / maxSpeed, 1);
      
      const r = Math.floor(255 * normalizedSpeed);
      const g = Math.floor(100 + 155 * (1 - normalizedSpeed));
      const b = Math.floor(200 + 55 * (1 - normalizedSpeed));
      
      return `rgb(${r}, ${g}, ${b})`;
    },
    
    setupEventListeners() {
      // 鼠标绘制粒子流
      const canvas = this.$refs.fluidCanvas;
      
      canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) { // 左键
          this.isDrawingParticles = true;
          this.drawParticlesLoop(e);
        }
      });
      
      canvas.addEventListener('mouseup', () => {
        this.isDrawingParticles = false;
      });
      
      canvas.addEventListener('mousemove', (e) => {
        if (this.isDrawingParticles) {
          this.drawParticlesLoop(e);
        }
      });
      
      // 滚轮调节粒子密度
      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.deltaY > 0) {
          this.particleDensity = Math.max(5, this.particleDensity - 1);
        } else {
          this.particleDensity = Math.min(20, this.particleDensity + 1);
        }
        // 更新现有粒子的密度
        this.particles.forEach(particle => {
          Matter.Body.setDensity(particle, this.particleDensity / 1000);
        });
      });
      
      // 点击选择障碍物
      canvas.addEventListener('click', (e) => {
        const mousePosition = this.mouse.position;
        this.selectedObstacle = null;
        
        // 检查是否点击到障碍物
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
          const obstacle = this.obstacles[i];
          if (Matter.Bounds.contains(obstacle.bounds, mousePosition)) {
            this.selectedObstacle = obstacle;
            break;
          }
        }
      });
    },
    
    drawParticlesLoop(e) {
      // 创建连续粒子流
      const rect = this.$refs.fluidCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const particle = Matter.Bodies.circle(x, y, Math.random() * 5 + 3, {
        mass: Math.random() * 0.5 + 0.3,
        restitution: 0.1,
        friction: 0.01,
        frictionAir: this.particleViscosity,
        density: this.particleDensity / 1000,
        render: {
          fillStyle: this.getParticleColor(0),
          strokeStyle: '#ffffff',
          lineWidth: 1
        }
      });
      
      this.particles.push(particle);
      Matter.World.add(this.world, particle);
      
      // 限制粒子总数
      if (this.particles.length > 200) {
        const oldParticle = this.particles.shift();
        Matter.World.remove(this.world, oldParticle);
      }
    },
    
    cleanupSimulation() {
      // 清理所有资源
      if (this.engine) {
        Matter.Engine.clear(this.engine);
      }
      
      if (this.render) {
        Matter.Render.stop(this.render);
      }
      
      if (this.world) {
        Matter.World.clear(this.world);
      }
      
      // 移除事件监听器
      const canvas = this.$refs.fluidCanvas;
      if (canvas) {
        canvas.removeEventListener('mousedown');
        canvas.removeEventListener('mouseup');
        canvas.removeEventListener('mousemove');
        canvas.removeEventListener('wheel');
        canvas.removeEventListener('click');
      }
    }
  },
  watch: {
    isGravityEnabled(newVal) {
      this.world.gravity.y = newVal ? this.gravity.y : 0;
    },
    
    gravity(newVal) {
      if (this.isGravityEnabled) {
        this.world.gravity.y = newVal.y;
      }
    }
  }
};
</script>

<style scoped>
.fluid-simulation-container {
  width: 100%;
  height: 100vh;
  background-color: #0f0f0f;
  display: flex;
  gap: 20px;
  padding: 20px;
  box-sizing: border-box;
  overflow: hidden;
}

.canvas-wrapper {
  flex: 1;
  background-color: #1a1a2e;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}

#fluidCanvas {
  width: 100%;
  height: 100%;
  display: block;
}

.control-panel {
  width: 320px;
  background-color: #16213e;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
  overflow-y: auto;
  max-height: 100vh;
}

.control-panel h3 {
  color: #ffffff;
  margin: 0 0 20px 0;
  font-size: 20px;
  font-weight: 600;
}

.control-group {
  margin-bottom: 20px;
}

.control-group label {
  display: block;
  color: #e0e0e0;
  margin-bottom: 8px;
  font-size: 14px;
}

.control-group input[type="range"] {
  width: 100%;
  height: 6px;
  border-radius: 3px;
  background: #0f3460;
  outline: none;
  -webkit-appearance: none;
}

.control-group input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #e94560;
  cursor: pointer;
}

.control-group input[type="range"]::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #e94560;
  cursor: pointer;
  border: none;
}

.control-group input[type="checkbox"] {
  margin-right: 8px;
  cursor: pointer;
}

.control-group button {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  background: #0f3460;
  color: #ffffff;
  cursor: pointer;
  font-size: 14px;
  margin-right: 8px;
  margin-bottom: 8px;
  transition: all 0.3s ease;
}

.control-group button:hover {
  background: #1a53ff;
}

.control-group button.active {
  background: #e94560;
}

.control-group button.btn-primary {
  background: #e94560;
}

.control-group button.btn-primary:hover {
  background: #ff6b81;
}

.control-group button.btn-secondary {
  background: #0f3460;
}

.control-group button.btn-secondary:hover {
  background: #1a53ff;
}

.control-group button.btn-danger {
  background: #c70039;
}

.control-group button.btn-danger:hover {
  background: #ff3366;
}
</style>