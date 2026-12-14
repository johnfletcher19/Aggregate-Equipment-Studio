import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';

const FT = 0.3048;
const IN = 0.0254;
const UP = new THREE.Vector3(0, 1, 0);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const vector = (value) => value instanceof THREE.Vector3 ? value : new THREE.Vector3(...value);
const THEMES = {
  light: {
    sky: '#edf1f2', ground: '#e0e5e6', gridMajor: '#c6cfd2', gridMinor: '#d4dcde', gridOpacity: 0.36,
    hemisphereSky: '#ffffff', hemisphereGround: '#8d969c', hemisphereIntensity: 2.6,
    sun: '#fff5dc', sunIntensity: 4, fill: '#c5dcf3', fillIntensity: 1.7, exposure: 1.25,
    dimensionLine: '#687f8a', labelBackground: 'rgba(255,255,255,.94)', labelBorder: '#c2cdd0', labelText: '#344853',
  },
  dark: {
    sky: '#18232e', ground: '#141e28', gridMajor: '#4c6378', gridMinor: '#304456', gridOpacity: 0.5,
    hemisphereSky: '#c8d8ea', hemisphereGround: '#263748', hemisphereIntensity: 1.35,
    sun: '#fff0d8', sunIntensity: 3.4, fill: '#9fbddd', fillIntensity: 1.35, exposure: 1.1,
    dimensionLine: '#a6c0d1', labelBackground: 'rgba(28,43,57,.96)', labelBorder: '#6a879c', labelText: '#e9f1f6',
  },
};

/** A meter-scale, illustrative equipment assembly generated from the active configuration. */
export class EquipmentViewer {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#edf1f2');
    this.scene.fog = new THREE.Fog('#edf1f2', 70, 180);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 500);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.renderer.domElement.setAttribute('aria-label', 'Interactive three dimensional equipment model. Drag to orbit, scroll to zoom, or use the view controls.');
    this.renderer.domElement.setAttribute('role', 'img');
    this.renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none';
    container.appendChild(this.renderer.domElement);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 120;
    this.controls.autoRotateSpeed = 0.65;
    this.hemisphere = new THREE.HemisphereLight('#ffffff', '#8d969c', 2.6);
    this.scene.add(this.hemisphere);
    this.sun = new THREE.DirectionalLight('#fff5dc', 4.0);
    this.sun.position.set(-15, 32, 16);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.025;
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 100;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.fill = new THREE.DirectionalLight('#c5dcf3', 1.7);
    this.fill.position.set(12, 15, -18);
    this.scene.add(this.fill);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(250, 250), new THREE.MeshStandardMaterial({ color: '#e0e5e6', roughness: 1, metalness: 0 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = -0.025;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
    this.grid = new THREE.GridHelper(140, 140, '#c6cfd2', '#d4dcde');
    this.grid.position.y = -0.012;
    this.grid.material.transparent = true;
    this.grid.material.opacity = 0.36;
    this.scene.add(this.grid);
    this.model = new THREE.Group();
    this.model.name = 'Configured equipment';
    this.dimensions = new THREE.Group();
    this.scene.add(this.model, this.dimensions);
    this.operating = false;
    this.dimensionsVisible = false;
    this.view = 'perspective';
    this.rollers = [];
    this.belts = [];
    this.materialFlow = [];
    this.setTheme('light');
    this.lastTime = performance.now();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.frame = requestAnimationFrame((time) => this.animate(time));
  }

  resize() {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.bounds) this.fitCamera(true);
  }

  update(configuration) {
    const previousFamily = this.config?.family;
    this.config = {
      family: 'stacker', length: 80, width: 36, angle: 18, crusherType: 'cone',
      color: '#e7ae2a', modelLabel: 'Configured equipment', ...configuration,
      options: { ...(configuration.options || {}) },
    };
    this.config.length = clamp(Number(this.config.length) || 80, 12, 250);
    this.config.width = clamp(Number(this.config.width) || 36, 18, 96);
    this.config.angle = clamp(Number(this.config.angle) || 0, 0, 35);
    this.clearGroup(this.model);
    this.clearGroup(this.dimensions);
    if (this.materials) for (const material of Object.values(this.materials)) material.dispose();
    this.rollers = [];
    this.belts = [];
    this.materialFlow = [];
    this.materials = {
      paint: new THREE.MeshStandardMaterial({ color: this.config.color, roughness: 0.48, metalness: 0.24 }),
      darkPaint: new THREE.MeshStandardMaterial({ color: '#313f48', roughness: 0.54, metalness: 0.38 }),
      steel: new THREE.MeshStandardMaterial({ color: '#819096', roughness: 0.46, metalness: 0.7 }),
      silver: new THREE.MeshStandardMaterial({ color: '#c4ccd0', roughness: 0.35, metalness: 0.78 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#202729', roughness: 0.98, metalness: 0.02 }),
      belt: new THREE.MeshStandardMaterial({ color: '#272c2d', roughness: 0.95, metalness: 0.05 }),
      rock: new THREE.MeshStandardMaterial({ color: '#85877f', roughness: 1 }),
      blue: new THREE.MeshStandardMaterial({ color: '#32798e', roughness: 0.5, metalness: 0.3 }),
      orange: new THREE.MeshStandardMaterial({ color: '#db652d', roughness: 0.48, metalness: 0.3 }),
      inside: new THREE.MeshStandardMaterial({ color: '#5b6261', roughness: 0.94, side: THREE.DoubleSide }),
    };
    this.model.name = `Aggregate Equipment Studio ${this.config.family}`;
    if (this.config.family === 'crusher') this.buildCrusher();
    else this.buildConveyor();
    this.model.updateMatrixWorld(true);
    this.bounds = new THREE.Box3().setFromObject(this.model);
    this.makeDimensions();
    const size = this.bounds.getSize(new THREE.Vector3());
    const center = this.bounds.getCenter(new THREE.Vector3());
    const shadowSize = Math.max(size.x, size.z, 10) * 0.8;
    Object.assign(this.sun.shadow.camera, { left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.target.position.copy(center);
    this.sun.position.copy(center).add(new THREE.Vector3(-shadowSize * 0.7, 32, 20));
    this.renderer.domElement.setAttribute('aria-label', `Aggregate Equipment Studio interactive 3D ${this.config.family} model, ${this.config.length} foot configuration. Drag to orbit and scroll to zoom.`);
    this.fitCamera(previousFamily === this.config.family);
    this.setOperating(this.operating);
  }

  mesh(geometry, material, parent, position = [0, 0, 0], name = '') {
    const mesh = new THREE.Mesh(geometry, typeof material === 'string' ? this.materials[material] : material);
    mesh.position.copy(vector(position));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }

  box(parent, size, position, material = 'paint', name = '') {
    return this.mesh(new THREE.BoxGeometry(...size), material, parent, position, name);
  }

  beam(parent, start, end, thickness = 0.06, material = 'paint', name = '') {
    const a = vector(start), b = vector(end);
    const delta = new THREE.Vector3().subVectors(b, a);
    const mesh = this.box(parent, [thickness, delta.length(), thickness], a.clone().add(b).multiplyScalar(0.5), material, name);
    mesh.quaternion.setFromUnitVectors(UP, delta.normalize());
    return mesh;
  }

  cylinder(parent, radius, length, position, material = 'steel', axis = 'z', radiusTop = radius) {
    const mesh = this.mesh(new THREE.CylinderGeometry(radiusTop, radius, length, 20), material, parent, position);
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;
    if (axis === 'x') mesh.rotation.z = Math.PI / 2;
    return mesh;
  }

  wheel(parent, x, z, radius = 0.58, width = 0.29) {
    this.cylinder(parent, radius, width, [x, radius, z], 'rubber');
    const sign = Math.sign(z) || 1;
    this.cylinder(parent, radius * 0.58, width + 0.015, [x, radius, z], 'paint');
    this.cylinder(parent, radius * 0.21, width + 0.04, [x, radius, z], 'steel');
    for (let index = 0; index < 8; index++) {
      const angle = index / 8 * Math.PI * 2;
      this.cylinder(parent, 0.025, 0.025, [x + Math.sin(angle) * radius * 0.39, radius + Math.cos(angle) * radius * 0.39, z + sign * (width / 2 + 0.015)], 'silver');
    }
    for (let index = 0; index < 22; index++) {
      const angle = index / 22 * Math.PI * 2;
      const tread = this.box(parent, [0.13, 0.045, width + 0.02], [x + Math.sin(angle) * radius, radius + Math.cos(angle) * radius, z], 'rubber');
      tread.rotation.z = -angle;
    }
  }

  hopper(parent, x, y, width, length = 2.1, height = 0.95) {
    const group = new THREE.Group();
    group.position.set(x, y, 0);
    parent.add(group);
    const top = [length / 2, width / 2], bottom = [length * 0.33, width * 0.28];
    const faces = [
      [-top[0], height, -top[1], top[0], height, -top[1], bottom[0], 0, -bottom[1], -bottom[0], 0, -bottom[1]],
      [top[0], height, top[1], -top[0], height, top[1], -bottom[0], 0, bottom[1], bottom[0], 0, bottom[1]],
      [-top[0], height, top[1], -top[0], height, -top[1], -bottom[0], 0, -bottom[1], -bottom[0], 0, bottom[1]],
      [top[0], height, -top[1], top[0], height, top[1], bottom[0], 0, bottom[1], bottom[0], 0, -bottom[1]],
    ];
    for (const vertices of faces) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setIndex([0, 1, 2, 0, 2, 3]);
      geometry.computeVertexNormals();
      const material = this.materials.paint.clone();
      material.side = THREE.DoubleSide;
      this.mesh(geometry, material, group);
    }
    for (const z of [-top[1], top[1]]) this.box(group, [length + 0.12, 0.09, 0.08], [0, height, z], 'darkPaint');
    for (const x2 of [-top[0], top[0]]) this.box(group, [0.08, 0.09, width], [x2, height, 0], 'darkPaint');
    this.box(group, [length * 0.65, 0.06, width * 0.55], [0, 0.02, 0], 'inside');
    return group;
  }

  beltAssembly(parent, length, width, { catwalk = false, dust = false, magnet = false, hopper = false, rocks = true } = {}) {
    const group = new THREE.Group();
    parent.add(group);
    const frameZ = width / 2 + 0.13;
    this.box(group, [length, 0.07, width], [0, 0.22, 0], 'belt', 'Upper conveyor belt');
    this.box(group, [length - 0.18, 0.055, width], [0, -0.29, 0], 'belt', 'Return conveyor belt');
    for (const z of [-frameZ, frameZ]) {
      this.box(group, [length, 0.11, 0.09], [0, 0.05, z], 'paint', 'Upper truss chord');
      this.box(group, [length, 0.1, 0.09], [0, -0.57, z], 'paint', 'Lower truss chord');
      const sections = Math.ceil(length / 1.5);
      for (let i = 0; i < sections; i++) {
        const x1 = -length / 2 + i / sections * length, x2 = -length / 2 + (i + 1) / sections * length;
        this.beam(group, [x1, -0.54, z], [x2, 0.02, z], 0.045, 'paint', 'Diagonal truss brace');
        this.beam(group, [x1, 0.02, z], [x2, -0.54, z], 0.045, 'paint');
      }
    }
    const rollerCount = Math.ceil(length / 1.1);
    for (let i = 0; i <= rollerCount; i++) {
      const x = -length / 2 + i / rollerCount * length;
      this.box(group, [0.09, 0.06, width + 0.4], [x, -0.47, 0], 'darkPaint');
      const roller = this.cylinder(group, 0.09, width * 1.03, [x, 0.1, 0], 'steel');
      this.rollers.push(roller);
      if (i % 2 === 0) this.cylinder(group, 0.06, width * 0.95, [x, -0.36, 0], 'steel');
    }
    for (const x of [-length / 2, length / 2]) {
      this.rollers.push(this.cylinder(group, 0.27, width + 0.04, [x, -0.025, 0], 'rubber'));
      for (const z of [-frameZ, frameZ]) this.box(group, [0.34, 0.26, 0.1], [x, -0.025, z], 'paint');
    }
    this.box(group, [0.62, 0.38, 0.37], [length / 2 - 0.2, -0.24, frameZ + 0.3], 'darkPaint', 'Conveyor drive gearbox');
    const motor = this.cylinder(group, 0.18, 0.54, [length / 2 - 0.2, -0.24, frameZ + 0.68], 'blue');
    for (let i = 0; i < 6; i++) this.cylinder(group, 0.195, 0.025, [motor.position.x, motor.position.y, motor.position.z - 0.2 + i * 0.075], 'darkPaint');
    for (let i = 0; i < Math.floor(length / 0.7); i++) {
      const line = this.box(group, [0.035, 0.012, width * 0.93], [-length / 2 + i * 0.7, 0.261, 0], 'rubber');
      this.belts.push({ mesh: line, min: -length / 2 + 0.1, max: length / 2 - 0.1 });
    }
    if (rocks) {
      const count = Math.min(Math.floor(length * 1.5), 60);
      for (let i = 0; i < count; i++) {
        const t = (i + 0.37) / count;
        const rock = this.mesh(new THREE.DodecahedronGeometry(0.065 + (i % 4) * 0.018, 0), 'rock', group, [-length / 2 + 0.4 + t * (length - 0.8), 0.33, Math.sin(i * 7.31) * width * 0.28], 'Aggregate material');
        rock.rotation.set(i, i * 0.34, i * 0.81);
        rock.scale.set(1.2, 0.75, 0.85);
        this.materialFlow.push({ mesh: rock, min: -length / 2 + 0.4, max: length / 2 - 0.3 });
      }
    }
    if (hopper) this.hopper(group, -length / 2 + 1, 0.26, width + 0.75, 2.3, 1.0);
    if (catwalk) this.catwalk(group, length - 0.4, width / 2 + 0.5, 0.05);
    if (dust) {
      const z = -width / 2 - 0.21;
      this.beam(group, [-length / 2 + 0.3, 0.53, z], [length / 2 - 0.3, 0.53, z], 0.055, 'blue', 'Dust suppression manifold');
      for (let i = 0; i <= Math.floor(length / 2.5); i++) {
        const x = -length / 2 + 0.5 + i * (length - 1) / Math.max(1, Math.floor(length / 2.5));
        this.beam(group, [x, 0.14, z], [x, 0.53, z], 0.025, 'steel');
        this.beam(group, [x, 0.53, z], [x, 0.53, -width * 0.28], 0.03, 'blue');
        this.cylinder(group, 0.055, 0.08, [x, 0.49, -width * 0.28], 'silver', 'y');
      }
    }
    if (magnet) {
      const x = length * 0.17;
      for (const z of [-frameZ - 0.12, frameZ + 0.12]) {
        this.beam(group, [x, -0.05, z], [x, 1.15, z], 0.08, 'paint');
        this.beam(group, [x - 0.5, -0.05, z], [x, 0.9, z], 0.05, 'paint');
      }
      this.box(group, [0.12, 0.1, width + 0.7], [x, 1.15, 0], 'paint');
      this.box(group, [1.0, 0.29, width + 0.35], [x, 0.88, 0], 'orange', 'Cross belt magnet');
      this.box(group, [1.08, 0.055, width + 0.49], [x, 0.7, 0], 'rubber');
      this.cylinder(group, 0.12, 1.05, [x, 0.84, width / 2 + 0.29], 'darkPaint', 'x');
    }
    return group;
  }

  catwalk(parent, length, z, y = 0) {
    this.box(parent, [length, 0.07, 0.55], [0, y, z], 'steel', 'Access catwalk');
    for (let i = 0; i < Math.ceil(length / 0.22); i++) {
      this.box(parent, [0.025, 0.012, 0.5], [-length / 2 + i * 0.22, y + 0.04, z], 'darkPaint');
    }
    const outer = z + Math.sign(z) * 0.28;
    const posts = Math.ceil(length / 1.7);
    for (let i = 0; i <= posts; i++) {
      const x = -length / 2 + i / posts * length;
      this.beam(parent, [x, y, outer], [x, y + 1.02, outer], 0.045, 'paint');
      this.beam(parent, [x, y - 0.3, z - Math.sign(z) * 0.4], [x, y, outer], 0.04, 'steel');
    }
    for (const h of [0.53, 1.02]) this.beam(parent, [-length / 2, y + h, outer], [length / 2, y + h, outer], 0.045, 'paint');
    this.box(parent, [length, 0.12, 0.025], [0, y + 0.1, outer], 'paint');
  }

  buildConveyor() {
    const { family, options } = this.config;
    const length = this.config.length * FT, width = this.config.width * IN;
    const angle = THREE.MathUtils.degToRad(this.config.angle);
    const stacker = family === 'stacker';
    const tail = 1.05;
    const boom = new THREE.Group();
    boom.rotation.z = angle;
    boom.position.y = tail + Math.sin(angle) * length / 2;
    this.model.add(boom);
    this.beltAssembly(boom, length, width, { ...options, hopper: options.hopper });
    const point = (x, y = -0.45, z = 0) => new THREE.Vector3(x, y, z).applyEuler(boom.rotation).add(boom.position);
    const axleX = point(length * 0.03).x;
    const stance = Math.max(1.65, width * 0.95);
    const tireRadius = stacker ? 0.69 : 0.49;
    const axleY = tireRadius;
    if (stacker) {
      this.cylinder(this.model, 0.13, stance * 2.15, [axleX, axleY, 0], 'steel');
      this.box(this.model, [1.35, 0.27, stance * 1.9], [axleX, axleY + 0.12, 0], 'paint');
      for (const z of [-stance, stance]) {
        this.wheel(this.model, axleX, z, tireRadius, 0.38);
        this.beam(this.model, [axleX - 0.6, axleY + 0.15, z * 0.7], point(length * 0.12, -0.5, z * 0.24), 0.14, 'paint');
        this.beam(this.model, [axleX + 0.6, axleY + 0.15, z * 0.7], point(-length * 0.2, -0.5, z * 0.24), 0.13, 'paint');
      }
      const a = [axleX + 0.35, 0.9, -width * 0.36], b = point(length * 0.21, -0.54, -width * 0.36);
      this.beam(this.model, a, b, 0.13, 'darkPaint', 'Hydraulic lift cylinder');
      const piston = vector(a).lerp(b, 0.53);
      this.beam(this.model, piston, b, 0.075, 'silver');
      for (const z of [-width * 0.6, width * 0.6]) {
        const tailPoint = point(-length / 2 + 0.6, -0.5, z);
        this.beam(this.model, [tailPoint.x, 0.16, z], tailPoint, 0.09, 'paint');
        this.box(this.model, [0.55, 0.08, 0.45], [tailPoint.x, 0.08, z], 'darkPaint');
      }
      this.box(this.model, [0.8, 0.6, 0.5], [axleX - 0.75, 1.1, -stance + 0.2], 'darkPaint', 'Hydraulic power unit');
      this.cylinder(this.model, 0.14, 0.35, [axleX - 0.74, 1.53, -stance + 0.2], 'blue', 'x');
    } else {
      for (const localX of [-length * 0.35, 0, length * 0.35]) {
        for (const z of [-width * 0.63, width * 0.63]) {
          const p = point(localX, -0.48, z);
          this.beam(this.model, [p.x + 0.35, 0.09, z * 1.35], p, 0.1, 'paint', 'Conveyor support trestle');
          this.box(this.model, [0.6, 0.08, 0.45], [p.x + 0.35, 0.05, z * 1.35], 'darkPaint');
        }
        const p = point(localX);
        this.beam(this.model, [p.x + 0.35, 0.3, -width * 0.85], [p.x + 0.35, 0.3, width * 0.85], 0.08, 'paint');
        this.beam(this.model, [p.x + 0.35, 0.25, -width * 0.85], point(localX, -0.5, width * 0.63), 0.055, 'steel');
      }
      if (options.powerTravel) {
        this.cylinder(this.model, 0.1, width * 2.5, [axleX, tireRadius, 0], 'steel');
        for (const z of [-width * 1.1, width * 1.1]) this.wheel(this.model, axleX, z, tireRadius, 0.25);
      }
    }
    if (options.powerTravel) {
      for (const z of [-stance, stance]) {
        const motorZ = stacker ? z + Math.sign(z) * 0.24 : Math.sign(z) * width * 1.3;
        this.cylinder(this.model, 0.24, 0.28, [axleX, tireRadius, motorZ], 'darkPaint');
        this.box(this.model, [0.56, 0.43, 0.25], [axleX + 0.38, tireRadius + 0.15, motorZ], 'blue', 'Powered travel motor');
      }
    }
    if (options.dust) {
      const p = point(-length * 0.25, -0.5, -width * 0.65);
      this.box(this.model, [0.75, 0.67, 0.55], [p.x, 0.52, p.z - 0.55], 'blue', 'Dust suppression pump');
    }
    if (this.config.modelId === 'ironcity-diesel') {
      const p = point(-length * 0.17, -0.5, -width * 0.6);
      this.box(this.model, [1.05, 0.72, 0.64], [p.x, 1.22, p.z - 0.37], 'darkPaint', 'Diesel hydraulic power unit');
      this.box(this.model, [0.61, 0.43, 0.68], [p.x, 1.39, p.z - 0.37], 'paint');
      for (let i = 0; i < 6; i++) this.box(this.model, [0.035, 0.36, 0.025], [p.x - 0.35 + i * 0.13, 1.25, p.z - 0.72], 'steel');
      this.cylinder(this.model, 0.045, 0.52, [p.x - 0.34, 1.82, p.z - 0.5], 'darkPaint', 'y');
    }
  }

  buildCrusher() {
    if (this.config.modelId === 'metso-np13') return this.buildImpactUnit();
    if (this.config.modelId === 'mellott-mc200hps') return this.buildClosedCircuit();
    const { crusherType, options } = this.config;
    const width = Math.max(this.config.width * IN, 1.05);
    const requestedLength = this.config.length * FT;
    const chassisLength = clamp(requestedLength * 0.68, 6.2, 13.5);
    const chassisWidth = Math.max(width * 1.45, 2.65);
    const machine = new THREE.Group();
    machine.position.x = -requestedLength * 0.12;
    this.model.add(machine);
    this.box(machine, [chassisLength, 0.44, chassisWidth], [0, 1.17, 0], 'paint', 'Heavy duty crusher chassis');
    this.roadChassis(machine, chassisLength, chassisWidth, 1.17);
    // Feed hopper, grizzly bars and under-hopper feeder.
    const feedX = -chassisLength * 0.3;
    this.box(machine, [2.5, 0.34, chassisWidth * 0.69], [feedX, 1.57, 0], 'darkPaint', 'Vibratory feeder');
    this.hopper(machine, feedX, 1.72, chassisWidth + 0.2, 3.0, options.hopper ? 1.65 : 1.05);
    for (let i = 0; i < 12; i++) this.box(machine, [2.15, 0.1, 0.055], [feedX, 1.82, -chassisWidth * 0.3 + i * chassisWidth * 0.6 / 11], 'steel');
    if (options.hopper) {
      for (const z of [-chassisWidth / 2 - 0.1, chassisWidth / 2 + 0.1]) this.box(machine, [3.1, 0.14, 0.14], [feedX, 3.36, z], 'darkPaint');
    }
    const bodyX = chassisLength * 0.12;
    if (crusherType === 'jaw') {
      const housing = this.box(machine, [2.25, 1.95, chassisWidth * 0.79], [bodyX, 2.23, 0], 'paint', 'Jaw crusher chamber');
      this.box(machine, [1.45, 0.1, chassisWidth * 0.6], [bodyX - 0.07, 3.23, 0], 'inside');
      for (const z of [-chassisWidth * 0.41, chassisWidth * 0.41]) {
        this.cylinder(machine, 0.77, 0.2, [bodyX - 0.3, 2.45, z], 'darkPaint', 'z');
        this.cylinder(machine, 0.54, 0.23, [bodyX - 0.3, 2.45, z], 'paint', 'z');
        this.cylinder(machine, 0.12, 0.25, [bodyX - 0.3, 2.45, z], 'steel', 'z');
      }
      const jaw = this.box(machine, [0.28, 1.45, chassisWidth * 0.58], [bodyX + 0.35, 2.68, 0], 'steel');
      jaw.rotation.z = -0.24;
      for (let i = 0; i < 9; i++) this.box(machine, [0.16, 0.07, chassisWidth * 0.59], [bodyX + 0.29 + i * 0.035, 2.1 + i * 0.12, 0], 'darkPaint');
      housing.name = 'Jaw crushing chamber';
    } else if (crusherType === 'impact') {
      this.box(machine, [2.75, 1.75, chassisWidth * 0.84], [bodyX + 0.1, 2.15, 0], 'paint', 'Impact crusher chamber');
      const roof = this.box(machine, [2.37, 0.52, chassisWidth * 0.84], [bodyX + 0.09, 3.19, 0], 'paint');
      roof.rotation.z = -0.16;
      for (const z of [-chassisWidth * 0.43, chassisWidth * 0.43]) {
        for (const x of [bodyX - 0.6, bodyX + 0.65]) {
          this.box(machine, [0.86, 0.91, 0.05], [x, 2.33, z], 'darkPaint', 'Impact chamber service door');
          this.box(machine, [0.65, 0.7, 0.07], [x, 2.33, z * 1.015], 'paint');
          this.beam(machine, [x - 0.12, 2.32, z * 1.04], [x + 0.12, 2.32, z * 1.04], 0.04, 'silver');
        }
      }
      this.cylinder(machine, 0.48, 0.22, [bodyX, 2.3, chassisWidth * 0.5], 'darkPaint');
      this.cylinder(machine, 0.25, 0.27, [bodyX, 2.3, chassisWidth * 0.5], 'blue');
    } else {
      this.cylinder(machine, 1.18, 0.3, [bodyX, 1.63, 0], 'darkPaint', 'y');
      this.cylinder(machine, 1.17, 1.25, [bodyX, 2.24, 0], 'paint', 'y', 0.79);
      this.cylinder(machine, 0.97, 0.14, [bodyX, 2.88, 0], 'darkPaint', 'y');
      this.cylinder(machine, 0.66, 0.7, [bodyX, 3.27, 0], 'paint', 'y', 1.04);
      this.cylinder(machine, 0.9, 0.025, [bodyX, 3.63, 0], 'inside', 'y');
      this.mesh(new THREE.ConeGeometry(0.56, 0.65, 24), 'steel', machine, [bodyX, 3.62, 0], 'Cone crusher mantle');
      for (let i = 0; i < 12; i++) {
        const angle = i / 12 * Math.PI * 2;
        this.cylinder(machine, 0.075, 0.32, [bodyX + Math.sin(angle) * 1.06, 1.95, Math.cos(angle) * 1.06], 'silver', 'y');
      }
      this.cylinder(machine, 0.29, 1.1, [bodyX + 0.8, 1.85, chassisWidth * 0.44], 'blue', 'x');
    }
    // Service module with louvres, tank and control cabinet.
    const engineX = chassisLength * 0.33;
    this.box(machine, [1.5, 0.93, chassisWidth * 0.8], [engineX, 1.87, 0], 'darkPaint', 'Power and control module');
    for (let i = 0; i < 7; i++) this.box(machine, [0.04, 0.54, 0.035], [engineX - 0.45 + i * 0.13, 1.95, chassisWidth * 0.405], 'steel');
    this.cylinder(machine, 0.075, 0.9, [engineX + 0.4, 2.68, -chassisWidth * 0.25], 'darkPaint', 'y');
    this.box(machine, [0.54, 0.69, 0.22], [engineX + 0.1, 1.85, -chassisWidth * 0.46], 'silver', 'Operator control cabinet');
    this.box(machine, [0.3, 0.17, 0.03], [engineX + 0.1, 2, -chassisWidth * 0.51], 'darkPaint');
    const angle = THREE.MathUtils.degToRad(this.config.angle);
    const dischargeLength = clamp((requestedLength - chassisLength * 0.72 - 1.22) / Math.cos(angle), 3.2, 18);
    const discharge = new THREE.Group();
    discharge.position.set(chassisLength * 0.22 + dischargeLength * 0.5 * Math.cos(angle), 0.93 + dischargeLength * 0.5 * Math.sin(angle), 0);
    discharge.rotation.z = angle;
    machine.add(discharge);
    this.beltAssembly(discharge, dischargeLength, width, { magnet: options.magnet, dust: options.dust, catwalk: false, rocks: true });
    for (const z of [-chassisWidth * 0.4, chassisWidth * 0.4]) this.beam(machine, [chassisLength * 0.35, 1.4, z], [discharge.position.x + 0.1, discharge.position.y - 0.5, width * Math.sign(z) * 0.5], 0.08, 'steel');
    if (options.catwalk) {
      this.catwalk(machine, chassisLength * 0.83, chassisWidth * 0.5 + 0.4, 1.43);
      const x = -chassisLength * 0.4, z = chassisWidth * 0.5 + 0.4;
      for (const dz of [-0.23, 0.23]) this.beam(machine, [x - 0.6, 0.15, z + dz], [x, 1.5, z + dz], 0.055, 'steel');
      for (let i = 0; i < 5; i++) this.box(machine, [0.2, 0.05, 0.48], [x - 0.57 + i * 0.12, 0.23 + i * 0.27, z], 'steel');
    }
    if (options.dust) {
      this.box(machine, [1, 0.83, 0.74], [-chassisLength * 0.12, 1.8, -chassisWidth * 0.62], 'blue', 'Dust suppression water system');
      this.beam(machine, [feedX, 3.2, -chassisWidth * 0.4], [bodyX + 0.5, 3.7, -chassisWidth * 0.4], 0.055, 'blue');
      for (const x of [feedX, bodyX]) this.beam(machine, [x, 3.5, -chassisWidth * 0.4], [x, 3.5, chassisWidth * 0.3], 0.04, 'blue');
    }
    if (options.powerTravel) {
      for (const z of [-chassisWidth * 0.62, chassisWidth * 0.62]) {
        this.cylinder(machine, 0.26, 0.28, [chassisLength * 0.25, 0.52, z], 'blue');
        this.box(machine, [0.65, 0.46, 0.45], [chassisLength * 0.27, 1.51, z], 'blue', 'Remote powered travel module');
      }
    }
  }

  roadChassis(parent, length, width, deckY = 1.3) {
    for (const x of [length * 0.2, length * 0.2 + 1.18, length * 0.2 + 2.36]) {
      this.cylinder(parent, 0.11, width + 0.9, [x, 0.58, 0], 'steel');
      for (const sign of [-1, 1]) {
        for (const offset of [0, 0.3]) this.wheel(parent, x, sign * (width / 2 + offset), 0.58, 0.26);
        this.box(parent, [0.88, 0.07, 0.73], [x, 1.19, sign * (width / 2 + 0.13)], 'darkPaint', 'Road wheel mudguard');
      }
    }
    for (const x of [-length * 0.43, length * 0.03]) {
      for (const z of [-width * 0.45, width * 0.45]) {
        this.beam(parent, [x, 0.12, z], [x, deckY, z], 0.12, 'darkPaint', 'Plant cribbing support');
        this.box(parent, [0.62, 0.1, 0.58], [x, 0.05, z], 'steel');
      }
    }
    this.box(parent, [1.2, 0.23, width * 0.72], [-length / 2 - 0.35, deckY + 0.08, 0], 'paint', 'Trailer kingpin neck');
    this.cylinder(parent, 0.08, 0.28, [-length / 2 - 0.6, deckY - 0.15, 0], 'steel', 'y');
  }

  buildClosedCircuit() {
    const { options } = this.config;
    const overall = this.config.length * FT;
    const chassisLength = overall - 1.2;
    const chassisWidth = 2.8;
    const plant = new THREE.Group();
    this.model.add(plant);
    this.box(plant, [chassisLength, 0.38, chassisWidth], [0, 1.35, 0], 'paint', 'MC200HPS closed circuit plant chassis');
    this.roadChassis(plant, chassisLength, chassisWidth, 1.35);
    for (const z of [-chassisWidth * 0.4, chassisWidth * 0.4]) this.box(plant, [chassisLength, 0.25, 0.16], [0, 1.06, z], 'darkPaint');
    const coneX = -overall * 0.28;
    this.cylinder(plant, 1.16, 0.26, [coneX, 1.75, 0], 'darkPaint', 'y');
    this.cylinder(plant, 1.12, 1.15, [coneX, 2.4, 0], 'paint', 'y', 0.77);
    this.cylinder(plant, 0.97, 0.14, [coneX, 3.0, 0], 'darkPaint', 'y');
    this.cylinder(plant, 0.61, 0.65, [coneX, 3.37, 0], 'paint', 'y', options.hopper ? 1.26 : 0.98);
    this.cylinder(plant, options.hopper ? 1.12 : 0.86, 0.025, [coneX, 3.705, 0], 'inside', 'y');
    this.mesh(new THREE.ConeGeometry(0.53, 0.54, 24), 'steel', plant, [coneX, 3.64, 0], 'HP200 cone mantle');
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      this.cylinder(plant, 0.065, 0.28, [coneX + Math.sin(a) * 1.02, 2.12, Math.cos(a) * 1.02], 'silver', 'y');
    }
    this.cylinder(plant, 0.32, 1.25, [coneX + 0.65, 1.96, 1.12], 'blue', 'x');
    // The selected plant includes the documented 6 × 16 ft, three-deck screen.
    const screenX = overall * 0.12, screenLength = 16 * FT, screenWidth = 6 * FT;
    const screenY = 3.88;
    for (const z of [-screenWidth / 2, screenWidth / 2]) {
      this.box(plant, [screenLength, 1.03, 0.1], [screenX, screenY, z], 'paint', 'Three deck screen side plate');
      for (let i = 0; i < 12; i++) {
        for (const y of [screenY - 0.36, screenY + 0.37]) this.cylinder(plant, 0.035, 0.035, [screenX - screenLength / 2 + 0.18 + i * (screenLength - 0.36) / 11, y, z * 1.09], 'silver');
      }
    }
    for (let deck = 0; deck < 3; deck++) {
      const y = screenY - 0.34 + deck * 0.34;
      this.box(plant, [screenLength - 0.12, 0.045, screenWidth - 0.08], [screenX, y, 0], 'darkPaint', `Screen deck ${deck + 1}`);
      for (let i = 0; i < 25; i++) this.box(plant, [0.025, 0.028, screenWidth - 0.09], [screenX - screenLength / 2 + 0.12 + i * (screenLength - 0.24) / 24, y + 0.03, 0], 'steel');
    }
    for (const x of [screenX - screenLength * 0.38, screenX + screenLength * 0.38]) {
      for (const z of [-screenWidth * 0.4, screenWidth * 0.4]) {
        this.beam(plant, [x, 1.5, z], [x, screenY - 0.55, z], 0.12, 'paint', 'Screen tower');
        for (let i = 0; i < 6; i++) this.cylinder(plant, 0.105, 0.038, [x, screenY - 0.72 + i * 0.052, z], 'darkPaint', 'y');
      }
    }
    for (let i = 0; i < 3; i++) this.cylinder(plant, 0.28, screenWidth + 0.3, [screenX - 0.6 + i * 0.6, screenY - 0.05, 0], 'darkPaint');
    this.hopper(plant, screenX + screenLength * 0.28, 2.71, screenWidth * 0.84, 1.6, 0.62);
    // Four separate conveyors represent the under-crusher, screen feed,
    // over-screen and under-screen fines circuit in the published brochure.
    const placeBelt = (name, length, width, center, pitch = 0, yaw = 0, attachments = {}) => {
      const assembly = new THREE.Group();
      assembly.name = name;
      assembly.position.copy(vector(center));
      assembly.rotation.set(0, yaw, pitch);
      plant.add(assembly);
      this.beltAssembly(assembly, length, width, attachments);
      return assembly;
    };
    placeBelt('34 ft under crusher conveyor', 34 * FT, 30 * IN, [-1.5, 1.64, 0], 0, 0, { magnet: options.magnet });
    const screenFeedAngle = THREE.MathUtils.degToRad(16);
    placeBelt('44 ft screen feed conveyor', 44 * FT, 36 * IN, [-0.45, 3.04, -2.13], screenFeedAngle, 0, { dust: options.dust });
    placeBelt('14 ft over screen conveyor', 14 * FT, 36 * IN, [screenX, 5.09, -0.08]);
    placeBelt('16 ft 11 in under screen fines conveyor', (16 + 11 / 12) * FT, 60 * IN, [screenX + 1.25, 2.06, 1.4], THREE.MathUtils.degToRad(6), -Math.PI / 2);
    // Screen access is part of this model, independent of optional conveyor catwalks.
    const walkway = new THREE.Group(); walkway.position.x = screenX; plant.add(walkway);
    this.catwalk(walkway, screenLength + 0.4, screenWidth / 2 + 0.35, 3.2);
    this.catwalk(walkway, screenLength + 0.4, -screenWidth / 2 - 0.35, 3.2);
    this.box(walkway, [0.6, 0.06, screenWidth + 1.2], [screenLength / 2 + 0.3, 3.2, 0], 'steel', 'Screen end access platform');
    const stairX = screenX + screenLength / 2 + 0.35, stairZ = screenWidth / 2 + 0.36;
    for (let i = 0; i < 12; i++) this.box(plant, [0.62, 0.06, 0.23], [stairX, 0.15 + i * 0.265, stairZ + 2.6 - i * 0.225], 'steel');
    for (const offset of [-0.32, 0.32]) {
      this.beam(plant, [stairX + offset, 0.15, stairZ + 2.7], [stairX + offset, 3.2, stairZ], 0.065, 'paint');
      this.beam(plant, [stairX + offset, 1.1, stairZ + 2.7], [stairX + offset, 4.15, stairZ], 0.045, 'paint');
    }
    this.box(plant, [1.8, 1.1, 0.8], [-overall * 0.02, 1.99, 1.09], 'darkPaint', 'Electrical starter and lubrication module');
    for (let i = 0; i < 3; i++) this.box(plant, [0.46, 0.7, 0.06], [-0.5 + i * 0.53, 2.08, 1.52], 'silver');
    if (options.dust) {
      this.box(plant, [0.9, 0.72, 0.72], [coneX - 1.32, 1.87, 0.8], 'blue', 'Dust suppression package');
      this.beam(plant, [coneX, 3.95, -1.1], [coneX, 3.95, 0.7], 0.045, 'blue');
    }
  }

  buildImpactUnit() {
    const { options } = this.config;
    const length = this.config.length * FT;
    const width = 2.65;
    const unit = new THREE.Group();
    this.model.add(unit);
    // NP13 is a bare impact crusher. The dark support frame is illustrative.
    this.box(unit, [length + 0.45, 0.22, width + 0.35], [0, 0.91, 0], 'darkPaint', 'Illustrative NP13 support frame');
    for (const x of [-length * 0.42, length * 0.42]) {
      for (const z of [-width * 0.44, width * 0.44]) {
        this.beam(unit, [x, 0.1, z], [x, 1.1, z], 0.15, 'darkPaint');
        this.box(unit, [0.55, 0.1, 0.52], [x, 0.05, z], 'steel');
      }
    }
    const outline = new THREE.Shape();
    outline.moveTo(-length / 2, 1.12);
    outline.lineTo(-length / 2, 2.73);
    outline.lineTo(-length * 0.23, 3.51);
    outline.lineTo(length * 0.15, 3.51);
    outline.lineTo(length / 2, 2.76);
    outline.lineTo(length / 2, 1.12);
    outline.closePath();
    const geometry = new THREE.ExtrudeGeometry(outline, { depth: width, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 1, steps: 1 });
    this.mesh(geometry, 'paint', unit, [0, 0, -width / 2], 'NP13 impact crusher housing');
    this.box(unit, [length * 0.55, 0.08, width * 0.66], [0.16, 1.08, 0], 'inside', 'Under crusher discharge opening');
    const openingX = -length * 0.3;
    this.box(unit, [22 * IN, 0.045, 52 * IN], [openingX, 3.41, 0], 'inside', '52 × 22 inch feed opening');
    if (options.hopper) this.hopper(unit, openingX, 3.4, 1.95, 1.7, 0.72);
    else {
      for (const z of [-0.72, 0.72]) this.box(unit, [0.66, 0.27, 0.07], [openingX, 3.48, z], 'paint');
      this.box(unit, [0.07, 0.27, 1.5], [openingX - 0.34, 3.48, 0], 'paint');
    }
    for (const z of [-width / 2 - 0.035, width / 2 + 0.035]) {
      for (const x of [-length * 0.28, length * 0.27]) {
        this.box(unit, [1.25, 1.19, 0.055], [x, 2.05, z], 'darkPaint', 'Impact chamber inspection door');
        this.box(unit, [1.1, 1.03, 0.08], [x, 2.05, z * 1.015], 'paint');
        this.beam(unit, [x - 0.16, 2.07, z * 1.045], [x + 0.16, 2.07, z * 1.045], 0.055, 'silver');
        for (const dx of [-0.52, 0.52]) {
          for (const y of [1.62, 2.47]) this.cylinder(unit, 0.045, 0.04, [x + dx, y, z * 1.06], 'steel');
        }
      }
      this.cylinder(unit, 0.51, 0.22, [0.04, 1.82, z * 1.07], 'darkPaint');
      this.cylinder(unit, 0.18, 0.3, [0.04, 1.82, z * 1.08], 'silver');
      this.beam(unit, [length * 0.4, 2.1, z], [length * 0.23, 3.36, z], 0.09, 'darkPaint', 'Hydraulic service opening cylinder');
      this.beam(unit, [length * 0.31, 2.78, z], [length * 0.23, 3.36, z], 0.052, 'silver');
    }
    this.box(unit, [1.43, 0.43, 0.5], [0.8, 1.44, width / 2 + 0.43], 'darkPaint', 'Belt drive guard');
    this.cylinder(unit, 0.34, 1.12, [length * 0.31, 1.43, width / 2 + 0.69], 'blue', 'x');
    for (let i = 0; i < 10; i++) this.cylinder(unit, 0.355, 0.025, [length * 0.31 - 0.43 + i * 0.095, 1.43, width / 2 + 0.69], 'darkPaint', 'x');
    if (options.dust) {
      this.beam(unit, [openingX - 0.45, 3.8, -0.9], [openingX + 0.45, 3.8, -0.9], 0.045, 'blue', 'Feed spray manifold');
      for (const x of [openingX - 0.4, openingX, openingX + 0.4]) this.beam(unit, [x, 3.8, -0.9], [x, 3.8, -0.35], 0.03, 'blue');
      this.box(unit, [0.62, 0.6, 0.48], [-length * 0.25, 0.43, -width * 0.64], 'blue', 'Illustrative dust pump');
    }
    if (options.magnet) {
      for (const z of [-1.05, 1.05]) {
        this.beam(unit, [openingX, 0.92, z], [openingX, 4.62, z], 0.09, 'darkPaint', 'Illustrative magnet support');
        this.beam(unit, [openingX + 0.8, 1.12, z], [openingX, 3.1, z], 0.065, 'darkPaint');
      }
      this.box(unit, [0.12, 0.1, 2.3], [openingX, 4.62, 0], 'darkPaint');
      this.box(unit, [1.0, 0.29, 1.8], [openingX, 4.28, 0], 'orange', 'Conceptual feed magnet');
      this.box(unit, [1.04, 0.05, 1.87], [openingX, 4.1, 0], 'rubber');
    }
    for (const x of [-length * 0.15, length * 0.13]) {
      const eye = this.mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 16), 'darkPaint', unit, [x, 3.58, 0]);
      eye.rotation.y = Math.PI / 2;
    }
  }

  label(text, position, scale = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 112;
    const ctx = canvas.getContext('2d');
    const palette = THEMES[this.theme || 'light'];
    ctx.fillStyle = palette.labelBackground;
    ctx.beginPath(); ctx.roundRect(4, 8, 504, 96, 22); ctx.fill();
    ctx.strokeStyle = palette.labelBorder; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = palette.labelText; ctx.font = '600 37px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 58);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true, toneMapped: false }));
    sprite.position.copy(vector(position));
    sprite.scale.set(scale * 3.8, scale * 0.83, 1);
    sprite.renderOrder = 10;
    this.dimensions.add(sprite);
  }

  makeDimensions() {
    const { min, max } = this.bounds;
    const size = this.bounds.getSize(new THREE.Vector3());
    const pad = Math.max(size.x * 0.04, 0.85);
    const material = new THREE.LineBasicMaterial({ color: THEMES[this.theme || 'light'].dimensionLine, transparent: true, opacity: 0.8, depthTest: false, toneMapped: false });
    const line = (points) => {
      const geometry = new THREE.BufferGeometry().setFromPoints(points.map(vector));
      const mesh = new THREE.Line(geometry, material);
      mesh.renderOrder = 8;
      this.dimensions.add(mesh);
    };
    const tick = Math.max(0.14, size.x * 0.008);
    const z = max.z + pad;
    line([[min.x, 0.05, max.z], [min.x, 0.05, z + tick]]);
    line([[max.x, 0.05, max.z], [max.x, 0.05, z + tick]]);
    line([[min.x, 0.05, z], [max.x, 0.05, z]]);
    for (const x of [min.x, max.x]) line([[x - tick, 0.05, z - tick], [x + tick, 0.05, z + tick]]);
    const labelScale = clamp(size.x / 22, 0.7, 1.5);
    this.label(`${(size.x / FT).toFixed(1)} ft overall`, [(min.x + max.x) / 2, 0.25, z + pad * 0.28], labelScale);
    const x = max.x + pad;
    line([[max.x, min.y, 0], [x + tick, min.y, 0]]);
    line([[max.x, max.y, 0], [x + tick, max.y, 0]]);
    line([[x, min.y, 0], [x, max.y, 0]]);
    for (const y of [min.y, max.y]) line([[x - tick, y - tick, 0], [x + tick, y + tick, 0]]);
    this.label(`${(size.y / FT).toFixed(1)} ft high`, [x + pad * 0.4, (min.y + max.y) / 2, 0], labelScale * 0.85);
    const widthX = min.x - pad * 0.6;
    line([[widthX, 0.05, min.z], [widthX, 0.05, max.z]]);
    for (const z2 of [min.z, max.z]) line([[min.x, 0.05, z2], [widthX - tick, 0.05, z2]]);
    this.label(`${(size.z / FT).toFixed(1)} ft wide`, [widthX - pad * 0.4, 0.2, (min.z + max.z) / 2], labelScale * 0.85);
    this.dimensions.visible = this.dimensionsVisible;
  }

  fitCamera(preserveDirection = false) {
    if (!this.bounds) return;
    const size = this.bounds.getSize(new THREE.Vector3());
    const center = this.bounds.getCenter(new THREE.Vector3());
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const radius = size.length() * 0.5;
    const distance = radius / Math.sin(fov / 2) * Math.max(1, 1 / this.camera.aspect) * 0.95;
    let direction;
    if (preserveDirection && this.controls.target.distanceTo(this.camera.position) > 1) direction = this.camera.position.clone().sub(this.controls.target).normalize();
    else if (this.view === 'side') direction = new THREE.Vector3(0, 0.08, 1).normalize();
    else if (this.view === 'top') direction = new THREE.Vector3(0.001, 1, 0.001).normalize();
    else direction = new THREE.Vector3(-0.5, 0.51, 0.87).normalize();
    this.camera.position.copy(center).addScaledVector(direction, distance);
    this.controls.target.copy(center);
    this.camera.near = Math.max(0.025, distance / 1000);
    this.camera.far = Math.max(300, distance * 10);
    this.camera.updateProjectionMatrix();
    this.controls.minDistance = Math.max(1, radius * 0.15);
    this.controls.maxDistance = distance * 3.5;
    this.controls.update();
  }

  setView(view) {
    this.view = ['perspective', 'side', 'top'].includes(view) ? view : 'perspective';
    this.controls.autoRotate = false;
    this.fitCamera(false);
    return this.view;
  }

  toggleRotate() {
    this.controls.autoRotate = !this.controls.autoRotate;
    return this.controls.autoRotate;
  }

  setDimensions(visible) {
    this.dimensionsVisible = Boolean(visible);
    this.dimensions.visible = this.dimensionsVisible;
    return this.dimensionsVisible;
  }

  setTheme(theme = 'light') {
    this.theme = theme === 'dark' ? 'dark' : 'light';
    const palette = THEMES[this.theme];
    this.scene.background.set(palette.sky);
    this.scene.fog.color.set(palette.sky);
    this.ground.material.color.set(palette.ground);
    this.hemisphere.color.set(palette.hemisphereSky);
    this.hemisphere.groundColor.set(palette.hemisphereGround);
    this.hemisphere.intensity = palette.hemisphereIntensity;
    this.sun.color.set(palette.sun);
    this.sun.intensity = palette.sunIntensity;
    this.fill.color.set(palette.fill);
    this.fill.intensity = palette.fillIntensity;
    this.renderer.toneMappingExposure = palette.exposure;
    const major = new THREE.Color(palette.gridMajor), minor = new THREE.Color(palette.gridMinor);
    const positions = this.grid.geometry.attributes.position, colors = this.grid.geometry.attributes.color;
    for (let i = 0; i < positions.count; i++) {
      const color = positions.getX(i) === 0 || positions.getZ(i) === 0 ? major : minor;
      colors.setXYZ(i, color.r, color.g, color.b);
    }
    colors.needsUpdate = true;
    this.grid.material.opacity = palette.gridOpacity;
    if (this.bounds) {
      this.clearGroup(this.dimensions);
      this.makeDimensions();
    }
    return this.theme;
  }

  setOperating(operating) {
    this.operating = Boolean(operating);
    for (const rock of this.materialFlow) rock.mesh.visible = this.operating;
    return this.operating;
  }

  reset() {
    this.controls.autoRotate = false;
    this.view = 'perspective';
    this.fitCamera(false);
  }

  screenshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  downloadModel() {
    // Export the actual generated geometry, including every selected attachment.
    // OBJ is widely readable, while avoiding a fabrication/CAD accuracy claim.
    this.model.updateMatrixWorld(true);
    const family = ['stacker', 'conveyor', 'crusher'].includes(this.config?.family) ? this.config.family : 'equipment';
    const filename = `aggregate-equipment-studio-${family}`;
    const lines = ['# Aggregate Equipment Studio configured demonstration model', '# Units: meters. Illustrative geometry; not manufacturing drawings.', `mtllib ${filename}.mtl`];
    const materialLines = ['# Materials for Aggregate Equipment Studio demonstration model'];
    const materialNames = new Map();
    let offset = 1, objectIndex = 0;
    this.model.traverse((mesh) => {
      if (!mesh.isMesh || !mesh.visible || !mesh.geometry?.attributes.position) return;
      const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (!materialNames.has(material)) {
        const name = `material_${materialNames.size + 1}`;
        materialNames.set(material, name);
        const color = material.color || new THREE.Color('#ffffff');
        materialLines.push(`newmtl ${name}`, `Kd ${color.r.toFixed(5)} ${color.g.toFixed(5)} ${color.b.toFixed(5)}`, 'Ka 0.12 0.12 0.12', 'Ks 0.12 0.12 0.12', 'Ns 24', '');
      }
      lines.push(`o ${(mesh.name || 'component_' + ++objectIndex).replace(/\s+/g, '_')}`, `usemtl ${materialNames.get(material)}`);
      const geometry = mesh.geometry;
      const positions = geometry.attributes.position;
      const point = new THREE.Vector3();
      for (let index = 0; index < positions.count; index++) {
        point.fromBufferAttribute(positions, index).applyMatrix4(mesh.matrixWorld);
        lines.push(`v ${point.x.toFixed(5)} ${point.y.toFixed(5)} ${point.z.toFixed(5)}`);
      }
      const indices = geometry.index;
      const count = indices ? indices.count : positions.count;
      for (let index = 0; index < count; index += 3) {
        lines.push(`f ${offset + (indices ? indices.getX(index) : index)} ${offset + (indices ? indices.getX(index + 1) : index + 1)} ${offset + (indices ? indices.getX(index + 2) : index + 2)}`);
      }
      offset += positions.count;
    });
    this.downloadText(lines.join('\n'), `${filename}.obj`, 'text/plain');
    this.downloadText(materialLines.join('\n'), `${filename}.mtl`, 'text/plain');
    return { filename: `${filename}.obj`, units: 'meters' };
  }

  downloadText(text, filename, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = filename;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  animate(time) {
    if (this.disposed) return;
    const delta = Math.min((time - this.lastTime) / 1000, 0.05);
    this.lastTime = time;
    if (this.operating) {
      for (const roller of this.rollers) roller.rotation.y += delta * 3.7;
      for (const item of [...this.belts, ...this.materialFlow]) {
        item.mesh.position.x += delta * 0.6;
        if (item.mesh.position.x > item.max) item.mesh.position.x = item.min;
      }
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.frame = requestAnimationFrame((next) => this.animate(next));
  }

  clearGroup(group) {
    const geometries = new Set(), materials = new Set(), textures = new Set();
    group.traverse((object) => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) {
        const list = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of list) {
          materials.add(material);
          if (material.map) textures.add(material.map);
        }
      }
    });
    group.clear();
    for (const texture of textures) texture.dispose();
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.clearGroup(this.model);
    this.clearGroup(this.dimensions);
    if (this.materials) for (const material of Object.values(this.materials)) material.dispose();
    this.ground.geometry.dispose(); this.ground.material.dispose();
    this.grid.geometry.dispose(); this.grid.material.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
