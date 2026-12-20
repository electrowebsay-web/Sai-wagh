import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildTwinTowersScene,
  HoveredFloorInfo,
  TOWER_PRESETS,
  TowerLightingMode,
  TowerPreset,
  TwinTowersSceneController,
} from '../twintowers/buildTwinTowers';
import { createTowerTextures, TowerTextureSet } from '../twintowers/textures';

export interface TwinTowersViewportHandle {
  flyToPreset: (preset: TowerPreset) => void;
  captureSnapshot: () => string | null;
}

interface TwinTowersViewportProps {
  lightingMode: TowerLightingMode;
  showTrees: boolean;
  showContext: boolean;
  onHoverFloor?: (info: HoveredFloorInfo | null) => void;
  onSelectFloor?: (info: HoveredFloorInfo) => void;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const TwinTowersViewport = forwardRef<TwinTowersViewportHandle, TwinTowersViewportProps>(
  function TwinTowersViewport(
    { lightingMode, showTrees, showContext, onHoverFloor, onSelectFloor },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [webglUnavailable, setWebglUnavailable] = useState(false);
    const onHoverRef = useRef(onHoverFloor);
    const onSelectRef = useRef(onSelectFloor);
    onHoverRef.current = onHoverFloor;
    onSelectRef.current = onSelectFloor;

    const stateRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      textures: TowerTextureSet;
      controller: TwinTowersSceneController;
      isSoftwareGl: boolean;
      requestRender: () => void;
      flyTo: (pos: [number, number, number], target: [number, number, number]) => void;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      flyToPreset: (preset: TowerPreset) => {
        stateRef.current?.flyTo(preset.position, preset.target);
      },
      captureSnapshot: () => {
        const s = stateRef.current;
        if (!s) return null;
        s.controller.syncSkyToCamera(s.camera.position);
        s.renderer.render(s.scene, s.camera);
        return s.renderer.domElement.toDataURL('image/png');
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareGl();
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglUnavailable(true);
        return;
      }

      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';

      const scene = new THREE.Scene();

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 1600);
      const hero = TOWER_PRESETS[0];
      camera.position.set(...hero.position);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...hero.target);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.065;
      controls.maxPolarAngle = Math.PI * 0.492;
      controls.minDistance = 12;
      controls.maxDistance = 165;
      controls.update();

      const textures = createTowerTextures(renderer);
      const controller = buildTwinTowersScene(scene, textures, isSoftwareGl);
      controller.applyLighting(lightingMode);
      controller.setTreesVisible(showTrees);
      controller.setContextVisible(showContext);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let transitionActive = false;
      let lastTime = performance.now();
      let disposed = false;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (status === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 6);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 6);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      };

      const requestRender = () => {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame((now) => {
          if (disposed) return;
          renderDirty = false;
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          let needsAnother = false;
          if (transitionActive) {
            if (isSoftwareGl) {
              camera.position.copy(_targetPos);
              controls.target.copy(_targetLook);
              transitionActive = false;
            } else {
              const lambda = 6.5;
              camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, dt);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, dt);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, dt);
              controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, dt);
              controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, dt);
              controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, dt);
              if (
                camera.position.distanceToSquared(_targetPos) < 0.05 &&
                controls.target.distanceToSquared(_targetLook) < 0.05
              ) {
                camera.position.copy(_targetPos);
                controls.target.copy(_targetLook);
                transitionActive = false;
              } else {
                needsAnother = true;
              }
            }
          }

          controls.update();
          controller.syncSkyToCamera(camera.position);
          renderer.render(scene, camera);

          const done = () => {
            renderBusy = false;
            if (renderDirty || needsAnother) requestRender();
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      };

      const flyTo = (pos: [number, number, number], target: [number, number, number]) => {
        _targetPos.set(pos[0], pos[1], pos[2]);
        _targetLook.set(target[0], target[1], target[2]);
        transitionActive = true;
        requestRender();
      };

      const onControlStart = () => {
        transitionActive = false;
      };
      controls.addEventListener('start', onControlStart);
      controls.addEventListener('change', requestRender);

      // Interactive per-floor hover (translucent red glow) & drag-safe click/tap selection
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      let pointerDown = false;
      let downX = 0;
      let downY = 0;
      let lastRaycastAt = 0;

      const pickFloorAt = (clientX: number, clientY: number): HoveredFloorInfo | null => {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return null;
        pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(controller.floorHitMeshes, false);
        if (hits.length === 0) return null;
        return (hits[0].object.userData.floorInfo as HoveredFloorInfo | undefined) ?? null;
      };

      const applyHover = (info: HoveredFloorInfo | null) => {
        renderer.domElement.style.cursor = info ? 'pointer' : '';
        if (controller.setHoveredFloor(info)) {
          onHoverRef.current?.(info);
          requestRender();
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (pointerDown) return;
        const now = performance.now();
        if (now - lastRaycastAt < 28) return;
        lastRaycastAt = now;
        applyHover(pickFloorAt(e.clientX, e.clientY));
      };

      const onPointerDown = (e: PointerEvent) => {
        pointerDown = true;
        downX = e.clientX;
        downY = e.clientY;
      };

      const onPointerUp = (e: PointerEvent) => {
        const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
        pointerDown = false;
        if (moved < 6) {
          const hit = pickFloorAt(e.clientX, e.clientY);
          if (hit) {
            applyHover(null);
            onSelectRef.current?.(hit);
          }
        }
      };

      const onPointerLeave = () => {
        pointerDown = false;
        applyHover(null);
      };

      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointerleave', onPointerLeave);

      const onResize = () => {
        const nw = container.clientWidth || window.innerWidth;
        const nh = container.clientHeight || window.innerHeight;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
        requestRender();
      };
      window.addEventListener('resize', onResize);

      stateRef.current = {
        renderer,
        scene,
        camera,
        controls,
        textures,
        controller,
        isSoftwareGl,
        requestRender,
        flyTo,
      };
      requestRender();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
        renderer.domElement.style.cursor = '';
        controls.removeEventListener('start', onControlStart);
        controls.removeEventListener('change', requestRender);
        controls.dispose();
        controller.dispose();
        textures.dispose();
        envRT.dispose();
        renderer.dispose();
        stateRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      const s = stateRef.current;
      if (!s) return;
      s.renderer.toneMappingExposure =
        lightingMode === 'day' ? 1.0 : lightingMode === 'night' ? 1.18 : 1.12;
      s.controller.applyLighting(lightingMode);
      s.requestRender();
    }, [lightingMode]);

    useEffect(() => {
      const s = stateRef.current;
      if (!s) return;
      s.controller.setTreesVisible(showTrees);
      s.requestRender();
    }, [showTrees]);

    useEffect(() => {
      const s = stateRef.current;
      if (!s) return;
      s.controller.setContextVisible(showContext);
      s.requestRender();
    }, [showContext]);

    return (
      <div className="relative h-full w-full overflow-hidden bg-[#101828]">
        <div ref={mountRef} className="h-full w-full" />
        {webglUnavailable && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#18202c] p-6 text-center text-white">
            <div className="max-w-sm space-y-2">
              <p className="text-base font-semibold">3D view unavailable</p>
              <p className="text-sm text-white/70">
                WebGL could not be initialized in this browser.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  },
);
