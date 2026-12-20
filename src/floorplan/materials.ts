import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import { FloorMaterialType, LightingMode } from './types';

export interface StudioMaterials {
  wallExterior: THREE.MeshStandardMaterial;
  wallInterior: THREE.MeshStandardMaterial;
  wallTopCap: THREE.MeshStandardMaterial;
  baseboard: THREE.MeshStandardMaterial;
  slabEdge: THREE.MeshStandardMaterial;
  slabBottom: THREE.MeshStandardMaterial;
  frameDark: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  doorWood: THREE.MeshStandardMaterial;
  oak: THREE.MeshStandardMaterial;
  walnut: THREE.MeshStandardMaterial;
  marble: THREE.MeshStandardMaterial;
  linenLight: THREE.MeshStandardMaterial;
  linenWarm: THREE.MeshStandardMaterial;
  boucle: THREE.MeshStandardMaterial;
  leatherCognac: THREE.MeshStandardMaterial;
  velvetForest: THREE.MeshStandardMaterial;
  accentTerracotta: THREE.MeshStandardMaterial;
  accentSage: THREE.MeshStandardMaterial;
  ceramicWhite: THREE.MeshStandardMaterial;
  matteBlack: THREE.MeshStandardMaterial;
  tvScreen: THREE.MeshStandardMaterial;
  monitorScreen: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageMid: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  floors: Record<FloorMaterialType, THREE.MeshStandardMaterial>;
  artA: THREE.MeshStandardMaterial;
  artB: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  applyMode: (mode: LightingMode) => void;
  dispose: () => void;
}

export function createStudioMaterials(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): StudioMaterials {
  // Warm sand-travertine exterior stucco paired with crisp alabaster interior plaster
  const wallExterior = new THREE.MeshStandardMaterial({
    color: 0xe2dbd0,
    map: textures.stuccoColor,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.016,
    roughness: 0.9,
    metalness: 0.0,
  });

  const wallInterior = new THREE.MeshStandardMaterial({
    color: 0xf6f2ea,
    map: textures.plasterColor,
    bumpMap: textures.plasterBump,
    bumpScale: 0.008,
    roughness: 0.84,
    metalness: 0.0,
  });

  // Deep architectural slate coping cap for crisp cutaway read
  const wallTopCap = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.66,
    metalness: 0.14,
  });

  const baseboard = new THREE.MeshStandardMaterial({
    color: 0xd9d2c7,
    roughness: 0.62,
    metalness: 0.0,
  });

  const slabEdge = new THREE.MeshStandardMaterial({
    color: 0xc9c2b6,
    map: textures.concreteColor,
    bumpMap: textures.concreteBump,
    bumpScale: 0.012,
    roughness: 0.84,
    metalness: 0.0,
  });

  const slabBottom = new THREE.MeshStandardMaterial({
    color: 0x22252a,
    roughness: 0.74,
    metalness: 0.14,
  });

  // Dark bronze-anodized architectural aluminum frames
  const frameDark = new THREE.MeshStandardMaterial({
    color: 0x2e2c2a,
    roughness: 0.34,
    metalness: 0.82,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: 0xc9a35f,
    roughness: 0.24,
    metalness: 0.92,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: 0xd4d8dc,
    roughness: 0.16,
    metalness: 0.95,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xc6dce6,
    roughness: 0.05,
    metalness: 0.02,
    transmission: isSoftwareGl ? 0 : 0.74,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.42,
    ior: 1.5,
    thickness: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const doorWood = new THREE.MeshStandardMaterial({
    color: 0xc9a47c,
    map: textures.oakColor,
    bumpMap: textures.oakBump,
    bumpScale: 0.014,
    roughness: 0.54,
    metalness: 0.0,
  });

  const oak = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.oakColor,
    bumpMap: textures.oakBump,
    bumpScale: 0.014,
    roughness: 0.54,
    metalness: 0.0,
  });

  const walnut = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.walnutColor,
    bumpMap: textures.walnutBump,
    bumpScale: 0.016,
    roughness: 0.44,
    metalness: 0.04,
  });

  const marble = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.marbleColor,
    bumpMap: textures.marbleBump,
    bumpScale: 0.008,
    roughness: 0.2,
    metalness: 0.04,
  });

  // Rich tactile upholstery & textile palette
  const linenLight = new THREE.MeshStandardMaterial({
    color: 0xf1ece3,
    map: textures.linenColor,
    bumpMap: textures.linenBump,
    bumpScale: 0.014,
    roughness: 0.92,
    metalness: 0.0,
  });

  const linenWarm = new THREE.MeshStandardMaterial({
    color: 0xd0be9f,
    map: textures.linenColor,
    bumpMap: textures.linenBump,
    bumpScale: 0.016,
    roughness: 0.93,
    metalness: 0.0,
  });

  const boucle = new THREE.MeshStandardMaterial({
    color: 0xe6ddd0,
    map: textures.boucleColor,
    bumpMap: textures.boucleBump,
    bumpScale: 0.024,
    roughness: 0.97,
    metalness: 0.0,
  });

  const leatherCognac = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.leatherColor,
    bumpMap: textures.leatherBump,
    bumpScale: 0.014,
    roughness: 0.44,
    metalness: 0.06,
  });

  const velvetForest = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.velvetColor,
    bumpMap: textures.linenBump,
    bumpScale: 0.01,
    roughness: 0.86,
    metalness: 0.04,
  });

  const accentTerracotta = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.terracottaColor,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.012,
    roughness: 0.82,
    metalness: 0.0,
  });

  const accentSage = new THREE.MeshStandardMaterial({
    color: 0x627a68,
    map: textures.linenColor,
    bumpMap: textures.linenBump,
    bumpScale: 0.012,
    roughness: 0.88,
    metalness: 0.0,
  });

  const ceramicWhite = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.ceramicColor,
    roughness: 0.24,
    metalness: 0.02,
  });

  const matteBlack = new THREE.MeshStandardMaterial({
    color: 0x222428,
    roughness: 0.42,
    metalness: 0.45,
  });

  // Glowing OLED TV screen displaying a crisp sunset coastline frame
  const tvScreen = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.tvScreenColor,
    emissive: 0xffffff,
    emissiveMap: textures.tvScreenColor,
    emissiveIntensity: 0.34,
    roughness: 0.14,
    metalness: 0.12,
  });

  const monitorScreen = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.monitorScreenColor,
    emissive: 0xffffff,
    emissiveMap: textures.monitorScreenColor,
    emissiveIntensity: 0.42,
    roughness: 0.2,
    metalness: 0.08,
  });

  const foliageDark = new THREE.MeshStandardMaterial({
    color: 0x38543a,
    roughness: 0.72,
    metalness: 0.0,
  });

  const foliageMid = new THREE.MeshStandardMaterial({
    color: 0x52744e,
    roughness: 0.68,
    metalness: 0.0,
  });

  const soil = new THREE.MeshStandardMaterial({
    color: 0x3d2f24,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.015,
    roughness: 0.96,
    metalness: 0.0,
  });

  const lampGlow = new THREE.MeshStandardMaterial({
    color: 0xfff3dc,
    emissive: 0xffd08a,
    emissiveIntensity: 0.48,
    roughness: 0.45,
  });

  const floors: Record<FloorMaterialType, THREE.MeshStandardMaterial> = {
    oak: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.oakColor,
      bumpMap: textures.oakBump,
      bumpScale: 0.016,
      roughness: 0.52,
      metalness: 0.0,
    }),
    tile: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.tileColor,
      bumpMap: textures.tileBump,
      bumpScale: 0.018,
      roughness: 0.36,
      metalness: 0.02,
    }),
    terrace: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.terraceColor,
      bumpMap: textures.terraceBump,
      bumpScale: 0.022,
      roughness: 0.68,
      metalness: 0.0,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0xd0c9bd,
      map: textures.concreteColor,
      bumpMap: textures.concreteBump,
      bumpScale: 0.012,
      roughness: 0.58,
      metalness: 0.02,
    }),
    walnut: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.walnutColor,
      bumpMap: textures.walnutBump,
      bumpScale: 0.016,
      roughness: 0.48,
      metalness: 0.0,
    }),
    carpet: new THREE.MeshStandardMaterial({
      color: 0xd8d0c2,
      map: textures.boucleColor,
      bumpMap: textures.boucleBump,
      bumpScale: 0.02,
      roughness: 0.96,
      metalness: 0.0,
    }),
  };

  const artA = new THREE.MeshStandardMaterial({
    map: textures.artCanvasA,
    roughness: 0.72,
    metalness: 0.0,
  });

  const artB = new THREE.MeshStandardMaterial({
    map: textures.artCanvasB,
    roughness: 0.72,
    metalness: 0.0,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });

  const allMaterials: THREE.Material[] = [
    wallExterior,
    wallInterior,
    wallTopCap,
    baseboard,
    slabEdge,
    slabBottom,
    frameDark,
    brass,
    chrome,
    glass,
    doorWood,
    oak,
    walnut,
    marble,
    linenLight,
    linenWarm,
    boucle,
    leatherCognac,
    velvetForest,
    accentTerracotta,
    accentSage,
    ceramicWhite,
    matteBlack,
    tvScreen,
    monitorScreen,
    foliageDark,
    foliageMid,
    soil,
    lampGlow,
    artA,
    artB,
    contactShadow,
    ...Object.values(floors),
  ];

  // Store baseline colors & maps for Clay mode toggle
  const savedState = new Map<
    THREE.MeshStandardMaterial,
    { color: number; map: THREE.Texture | null; bumpMap: THREE.Texture | null; roughness: number; metalness: number }
  >();

  for (const mat of allMaterials) {
    if (
      mat instanceof THREE.MeshStandardMaterial &&
      mat !== glass &&
      mat !== lampGlow &&
      mat !== tvScreen &&
      mat !== monitorScreen
    ) {
      savedState.set(mat, {
        color: mat.color.getHex(),
        map: mat.map,
        bumpMap: mat.bumpMap,
        roughness: mat.roughness,
        metalness: mat.metalness,
      });
    }
  }

  function applyMode(mode: LightingMode) {
    if (mode === 'clay') {
      savedState.forEach((_, mat) => {
        if (mat === wallTopCap || mat === slabBottom) {
          mat.color.setHex(0x8e8a83);
        } else if (mat === frameDark || mat === matteBlack) {
          mat.color.setHex(0xaaa59d);
        } else if (Object.values(floors).includes(mat)) {
          mat.color.setHex(0xe7e3db);
        } else if (mat === wallExterior || mat === wallInterior) {
          mat.color.setHex(0xf4f1eb);
        } else {
          mat.color.setHex(0xdfdbd3);
        }
        mat.map = null;
        mat.bumpMap = null;
        mat.roughness = 0.88;
        mat.metalness = 0.0;
        mat.needsUpdate = true;
      });
      lampGlow.emissiveIntensity = 0.0;
      tvScreen.color.setHex(0xb8b4ac);
      tvScreen.map = null;
      tvScreen.emissiveIntensity = 0.0;
      tvScreen.needsUpdate = true;
      monitorScreen.color.setHex(0xb8b4ac);
      monitorScreen.map = null;
      monitorScreen.emissiveIntensity = 0.0;
      monitorScreen.needsUpdate = true;
      glass.opacity = isSoftwareGl ? 0.18 : 0.24;
      contactShadow.opacity = 0.36;
    } else {
      savedState.forEach((orig, mat) => {
        mat.color.setHex(orig.color);
        mat.map = orig.map;
        mat.bumpMap = orig.bumpMap;
        mat.roughness = orig.roughness;
        mat.metalness = orig.metalness;
        mat.needsUpdate = true;
      });
      tvScreen.color.setHex(0xffffff);
      tvScreen.map = textures.tvScreenColor;
      tvScreen.needsUpdate = true;
      monitorScreen.color.setHex(0xffffff);
      monitorScreen.map = textures.monitorScreenColor;
      monitorScreen.needsUpdate = true;

      if (mode === 'evening') {
        lampGlow.emissiveIntensity = 2.4;
        tvScreen.emissiveIntensity = 0.92;
        monitorScreen.emissiveIntensity = 0.85;
        glass.opacity = isSoftwareGl ? 0.32 : 0.45;
        contactShadow.opacity = 0.58;
      } else {
        lampGlow.emissiveIntensity = 0.4;
        tvScreen.emissiveIntensity = 0.34;
        monitorScreen.emissiveIntensity = 0.42;
        glass.opacity = isSoftwareGl ? 0.28 : 0.42;
        contactShadow.opacity = 0.48;
      }
    }
  }

  return {
    wallExterior,
    wallInterior,
    wallTopCap,
    baseboard,
    slabEdge,
    slabBottom,
    frameDark,
    brass,
    chrome,
    glass,
    doorWood,
    oak,
    walnut,
    marble,
    linenLight,
    linenWarm,
    boucle,
    leatherCognac,
    velvetForest,
    accentTerracotta,
    accentSage,
    ceramicWhite,
    matteBlack,
    tvScreen,
    monitorScreen,
    foliageDark,
    foliageMid,
    soil,
    lampGlow,
    floors,
    artA,
    artB,
    contactShadow,
    applyMode,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
