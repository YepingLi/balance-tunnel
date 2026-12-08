import * as THREE from 'three';
import { CONFIG } from '../app/Config';
import { centerOffset } from '../logic/BalancePath';

export class Tunnel {
  readonly group = new THREE.Group();
  private rings: THREE.Mesh[] = [];
  private materials: THREE.MeshBasicMaterial[] = [];
  private starField: THREE.Points;
  private starPositions: Float32Array;
  private rails: THREE.Line[] = [];
  private finish = new THREE.Group();
  private curved = false;
  private travelled = 0;
  private guide: THREE.Line;
  private target: THREE.Mesh;
  private wall: THREE.Mesh;
  private streaks: THREE.LineSegments;

  constructor() {
    const vertices: number[] = [];
    const wallColors: number[] = [];
    const indices: number[] = [];
    for (let row = 0; row <= 80; row++) {
      for (let side = 0; side <= 24; side++) {
        const angle = side / 24 * Math.PI * 2;
        vertices.push(Math.cos(angle) * 3.6, Math.sin(angle) * 3.6, 5 - row * 115 / 80);
        const shade = 0.4 + 0.6 * Math.pow(Math.abs(Math.sin(angle)), 2);
        wallColors.push(0.035 * shade, 0.2 * shade, 0.38 * shade);
        if (row < 80 && side < 24) {
          const a = row * 25 + side;
          indices.push(a, a + 25, a + 1, a + 1, a + 25, a + 26);
        }
      }
    }
    const wallGeometry = new THREE.BufferGeometry();
    wallGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    wallGeometry.setAttribute('color', new THREE.Float32BufferAttribute(wallColors, 3));
    wallGeometry.setIndex(indices);
    this.wall = new THREE.Mesh(wallGeometry, new THREE.MeshBasicMaterial({
      vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false,
    }));
    this.wall.name = 'depth-wall';
    this.streaks = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute(
      'position', new THREE.Float32BufferAttribute(new Float32Array(48 * 3), 3),
    ), new THREE.LineBasicMaterial({ color: 0x80edff, transparent: true, opacity: 0.85 }));
    this.streaks.name = 'depth-streaks';
    this.wall.visible = this.streaks.visible = false;
    this.group.add(this.wall, this.streaks);
    this.guide = new THREE.Line(new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 81 }, () => new THREE.Vector3()),
    ), new THREE.LineBasicMaterial({ color: 0xffde75, transparent: true, opacity: 0.8 }));
    this.target = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffde75 }));
    this.guide.visible = this.target.visible = false;
    this.group.add(this.guide, this.target);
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
      const points = Array.from({ length: 81 }, (_, j) => new THREE.Vector3(
        Math.cos(angle) * CONFIG.tunnel.radius, Math.sin(angle) * CONFIG.tunnel.radius,
        CONFIG.tunnel.nearZ + (CONFIG.tunnel.farZ - CONFIG.tunnel.nearZ) * j / 80,
      ));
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

  reset(length: number, curved = false): void {
    this.curved = curved;
    this.travelled = 0;
    this.guide.visible = this.target.visible = curved;
    this.wall.visible = this.streaks.visible = curved;
    this.rings.forEach((ring, index) => {
      ring.position.z = CONFIG.tunnel.nearZ - index * CONFIG.tunnel.ringSpacing;
      ring.rotation.z = index * 0.075;
      ring.scale.setScalar(this.curved ? 0.6 : 1);
    });
    for (let i = 0; i < 240; i++) this.resetStar(i, Math.random() * 110 - 100);
    (this.starField.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.setDistanceRemaining(length);
    this.updateCurve();
  }

  update(delta: number, speed: number, energy: number, elapsed: number, distanceRemaining = Infinity): void {
    const totalLength = CONFIG.tunnel.ringCount * CONFIG.tunnel.ringSpacing;
    this.travelled += speed * delta;
    this.rings.forEach((ring, index) => {
      ring.position.z += speed * delta;
      if (ring.position.z > CONFIG.tunnel.nearZ) ring.position.z -= totalLength;
      ring.rotation.z += delta * (0.06 + index % 3 * 0.015);
      const pulse = 0.42 + energy * 0.48 + Math.sin(elapsed * 2.2 + index * 0.45) * 0.06;
      (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0.2, Math.min(0.92, pulse));
      const scale = (this.curved ? 0.6 : 1) * (1 + energy * 0.012);
      ring.scale.setScalar(scale);
    });
    for (let i = 0; i < 240; i++) {
      const zIndex = i * 3 + 2;
      this.starPositions[zIndex] += speed * delta * 1.2;
      if (this.starPositions[zIndex] > CONFIG.tunnel.nearZ) this.resetStar(i, CONFIG.tunnel.farZ - Math.random() * 18);
    }
    (this.starField.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.setDistanceRemaining(distanceRemaining);
    this.updateCurve();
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
      for (let j = 0; j < positions.count; j++) positions.setZ(j, CONFIG.tunnel.nearZ + (endZ - CONFIG.tunnel.nearZ) * j / (positions.count - 1));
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

  private updateCurve(): void {
    const offset = (z: number): number => this.curved ? centerOffset(this.travelled - z) : 0;
    this.rings.forEach(ring => { ring.position.x = offset(ring.position.z); });
    this.rails.forEach((rail, index) => {
      const positions = rail.geometry.attributes.position as THREE.BufferAttribute;
      const radius = CONFIG.tunnel.radius * (this.curved ? 0.6 : 1);
      const angle = index / 12 * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const material = rail.material as THREE.LineBasicMaterial;
      material.color.setHex(this.curved ? 0x42b9e8 : 0x193b68);
      material.opacity = this.curved ? 0.65 : 0.32;
      for (let j = 0; j < positions.count; j++) {
        positions.setX(j, x + offset(positions.getZ(j)));
        positions.setY(j, Math.sin(angle) * radius);
      }
      positions.needsUpdate = true;
      rail.geometry.computeBoundingSphere();
    });
    if (this.curved) {
      const wallPositions = this.wall.geometry.attributes.position as THREE.BufferAttribute;
      for (let row = 0; row <= 80; row++) {
        const z = 5 - row * 115 / 80;
        for (let side = 0; side <= 24; side++) {
          wallPositions.setX(row * 25 + side, Math.cos(side / 24 * Math.PI * 2) * 3.6 + offset(z));
        }
      }
      wallPositions.needsUpdate = true;
      this.wall.geometry.computeBoundingSphere();
      const streakPositions = this.streaks.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 24; i++) {
        const angle = i * 2.39996;
        const z = 5 - ((i * 4.7 - this.travelled) % 115 + 115) % 115;
        for (let end = 0; end < 2; end++) {
          const depth = Math.max(-110, z - end * 2.4);
          streakPositions.setXYZ(i * 2 + end, Math.cos(angle) * 3.52 + offset(depth), Math.sin(angle) * 3.52, depth);
        }
      }
      streakPositions.needsUpdate = true;
      this.streaks.geometry.computeBoundingSphere();
      const positions = this.guide.geometry.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j < positions.count; j++) {
        const z = -j * 110 / (positions.count - 1);
        positions.setXYZ(j, offset(z), 0, z);
      }
      positions.needsUpdate = true;
      this.guide.geometry.computeBoundingSphere();
      this.target.position.set(offset(0), 0, 0);
    }
  }
}
