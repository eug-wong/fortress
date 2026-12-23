// Renderer, studio light and post effects, shared by the home page and the Materials page.
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, SMAAEffect, ToneMappingEffect, ToneMappingMode, BloomEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

export function makeStage(canvas, small) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const DAY = new THREE.Color('#d9e4ec'), NIGHT = new THREE.Color('#0d2350'), GOLD = new THREE.Color('#ecd9c8');
  scene.background = DAY.clone();
  const camera = new THREE.PerspectiveCamera(20, 1, 8, 520);

  /* Light: a soft-box studio for reflections, one low sun, and lamps for dusk */
  const pm = new THREE.PMREMGenerator(renderer), studio = new THREE.Scene();
  const card = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  studio.background = new THREE.Color('#9db4c6').multiplyScalar(0.75);
  card('#ffffff', 5, 0, 9, 0, 12, 12); card('#fff3df', 6, 9, 5, 6, 5, 7); card('#cfe2ff', 2.4, -9, 3, 3, 6, 8); card('#58606a', 0.5, 0, -7, 0, 20, 20);
  scene.environment = pm.fromScene(studio, 0.03).texture;

  const sun = new THREE.DirectionalLight('#fff0d8', 3.1);
  sun.position.set(-13, 24, 19); sun.target.position.set(1, 3, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 29, bottom: -18, near: 1, far: 86 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ color: '#17325c', opacity: 0.2 }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = -2.6; shade.receiveShadow = true; scene.add(shade);

  /* Post */
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, camera));
  const ao = new N8AOPostPass(scene, camera, 100, 100);
  Object.assign(ao.configuration, { aoRadius: 1.5, distanceFalloff: 1, intensity: 2.6, halfRes: true, depthAwareUpsampling: true, gammaCorrection: false });
  ao.configuration.color = new THREE.Color('#0c1b33');
  ao.setQualityMode(small ? 'Performance' : 'Medium');
  composer.addPass(ao);
  const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.9, luminanceSmoothing: 0.25, intensity: 0, radius: 0.7 });
  composer.addPass(new EffectPass(camera, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new SMAAEffect()));
  return { renderer, scene, camera, sun, shade, composer, bloom, DAY, NIGHT, GOLD };
}
