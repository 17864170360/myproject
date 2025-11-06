import * as THREE from 'three';

export class Sphere {
  constructor(radius, mass, restitution, charge, color) {
    this.mass = mass;
    this.restitution = restitution;
    this.charge = charge;
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.angularVelocity = new THREE.Vector3(0, 0, 0);
    this.torque = new THREE.Vector3(0, 0, 0);
    this.inertia = (2 / 5) * mass * radius * radius;

    const geometry = new THREE.SphereGeometry(radius, 32, 32);
    const material = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.5 });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }

  applyForce(force) {
    const acceleration = force.divideScalar(this.mass);
    this.velocity.add(acceleration);
  }

  applyTorque(torque) {
    this.torque.add(torque);
  }

  update(deltaTime) {
    // 更新位置
    const displacement = this.velocity.clone().multiplyScalar(deltaTime);
    this.mesh.position.add(displacement);

    // 更新角速度
    const angularAcceleration = this.torque.divideScalar(this.inertia);
    this.angularVelocity.add(angularAcceleration);

    // 更新旋转
    const rotation = this.angularVelocity.clone().multiplyScalar(deltaTime);
    this.mesh.rotation.x += rotation.x;
    this.mesh.rotation.y += rotation.y;
    this.mesh.rotation.z += rotation.z;

    // 重置扭矩
    this.torque.set(0, 0, 0);
  }
}