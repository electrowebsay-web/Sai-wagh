export type LightingMode = 'daylight' | 'evening' | 'clay';

export type FloorMaterialType = 'oak' | 'tile' | 'terrace' | 'concrete' | 'walnut' | 'carpet';

export type OpeningType = 'window' | 'door' | 'sliding' | 'portal';

export interface OpeningDef {
  id: string;
  type: OpeningType;
  /** Offset along wall from start point (meters) */
  start: number;
  /** Width of opening (meters) */
  width: number;
  /** Sill height above floor (0 for doors/sliding/portal) */
  sillHeight: number;
  /** Top height above floor */
  topHeight: number;
  /** Door swing direction for hinged doors: 1 or -1 */
  swingDir?: 1 | -1;
  /** Hinge side for hinged doors */
  hingeAt?: 'start' | 'end';
  /** Door open angle in radians */
  openAngle?: number;
}

export interface WallDef {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  thickness: number;
  height?: number;
  isExterior?: boolean;
  /** Optional low parapet wall with glass rail above */
  glassRail?: boolean;
  openings?: OpeningDef[];
}

export interface RoomDef {
  id: string;
  name: string;
  category: 'living' | 'dining' | 'kitchen' | 'bedroom' | 'bath' | 'outdoor' | 'entry' | 'office';
  x: number;
  z: number;
  width: number;
  depth: number;
  floorMaterial: FloorMaterialType;
  /** Label anchor override */
  labelX?: number;
  labelZ?: number;
}

export type FurnitureType =
  | 'sectional_sofa'
  | 'sofa_3seat'
  | 'armchair'
  | 'coffee_table'
  | 'side_table'
  | 'tv_console'
  | 'dining_table'
  | 'kitchen_island'
  | 'kitchen_counter'
  | 'fridge'
  | 'bed_queen'
  | 'bed_daybed'
  | 'nightstand'
  | 'wardrobe'
  | 'bed_bench'
  | 'desk_set'
  | 'bookshelf'
  | 'bathtub'
  | 'shower_enclosure'
  | 'vanity'
  | 'vanity_double'
  | 'toilet'
  | 'rug'
  | 'plant_tall'
  | 'plant_pot'
  | 'patio_lounger'
  | 'planter_box'
  | 'entry_bench'
  | 'wall_art'
  | 'floor_lamp';

export interface FurnitureDef {
  id: string;
  type: FurnitureType;
  x: number;
  z: number;
  /** Rotation in radians around +Y */
  rotation?: number;
  /** Optional width/depth override for rugs, counters, wardrobes, planter boxes */
  width?: number;
  depth?: number;
  /** Optional Y elevation (for wall art) */
  y?: number;
  /** Optional color accent hex */
  color?: string;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface FloorPlanDef {
  id: string;
  name: string;
  subtitle: string;
  width: number;
  depth: number;
  totalAreaSqm: number;
  wallHeight: number;
  slabThickness: number;
  rooms: RoomDef[];
  walls: WallDef[];
  furniture: FurnitureDef[];
  presets: CameraPreset[];
}

export interface UploadedPlanState {
  id: string;
  name: string;
  imageUrl: string;
  widthPx: number;
  heightPx: number;
  aspect: number;
  /** Luminance threshold 0..255 */
  threshold: number;
  /** True if plan has light walls on dark background */
  invert: boolean;
  /** Overlay opacity of original blueprint on floor slab (0..1) */
  overlayOpacity: number;
  /** Physical width represented in meters */
  worldWidth: number;
  /** Extracted merged wall rectangles in normalized image coords [0..1] */
  rects: Array<{ x: number; y: number; w: number; h: number }>;
}

export interface ProjectedLabel {
  id: string;
  name: string;
  area: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface SelectedRoomInfo {
  id: string;
  name: string;
  width: number;
  depth: number;
  areaSqm: number;
  floorLabel: string;
}
