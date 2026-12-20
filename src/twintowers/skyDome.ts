import * as THREE from 'three';

export interface SkyDomeController {
  mesh: THREE.Mesh;
  setMode: (mode: 'day' | 'twilight' | 'night') => void;
  dispose: () => void;
}

/**
 * Physically inspired 3D GLSL sky dome with atmospheric horizon scattering,
 * painted wispy clouds catching sunset coral-peach light in Twilight mode,
 * crisp daylight blue haze, and deep star-flecked indigo Night mode.
 */
export function buildSkyDome(): SkyDomeController {
  const uniforms = {
    uTopColor: { value: new THREE.Color('#0c182c') },
    uMidColor: { value: new THREE.Color('#2d4363') },
    uHorizonColor: { value: new THREE.Color('#b6827c') },
    uGroundColor: { value: new THREE.Color('#1c2432') },
    uSunDir: { value: new THREE.Vector3(-0.62, 0.08, 0.78).normalize() },
    uSunGlowColor: { value: new THREE.Color('#f5a684') },
    uSunGlowStrength: { value: 0.75 },
    uCloudColor: { value: new THREE.Color('#d89488') },
    uCloudOpacity: { value: 0.36 },
    uStarStrength: { value: 0.12 },
  };

  const vertexShader = /* glsl */ `
    varying vec3 vWorldDir;
    void main() {
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldDir = normalize(position);
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform vec3 uTopColor;
    uniform vec3 uMidColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uGroundColor;
    uniform vec3 uSunDir;
    uniform vec3 uSunGlowColor;
    uniform float uSunGlowStrength;
    uniform vec3 uCloudColor;
    uniform float uCloudOpacity;
    uniform float uStarStrength;

    varying vec3 vWorldDir;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        v += amp * noise(p);
        p *= 2.05;
        amp *= 0.5;
      }
      return v;
    }

    void main() {
      vec3 dir = normalize(vWorldDir);
      float h = dir.y;

      vec3 sky;
      if (h >= 0.0) {
        float t1 = smoothstep(0.0, 0.24, h);
        float t2 = smoothstep(0.18, 0.85, h);
        sky = mix(uHorizonColor, uMidColor, t1);
        sky = mix(sky, uTopColor, t2);
      } else {
        sky = mix(uHorizonColor, uGroundColor, smoothstep(0.0, -0.28, h));
      }

      // Soft horizon solar / dusk sunset scattering glow
      float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
      float wideGlow = pow(sunDot, 5.0) * 0.65 + pow(sunDot, 28.0) * 0.45;
      sky += uSunGlowColor * wideGlow * uSunGlowStrength * smoothstep(-0.1, 0.35, h);

      // Painted wispy atmospheric clouds hugging the horizon-to-mid sky
      if (h > 0.01 && uCloudOpacity > 0.01) {
        vec2 uv = dir.xz / (h + 0.16) * 1.15;
        float n = fbm(uv + vec2(1.7, -0.4));
        float cloud = smoothstep(0.46, 0.78, n);
        float fade = smoothstep(0.01, 0.12, h) * (1.0 - smoothstep(0.45, 0.92, h));
        vec3 cCol = mix(uCloudColor, uSunGlowColor, pow(sunDot, 2.5) * 0.55);
        sky = mix(sky, cCol, cloud * fade * uCloudOpacity);
      }

      // Faint subtle stars in twilight/night zenith
      if (h > 0.15 && uStarStrength > 0.01) {
        vec2 suv = floor(dir.xz / max(0.25, h) * 190.0);
        float st = hash(suv);
        if (st > 0.9965) {
          float tw = smoothstep(0.15, 0.55, h);
          sky += vec3(0.82, 0.88, 1.0) * tw * uStarStrength * 1.35;
        }
      }

      gl_FragColor = vec4(sky, 1.0);
    }
  `;

  const geo = new THREE.SphereGeometry(620, 48, 28);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'atmospheric-sky-dome';
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;

  function setMode(mode: 'day' | 'twilight' | 'night') {
    if (mode === 'day') {
      uniforms.uTopColor.value.set('#5589c4');
      uniforms.uMidColor.value.set('#96bee2');
      uniforms.uHorizonColor.value.set('#dce6ef');
      uniforms.uGroundColor.value.set('#bac6ca');
      uniforms.uSunDir.value.set(0.58, 0.55, 0.52).normalize();
      uniforms.uSunGlowColor.value.set('#fff3d4');
      uniforms.uSunGlowStrength.value = 0.55;
      uniforms.uCloudColor.value.set('#f4f7fb');
      uniforms.uCloudOpacity.value = 0.34;
      uniforms.uStarStrength.value = 0.0;
    } else if (mode === 'night') {
      uniforms.uTopColor.value.set('#050a14');
      uniforms.uMidColor.value.set('#0d1a30');
      uniforms.uHorizonColor.value.set('#223048');
      uniforms.uGroundColor.value.set('#0a101b');
      uniforms.uSunDir.value.set(-0.55, 0.35, -0.68).normalize();
      uniforms.uSunGlowColor.value.set('#5e7fa8');
      uniforms.uSunGlowStrength.value = 0.25;
      uniforms.uCloudColor.value.set('#2b3b54');
      uniforms.uCloudOpacity.value = 0.2;
      uniforms.uStarStrength.value = 0.72;
    } else {
      // Exact twilight dusk palette matching the attached night render:
      // deep navy zenith, slate blue mid, warm peach-coral sunset cloud glow on the horizon!
      uniforms.uTopColor.value.set('#0d1c34');
      uniforms.uMidColor.value.set('#2b4263');
      uniforms.uHorizonColor.value.set('#b4867e');
      uniforms.uGroundColor.value.set('#1f2634');
      uniforms.uSunDir.value.set(-0.62, 0.07, 0.78).normalize();
      uniforms.uSunGlowColor.value.set('#f7a27e');
      uniforms.uSunGlowStrength.value = 0.85;
      uniforms.uCloudColor.value.set('#da9282');
      uniforms.uCloudOpacity.value = 0.44;
      uniforms.uStarStrength.value = 0.12;
    }
  }

  setMode('twilight');
  return {
    mesh,
    setMode,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
