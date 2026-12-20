import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, X } from 'lucide-react';
import { ArCameraOverlay } from './components/ArCameraOverlay';
import { ControlDock } from './components/ControlDock';
import { FloorPlanViewport, ViewportHandle } from './components/FloorPlanViewport';
import { TwinTowersDock } from './components/TwinTowersDock';
import { TwinTowersViewport, TwinTowersViewportHandle } from './components/TwinTowersViewport';
import { ArSubMode, computeArFootprint } from './floorplan/arHelpers';
import { extractWallsFromImage, loadImageElement, processUploadedFloorPlanFile } from './floorplan/imageExtruder';
import { SAMPLE_PLANS } from './floorplan/samplePlans';
import {
  CameraPreset,
  LightingMode,
  SelectedRoomInfo,
  UploadedPlanState,
} from './floorplan/types';
import {
  HoveredFloorInfo,
  TOWER_PRESETS,
  TowerLightingMode,
  TowerPreset,
} from './twintowers/buildTwinTowers';

const UPLOADED_PRESETS: CameraPreset[] = [
  { id: 'hero', label: 'Hero', position: [13.5, 12.8, 14.5], target: [0, 0.2, 0] },
  { id: 'top', label: 'Top', position: [0, 21.5, 1.8], target: [0, 0, 0] },
];

type ActiveView = 'towers' | 'floorplan';

export default function App() {
  const viewportRef = useRef<ViewportHandle | null>(null);
  const towerRef = useRef<TwinTowersViewportHandle | null>(null);

  // Default to the Twin Towers 3D model view
  const [activeView, setActiveView] = useState<ActiveView>('towers');
  const [towerLighting, setTowerLighting] = useState<TowerLightingMode>('twilight');
  const [towerPresetId, setTowerPresetId] = useState<string>('hero');
  const [showTrees, setShowTrees] = useState<boolean>(true);
  const [showContext, setShowContext] = useState<boolean>(true);
  const [hoveredFloor, setHoveredFloor] = useState<HoveredFloorInfo | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<HoveredFloorInfo | null>(null);

  const [activePlanId, setActivePlanId] = useState<string>(SAMPLE_PLANS[0].id);
  const [uploadedPlan, setUploadedPlan] = useState<UploadedPlanState | null>(null);
  const [lightingMode, setLightingMode] = useState<LightingMode>('daylight');
  const [activePresetId, setActivePresetId] = useState<string>('hero');
  const [wallScale, setWallScale] = useState<number>(1.0);
  const [showFurniture, setShowFurniture] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [selectedRoom, setSelectedRoom] = useState<SelectedRoomInfo | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Camera VR / AR real-world area-scaling state (defaults to 1,000 sq ft)
  const [arActive, setArActive] = useState<boolean>(false);
  const [arSubMode, setArSubMode] = useState<ArSubMode>('tabletop');
  const [targetSqFt, setTargetSqFt] = useState<number>(1000);
  const [arFacing, setArFacing] = useState<'environment' | 'user'>('environment');
  const [gyroEnabled, setGyroEnabled] = useState<boolean>(false);
  const [cameraStatus, setCameraStatus] = useState<'requesting' | 'live' | 'fallback'>('fallback');
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);

  const isUploadedActive = Boolean(uploadedPlan && activePlanId === uploadedPlan.id);

  const activeSamplePlan = useMemo(() => {
    if (isUploadedActive) return null;
    return SAMPLE_PLANS.find((p) => p.id === activePlanId) ?? SAMPLE_PLANS[0];
  }, [activePlanId, isUploadedActive]);

  const arMetrics = useMemo(() => {
    const wM = isUploadedActive
      ? uploadedPlan?.worldWidth ?? 14.0
      : activeSamplePlan?.width ?? 14.4;
    const dM = isUploadedActive
      ? (uploadedPlan?.worldWidth ?? 14.0) / Math.max(0.25, uploadedPlan?.aspect ?? 1.33)
      : activeSamplePlan?.depth ?? 10.6;
    return computeArFootprint(wM, dM, targetSqFt);
  }, [isUploadedActive, uploadedPlan, activeSamplePlan, targetSqFt]);

  const presets = isUploadedActive
    ? UPLOADED_PRESETS
    : activeSamplePlan?.presets ?? SAMPLE_PLANS[0].presets;

  const handleBackToTowers = useCallback(() => {
    setSelectedRoom(null);
    setSelectedFloor(null);
    setHoveredFloor(null);
    setActiveView('towers');
  }, []);

  const handleStepFloor = useCallback((delta: number) => {
    setSelectedFloor((prev) => {
      if (!prev) return prev;
      const nextFloor = Math.max(1, Math.min(prev.totalFloors, prev.floor + delta));
      if (nextFloor === prev.floor) return prev;
      return {
        ...prev,
        floor: nextFloor,
        unitCode: `${prev.tower}-${nextFloor}01`,
      };
    });
  }, []);

  // Keyboard shortcuts: 'H' toggles dock, 'Esc' exits floor flat view, Up/Down step floors
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape' && activeView === 'floorplan' && selectedFloor && !arActive) {
        handleBackToTowers();
      } else if (activeView === 'floorplan' && selectedFloor && !arActive) {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          handleStepFloor(1);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          handleStepFloor(-1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, selectedFloor, arActive, handleBackToTowers, handleStepFloor]);

  const handleSelectBuildingFloor = useCallback((info: HoveredFloorInfo) => {
    setHoveredFloor(null);
    setSelectedFloor(info);
    setSelectedRoom(null);
    setActiveView('floorplan');
    setActivePlanId(info.planId);
    setActivePresetId('hero');
    setWallScale(1.0);
    const targetPlan = SAMPLE_PLANS.find((p) => p.id === info.planId);
    const hero = targetPlan ? targetPlan.presets[0] : UPLOADED_PRESETS[0];
    viewportRef.current?.flyToPreset(hero);
  }, []);

  const handleSelectPlan = useCallback((id: string) => {
    setSelectedFloor(null);
    setActiveView('floorplan');
    setActivePlanId(id);
    setSelectedRoom(null);
    setActivePresetId('hero');
    const targetPlan = SAMPLE_PLANS.find((p) => p.id === id);
    const hero = targetPlan ? targetPlan.presets[0] : UPLOADED_PRESETS[0];
    viewportRef.current?.flyToPreset(hero);
  }, []);

  const handleSelectPreset = useCallback((preset: CameraPreset) => {
    setActivePresetId(preset.id);
    viewportRef.current?.flyToPreset(preset);
  }, []);

  const handleSelectTowerPreset = useCallback((preset: TowerPreset) => {
    setTowerPresetId(preset.id);
    towerRef.current?.flyToPreset(preset);
  }, []);

  const handleResetTowerView = useCallback(() => {
    const hero = TOWER_PRESETS[0];
    setTowerPresetId(hero.id);
    towerRef.current?.flyToPreset(hero);
  }, []);

  const handleExportTowerPng = useCallback(() => {
    const dataUrl = towerRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `twin-towers-${towerLighting}.png`;
    link.href = dataUrl;
    link.click();
  }, [towerLighting]);

  const handleResetView = useCallback(() => {
    const hero = presets[0];
    setActivePresetId(hero.id);
    setWallScale(1.0);
    viewportRef.current?.flyToPreset(hero);
  }, [presets]);

  const handleUploadFile = useCallback(async (file: File) => {
    setUploadError(null);
    try {
      const processed = await processUploadedFloorPlanFile(file);
      setUploadedPlan(processed);
      setActiveView('floorplan');
      setActivePlanId(processed.id);
      setSelectedRoom(null);
      setWallScale(1.0);
      setActivePresetId('hero');
      viewportRef.current?.flyToPreset(UPLOADED_PRESETS[0]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to read that image.');
    }
  }, []);

  const handleUpdateUploaded = useCallback(
    async (patch: Partial<Pick<UploadedPlanState, 'threshold' | 'invert' | 'overlayOpacity'>>) => {
      if (!uploadedPlan) return;
      const next = { ...uploadedPlan, ...patch };
      if (patch.threshold !== undefined || patch.invert !== undefined) {
        try {
          const img = await loadImageElement(uploadedPlan.imageUrl);
          const result = extractWallsFromImage(img, next.threshold, next.invert);
          next.rects = result.rects;
        } catch {
          // Keep previous wall geometry if re-extraction fails
        }
      }
      setUploadedPlan(next);
    },
    [uploadedPlan],
  );

  const handleExportPng = useCallback(() => {
    const dataUrl = viewportRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `${isUploadedActive ? uploadedPlan?.name ?? 'floorplan' : activeSamplePlan?.id ?? 'floorplan'}-3d.png`;
    link.href = dataUrl;
    link.click();
  }, [activeSamplePlan, isUploadedActive, uploadedPlan]);

  const handleCameraStatus = useCallback(
    (status: 'requesting' | 'live' | 'fallback', message: string | null) => {
      setCameraStatus(status);
      setCameraMessage(message);
    },
    [],
  );

  const handleToggleGyro = useCallback(async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
      return;
    }
    const devOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOrient?.requestPermission === 'function') {
      try {
        const res = await devOrient.requestPermission();
        if (res === 'granted') setGyroEnabled(true);
      } catch {
        setGyroEnabled(false);
      }
      return;
    }
    setGyroEnabled(true);
  }, [gyroEnabled]);

  const isTowers = activeView === 'towers';
  const isDark = isTowers ? towerLighting !== 'day' : lightingMode === 'evening' || arActive;

  const titleName = isTowers
    ? 'Twin Towers'
    : selectedFloor
      ? `${selectedFloor.towerName} · Floor ${selectedFloor.floor}`
      : isUploadedActive
        ? uploadedPlan?.name ?? 'Uploaded Plan'
        : activeSamplePlan?.name ?? 'Plano 3D';

  const titleMeta = isTowers
    ? 'G+P1+21 & G+P1+22 Floors · Hover or click any floor'
    : arActive
      ? `${Math.round(arMetrics.targetSqFt).toLocaleString()} sq ft · ${arMetrics.widthFt.toFixed(1)} × ${arMetrics.depthFt.toFixed(1)} ft`
      : selectedFloor
        ? `Unit ${selectedFloor.unitCode} · Level ${selectedFloor.floor} of ${selectedFloor.totalFloors} · ${activeSamplePlan?.totalAreaSqm.toFixed(1) ?? ''} m²`
        : isUploadedActive
          ? `${uploadedPlan?.rects.length ?? 0} wall segments · Extruded from image`
          : `${activeSamplePlan?.subtitle ?? ''} · ${activeSamplePlan?.totalAreaSqm.toFixed(1) ?? ''} m²`;

  return (
    <main className="relative h-screen w-screen overflow-hidden">
      {/* Full-viewport 3D architectural stage */}
      {isTowers ? (
        <TwinTowersViewport
          ref={towerRef}
          lightingMode={towerLighting}
          showTrees={showTrees}
          showContext={showContext}
          onHoverFloor={setHoveredFloor}
          onSelectFloor={handleSelectBuildingFloor}
        />
      ) : (
        <FloorPlanViewport
          ref={viewportRef}
          activePlan={activeSamplePlan}
          uploadedPlan={isUploadedActive ? uploadedPlan : null}
          lightingMode={lightingMode}
          wallScale={wallScale}
          showFurniture={showFurniture}
          arActive={arActive}
          arSubMode={arSubMode}
          arScaleFactor={arMetrics.scaleFactor}
          arFacing={arFacing}
          gyroEnabled={gyroEnabled}
          onCameraStatus={handleCameraStatus}
          onSelectRoom={setSelectedRoom}
          onDropFile={handleUploadFile}
        />
      )}

      {/* Minimal unboxed top-left architectural title & metadata */}
      <header className="pointer-events-none fixed left-6 top-5 z-10 max-w-sm">
        <h1
          className={`text-lg font-semibold tracking-tight leading-snug ${
            isDark ? 'text-[#f4f1eb]' : 'text-[#1d1e22]'
          }`}
        >
          {titleName}
        </h1>
        <p
          className={`font-mono-nums text-[11px] leading-snug ${
            isDark ? 'text-white/65' : 'text-[#4c4f57]'
          }`}
        >
          {titleMeta}
        </p>

        {/* Live hovered floor indicator when pointing at any floor on Twin Towers */}
        {isTowers && hoveredFloor && (
          <div
            className={`mt-2 inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
              isDark
                ? 'border-red-500/45 bg-[#1b1419]/92 text-[#fdecee]'
                : 'border-red-500/40 bg-[#fff5f5]/95 text-[#7f1d1d]'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-red-500" />
            <span className="font-semibold">{hoveredFloor.towerName}</span>
            <span className="opacity-40">·</span>
            <span className="font-mono-nums">
              Floor {hoveredFloor.floor} / {hoveredFloor.totalFloors}
            </span>
            <span className="opacity-40">·</span>
            <span className="text-[11px] opacity-80">Click for 3D flat</span>
          </div>
        )}

        {/* Quick Back & Floor Stepper bar when inspecting a building floor's 3D map */}
        {!isTowers && selectedFloor && !arActive && (
          <div className="pointer-events-auto mt-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleBackToTowers}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                isDark
                  ? 'border-white/14 bg-[#1a1d24]/94 text-[#f2efe9] hover:bg-[#262a34]'
                  : 'border-[#1f2023]/14 bg-[#faf8f4]/96 text-[#1f2023] hover:bg-[#eeebe4]'
              }`}
              title="Back to Twin Towers (Esc)"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Towers</span>
            </button>
            <div
              className={`inline-flex h-8 items-center rounded-lg border ${
                isDark
                  ? 'border-white/14 bg-[#1a1d24]/94 text-[#f2efe9]'
                  : 'border-[#1f2023]/14 bg-[#faf8f4]/96 text-[#1f2023]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleStepFloor(-1)}
                disabled={selectedFloor.floor <= 1}
                className="flex h-full w-7 items-center justify-center rounded-l-lg disabled:opacity-35 hover:bg-black/10"
                aria-label="Previous floor"
                title="Floor down (ArrowDown)"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 font-mono-nums text-[11px] font-semibold">
                F{selectedFloor.floor}/{selectedFloor.totalFloors}
              </span>
              <button
                type="button"
                onClick={() => handleStepFloor(1)}
                disabled={selectedFloor.floor >= selectedFloor.totalFloors}
                className="flex h-full w-7 items-center justify-center rounded-r-lg disabled:opacity-35 hover:bg-black/10"
                aria-label="Next floor"
                title="Floor up (ArrowUp)"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Quiet inline room readout when user clicks any room in floor plan mode */}
        {!isTowers && selectedRoom && (
          <div
            className={`pointer-events-auto mt-2.5 inline-flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-xs ${
              isDark
                ? 'border-white/12 bg-[#1a1d24]/92 text-[#f2efe9]'
                : 'border-[#1f2023]/12 bg-[#faf8f4]/94 text-[#1f2023]'
            }`}
          >
            <span className="font-semibold">{selectedRoom.name}</span>
            <span className={isDark ? 'text-white/35' : 'text-[#1f2023]/30'}>·</span>
            <span className="font-mono-nums text-[11px]">
              {selectedRoom.width.toFixed(1)}×{selectedRoom.depth.toFixed(1)}m ({selectedRoom.areaSqm} m²)
            </span>
            <span className={isDark ? 'text-white/35' : 'text-[#1f2023]/30'}>·</span>
            <span className={`text-[11px] ${isDark ? 'text-white/65' : 'text-[#55575e]'}`}>
              {selectedRoom.floorLabel}
            </span>
            <button
              type="button"
              onClick={() => setSelectedRoom(null)}
              className={`ml-0.5 rounded p-0.5 ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#1f2023]/8'}`}
              aria-label="Clear room selection"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {uploadError && (
          <div className="pointer-events-auto mt-2 inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs text-red-800">
            <span>{uploadError}</span>
            <button
              type="button"
              onClick={() => setUploadError(null)}
              aria-label="Dismiss error"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </header>

      {/* Unified collapsible bottom control dock */}
      {isTowers ? (
        <TwinTowersDock
          samplePlans={SAMPLE_PLANS}
          onSwitchToFloorPlan={handleSelectPlan}
          presets={TOWER_PRESETS}
          activePresetId={towerPresetId}
          onSelectPreset={handleSelectTowerPreset}
          lightingMode={towerLighting}
          onChangeLighting={setTowerLighting}
          showTrees={showTrees}
          onToggleTrees={() => setShowTrees((v) => !v)}
          showContext={showContext}
          onToggleContext={() => setShowContext((v) => !v)}
          onResetView={handleResetTowerView}
          onExportPng={handleExportTowerPng}
          collapsed={dockCollapsed}
          onToggleCollapsed={() => setDockCollapsed((v) => !v)}
        />
      ) : !arActive ? (
        <ControlDock
          samplePlans={SAMPLE_PLANS}
          activePlanId={activePlanId}
          onSelectPlan={handleSelectPlan}
          onSelectTwinTowers={handleBackToTowers}
          uploadedPlan={uploadedPlan}
          onUploadFile={handleUploadFile}
          presets={presets}
          activePresetId={activePresetId}
          onSelectPreset={handleSelectPreset}
          lightingMode={lightingMode}
          onChangeLighting={setLightingMode}
          wallScale={wallScale}
          onChangeWallScale={setWallScale}
          showFurniture={showFurniture}
          onToggleFurniture={() => setShowFurniture((v) => !v)}
          onUpdateUploaded={handleUpdateUploaded}
          onResetView={handleResetView}
          onExportPng={handleExportPng}
          onOpenAr={() => {
            setSelectedRoom(null);
            setArActive(true);
            setArSubMode('tabletop');
          }}
          collapsed={dockCollapsed}
          onToggleCollapsed={() => setDockCollapsed((v) => !v)}
        />
      ) : (
        <ArCameraOverlay
          metrics={arMetrics}
          targetSqFt={targetSqFt}
          onChangeTargetSqFt={setTargetSqFt}
          arSubMode={arSubMode}
          onChangeSubMode={setArSubMode}
          cameraStatus={cameraStatus}
          cameraMessage={cameraMessage}
          onFlipCamera={() => setArFacing((f) => (f === 'environment' ? 'user' : 'environment'))}
          gyroEnabled={gyroEnabled}
          onToggleGyro={handleToggleGyro}
          onStepWalk={(fwd, strafe) => viewportRef.current?.stepWalk(fwd, strafe)}
          onExit={() => {
            setGyroEnabled(false);
            setArActive(false);
            setArSubMode('tabletop');
          }}
        />
      )}
    </main>
  );
}
