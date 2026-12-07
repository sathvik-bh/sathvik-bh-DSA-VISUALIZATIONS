/**
 * Optional True WebGL 3D Orbit Scene (Three.js + OrbitControls)
 * Lets users orbit 360 degrees around 3D spherical tree nodes, cylindrical edges,
 * and floating high-DPI value sprites while sharing the exact same layout & state!
 */

import * as THREE from '../assets/vendor/three.module.min.js';
import { OrbitControls } from '../assets/vendor/OrbitControls.js';
import { computeTreeLayout } from './layout-engine.js';

const COLOR_HEX = {
  normal: 0x3b82f6,
  active: 0xeab308,
  found: 0x10b981,
  visited: 0xa855f7,
  delete: 0xef4444,
  orange: 0xf97316,
  rb_red: 0xdc2626,
  rb_black: 0x1e293b,
};

export class TreeWebGL3DVisualizer {
  constructor(container) {
    this.container = container;
    this.initialized = false;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.rootGroup = null;
    this.rafId = null;
    this.active = false;
  }

  _ensureInit() {
    if (this.initialized) return;
    const width = this.container.clientWidth || 720;
    const height = this.container.clientHeight || 480;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    this.camera.position.set(0, 2, 18);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.domElement.className = 'webgl-canvas';
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;

    const amb = new THREE.AmbientLight(0xffffff, 0.72);
    const dir1 = new THREE.DirectionalLight(0xffffff, 1.05);
    dir1.position.set(10, 18, 16);
    const dir2 = new THREE.DirectionalLight(0x93c5fd, 0.45);
    dir2.position.set(-12, -8, -10);
    this.scene.add(amb, dir1, dir2);

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(this.container);
    this.initialized = true;
  }

  resize() {
    if (!this.initialized) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  setActive(flag) {
    this.active = flag;
    if (flag) {
      this._ensureInit();
      this.renderer.domElement.style.display = 'block';
      this.resize();
      this._animate();
    } else if (this.initialized) {
      this.renderer.domElement.style.display = 'none';
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _animate() {
    if (!this.active || !this.initialized) return;
    this.rafId = requestAnimationFrame(() => this._animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  _makeLabelSprite(text, textColor = '#ffffff') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 58px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = textColor;
    ctx.fillText(String(text), 128, 64);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(1.6, 0.8, 1);
    sp.position.z = 0.72;
    return sp;
  }

  render({ tree, treeType, highlights = {} }) {
    if (!this.active) return;
    this._ensureInit();

    while (this.rootGroup.children.length) {
      const ch = this.rootGroup.children.pop();
      this.rootGroup.remove(ch);
    }

    if (!tree) return;

    const layout = computeTreeLayout(tree, { xSpacing: 78, ySpacing: 95 });
    const cx = (layout.bounds.minX + layout.bounds.maxX) / 2;
    const cy = (layout.bounds.minY + layout.bounds.maxY) / 2;
    const scale = 0.032;

    const sphereGeo = new THREE.SphereGeometry(0.68, 32, 24);
    const posMap = new Map();

    layout.nodes.forEach((entry) => {
      const x = (entry.x - cx) * scale;
      const y = -(entry.y - cy) * scale;
      const z = (entry.depth % 2 === 0 ? 0.15 : -0.15);
      const vec = new THREE.Vector3(x, y, z);
      posMap.set(entry.id, vec);

      const n = entry.node;
      const opState = highlights[n.id] || 'normal';
      const key = treeType === 'rbt' ? (n.color === 'BLACK' ? 'rb_black' : 'rb_red') : opState;
      const mat = new THREE.MeshStandardMaterial({
        color: COLOR_HEX[key] ?? COLOR_HEX.normal,
        roughness: 0.25,
        metalness: 0.18,
        emissive: opState !== 'normal' ? (COLOR_HEX[opState] ?? 0x000000) : 0x000000,
        emissiveIntensity: opState !== 'normal' ? 0.35 : 0,
      });

      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.position.copy(vec);
      mesh.add(this._makeLabelSprite(n.data, opState === 'active' || opState === 'found' ? '#0f172a' : '#ffffff'));
      this.rootGroup.add(mesh);
    });

    layout.edges.forEach((e) => {
      const a = posMap.get(e.from.id);
      const b = posMap.get(e.to.id);
      if (!a || !b) return;
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const cylGeo = new THREE.CylinderGeometry(0.06, 0.06, len, 12);
      const cylMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 });
      const cyl = new THREE.Mesh(cylGeo, cylMat);
      cyl.position.copy(a).addScaledVector(dir, 0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      this.rootGroup.add(cyl);
    });
  }

  fitToScreen() {
    if (!this.initialized) return;
    this.camera.position.set(0, 1.5, 18);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }
}
