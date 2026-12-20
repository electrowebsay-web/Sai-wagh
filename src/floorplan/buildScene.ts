import * as THREE from 'three';
import { buildFurnitureItem } from './furniture';
import { StudioMaterials } from './materials';
import { ProceduralTextureSet } from './textures';
import { FloorPlanDef, OpeningDef, UploadedPlanState, WallDef } from './types';

export interface BuiltFloorPlanResult {
  root: THREE.Group;
  wallGroup: THREE.Group;
  furnitureGroup: THREE.Group;
  roomHitMeshes: THREE.Mesh[];
  highlightMesh: THREE.Mesh;
  labelAnchors: Array<{ id: string; name: string; area: string; pos: THREE.Vector3 }>;
  dispose: () => void;
}

function addWallSegment(
  parent: THREE.Object3D,
  xCenter: number,
  yBottom: number,
  zCenter: number,
  length: number,
  height: number,
  thickness: number,
  wallMat: THREE.Material,
  capMat: THREE.Material,
  addCap: boolean,
) {
  if (length <= 0.005 || height <= 0.005) return;
  const geo = new THREE.BoxGeometry(length, height, thickness);
  const mesh = new THREE.Mesh(geo, wallMat);
  mesh.position.set(xCenter, yBottom + height / 2, zCenter);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  if (addCap) {
    const capH = 0.025;
    const capGeo = new THREE.BoxGeometry(length + 0.004, capH, thickness + 0.004);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(xCenter, yBottom + height + capH / 2 - 0.01, zCenter);
    cap.receiveShadow = true;
    parent.add(cap);
  }
}

function buildOpeningFixtures(
  parent: THREE.Object3D,
  opening: OpeningDef,
  xCenter: number,
  thickness: number,
  materials: StudioMaterials,
) {
  const { type, width, sillHeight, topHeight } = opening;
  const h = topHeight - sillHeight;
  const yMid = sillHeight + h / 2;
  const fThick = 0.055;

  if (type === 'window' || type === 'sliding') {
    // Perimeter anodized frame
    const frameDepth = type === 'sliding' ? thickness * 0.85 : thickness * 0.72;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(width, fThick, frameDepth), materials.frameDark);
    topBar.position.set(xCenter, topHeight - fThick / 2, 0);
    parent.add(topBar);

    const botBar = new THREE.Mesh(new THREE.BoxGeometry(width, fThick, frameDepth + 0.03), materials.frameDark);
    botBar.position.set(xCenter, sillHeight + fThick / 2, 0);
    parent.add(botBar);

    for (const sx of [-width / 2 + fThick / 2, width / 2 - fThick / 2]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(fThick, h, frameDepth), materials.frameDark);
      jamb.position.set(xCenter + sx, yMid, 0);
      parent.add(jamb);
    }

    // Center mullion(s)
    const panels = width > 2.6 ? 3 : width > 1.3 ? 2 : 1;
    for (let i = 1; i < panels; i++) {
      const mx = xCenter - width / 2 + (i / panels) * width;
      const mull = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, h - fThick, frameDepth * 0.75),
        materials.frameDark,
      );
      mull.position.set(mx, yMid, 0);
      parent.add(mull);
    }

    // Clear architectural glass pane
    const pane = new THREE.Mesh(
      new THREE.BoxGeometry(width - fThick * 1.2, h - fThick * 1.2, 0.018),
      materials.glass,
    );
    pane.position.set(xCenter, yMid, 0);
    pane.renderOrder = 3;
    parent.add(pane);
    return;
  }

  if (type === 'door') {
    const frameDepth = thickness + 0.02;
    const header = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.05, frameDepth), materials.frameDark);
    header.position.set(xCenter, topHeight - 0.025, 0);
    parent.add(header);
    for (const sx of [-width / 2 + 0.025, width / 2 - 0.025]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.05, topHeight, frameDepth), materials.frameDark);
      jamb.position.set(xCenter + sx, topHeight / 2, 0);
      parent.add(jamb);
    }

    // Hinged door leaf slightly ajar for crisp architectural legibility
    const leafW = width - 0.08;
    const leafH = topHeight - 0.055;
    const hingeAtStart = opening.hingeAt !== 'end';
    const swingDir = opening.swingDir ?? 1;
    const openAngle = opening.openAngle ?? 0.45;

    const pivot = new THREE.Group();
    pivot.position.set(
      hingeAtStart ? xCenter - width / 2 + 0.04 : xCenter + width / 2 - 0.04,
      0,
      0,
    );
    pivot.rotation.y = (hingeAtStart ? 1 : -1) * swingDir * openAngle;

    const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.044), materials.doorWood);
    leaf.position.set(hingeAtStart ? leafW / 2 : -leafW / 2, leafH / 2 + 0.01, 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    pivot.add(leaf);

    // Brass lever handle on both sides
    const handleX = hingeAtStart ? leafW - 0.1 : -leafW + 0.1;
    for (const hz of [-0.04, 0.04]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.024), materials.brass);
      handle.position.set(handleX, 1.0, hz);
      pivot.add(handle);
    }

    parent.add(pivot);
    return;
  }

  if (type === 'portal') {
    const trimDepth = thickness + 0.025;
    const header = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.05, trimDepth), materials.oak);
    header.position.set(xCenter, topHeight - 0.025, 0);
    parent.add(header);
    for (const sx of [-width / 2, width / 2]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.05, topHeight, trimDepth), materials.oak);
      jamb.position.set(xCenter + sx, topHeight / 2, 0);
      parent.add(jamb);
    }
  }
}

function buildArchitecturalWall(
  def: WallDef,
  defaultHeight: number,
  materials: StudioMaterials,
): THREE.Group {
  const dx = def.x2 - def.x1;
  const dz = def.z2 - def.z1;
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(-dz, dx);
  const wallH = def.height ?? defaultHeight;
  const wallMat = def.isExterior ? materials.wallExterior : materials.wallInterior;

  const group = new THREE.Group();
  group.name = def.id;
  group.position.set(def.x1, 0, def.z1);
  group.rotation.y = angle;

  const openings = [...(def.openings ?? [])].sort((a, b) => a.start - b.start);

  let cursor = 0;
  for (const op of openings) {
    // Solid wall before opening
    const preLen = op.start - cursor;
    if (preLen > 0.02) {
      addWallSegment(
        group,
        cursor + preLen / 2,
        0,
        0,
        preLen,
        wallH,
        def.thickness,
        wallMat,
        materials.wallTopCap,
        !def.glassRail,
      );
    }

    // Sill wall below opening
    if (op.sillHeight > 0.02) {
      addWallSegment(
        group,
        op.start + op.width / 2,
        0,
        0,
        op.width,
        op.sillHeight,
        def.thickness,
        wallMat,
        materials.wallTopCap,
        false,
      );
    }

    // Header / lintel wall above opening
    const topRem = wallH - op.topHeight;
    if (topRem > 0.02) {
      addWallSegment(
        group,
        op.start + op.width / 2,
        op.topHeight,
        0,
        op.width,
        topRem,
        def.thickness,
        wallMat,
        materials.wallTopCap,
        true,
      );
    }

    buildOpeningFixtures(group, op, op.start + op.width / 2, def.thickness, materials);
    cursor = op.start + op.width;
  }

  // Remaining solid wall after last opening
  const postLen = length - cursor;
  if (postLen > 0.02) {
    addWallSegment(
      group,
      cursor + postLen / 2,
      0,
      0,
      postLen,
      wallH,
      def.thickness,
      wallMat,
      materials.wallTopCap,
      !def.glassRail,
    );
  }

  // Optional terrace glass balustrade on parapet walls
  if (def.glassRail) {
    const railH = 0.24;
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(length + 0.04, 0.045, def.thickness + 0.04),
      materials.slabEdge,
    );
    cap.position.set(length / 2, wallH + 0.022, 0);
    group.add(cap);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(length - 0.04, railH, 0.022),
      materials.glass,
    );
    glass.position.set(length / 2, wallH + 0.045 + railH / 2, 0);
    glass.renderOrder = 3;
    group.add(glass);

    const handrail = new THREE.Mesh(
      new THREE.BoxGeometry(length + 0.02, 0.032, 0.045),
      materials.frameDark,
    );
    handrail.position.set(length / 2, wallH + 0.045 + railH + 0.016, 0);
    group.add(handrail);
  }

  return group;
}

export function buildArchitecturalPlan(
  plan: FloorPlanDef,
  materials: StudioMaterials,
  textures: ProceduralTextureSet,
): BuiltFloorPlanResult {
  const root = new THREE.Group();
  root.name = `plan-${plan.id}`;

  // Thick architectural foundation plinth beneath floor slab
  const slabGeo = new THREE.BoxGeometry(plan.width + 0.42, plan.slabThickness, plan.depth + 0.42);
  const slab = new THREE.Mesh(slabGeo, materials.slabEdge);
  slab.position.set(0, -plan.slabThickness / 2 - 0.01, 0);
  slab.castShadow = true;
  slab.receiveShadow = true;
  root.add(slab);

  // Dark shadow-line plinth rim underneath
  const baseGeo = new THREE.BoxGeometry(plan.width + 0.14, 0.14, plan.depth + 0.14);
  const base = new THREE.Mesh(baseGeo, materials.slabBottom);
  base.position.set(0, -plan.slabThickness - 0.08, 0);
  base.receiveShadow = true;
  root.add(base);

  // Soft radial contact shadow decal resting flush on studio ground plane
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(plan.width * 1.48, plan.depth * 1.56),
    materials.contactShadow,
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -plan.slabThickness - 0.145;
  shadowPlane.renderOrder = 0;
  root.add(shadowPlane);

  // Subtle floor slab room tiles + invisible raycast targets for click-to-inspect
  const roomHitMeshes: THREE.Mesh[] = [];
  const labelAnchors: Array<{ id: string; name: string; area: string; pos: THREE.Vector3 }> = [];

  for (const room of plan.rooms) {
    const floorGeo = new THREE.BoxGeometry(room.width, 0.04, room.depth);
    const floorMat = materials.floors[room.floorMaterial];
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(room.x, -0.02, room.z);
    floorMesh.receiveShadow = true;
    floorMesh.userData = { room };
    root.add(floorMesh);
    roomHitMeshes.push(floorMesh);

    const area = (room.width * room.depth).toFixed(1);
    labelAnchors.push({
      id: room.id,
      name: room.name,
      area: `${area} m²`,
      pos: new THREE.Vector3(room.labelX ?? room.x, 0.08, room.labelZ ?? room.z),
    });
  }

  // Selection highlight overlay plane (hidden until a room is clicked)
  const highlightMat = new THREE.MeshBasicMaterial({
    color: 0x3b6e8c,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const highlightMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), highlightMat);
  highlightMesh.rotation.x = -Math.PI / 2;
  highlightMesh.position.y = 0.008;
  highlightMesh.visible = false;
  highlightMesh.renderOrder = 2;
  root.add(highlightMesh);

  // Subtle room outline edges
  const gridEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(plan.width + 0.43, plan.slabThickness + 0.002, plan.depth + 0.43)),
    new THREE.LineBasicMaterial({ color: 0x5c5b58, transparent: true, opacity: 0.25 }),
  );
  gridEdges.position.set(0, -plan.slabThickness / 2 - 0.01, 0);
  root.add(gridEdges);

  // Walls group (allows smooth cutaway height scaling!)
  const wallGroup = new THREE.Group();
  wallGroup.name = 'walls-group';
  for (const wallDef of plan.walls) {
    wallGroup.add(buildArchitecturalWall(wallDef, plan.wallHeight, materials));
  }
  root.add(wallGroup);

  // Furniture group (toggleable independently)
  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'furniture-group';
  plan.furniture.forEach((f, idx) => {
    furnitureGroup.add(buildFurnitureItem(f, materials, textures, idx));
  });
  root.add(furnitureGroup);

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        // Only dispose per-plan private materials (not shared StudioMaterials)
        if (obj === highlightMesh || obj === gridEdges) {
          (obj.material as THREE.Material).dispose();
        } else if (obj.parent?.name?.startsWith('f-rug-')) {
          (obj.material as THREE.Material).dispose();
        }
      }
    });
  };

  return {
    root,
    wallGroup,
    furnitureGroup,
    roomHitMeshes,
    highlightMesh,
    labelAnchors,
    dispose,
  };
}

export function buildUploadedPlan3D(
  uploaded: UploadedPlanState,
  wallHeight: number,
  materials: StudioMaterials,
  maxAnisotropy: number,
  blueprintTexture: THREE.Texture | null,
): BuiltFloorPlanResult {
  const root = new THREE.Group();
  root.name = `plan-${uploaded.id}`;

  const worldW = uploaded.worldWidth;
  const worldD = worldW / Math.max(0.25, uploaded.aspect);
  const slabThick = 0.34;

  // Plinth slab
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(worldW + 0.5, slabThick, worldD + 0.5),
    materials.slabEdge,
  );
  slab.position.set(0, -slabThick / 2 - 0.01, 0);
  slab.castShadow = true;
  slab.receiveShadow = true;
  root.add(slab);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(worldW + 0.2, 0.14, worldD + 0.2),
    materials.slabBottom,
  );
  base.position.set(0, -slabThick - 0.08, 0);
  root.add(base);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(worldW * 1.48, worldD * 1.56),
    materials.contactShadow,
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -slabThick - 0.145;
  root.add(shadowPlane);

  // Neutral white drafting floor surface
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2ed,
    roughness: 0.85,
    metalness: 0.0,
  });
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(worldW, 0.04, worldD), floorMat);
  floorMesh.position.set(0, -0.02, 0);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Crisp blueprint image overlay on top of slab
  let overlayMesh: THREE.Mesh | null = null;
  if (blueprintTexture) {
    blueprintTexture.colorSpace = THREE.SRGBColorSpace;
    blueprintTexture.anisotropy = maxAnisotropy;
    const overlayMat = new THREE.MeshBasicMaterial({
      map: blueprintTexture,
      transparent: true,
      opacity: uploaded.overlayOpacity,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    overlayMesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldD), overlayMat);
    overlayMesh.rotation.x = -Math.PI / 2;
    overlayMesh.position.y = 0.008;
    root.add(overlayMesh);
  }

  // Extruded walls rendered via ONE InstancedMesh for silky-smooth frame rates
  const wallGroup = new THREE.Group();
  wallGroup.name = 'uploaded-walls-group';
  const count = uploaded.rects.length;
  if (count > 0) {
    const unitGeo = new THREE.BoxGeometry(1, 1, 1);
    const inst = new THREE.InstancedMesh(unitGeo, materials.wallExterior, count);
    inst.castShadow = true;
    inst.receiveShadow = true;

    const capGeo = new THREE.BoxGeometry(1, 0.028, 1);
    const capInst = new THREE.InstancedMesh(capGeo, materials.wallTopCap, count);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const r = uploaded.rects[i];
      const w = Math.max(0.05, r.w * worldW);
      const d = Math.max(0.05, r.h * worldD);
      const cx = (r.x + r.w / 2 - 0.5) * worldW;
      const cz = (r.y + r.h / 2 - 0.5) * worldD;

      dummy.position.set(cx, wallHeight / 2, cz);
      dummy.scale.set(w, wallHeight, d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(cx, wallHeight + 0.01, cz);
      dummy.scale.set(w + 0.004, 1, d + 0.004);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
    }

    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    capInst.instanceMatrix.needsUpdate = true;
    capInst.computeBoundingSphere();

    wallGroup.add(inst);
    wallGroup.add(capInst);
  }
  root.add(wallGroup);

  const furnitureGroup = new THREE.Group();
  root.add(furnitureGroup);

  const highlightMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  root.add(highlightMesh);

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose();
        if (obj === floorMesh || obj === overlayMesh || obj === highlightMesh) {
          (obj.material as THREE.Material).dispose();
        }
      }
    });
  };

  return {
    root,
    wallGroup,
    furnitureGroup,
    roomHitMeshes: [],
    highlightMesh,
    labelAnchors: [],
    dispose,
  };
}
