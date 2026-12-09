/** Scène 3D de l'accueil : boîte à rythmes néon sur un vinyle, soleil couchant, grille rétro, palmiers. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const PINK = 0xff2e88, TURQ = 0x3ff0e3, ORANGE = 0xffa24a, VIOLET = 0xa66bff, NIGHT = 0x07040f;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const range = (p, a, b) => clamp01((p - a) / (b - a));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

const chrome = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12 });
const neon = (color, intensity = 0.6) => new THREE.MeshStandardMaterial({ color: 0x15102a, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
const dark = (color = 0x1a1030) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2 });

function sun() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uGlow: { value: 0.6 } },
    transparent: true,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uGlow;
      void main(){
        vec2 p = vUv * 2.0 - 1.0; float d = length(p) / .7;
        float y = (p.y / .7) * .5 + .5;
        vec3 col = mix(vec3(1.0, .18, .53), vec3(1.0, .48, .18), smoothstep(.05, .55, y));
        col = mix(col, vec3(1.0, .86, .36), smoothstep(.55, 1.0, y));
        float bands = step(fract(y * 11.0 - uTime * .25), clamp((.52 - y) * 1.6, 0.0, .9));
        float disc = 1.0 - smoothstep(.985, 1.0, d);
        float halo = (1.0 - smoothstep(1.0, 1.38, d)) * .28 * uGlow * step(1.0, d);
        float a = disc * (1.0 - bands);
        gl_FragColor = vec4(col, a + halo);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), mat);
  m.position.set(0, 1.5, -30);
  return m;
}

function grid() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOffset: { value: 0 }, uColor: { value: new THREE.Color(PINK) } },
    transparent: true,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uOffset; uniform vec3 uColor;
      float line(float x, float w){ float f = abs(fract(x) - .5); return 1.0 - smoothstep(w, w + .02, .5 - f); }
      void main(){
        vec2 g = vec2(vUv.x * 40.0, vUv.y * 40.0 + uOffset);
        float l = max(line(g.x, .015), line(g.y, .015));
        float fade = smoothstep(0.0, .45, vUv.y) * (1.0 - smoothstep(.75, 1.0, vUv.y));
        gl_FragColor = vec4(uColor, l * fade * .6);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, -1.2, -24);
  return m;
}

function palm(flip) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: NIGHT });
  const trunk = new THREE.Shape();
  trunk.moveTo(0, 0); trunk.quadraticCurveTo(0.6, 3, 1.5, 6.2); trunk.lineTo(1.75, 6.15); trunk.quadraticCurveTo(0.9, 3, 0.45, 0); trunk.lineTo(0, 0);
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(trunk), mat));
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0); leaf.quadraticCurveTo(1.4, 0.9, 3, -0.4); leaf.quadraticCurveTo(1.4, 0.35, 0, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(leaf), mat);
    m.position.set(1.62, 6.18, 0);
    m.rotation.z = -0.6 + (i / 6) * Math.PI * 1.15;
    g.add(m);
  }
  if (flip) g.scale.x = -1;
  return g;
}

function vinyl() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#0b0812'; x.fillRect(0, 0, 512, 512);
  for (let r = 250; r > 90; r -= 3) { x.strokeStyle = r % 2 ? '#17122a' : '#0e0a1a'; x.lineWidth = 2; x.beginPath(); x.arc(256, 256, r, 0, Math.PI * 2); x.stroke(); }
  const grad = x.createLinearGradient(0, 166, 0, 346); grad.addColorStop(0, '#ffd34e'); grad.addColorStop(0.5, '#ff7a2f'); grad.addColorStop(1, '#ff2e88');
  x.fillStyle = grad; x.beginPath(); x.arc(256, 256, 88, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#0b0812'; x.font = 'bold 40px sans-serif'; x.textAlign = 'center'; x.fillText('P4', 256, 250); x.font = '18px sans-serif'; x.fillText('IN DE BEAT', 256, 280);
  x.beginPath(); x.arc(256, 256, 6, 0, Math.PI * 2); x.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const top = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3, envMapIntensity: 0.25 });
  const side = new THREE.MeshStandardMaterial({ color: 0x0b0812 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.06, 96), [side, top, side]);
  m.position.y = -0.32;
  return m;
}

function drumMachine() {
  const machine = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.34, 2.3, 4, 0.1), dark());
  machine.add(base);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.05, 0.04), chrome());
  trim.position.set(0, 0.02, 1.16); machine.add(trim);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.9), neon(PINK, 1.2));
  inner.rotation.x = -Math.PI / 2; inner.position.y = 0.175; machine.add(inner);

  // Couvercle articulé à l'arrière : c'est lui qui porte les 16 pads.
  const hinge = new THREE.Group(); hinge.position.set(0, 0.17, -1.15); machine.add(hinge);
  const lid = new THREE.Group(); lid.position.set(0, 0, 1.15); hinge.add(lid);
  const lidBody = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.22, 2.3, 4, 0.08), dark(0x221642));
  lidBody.position.y = 0.11; lid.add(lidBody);
  const pads = [];
  const colors = [PINK, PINK, ORANGE, TURQ];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const mat = neon(colors[r], 0.15);
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.08, 0.38, 2, 0.04), mat);
    pad.position.set(-1.25 + c * 0.5, 0.25, -0.78 + r * 0.46);
    lid.add(pad); pads.push(pad);
  }
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.42), neon(TURQ, 0.9));
  screen.rotation.x = -Math.PI / 2; screen.position.set(0.98, 0.225, -0.7); lid.add(screen);
  for (let i = 0; i < 4; i++) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 24), chrome());
    knob.position.set(0.68 + (i % 2) * 0.6, 0.28, -0.05 + Math.floor(i / 2) * 0.48); lid.add(knob);
  }
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.04, 0.04), chrome());
  lidTrim.position.set(0, 0.12, 1.16); lid.add(lidTrim);
  return { machine, hinge, pads };
}

function piano() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.16, 0.6, 2, 0.04), dark()));
  const white = new THREE.MeshStandardMaterial({ color: 0xf4efff, emissive: 0x3ff0e3, emissiveIntensity: 0.08 });
  for (let i = 0; i < 10; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.42), white); k.position.set(-0.7 + i * 0.156, 0.1, 0.06); g.add(k); }
  [0, 1, 3, 4, 5, 7, 8].forEach((i) => { const k = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.25), dark(0x0d0820)); k.position.set(-0.62 + i * 0.156, 0.15, -0.03); g.add(k); });
  return g;
}

function stringInstrument(color, s, neckLen) {
  const g = new THREE.Group();
  const wood = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 1 });
  const low = new THREE.Mesh(new THREE.CylinderGeometry(0.46 * s, 0.46 * s, 0.14, 40), wood); low.rotation.x = Math.PI / 2; g.add(low);
  const up = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * s, 0.36 * s, 0.14, 40), wood); up.rotation.x = Math.PI / 2; up.position.y = 0.55 * s; g.add(up);
  const hole = new THREE.Mesh(new THREE.TorusGeometry(0.12 * s, 0.025, 8, 32), neon(ORANGE, 0.8)); hole.position.set(0, 0.2 * s, 0.08); g.add(hole);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.11, neckLen, 0.06), dark(0x2a1408)); neck.position.set(0, 0.55 * s + neckLen / 2, 0.04); g.add(neck);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.06), dark(0x2a1408)); head.position.set(0, 0.55 * s + neckLen + 0.12, 0.04); g.add(head);
  const strings = new THREE.Mesh(new THREE.BoxGeometry(0.06, neckLen + 0.5 * s, 0.01), chrome()); strings.position.set(0, 0.35 * s + neckLen / 2, 0.08); g.add(strings);
  return g;
}

function mic() {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 16), chrome()); head.position.y = 0.55; g.add(head);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.265, 12, 8), new THREE.MeshBasicMaterial({ color: TURQ, wireframe: true, transparent: true, opacity: 0.35 })); mesh.position.y = 0.55; g.add(mesh);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 32), neon(PINK, 1)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.75, 24), dark()); handle.position.y = -0.05; g.add(handle);
  return g;
}

function turntable() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.14, 0.95, 2, 0.05), dark(0x221642)));
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 48), new THREE.MeshPhysicalMaterial({ color: 0x0b0812, clearcoat: 1 })); plat.position.set(-0.15, 0.09, 0); g.add(plat);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.045, 32), neon(ORANGE, 0.9)); label.position.set(-0.15, 0.095, 0); g.add(label);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.62), chrome()); arm.position.set(0.38, 0.14, 0.05); arm.rotation.y = 0.35; g.add(arm);
  g.userData.platter = plat;
  return g;
}

export function createScene(canvas, { reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0d0820, 18, 46);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

  scene.add(new THREE.AmbientLight(0x6b4fa0, 0.6));
  const key = new THREE.DirectionalLight(0xffe6f2, 1.2); key.position.set(2, 6, 5); scene.add(key);
  const pinkL = new THREE.PointLight(PINK, 30, 14); pinkL.position.set(-4, 2, 2); scene.add(pinkL);
  const turqL = new THREE.PointLight(TURQ, 22, 14); turqL.position.set(4, 1.5, 2.5); scene.add(turqL);

  const sunMesh = sun(); scene.add(sunMesh);
  const gridMesh = grid(); scene.add(gridMesh);
  const palms = [palm(false), palm(true)];
  palms[0].position.set(-15, -1.2, -16); palms[1].position.set(15, -1.2, -16);
  palms.forEach((p) => { p.scale.multiplyScalar(1.4); scene.add(p); });

  const rig = new THREE.Group(); scene.add(rig);
  const disc = vinyl(); rig.add(disc);
  const { machine, hinge, pads } = drumMachine(); rig.add(machine);

  const instruments = [
    { obj: piano(), to: [-3.4, 0.9, 0.6], rot: [0.5, 0.4, 0] },
    { obj: stringInstrument(0xff7a2f, 1, 1.0), to: [-2.1, 2.3, -0.6], rot: [0, 0.3, -0.35] },
    { obj: stringInstrument(0xb3471c, 0.7, 0.75), to: [0, 2.9, -1.1], rot: [0, 0, 0.2] },
    { obj: mic(), to: [2.1, 2.3, -0.6], rot: [0.1, 0, 0.3] },
    { obj: turntable(), to: [3.4, 0.9, 0.6], rot: [0.6, -0.4, 0] },
  ];
  instruments.forEach((it) => { it.obj.scale.setScalar(0.001); it.obj.visible = false; rig.add(it.obj); });

  let progress = 0;
  let audioStep = -1;
  let raf = 0;
  let running = true;
  const clock = new THREE.Clock();

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 52 : 38;
    camera.updateProjectionMatrix();
  }

  /** Pas du beat (0-15) envoyé par l'audio ; -1 = pas de son, on anime au tempo visuel. */
  function setStep(step) { audioStep = step; }

  const KICK = [0, 7, 10], SNARE = [4, 12];
  function frame() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const p = progress;
    const idle = reducedMotion ? 0 : Math.sin(t * 0.4) * 0.08;

    // Tourne, s'incline, puis se replace de face à la fin.
    const spin = ease(range(p, 0.1, 0.5)) * Math.PI * 2;
    const settle = ease(range(p, 0.78, 0.95));
    rig.rotation.y = -0.5 * (1 - settle) + spin + idle * (1 - settle);
    rig.rotation.x = lerp(0.22, 0.5, Math.sin(range(p, 0.1, 0.5) * Math.PI)) * (1 - settle) + 0.18 * settle;
    rig.position.y = lerp(-1.25, -0.2, ease(range(p, 0, 0.1))) - 0.4 * range(p, 0.45, 0.7);

    // Le vinyle tourne (plus vite quand le beat est lancé).
    disc.rotation.y += dt * (reducedMotion ? 0.2 : 0.6 + range(p, 0.05, 0.4) * 2.2);

    // Pads en rythme : soit l'audio, soit un tempo visuel à 96 BPM.
    const lit = p > 0.08 || audioStep >= 0;
    const step = audioStep >= 0 ? audioStep : Math.floor(t * (96 / 60) * 4) % 16;
    pads.forEach((pad, i) => {
      const hit = lit && (i === step || (KICK.includes(step) && i % 4 === 0 && i < 4) || (SNARE.includes(step) && i >= 4 && i < 8 && i % 2 === 0));
      const target = hit ? 2.4 : lit ? 0.25 : 0.12;
      pad.material.emissiveIntensity += (target - pad.material.emissiveIntensity) * Math.min(1, dt * (hit ? 30 : 6));
    });

    // Ouverture : le couvercle se lève, les instruments sortent.
    hinge.rotation.x = -ease(range(p, 0.48, 0.62)) * 1.75;
    instruments.forEach((it, i) => {
      const k = ease(range(p, 0.55 + i * 0.03, 0.7 + i * 0.03));
      it.obj.visible = k > 0.001;
      it.obj.scale.setScalar(Math.max(0.001, k * 0.95));
      const bob = reducedMotion ? 0 : Math.sin(t * 1.2 + i) * 0.06 * k;
      it.obj.position.set(it.to[0] * k, 0.2 + (it.to[1] - 0.2) * k + bob, it.to[2] * k);
      it.obj.rotation.set(it.rot[0] * k, it.rot[1] * k, it.rot[2] * k + bob);
      if (it.obj.userData.platter) it.obj.userData.platter.rotation.y += dt * 3;
    });

    // Caméra, soleil et grille.
    camera.position.set(0, lerp(2.4, 3.2, range(p, 0.45, 1)), lerp(9.5, 12.5, ease(range(p, 0.45, 0.8))));
    camera.lookAt(0, lerp(0.4, 1.1, range(p, 0.45, 0.8)) - 0.9 * ease(range(p, 0.88, 1)), 0);
    sunMesh.position.y = lerp(-2.5, 3.5, ease(range(p, 0, 0.9)));
    sunMesh.material.uniforms.uTime.value = t;
    sunMesh.material.uniforms.uGlow.value = 0.4 + p;
    gridMesh.material.uniforms.uOffset.value = (reducedMotion ? 0 : t * 0.6) + p * 30;

    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  const onVis = () => { running = !document.hidden; if (running) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', onVis);
  raf = requestAnimationFrame(frame);

  return {
    update(p) { progress = p; },
    setStep,
    dispose() {
      running = false; cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m?.map?.dispose(); m?.dispose(); }); });
      pmrem.dispose(); renderer.dispose();
    },
  };
}
