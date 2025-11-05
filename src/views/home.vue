<template>
  <div class="home-container">
    <div id="three-container"></div>
    <div id="gui-container"></div>
    <canvas id="chart-container"></canvas>
    <div id="tooltip" v-if="tooltipVisible" :style="tooltipStyle">
      <p>质量: {{ tooltipData.mass.toFixed(1) }}</p>
      <p>半径: {{ tooltipData.radius.toFixed(1) }}</p>
      <p>反弹系数: {{ tooltipData.restitution.toFixed(2) }}</p>
      <p>速度: {{ tooltipData.velocity.toFixed(2) }}</p>
      <p>旋转速度: {{ tooltipData.angularVelocity.toFixed(2) }}</p>
      <p>磁荷: {{ tooltipData.charge.toFixed(2) }}</p>
    </div>
  </div>
</template>

<script>
import * as THREE from 'three';
import { GUI } from 'lil-gui';
import Chart from 'chart.js';
import { Vector3, Matrix4, Quaternion } from 'three';

export default {
  name: 'Home',
  data() {
    return {
      scene: null,
      camera: null,
      renderer: null,
      spheres: [],
      gui: null,
      chart: null,
      tooltipVisible: false,
      tooltipData: {},
      tooltipStyle: {},
      clock: new THREE.Clock(),
      mouse: new THREE.Vector2(),
      raycaster: new THREE.Raycaster(),
      draggedSphere: null,
      isDragging: false,
      dragPlane: new THREE.Plane(),
      dragPoint: new THREE.Vector3(),
      environmentParams: {
        gravityX: 0,
        gravityY: -9.8,
        gravityZ: 0,
        viscosity: 0.01,
        magneticFieldX: 0,
        magneticFieldY: 0,
        magneticFieldZ: 0,
        boundaryRestitution: 0.8,
        collisionType: 'elastic'
      },
      stats: {
        totalMomentum: 0,
        totalKineticEnergy: 0,
        frameCount: 0
      }
    };
  },
  mounted() {
    this.initScene();
    this.initSpheres();
    this.initGUI();
    this.initChart();
    this.setupEventListeners();
    this.animate();
  },
  beforeDestroy() {
    this.cleanup();
  },
  methods: {
    initScene() {
      // 场景
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x1a1a2e);
      this.scene.fog = new THREE.Fog(0x1a1a2e, 10, 100);

      // 相机
      this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
      this.camera.position.set(0, 5, 15);
      this.camera.lookAt(0, 0, 0);

      // 渲染器
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1;
      document.getElementById('three-container').appendChild(this.renderer.domElement);

      // 光照
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
      this.scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
      directionalLight.position.set(5, 10, 5);
      directionalLight.castShadow = true;
      directionalLight.shadow.mapSize.width = 2048;
      directionalLight.shadow.mapSize.height = 2048;
      directionalLight.shadow.camera.near = 0.5;
      directionalLight.shadow.camera.far = 50;
      directionalLight.shadow.camera.left = -15;
      directionalLight.shadow.camera.right = 15;
      directionalLight.shadow.camera.top = 15;
      directionalLight.shadow.camera.bottom = -15;
      this.scene.add(directionalLight);

      const pointLight = new THREE.PointLight(0x4a90e2, 0.5, 50);
      pointLight.position.set(-5, 5, -5);
      pointLight.castShadow = true;
      this.scene.add(pointLight);

      // 地面
      const groundGeometry = new THREE.PlaneGeometry(50, 50);
      const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2a3e, roughness: 0.8, metalness: 0.2 });
      const ground = new THREE.Mesh(groundGeometry, groundMaterial);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      this.scene.add(ground);

      // 边界
      const boundaryGeometry = new THREE.BoxGeometry(30, 30, 30, 1, 1, 1);
      const boundaryMaterial = new THREE.MeshBasicMaterial({ color: 0x3a3a4e, wireframe: true });
      const boundary = new THREE.Mesh(boundaryGeometry, boundaryMaterial);
      this.scene.add(boundary);

      // 射线投射器
      this.raycaster = new THREE.Raycaster();
    },
    initSpheres() {
      const colors = [0xff5733, 0x33ff57, 0x3357ff, 0xff33a1, 0xffc300, 0x9b59b6, 0x1abc9c, 0xe74c3c];
      const count = 20;
      const boundary = 12;

      for (let i = 0; i < count; i++) {
        const radius = 0.5 + Math.random() * 1.5;
        const mass = Math.pow(radius, 3) * 4 / 3 * Math.PI * 10;
        const restitution = 0.5 + Math.random() * 0.5;
        const charge = (Math.random() - 0.5) * 2;
        const color = colors[Math.floor(Math.random() * colors.length)];

        let x = 0;
        let y = radius;
        let z = 0;
        let validPosition = false;
        let attempts = 0;

        while (!validPosition && attempts < 100) {
          x = (Math.random() - 0.5) * boundary * 2;
          y = radius + Math.random() * (boundary - radius * 2);
          z = (Math.random() - 0.5) * boundary * 2;

          validPosition = true;
          for (let j = 0; j < this.spheres.length; j++) {
            const other = this.spheres[j];
            const dx = x - other.mesh.position.x;
            const dy = y - other.mesh.position.y;
            const dz = z - other.mesh.position.z;
            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (distance < radius + other.radius) {
              validPosition = false;
              break;
            }
          }
          attempts++;
        }

        const geometry = new THREE.SphereGeometry(radius, 32, 32);
        const material = new THREE.MeshStandardMaterial({ 
          color: color, 
          roughness: 0.3, 
          metalness: 0.7,
          emissive: color, 
          emissiveIntensity: 0.1
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const sphere = {
          mesh: mesh,
          radius: radius,
          mass: mass,
          velocity: new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2),
          angularVelocity: new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5),
          restitution: restitution,
          charge: charge,
          quaternion: new THREE.Quaternion(),
          locked: false
        };

        this.spheres.push(sphere);
        this.scene.add(mesh);
      }
    },
    initGUI() {
      this.gui = new GUI({ container: 'gui-container' });
      this.gui.title('物理参数控制');

      const environmentFolder = this.gui.addFolder('环境参数');
      environmentFolder.add(this.environmentParams, 'gravityX', -20, 20).name('重力 X');
      environmentFolder.add(this.environmentParams, 'gravityY', -20, 20).name('重力 Y');
      environmentFolder.add(this.environmentParams, 'gravityZ', -20, 20).name('重力 Z');
      environmentFolder.add(this.environmentParams, 'viscosity', 0, 0.1).name('粘性系数');
      environmentFolder.add(this.environmentParams, 'magneticFieldX', -10, 10).name('磁场 X');
      environmentFolder.add(this.environmentParams, 'magneticFieldY', -10, 10).name('磁场 Y');
      environmentFolder.add(this.environmentParams, 'magneticFieldZ', -10, 10).name('磁场 Z');
      environmentFolder.add(this.environmentParams, 'boundaryRestitution', 0, 1).name('边界反弹');
      environmentFolder.add(this.environmentParams, 'collisionType', ['elastic', 'inelastic', 'perfectlyInelastic', 'plastic']).name('碰撞类型');
      environmentFolder.open();

      const controlsFolder = this.gui.addFolder('控制');
      controlsFolder.add(this, 'generateRandomSpheres').name('随机生成球体');
      controlsFolder.add(this, 'clearSpheres').name('清空球体');
      controlsFolder.add(this, 'toggleSlowMotion').name('慢动作');
      controlsFolder.open();
    },
    initChart() {
      const ctx = document.getElementById('chart-container').getContext('2d');
      this.chart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [
            {
              label: '总动量',
              data: [],
              borderColor: 'rgba(54, 162, 235, 1)',
              backgroundColor: 'rgba(54, 162, 235, 0.2)',
              fill: true,
              tension: 0.1
            },
            {
              label: '总动能',
              data: [],
              borderColor: 'rgba(255, 99, 132, 1)',
              backgroundColor: 'rgba(255, 99, 132, 0.2)',
              fill: true,
              tension: 0.1
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            yAxes: [{
              beginAtZero: true
            }],
            xAxes: [{
              display: false
            }]
          },
          animation: {
            duration: 0
          }
        }
      });
    },
    setupEventListeners() {
      window.addEventListener('resize', this.onWindowResize);
      this.renderer.domElement.addEventListener('mousemove', this.onMouseMove);
      this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
      this.renderer.domElement.addEventListener('mouseup', this.onMouseUp);
      this.renderer.domElement.addEventListener('wheel', this.onWheel);
    },
    onWindowResize() {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    },
    onMouseMove(event) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      this.updateTooltip(event);

      if (this.isDragging && this.draggedSphere) {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        this.raycaster.ray.intersectPlane(this.dragPlane, this.dragPoint);
        this.draggedSphere.mesh.position.copy(this.dragPoint);
        this.draggedSphere.velocity.set(0, 0, 0);
      }
    },
    onMouseDown(event) {
      this.raycaster.setFromCamera(this.mouse, this.camera);
      const intersects = this.raycaster.intersectObjects(this.scene.children.filter(child => child.type === 'Mesh' && child.geometry.type === 'SphereGeometry'));

      if (intersects.length > 0) {
        const clickedMesh = intersects[0].object;
        const sphere = this.spheres.find(s => s.mesh === clickedMesh);
        if (sphere) {
          this.isDragging = true;
          this.draggedSphere = sphere;
          this.dragPlane.setFromNormalAndCoplanarPoint(this.camera.getWorldDirection(new THREE.Vector3()), sphere.mesh.position);
        }
      }
    },
    onMouseUp(event) {
      this.isDragging = false;
      this.draggedSphere = null;
    },
    onWheel(event) {
      const zoomSpeed = 0.1;
      const direction = event.deltaY > 0 ? 1 : -1;
      this.camera.position.add(this.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(direction * zoomSpeed));
      this.camera.lookAt(0, 0, 0);
    },
    updateTooltip(event) {
      this.raycaster.setFromCamera(this.mouse, this.camera);
      const intersects = this.raycaster.intersectObjects(this.scene.children.filter(child => child.type === 'Mesh' && child.geometry.type === 'SphereGeometry'));

      if (intersects.length > 0) {
        const clickedMesh = intersects[0].object;
        const sphere = this.spheres.find(s => s.mesh === clickedMesh);
        if (sphere) {
          this.tooltipVisible = true;
          this.tooltipData = {
            mass: sphere.mass,
            radius: sphere.radius,
            restitution: sphere.restitution,
            velocity: sphere.velocity.length(),
            angularVelocity: sphere.angularVelocity.length(),
            charge: sphere.charge
          };
          this.tooltipStyle = {
            left: event.clientX + 10 + 'px',
            top: event.clientY + 10 + 'px',
            position: 'absolute',
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            color: 'white',
            padding: '10px',
            borderRadius: '5px',
            fontSize: '14px',
            zIndex: 1000,
            pointerEvents: 'none'
          };
        }
      } else {
        this.tooltipVisible = false;
      }
    },
    updatePhysics(deltaTime) {
      const dt = Math.min(deltaTime, 0.016);

      // 更新球体状态
      for (let i = 0; i < this.spheres.length; i++) {
        const sphere = this.spheres[i];
        if (sphere.locked) continue;

        // 应用重力
        const gravity = new THREE.Vector3(this.environmentParams.gravityX, this.environmentParams.gravityY, this.environmentParams.gravityZ);
        const gravityForce = gravity.multiplyScalar(sphere.mass);
        const acceleration = gravityForce.divideScalar(sphere.mass);
        sphere.velocity.add(acceleration.multiplyScalar(dt));

        // 应用流体阻力
        const dragForce = sphere.velocity.clone().multiplyScalar(-0.5 * this.environmentParams.viscosity * Math.PI * sphere.radius * sphere.radius * sphere.velocity.length());
        const dragAcceleration = dragForce.divideScalar(sphere.mass);
        sphere.velocity.add(dragAcceleration.multiplyScalar(dt));

        // 应用磁场力
        const magneticField = new THREE.Vector3(this.environmentParams.magneticFieldX, this.environmentParams.magneticFieldY, this.environmentParams.magneticFieldZ);
        const magneticForce = sphere.velocity.clone().cross(magneticField).multiplyScalar(sphere.charge);
        const magneticAcceleration = magneticForce.divideScalar(sphere.mass);
        sphere.velocity.add(magneticAcceleration.multiplyScalar(dt));

        // 更新位置
        sphere.mesh.position.add(sphere.velocity.clone().multiplyScalar(dt));

        // 更新旋转
        const angularAcceleration = new THREE.Vector3(0, 0, 0); // 简化处理，实际应考虑扭矩
        sphere.angularVelocity.add(angularAcceleration.multiplyScalar(dt));
        const rotationQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(
          sphere.angularVelocity.x * dt,
          sphere.angularVelocity.y * dt,
          sphere.angularVelocity.z * dt
        ));
        sphere.quaternion.multiplyQuaternions(rotationQuaternion, sphere.quaternion);
        sphere.mesh.quaternion.copy(sphere.quaternion);

        // 边界碰撞
        this.handleBoundaryCollision(sphere);
      }

      // 球体碰撞检测与响应
      this.checkSphereCollisions(dt);

      // 更新统计数据
      this.updateStats();
    },
    handleBoundaryCollision(sphere) {
      const boundary = 15;
      const restitution = this.environmentParams.boundaryRestitution;

      // X 轴边界
      if (sphere.mesh.position.x - sphere.radius < -boundary) {
        sphere.mesh.position.x = -boundary + sphere.radius;
        sphere.velocity.x *= -restitution;
        sphere.angularVelocity.y += (Math.random() - 0.5) * 0.1;
      } else if (sphere.mesh.position.x + sphere.radius > boundary) {
        sphere.mesh.position.x = boundary - sphere.radius;
        sphere.velocity.x *= -restitution;
        sphere.angularVelocity.y += (Math.random() - 0.5) * 0.1;
      }

      // Y 轴边界
      if (sphere.mesh.position.y - sphere.radius < 0) {
        sphere.mesh.position.y = sphere.radius;
        sphere.velocity.y *= -restitution;
        sphere.angularVelocity.x += (Math.random() - 0.5) * 0.1;
      } else if (sphere.mesh.position.y + sphere.radius > boundary) {
        sphere.mesh.position.y = boundary - sphere.radius;
        sphere.velocity.y *= -restitution;
        sphere.angularVelocity.x += (Math.random() - 0.5) * 0.1;
      }

      // Z 轴边界
      if (sphere.mesh.position.z - sphere.radius < -boundary) {
        sphere.mesh.position.z = -boundary + sphere.radius;
        sphere.velocity.z *= -restitution;
        sphere.angularVelocity.x += (Math.random() - 0.5) * 0.1;
      } else if (sphere.mesh.position.z + sphere.radius > boundary) {
        sphere.mesh.position.z = boundary - sphere.radius;
        sphere.velocity.z *= -restitution;
        sphere.angularVelocity.x += (Math.random() - 0.5) * 0.1;
      }
    },
    checkSphereCollisions(dt) {
      for (let i = 0; i < this.spheres.length; i++) {
        for (let j = i + 1; j < this.spheres.length; j++) {
          const sphere1 = this.spheres[i];
          const sphere2 = this.spheres[j];

          const dx = sphere2.mesh.position.x - sphere1.mesh.position.x;
          const dy = sphere2.mesh.position.y - sphere1.mesh.position.y;
          const dz = sphere2.mesh.position.z - sphere1.mesh.position.z;
          const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
          const minDistance = sphere1.radius + sphere2.radius;

          if (distance < minDistance) {
            this.handleSphereCollision(sphere1, sphere2, dt);
          }
        }
      }
    },
    handleSphereCollision(sphere1, sphere2, dt) {
      const collisionNormal = new THREE.Vector3(
        sphere2.mesh.position.x - sphere1.mesh.position.x,
        sphere2.mesh.position.y - sphere1.mesh.position.y,
        sphere2.mesh.position.z - sphere1.mesh.position.z
      ).normalize();

      // 分离球体
      const overlap = sphere1.radius + sphere2.radius - sphere1.mesh.position.distanceTo(sphere2.mesh.position);
      const separation = collisionNormal.clone().multiplyScalar(overlap / 2);
      sphere1.mesh.position.sub(separation);
      sphere2.mesh.position.add(separation);

      // 计算相对速度
      const relativeVelocity = sphere2.velocity.clone().sub(sphere1.velocity);
      const velocityAlongNormal = relativeVelocity.dot(collisionNormal);

      // 如果球体正在分离，不处理
      if (velocityAlongNormal > 0) return;

      // 计算碰撞恢复系数
      let restitution;
      switch (this.environmentParams.collisionType) {
        case 'elastic':
          restitution = Math.min(sphere1.restitution, sphere2.restitution);
          break;
        case 'inelastic':
          restitution = 0.5;
          break;
        case 'perfectlyInelastic':
          restitution = 0;
          break;
        case 'plastic':
          restitution = 0.1;
          break;
        default:
          restitution = Math.min(sphere1.restitution, sphere2.restitution);
      }

      // 计算冲量
      const inverseMass1 = sphere1.mass === 0 ? 0 : 1 / sphere1.mass;
      const inverseMass2 = sphere2.mass === 0 ? 0 : 1 / sphere2.mass;
      const impulseScalar = -(1 + restitution) * velocityAlongNormal / (inverseMass1 + inverseMass2);
      const impulse = collisionNormal.clone().multiplyScalar(impulseScalar);

      // 应用冲量
      sphere1.velocity.sub(impulse.clone().multiplyScalar(inverseMass1));
      sphere2.velocity.add(impulse.clone().multiplyScalar(inverseMass2));

      // 计算切向速度（摩擦力）
      const tangentVelocity = relativeVelocity.clone().sub(collisionNormal.clone().multiplyScalar(velocityAlongNormal));
      if (tangentVelocity.length() > 0.001) {
        tangentVelocity.normalize();
        const friction = 0.1;
        const tangentImpulseScalar = -friction * impulseScalar;
        const tangentImpulse = tangentVelocity.clone().multiplyScalar(tangentImpulseScalar);

        sphere1.velocity.sub(tangentImpulse.clone().multiplyScalar(inverseMass1));
        sphere2.velocity.add(tangentImpulse.clone().multiplyScalar(inverseMass2));

        // 应用扭矩（简化处理）
        const torque1 = sphere1.radius * tangentImpulseScalar * inverseMass1;
        const torque2 = sphere2.radius * tangentImpulseScalar * inverseMass2;
        sphere1.angularVelocity.add(new THREE.Vector3(torque1, torque1, torque1).multiplyScalar(0.1));
        sphere2.angularVelocity.add(new THREE.Vector3(torque2, torque2, torque2).multiplyScalar(0.1));
      }
    },
    updateStats() {
      let totalMomentum = 0;
      let totalKineticEnergy = 0;

      for (const sphere of this.spheres) {
        const momentum = sphere.velocity.clone().multiplyScalar(sphere.mass).length();
        const kineticEnergy = 0.5 * sphere.mass * sphere.velocity.lengthSq();
        totalMomentum += momentum;
        totalKineticEnergy += kineticEnergy;
      }

      this.stats.totalMomentum = totalMomentum;
      this.stats.totalKineticEnergy = totalKineticEnergy;
      this.stats.frameCount++;

      // 更新图表
      if (this.chart) {
        this.chart.data.labels.push(this.stats.frameCount);
        this.chart.data.datasets[0].data.push(totalMomentum);
        this.chart.data.datasets[1].data.push(totalKineticEnergy);

        // 保持图表数据在100个点以内
        if (this.chart.data.labels.length > 100) {
          this.chart.data.labels.shift();
          this.chart.data.datasets[0].data.shift();
          this.chart.data.datasets[1].data.shift();
        }

        this.chart.update('none');
      }
    },
    generateRandomSpheres() {
      this.clearSpheres();
      this.initSpheres();
    },
    clearSpheres() {
      for (const sphere of this.spheres) {
        this.scene.remove(sphere.mesh);
        sphere.mesh.geometry.dispose();
        sphere.mesh.material.dispose();
      }
      this.spheres = [];
    },
    toggleSlowMotion() {
      // 简化实现，实际可通过时间缩放实现
      console.log('慢动作切换');
    },
    animate() {
      requestAnimationFrame(this.animate);

      const deltaTime = this.clock.getDelta();
      this.updatePhysics(deltaTime);
      this.renderer.render(this.scene, this.camera);
    },
    cleanup() {
      this.clearSpheres();
      if (this.gui) this.gui.destroy();
      if (this.chart) this.chart.destroy();
      window.removeEventListener('resize', this.onWindowResize);
      this.renderer.domElement.removeEventListener('mousemove', this.onMouseMove);
      this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
      this.renderer.domElement.removeEventListener('mouseup', this.onMouseUp);
      this.renderer.domElement.removeEventListener('wheel', this.onWheel);
      this.renderer.dispose();
    }
  }
}
</script>

<style scoped>
.home-container {
  margin: 0;
  padding: 0;
  overflow: hidden;
  width: 100vw;
  height: 100vh;
  position: relative;
}

#three-container {
  width: 100%;
  height: 100%;
}

#gui-container {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 100;
}

#chart-container {
  position: absolute;
  bottom: 20px;
  right: 20px;
  width: 300px;
  height: 150px;
  z-index: 100;
  background-color: rgba(0, 0, 0, 0.5);
  border-radius: 5px;
}

#tooltip {
  position: absolute;
  background-color: rgba(0, 0, 0, 0.8);
  color: white;
  padding: 10px;
  border-radius: 5px;
  font-size: 14px;
  z-index: 200;
  pointer-events: none;
  white-space: nowrap;
}
</style>