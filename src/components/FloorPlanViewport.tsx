import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Upload } from 'lucide-react';
import {
  buildArchitecturalPlan,
  buildUploadedPlan3D,
  BuiltFloorPlanResult,
} from '../floorplan/buildScene';
import { createStudioMaterials, StudioMaterials } from '../floorplan/materials';
import { createProceduralTextures, ProceduralTextureSet } from '../floorplan/textures';
import { ArSubMode, buildArBoundaryGroup, disposeObject3D } from '../floorplan/arHelpers';
import {
  CameraPreset,
  FloorPlanDef,
  LightingMode,
  RoomDef,
  SelectedRoomInfo,
  UploadedPlanState,
} from '../floorplan/types';

export interface ViewportHandle {
  flyToPreset: (preset: CameraPreset) => void;
  captureSnapshot: () => string | null;
  stepWalk: (forward: number, strafe: number) => void;
}

interface FloorPlanViewportProps {
  activePlan: FloorPlanDef | null;
  uploadedPlan: UploadedPlanState | null;
  lightingMode: LightingMode;
  wallScale: number;
  showFurniture: boolean;
  arActive: boolean;
  arSubMode: ArSubMode;
  arScaleFactor: number;
  arFacing: 'environment' | 'user';
  gyroEnabled: boolean;
  onCameraStatus: (status: 'requesting' | 'live' | 'fallback', message: string | null) => void;
  onSelectRoom: (room: SelectedRoomInfo | null) => void;
  onDropFile: (file: File) => void;
}

const FLOOR_LABELS: Record<string, string> = {
  oak: 'European oak',
  tile: 'Travertine tile',
  terrace: 'Teak decking',
  concrete: 'Honed concrete',
  walnut: 'Walnut plank',
  carpet: 'Woven wool',
};

// Module-level reusable math helpers (zero GC inside render loop)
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

export const FloorPlanViewport = forwardRef<ViewportHandle, FloorPlanViewportProps>(
  function FloorPlanViewport(
    {
      activePlan,
      uploadedPlan,
      lightingMode,
      wallScale,
      showFurniture,
      arActive,
      arSubMode,
      arScaleFactor,
      arFacing,
      gyroEnabled,
      onCameraStatus,
      onSelectRoom,
      onDropFile,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const [contextLost, setContextLost] = useState(false);
    const [webglUnavailable, setWebglUnavailable] = useState(false);
    const [isDraggingFile, setIsDraggingFile] = useState(false);
    const [videoLive, setVideoLive] = useState(false);

    const sceneRef = useRef<{
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      controls: OrbitControls;
      textures: ProceduralTextureSet;
      materials: StudioMaterials;
      isSoftwareGl: boolean;
      maxAniso: number;
      keyLight: THREE.DirectionalLight;
      hemiLight: THREE.HemisphereLight;
      rimLight: THREE.DirectionalLight;
      gridHelper: THREE.GridHelper;
      groundPlane: THREE.Mesh;
      planResult: BuiltFloorPlanResult | null;
      arBoundary: THREE.Group | null;
      blueprintTex: THREE.Texture | null;
      requestRender: () => void;
      flyTo: (pos: [number, number, number], target: [number, number, number]) => void;
      targetWallScale: number;
      currentWallScale: number;
      arActive: boolean;
      arSubMode: ArSubMode;
      arScaleFactor: number;
      lightingMode: LightingMode;
      onSelectRoom: (room: SelectedRoomInfo | null) => void;
    } | null>(null);

    // Keep latest callbacks in ref without recreating WebGL
    useEffect(() => {
      if (!sceneRef.current) return;
      sceneRef.current.onSelectRoom = onSelectRoom;
      sceneRef.current.requestRender();
    }, [onSelectRoom]);

    useImperativeHandle(ref, () => ({
      flyToPreset: (preset: CameraPreset) => {
        sceneRef.current?.flyTo(preset.position, preset.target);
      },
      captureSnapshot: () => {
        const s = sceneRef.current;
        if (!s) return null;
        s.renderer.render(s.scene, s.camera);
        return s.renderer.domElement.toDataURL('image/png');
      },
      stepWalk: (forward: number, strafe: number) => {
        const s = sceneRef.current;
        if (!s) return;
        const dir = new THREE.Vector3();
        s.camera.getWorldDirection(dir);
        dir.y = 0;
        if (dir.lengthSq() < 0.0001) dir.set(0, 0, -1);
        dir.normalize();
        const right = new THREE.Vector3().crossVectors(dir, THREE.Object3D.DEFAULT_UP).normalize();
        const step = 0.85;
        const delta = dir.multiplyScalar(forward * step).add(right.multiplyScalar(strafe * step));
        s.camera.position.add(delta);
        s.controls.target.add(delta);
        s.requestRender();
      },
    }));

    // Initialize WebGL renderer, studio environment, lights & coalesced render loop ONCE
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareGl();
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglUnavailable(true);
        return;
      }

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xe8e5df);
      scene.fog = new THREE.Fog(0xe8e5df, 28, 72);

      // Studio environment reflections (PMREM RoomEnvironment) on every device
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 160);
      camera.position.set(14.5, 13.5, 15.5);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 0.4, 0.2);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.065;
      controls.maxPolarAngle = Math.PI * 0.485;
      controls.minDistance = 4.2;
      controls.maxDistance = 42;
      controls.update();

      // Balanced 3-point warm/cool architectural studio rig
      const hemiLight = new THREE.HemisphereLight(0xeef3f9, 0xd8cfc2, 0.92);
      hemiLight.position.set(0, 30, 0);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff4e2, 2.05);
      keyLight.position.set(16, 22, 12);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -13;
      keyLight.shadow.camera.right = 13;
      keyLight.shadow.camera.top = 13;
      keyLight.shadow.camera.bottom = -13;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 56;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xd2e1f5, 0.65);
      rimLight.position.set(-14, 12, -16);
      scene.add(rimLight);

      // Subtle architectural drafting horizon plane & delicate grid
      const groundMat = new THREE.MeshStandardMaterial({
        color: 0xe3dfd8,
        roughness: 0.94,
        metalness: 0.0,
      });
      const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), groundMat);
      groundPlane.rotation.x = -Math.PI / 2;
      groundPlane.position.y = -0.5;
      groundPlane.receiveShadow = true;
      scene.add(groundPlane);

      const gridHelper = new THREE.GridHelper(64, 64, 0xc7c2b9, 0xd7d2ca);
      gridHelper.position.y = -0.495;
      const gMats = Array.isArray(gridHelper.material) ? gridHelper.material : [gridHelper.material];
      gMats.forEach((gm) => {
        gm.transparent = true;
        gm.opacity = 0.45;
      });
      scene.add(gridHelper);

      const textures = createProceduralTextures(renderer);
      const materials = createStudioMaterials(textures, isSoftwareGl);
      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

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

          // Smooth camera preset glide
          if (transitionActive) {
            if (isSoftwareGl) {
              camera.position.copy(_targetPos);
              controls.target.copy(_targetLook);
              transitionActive = false;
            } else {
              const lambda = 7.5;
              camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, dt);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, dt);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, dt);
              controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, dt);
              controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, dt);
              controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, dt);
              if (
                camera.position.distanceToSquared(_targetPos) < 0.004 &&
                controls.target.distanceToSquared(_targetLook) < 0.004
              ) {
                camera.position.copy(_targetPos);
                controls.target.copy(_targetLook);
                transitionActive = false;
              } else {
                needsAnother = true;
              }
            }
          }

          // Smooth wall-height cutaway damping
          const s = sceneRef.current;
          if (s && s.planResult) {
            if (isSoftwareGl) {
              s.currentWallScale = s.targetWallScale;
            } else {
              s.currentWallScale = THREE.MathUtils.damp(
                s.currentWallScale,
                s.targetWallScale,
                10,
                dt,
              );
              if (Math.abs(s.currentWallScale - s.targetWallScale) < 0.003) {
                s.currentWallScale = s.targetWallScale;
              } else {
                needsAnother = true;
              }
            }
            const safeScale = Math.max(0.015, s.currentWallScale);
            s.planResult.wallGroup.scale.y = safeScale;
            s.planResult.wallGroup.visible = s.currentWallScale > 0.025;
          }

          controls.update();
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

      // Cancel camera preset transitions immediately when user drags
      const onControlStart = () => {
        transitionActive = false;
      };
      controls.addEventListener('start', onControlStart);
      controls.addEventListener('change', requestRender);

      // Click-to-inspect room raycasting (only fire when not orbiting/dragging)
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;
      const onPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };
      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (dist > 6) return;
        const s = sceneRef.current;
        if (!s || !s.planResult || s.planResult.roomHitMeshes.length === 0) return;

        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(s.planResult.roomHitMeshes, false);

        if (hits.length > 0) {
          const room = hits[0].object.userData.room as RoomDef;
          s.planResult.highlightMesh.position.set(room.x, 0.008, room.z);
          s.planResult.highlightMesh.scale.set(room.width - 0.04, room.depth - 0.04, 1);
          s.planResult.highlightMesh.visible = true;
          s.onSelectRoom({
            id: room.id,
            name: room.name,
            width: room.width,
            depth: room.depth,
            areaSqm: Number((room.width * room.depth).toFixed(1)),
            floorLabel: FLOOR_LABELS[room.floorMaterial] ?? room.floorMaterial,
          });
        } else {
          s.planResult.highlightMesh.visible = false;
          s.onSelectRoom(null);
        }
        requestRender();
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const onContextRestored = () => {
        setContextLost(false);
        requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      const onResize = () => {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      };
      window.addEventListener('resize', onResize);

      sceneRef.current = {
        scene,
        camera,
        renderer,
        controls,
        textures,
        materials,
        isSoftwareGl,
        maxAniso,
        keyLight,
        hemiLight,
        rimLight,
        gridHelper,
        groundPlane,
        planResult: null,
        arBoundary: null,
        blueprintTex: null,
        requestRender,
        flyTo,
        targetWallScale: wallScale,
        currentWallScale: wallScale,
        arActive,
        arSubMode,
        arScaleFactor,
        lightingMode,
        onSelectRoom,
      };

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        controls.removeEventListener('start', onControlStart);
        controls.removeEventListener('change', requestRender);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        controls.dispose();
        sceneRef.current?.planResult?.dispose();
        sceneRef.current?.blueprintTex?.dispose();
        materials.dispose();
        textures.dispose();
        envRT.dispose();
        groundPlane.geometry.dispose();
        groundMat.dispose();
        renderer.dispose();
        sceneRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Rebuild 3D floor plan geometry whenever activePlan or uploadedPlan changes
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;

      if (s.planResult) {
        s.scene.remove(s.planResult.root);
        s.planResult.dispose();
        s.planResult = null;
      }

      if (uploadedPlan) {
        if (s.blueprintTex) {
          s.blueprintTex.dispose();
          s.blueprintTex = null;
        }
        const loader = new THREE.TextureLoader();
        loader.load(uploadedPlan.imageUrl, (tex) => {
          if (!sceneRef.current) {
            tex.dispose();
            return;
          }
          s.blueprintTex = tex;
          if (s.planResult) {
            s.scene.remove(s.planResult.root);
            s.planResult.dispose();
          }
          const built = buildUploadedPlan3D(
            uploadedPlan,
            2.65,
            s.materials,
            s.maxAniso,
            tex,
          );
          built.wallGroup.scale.y = Math.max(0.015, s.currentWallScale);
          s.planResult = built;
          s.scene.add(built.root);
          s.requestRender();
        });

        // Immediately show extruded walls while image texture decodes
        const immediate = buildUploadedPlan3D(uploadedPlan, 2.65, s.materials, s.maxAniso, null);
        immediate.wallGroup.scale.y = Math.max(0.015, s.currentWallScale);
        s.planResult = immediate;
        s.scene.add(immediate.root);
        s.requestRender();
        return;
      }

      if (activePlan) {
        const built = buildArchitecturalPlan(activePlan, s.materials, s.textures);
        built.furnitureGroup.visible = showFurniture;
        built.wallGroup.scale.y = Math.max(0.015, s.currentWallScale);
        s.planResult = built;
        s.scene.add(built.root);
        s.materials.applyMode(lightingMode);
        if (!s.isSoftwareGl) {
          s.renderer.compile(s.scene, s.camera);
        }
        s.requestRender();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activePlan, uploadedPlan]);

    // Update lighting & material mode
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;
      s.materials.applyMode(lightingMode);

      const gMat = s.groundPlane.material as THREE.MeshStandardMaterial;
      const gridMats = Array.isArray(s.gridHelper.material)
        ? s.gridHelper.material
        : [s.gridHelper.material];

      if (lightingMode === 'evening') {
        s.scene.background = new THREE.Color(0x1b1f27);
        s.scene.fog = new THREE.Fog(0x1b1f27, 26, 68);
        gMat.color.setHex(0x161920);
        s.hemiLight.color.setHex(0x6b88b5);
        s.hemiLight.groundColor.setHex(0x3a2e25);
        s.hemiLight.intensity = 0.62;
        s.keyLight.color.setHex(0xffc98b);
        s.keyLight.intensity = 1.65;
        s.rimLight.color.setHex(0x7aa0d8);
        s.rimLight.intensity = 0.95;
        s.renderer.toneMappingExposure = 1.1;
        gridMats.forEach((gm) => {
          gm.opacity = 0.22;
        });
      } else if (lightingMode === 'clay') {
        s.scene.background = new THREE.Color(0xf2f0eb);
        s.scene.fog = new THREE.Fog(0xf2f0eb, 28, 72);
        gMat.color.setHex(0xeceae5);
        s.hemiLight.color.setHex(0xffffff);
        s.hemiLight.groundColor.setHex(0xd6d2ca);
        s.hemiLight.intensity = 1.05;
        s.keyLight.color.setHex(0xfffaf0);
        s.keyLight.intensity = 1.6;
        s.rimLight.color.setHex(0xe5e8ee);
        s.rimLight.intensity = 0.55;
        s.renderer.toneMappingExposure = 1.0;
        gridMats.forEach((gm) => {
          gm.opacity = 0.35;
        });
      } else {
        s.scene.background = new THREE.Color(0xe8e5df);
        s.scene.fog = new THREE.Fog(0xe8e5df, 28, 72);
        gMat.color.setHex(0xe3dfd8);
        s.hemiLight.color.setHex(0xeef3f9);
        s.hemiLight.groundColor.setHex(0xd8cfc2);
        s.hemiLight.intensity = 0.92;
        s.keyLight.color.setHex(0xfff4e2);
        s.keyLight.intensity = 2.05;
        s.rimLight.color.setHex(0xd2e1f5);
        s.rimLight.intensity = 0.65;
        s.renderer.toneMappingExposure = 1.06;
        gridMats.forEach((gm) => {
          gm.opacity = 0.45;
        });
      }
      s.requestRender();
    }, [lightingMode]);

    // Update wall cutaway height smoothly
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;
      s.targetWallScale = wallScale;
      s.requestRender();
    }, [wallScale]);

    // Toggle furniture visibility
    useEffect(() => {
      const s = sceneRef.current;
      if (!s || !s.planResult) return;
      s.planResult.furnitureGroup.visible = showFurniture;
      s.requestRender();
    }, [showFurniture]);

    // Manage live device camera stream for AR/VR overlay
    useEffect(() => {
      let cancelled = false;
      const stopStream = () => {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = null;
        }
        setVideoLive(false);
      };

      if (!arActive) {
        stopStream();
        onCameraStatus('fallback', null);
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        onCameraStatus('fallback', 'Device camera unavailable — showing VR area preview');
        return;
      }

      onCameraStatus('requesting', null);
      navigator.mediaDevices
        .getUserMedia({
          video: {
            facingMode: { ideal: arFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
          }
          setVideoLive(true);
          onCameraStatus('live', null);
        })
        .catch(() => {
          if (cancelled) return;
          setVideoLive(false);
          onCameraStatus('fallback', 'Camera permission denied — showing VR area preview');
        });

      return () => {
        cancelled = true;
        stopStream();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [arActive, arFacing]);

    // Sync AR transparency, sq ft footprint scaling, boundary reticle & Tabletop/VR Walk camera
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;
      s.arActive = arActive;
      s.arSubMode = arSubMode;
      s.arScaleFactor = arScaleFactor;
      s.lightingMode = lightingMode;

      // Remove previous AR boundary frame
      if (s.arBoundary) {
        s.scene.remove(s.arBoundary);
        disposeObject3D(s.arBoundary);
        s.arBoundary = null;
      }

      if (arActive) {
        if (videoLive) {
          s.scene.background = null;
          s.scene.fog = null;
          s.renderer.setClearColor(0x000000, 0);
          s.groundPlane.visible = false;
          s.gridHelper.visible = false;
        } else {
          s.scene.background = new THREE.Color(0x14171d);
          s.scene.fog = new THREE.Fog(0x14171d, 22, 60);
          s.renderer.setClearColor(0x14171d, 1);
          s.groundPlane.visible = true;
          (s.groundPlane.material as THREE.MeshStandardMaterial).color.setHex(0x181c24);
          s.gridHelper.visible = true;
        }

        // Apply exact sq ft area scaling to the active 3D house
        if (s.planResult) {
          s.planResult.root.scale.setScalar(arScaleFactor);
        }

        const nativeW = uploadedPlan ? uploadedPlan.worldWidth : activePlan?.width ?? 14.4;
        const nativeD = uploadedPlan
          ? uploadedPlan.worldWidth / Math.max(0.25, uploadedPlan.aspect)
          : activePlan?.depth ?? 10.6;
        const boundary = buildArBoundaryGroup(nativeW * arScaleFactor, nativeD * arScaleFactor);
        s.arBoundary = boundary;
        s.scene.add(boundary);

        if (arSubMode === 'walk') {
          s.controls.minDistance = 0.2;
          s.controls.maxDistance = 12;
          s.controls.maxPolarAngle = Math.PI * 0.92;
          const eyeY = 1.62;
          s.flyTo([-1.5 * arScaleFactor, eyeY, 2.2 * arScaleFactor], [-3.8 * arScaleFactor, 1.35, -0.4 * arScaleFactor]);
        } else {
          s.controls.minDistance = 2.5;
          s.controls.maxDistance = 42;
          s.controls.maxPolarAngle = Math.PI * 0.485;
          const dist = Math.max(10, Math.max(nativeW, nativeD) * arScaleFactor * 1.15);
          s.flyTo([dist * 0.92, dist * 0.86, dist * 0.96], [0, 0.3, 0]);
        }
      } else {
        // Restore normal studio backdrop & native scale
        s.renderer.setClearAlpha(1);
        s.groundPlane.visible = true;
        s.gridHelper.visible = true;
        s.controls.minDistance = 4.2;
        s.controls.maxDistance = 42;
        s.controls.maxPolarAngle = Math.PI * 0.485;
        if (s.planResult) {
          s.planResult.root.scale.setScalar(1);
        }
        const bg = lightingMode === 'evening' ? 0x1b1f27 : lightingMode === 'clay' ? 0xf2f0eb : 0xe8e5df;
        const gr = lightingMode === 'evening' ? 0x161920 : lightingMode === 'clay' ? 0xeceae5 : 0xe3dfd8;
        s.scene.background = new THREE.Color(bg);
        s.scene.fog = new THREE.Fog(bg, lightingMode === 'evening' ? 26 : 28, lightingMode === 'evening' ? 68 : 72);
        (s.groundPlane.material as THREE.MeshStandardMaterial).color.setHex(gr);
        const hero = activePlan?.presets[0];
        if (hero) {
          s.flyTo(hero.position, hero.target);
        } else {
          s.flyTo([13.5, 12.8, 14.5], [0, 0.2, 0]);
        }
      }
      s.requestRender();
    }, [arActive, arSubMode, arScaleFactor, videoLive, lightingMode, activePlan, uploadedPlan]);

    // Keyboard WASD / Arrow walkthrough controls in VR Walk mode
    useEffect(() => {
      if (!arActive || arSubMode !== 'walk') return;
      const onKey = (e: KeyboardEvent) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        let fwd = 0;
        let strafe = 0;
        if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') fwd = 1;
        else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') fwd = -1;
        else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') strafe = 1;
        else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') strafe = -1;
        else return;

        const s = sceneRef.current;
        if (!s) return;
        const dir = new THREE.Vector3();
        s.camera.getWorldDirection(dir);
        dir.y = 0;
        if (dir.lengthSq() < 0.0001) dir.set(0, 0, -1);
        dir.normalize();
        const right = new THREE.Vector3().crossVectors(dir, THREE.Object3D.DEFAULT_UP).normalize();
        const delta = dir.multiplyScalar(fwd * 0.55).add(right.multiplyScalar(strafe * 0.55));
        s.camera.position.add(delta);
        s.controls.target.add(delta);
        s.requestRender();
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [arActive, arSubMode]);

    // Optional mobile gyroscope look-around in AR/VR mode
    useEffect(() => {
      if (!arActive || !gyroEnabled) return;
      let baseAlpha: number | null = null;
      const onOrient = (e: DeviceOrientationEvent) => {
        const s = sceneRef.current;
        if (!s || e.alpha == null || e.beta == null) return;
        if (baseAlpha === null) baseAlpha = e.alpha;
        const yaw = THREE.MathUtils.degToRad(e.alpha - baseAlpha);
        const pitch = THREE.MathUtils.clamp(THREE.MathUtils.degToRad(e.beta - 75), -0.65, 0.75);
        const dist = s.camera.position.distanceTo(s.controls.target);
        if (s.arSubMode === 'walk') {
          const look = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
          s.controls.target.copy(s.camera.position).add(look.multiplyScalar(2.5));
        } else {
          s.camera.position.x = s.controls.target.x + Math.sin(yaw) * Math.cos(pitch * 0.6) * dist;
          s.camera.position.z = s.controls.target.z + Math.cos(yaw) * Math.cos(pitch * 0.6) * dist;
          s.camera.position.y = s.controls.target.y + Math.max(2.0, Math.abs(Math.sin(pitch)) * dist * 0.9);
        }
        s.requestRender();
      };
      window.addEventListener('deviceorientation', onOrient);
      return () => window.removeEventListener('deviceorientation', onOrient);
    }, [arActive, gyroEnabled]);

    // Drag-and-drop blueprint image onto the viewport
    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      if (!isDraggingFile) setIsDraggingFile(true);
    };
    const handleDragLeave = () => setIsDraggingFile(false);
    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDraggingFile(false);
      const file = e.dataTransfer.files?.[0];
      if (file && file.type.startsWith('image/')) {
        onDropFile(file);
      }
    };

    const isDark = lightingMode === 'evening';

    return (
      <div
        className={`relative h-full w-full overflow-hidden ${arActive ? 'bg-[#14171d]' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Live device camera feed rendered directly beneath transparent AR WebGL canvas */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
            arActive && videoLive ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Dedicated empty WebGL mount isolated from React HUD siblings */}
        <div ref={mountRef} className="relative z-10 h-full w-full" />

        {/* Drag-and-drop blueprint overlay */}
        {isDraggingFile && (
          <div className="pointer-events-none absolute inset-6 z-30 flex items-center justify-center rounded-xl border-2 border-dashed border-[#34363b] bg-[#f6f4ef]/90">
            <div className="flex flex-col items-center gap-2 text-center text-[#1f2023]">
              <Upload className="h-7 w-7 stroke-[1.75]" />
              <p className="text-sm font-semibold">Drop floor plan image to extrude in 3D</p>
              <p className="text-xs text-[#5d5f66]">PNG, JPG, or WEBP blueprints supported</p>
            </div>
          </div>
        )}

        {/* WebGL fallback states */}
        {(webglUnavailable || contextLost) && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#e8e5df] p-6 text-center">
            <div className="max-w-sm space-y-2">
              <p className="text-base font-semibold text-[#1f2023]">
                {contextLost ? 'Graphics context paused' : '3D view unavailable'}
              </p>
              <p className="text-sm text-[#56585e]">
                {contextLost
                  ? 'Waiting for WebGL to restore the scene.'
                  : 'Your browser could not initialize WebGL. Please enable hardware acceleration and reload.'}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  },
);
