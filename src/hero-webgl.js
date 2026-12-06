import * as THREE from 'three';

const VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uMouse;
uniform vec2 uRes;
uniform float uDark;
uniform float uActive;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i + vec2(0.0, 0.0)), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = p * 2.02 + vec2(13.7, 7.3);
    a *= 0.48;
  }
  return v;
}

float pigmentGrain(vec2 p) {
  return noise(p) * 0.62 + noise(p * 2.15 + vec2(17.3, 9.1)) * 0.38;
}

void main() {
  vec2 aspect = vec2(uRes.x / max(1.0, uRes.y), 1.0);
  vec2 uv = vUv - 0.5;
  vec2 q = vec2(uv.x * mix(1.0, aspect.x, 0.45), uv.y);

  // Calm Raycast Spotify emerald base radial
  vec2 delta = (vUv - vec2(0.52, 1.0 - 0.3691)) / vec2(0.32, 0.42);
  float rayRadial = 1.0 - smoothstep(0.0, 1.35, length(delta));

  float t = uTime;
  // Smooth organic fBM edge warp + continuous slow drift for living curved circular arcs
  float w1 = fbm(q * 1.35 + vec2(t * 0.14, -t * 0.11));
  float w2 = fbm(q * 1.25 + vec2(4.6 - t * 0.12, 1.9 + t * 0.13));

  // Sweeping curved circular arcs drifting steadily in the background
  vec2 c1 = vec2(-0.32 + sin(t * 0.24) * 0.16, -0.28 + cos(t * 0.19) * 0.13);
  vec2 c2 = vec2(0.36 + cos(t * 0.21) * 0.17, 0.22 - sin(t * 0.23) * 0.14);
  vec2 c3 = vec2(0.06 + sin(t * 0.18 + 1.4) * 0.19, -0.48 + cos(t * 0.16) * 0.11);

  float d1 = length(q - c1) - (0.58 + (w1 - 0.5) * 0.20 + sin(t * 0.27) * 0.065);
  float d2 = length(q - c2) - (0.48 + (w2 - 0.5) * 0.18 + cos(t * 0.24) * 0.060);
  float d3 = length(q - c3) - (0.52 + (w1 - 0.5) * 0.16 + sin(t * 0.21 + 0.9) * 0.050);

  // Co-moving object-space pigment grain anchored to each moving shape (unified grainy color surface)
  float grainScale = min(uRes.x, uRes.y) * 0.58;
  float g1 = pigmentGrain((q - c1 + vec2(w1 * 0.08, -w1 * 0.06)) * grainScale);
  float g2 = pigmentGrain((q - c2 + vec2(-w2 * 0.08, w2 * 0.06)) * grainScale);
  float g3 = pigmentGrain((q - c3 + vec2(w1 * 0.05, w2 * 0.05)) * grainScale);
  float gBase = pigmentGrain((q + vec2(sin(t * 0.12) * 0.08, cos(t * 0.10) * 0.06) + vec2(w1, w2) * 0.04) * grainScale);

  // Stippled color boundaries feathered into fine colored pigment grain
  float d1g = d1 + (g1 - 0.5) * 0.058;
  float d2g = d2 + (g2 - 0.5) * 0.054;
  float d3g = d3 + (g3 - 0.5) * 0.048;

  // Soft, atmospheric spectral prism dispersion baked directly with co-moving grain
  float s1Emerald = exp(-pow((d1g - 0.14) / 0.125, 2.0));
  float s1Amber   = exp(-pow((d1g - 0.04) / 0.090, 2.0));
  float s1Red     = exp(-pow((d1g + 0.03) / 0.082, 2.0));
  float s1Cobalt  = exp(-pow((d1g + 0.12) / 0.105, 2.0));

  vec3 prism1 =
      vec3(0.06, 0.78, 0.34) * s1Emerald * 0.72
    + vec3(0.95, 0.68, 0.12) * s1Amber * 0.78
    + vec3(0.92, 0.22, 0.14) * s1Red * 0.88
    + vec3(0.22, 0.36, 0.94) * s1Cobalt * 0.85;
  prism1 *= (0.72 + g1 * 0.56);

  float s2Red     = exp(-pow((d2g - 0.12) / 0.085, 2.0));
  float s2Emerald = exp(-pow((d2g - 0.03) / 0.095, 2.0));
  float s2Cyan    = exp(-pow((d2g + 0.04) / 0.090, 2.0));
  float s2Cobalt  = exp(-pow((d2g + 0.12) / 0.115, 2.0));

  vec3 prism2 =
      vec3(0.90, 0.24, 0.14) * s2Red * 0.62
    + vec3(0.16, 0.84, 0.40) * s2Emerald * 0.78
    + vec3(0.08, 0.76, 0.92) * s2Cyan * 0.82
    + vec3(0.20, 0.34, 0.94) * s2Cobalt * 0.82;
  prism2 *= (0.72 + g2 * 0.56);

  float s3Emerald = exp(-pow((d3g - 0.04) / 0.115, 2.0));
  float s3Indigo  = exp(-pow((d3g + 0.08) / 0.125, 2.0));
  vec3 prism3 =
      vec3(0.10, 0.76, 0.38) * s3Emerald * 0.65
    + vec3(0.24, 0.34, 0.88) * s3Indigo * 0.72;
  prism3 *= (0.74 + g3 * 0.52);

  // Center readability shield keeps headline & CTAs legible over calm Raycast emerald
  float centerDist = length((vUv - vec2(0.50, 0.48)) * vec2(0.90, 1.30));
  float edgeMask = mix(0.18, 0.92, smoothstep(0.14, 0.60, centerDist));

  // Soft interactive pointer emerald bloom
  float pointerDist = length((vUv - uMouse) * aspect);
  float pointerGlow = exp(-pointerDist * 2.8) * (0.14 + uActive * 0.24);

  float shiftCycle = 0.88 + 0.12 * sin(t * 0.20);

  // Luminous Raycast emerald centerpiece in light mode too so the hero card pops on light canvas
  vec3 outerLight = vec3(9.0 / 255.0, 52.0 / 255.0, 27.0 / 255.0);
  vec3 centerLight = vec3(19.0 / 255.0, 122.0 / 255.0, 59.0 / 255.0);
  vec3 baseLight = mix(outerLight, centerLight, clamp(rayRadial + (w1 - 0.5) * 0.12, 0.0, 1.0));
  baseLight = baseLight * (0.82 + gBase * 0.36) + (gBase - 0.5) * 0.040;
  vec3 colLight = baseLight + (prism1 * (0.26 * shiftCycle) + prism2 * (0.25 * (1.76 - shiftCycle)) + prism3 * 0.16) * edgeMask;
  colLight += vec3(56.0 / 255.0, 224.0 / 255.0, 120.0 / 255.0) * pointerGlow * 0.14;

  vec3 outerDark = vec3(6.0 / 255.0, 39.0 / 255.0, 18.0 / 255.0);
  vec3 centerDark = vec3(13.0 / 255.0, 105.0 / 255.0, 46.0 / 255.0);
  vec3 baseDark = mix(outerDark, centerDark, clamp(rayRadial + (w1 - 0.5) * 0.12, 0.0, 1.0));
  baseDark = baseDark * (0.82 + gBase * 0.36) + (gBase - 0.5) * 0.042;
  vec3 colDark = baseDark + (prism1 * (0.24 * shiftCycle) + prism2 * (0.22 * (1.76 - shiftCycle)) + prism3 * 0.14) * edgeMask;
  colDark += vec3(46.0 / 255.0, 212.0 / 255.0, 105.0 / 255.0) * pointerGlow * 0.12;

  vec3 col = clamp(mix(colLight, colDark, uDark), 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`;

export function mountDropHero(container) {
  if (!container || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return () => {};
  }

  let renderer;
  let scene;
  let camera;
  let geometry;
  let material;
  let canvas;
  let rafId = 0;
  let disposed = false;

  try {
    renderer = new THREE.WebGLRenderer({ alpha: false, antialias: false, powerPreference: 'low-power' });
  } catch {
    return () => {};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  canvas = renderer.domElement;
  canvas.className = 'hero-webgl-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);

  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  geometry = new THREE.PlaneGeometry(2, 2);

  const isDarkTheme = () => {
    const t = document.documentElement.dataset.theme;
    return t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  };

  const targetMouse = new THREE.Vector2(0.5, 0.5);
  const currentMouse = new THREE.Vector2(0.5, 0.5);
  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: currentMouse },
    uRes: { value: new THREE.Vector2(container.clientWidth || 640, container.clientHeight || 300) },
    uDark: { value: isDarkTheme() ? 1 : 0 },
    uActive: { value: 0 }
  };

  material = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms,
    depthWrite: false,
    depthTest: false
  });
  scene.add(new THREE.Mesh(geometry, material));

  function syncSize() {
    if (disposed || !container.isConnected) return;
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
  }

  syncSize();
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(syncSize) : null;
  ro?.observe(container);

  const onPointerMove = e => {
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetMouse.set(
      (e.clientX - rect.left) / rect.width,
      1 - (e.clientY - rect.top) / rect.height
    );
  };
  const onEnter = () => { uniforms.uActive.value = 1; };
  const onLeave = () => { uniforms.uActive.value = 0; };
  container.addEventListener('pointermove', onPointerMove, { passive: true });
  container.addEventListener('pointerenter', onEnter, { passive: true });
  container.addEventListener('pointerleave', onLeave, { passive: true });

  let lastTs = performance.now();
  function frame(now) {
    if (disposed || !container.isConnected) {
      dispose();
      return;
    }
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    if (!document.hidden && !document.querySelector('dialog[open]')) {
      uniforms.uTime.value += dt;
      uniforms.uDark.value = isDarkTheme() ? 1 : 0;
      currentMouse.lerp(targetMouse, 0.08);
      renderer.render(scene, camera);
    }
    rafId = requestAnimationFrame(frame);
  }
  rafId = requestAnimationFrame(frame);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    ro?.disconnect();
    container.removeEventListener('pointermove', onPointerMove);
    container.removeEventListener('pointerenter', onEnter);
    container.removeEventListener('pointerleave', onLeave);
    canvas.remove();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  }

  return dispose;
}
