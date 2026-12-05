import * as THREE from 'three';
import { CONFIG } from '../app/Config';

export class Tunnel {
  readonly group = new THREE.Group();
  private rings: THREE.Mesh[] = [];
  private materials: THREE.MeshBasicMaterial[] = [];
  private starField: THREE.Points;
  private starPositions: Float32Array;
  private rails: THREE.Line[] = [];
  private finish = new THREE.Group();

  constructor() {
    const geometry = new THREE.TorusGeometry(CONFIG.tunnel.radius, 0.035, 6, 64);
    const colors = [0x25f4e6, 0x775dff, 0xe34dff];
    colors.forEach((color) => this.materials.push(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.58 })));
    for (let i = 0; i < CONFIG.tunnel.ringCount; i++) {
      const ring = new THREE.Mesh(geometry, this.materials[i % this.materials.length]);
      ring.position.z = CONFIG.tunnel.nearZ - i * CONFIG.tunnel.ringSpacing;
      ring.rotation.z = i * 0.075;
      this.rings.push(ring);
      this.group.add(ring);
    }

    const lineMaterial = new THREE.LineBasicMaterial({ color: 0x193b68, transparent: true, opacity: 0.32 });
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const points = [
        new THREE.Vector3(Math.cos(angle) * CONFIG.tunnel.radius, Math.sin(angle) * CONFIG.tunnel.radius, CONFIG.tunnel.nearZ),
        new THREE.Vector3(Math.cos(angle) * CONFIG.tunnel.radius, Math.sin(angle) * CONFIG.tunnel.radius, CONFIG.tunnel.farZ),
      ];
      const rail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), lineMaterial);
      this.rails.push(rail);
      this.group.add(rail);
    }

    const finishMaterial = new THREE.MeshBasicMaterial({ color: 0xffca4f });
    const finishRing = new THREE.Mesh(new THREE.TorusGeometry(CONFIG.tunnel.radius - 0.12, 0.12, 8, 96), finishMaterial);
    this.finish.add(finishRing);
    const markerGeometry = new THREE.BoxGeometry(0.36, 0.36, 0.16);
    const markerMaterial = new THREE.MeshBasicMaterial({ color: 0xf4fbff });
    for (let i = 0; i < 24; i++) {
      const angle = i / 24 * Math.PI * 2;
      const marker = new THREE.Mesh(markerGeometry, markerMaterial);
      marker.position.set(Math.cos(angle) * 5.55, Math.sin(angle) * 5.55, 0);
      marker.rotation.z = angle;
      this.finish.add(marker);
    }
    this.finish.visible = false;
    this.group.add(this.finish);

    this.starPositions = new Float32Array(240 * 3);
    for (let i = 0; i < 240; i++) this.resetStar(i, Math.random() * 110 - 100);
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(this.starPositions, 3));
    this.starField = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0x8ffcff, size: 0.035, transparent: true, opacity: 0.62 }));
    this.group.add(this.starField);
  }

  reset(length: number): void {
    this.rings.forEach((ring, index) => {
      ring.position.z = CONFIG.tunnel.nearZ - index * CONFIG.tunnel.ringSpacing;
      ring.rotation.z = index * 0.075;
      ring.scale.setScalar(1);
    });
    for (let i = 0; i < 240; i++) this.resetStar(i, Math.random() * 110 - 100);
    (this.starField.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.setDistanceRemaining(length);
  }

  update(delta: number, speed: number, energy: number, elapsed: number, distanceRemaining = Infinity): void {
    const totalLength = CONFIG.tunnel.ringCount * CONFIG.tunnel.ringSpacing;
    this.rings.forEach((ring, index) => {
      ring.position.z += speed * delta;
      if (ring.position.z > CONFIG.tunnel.nearZ) ring.position.z -= totalLength;
      ring.rotation.z += delta * (0.06 + index % 3 * 0.015);
      const pulse = 0.42 + energy * 0.48 + Math.sin(elapsed * 2.2 + index * 0.45) * 0.06;
      (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0.2, Math.min(0.92, pulse));
      const scale = 1 + energy * 0.012;
      ring.scale.setScalar(scale);
    });
    for (let i = 0; i < 240; i++) {
      const zIndex = i * 3 + 2;
      this.starPositions[zIndex] += speed * delta * 1.2;
      if (this.starPositions[zIndex] > CONFIG.tunnel.nearZ) this.resetStar(i, CONFIG.tunnel.farZ - Math.random() * 18);
    }
    (this.starField.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.setDistanceRemaining(distanceRemaining);
  }

  dispose(): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
        geometries.add(object.geometry);
        const entries = Array.isArray(object.material) ? object.material : [object.material];
        entries.forEach((material) => materials.add(material));
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
  }

  private setDistanceRemaining(distance: number): void {
    this.rings.forEach((ring) => { ring.visible = ring.position.z >= -distance; });
    this.finish.position.z = -distance;
    this.finish.visible = distance <= -CONFIG.tunnel.farZ;
    const endZ = Math.max(CONFIG.tunnel.farZ, -distance);
    this.rails.forEach((rail) => {
      const positions = rail.geometry.attributes.position as THREE.BufferAttribute;
      positions.setZ(1, endZ);
      positions.needsUpdate = true;
      rail.geometry.computeBoundingSphere();
    });
  }

  private resetStar(index: number, z: number): void {
    const angle = Math.random() * Math.PI * 2;
    const radius = 5.25 + Math.random() * 0.55;
    this.starPositions[index * 3] = Math.cos(angle) * radius;
    this.starPositions[index * 3 + 1] = Math.sin(angle) * radius;
    this.starPositions[index * 3 + 2] = z;
  }
}
