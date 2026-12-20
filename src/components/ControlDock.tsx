import { useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  SlidersHorizontal,
  Sofa,
  Upload,
  Video,
} from 'lucide-react';
import { CameraPreset, FloorPlanDef, LightingMode, UploadedPlanState } from '../floorplan/types';

interface ControlDockProps {
  samplePlans: FloorPlanDef[];
  activePlanId: string;
  onSelectPlan: (id: string) => void;
  onSelectTwinTowers?: () => void;
  uploadedPlan: UploadedPlanState | null;
  onUploadFile: (file: File) => void;
  presets: CameraPreset[];
  activePresetId: string;
  onSelectPreset: (preset: CameraPreset) => void;
  lightingMode: LightingMode;
  onChangeLighting: (mode: LightingMode) => void;
  wallScale: number;
  onChangeWallScale: (value: number) => void;
  showFurniture: boolean;
  onToggleFurniture: () => void;
  onUpdateUploaded: (patch: Partial<Pick<UploadedPlanState, 'threshold' | 'invert' | 'overlayOpacity'>>) => void;
  onResetView: () => void;
  onExportPng: () => void;
  onOpenAr: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function ControlDock({
  samplePlans,
  activePlanId,
  onSelectPlan,
  onSelectTwinTowers,
  uploadedPlan,
  onUploadFile,
  presets,
  activePresetId,
  onSelectPreset,
  lightingMode,
  onChangeLighting,
  wallScale,
  onChangeWallScale,
  showFurniture,
  onToggleFurniture,
  onUpdateUploaded,
  onResetView,
  onExportPng,
  onOpenAr,
  collapsed,
  onToggleCollapsed,
}: ControlDockProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isDark = lightingMode === 'evening';
  const isUploaded = Boolean(uploadedPlan && activePlanId === uploadedPlan.id);

  // Solid / rgba surfaces only (no backdrop-blur over WebGL canvas)
  const panelCls = isDark
    ? 'bg-[#1a1d24]/95 border border-white/12 text-[#f2efe9] shadow-[0_12px_32px_rgba(0,0,0,0.45)]'
    : 'bg-[#faf8f4]/96 border border-[#1f2023]/12 text-[#1f2023] shadow-[0_10px_28px_rgba(24,22,18,0.12)]';

  const subtleBtn = (active: boolean) =>
    active
      ? isDark
        ? 'bg-[#f2efe9] text-[#1a1d24]'
        : 'bg-[#1f2023] text-[#faf8f4]'
      : isDark
        ? 'text-white/75 hover:bg-white/10 hover:text-white'
        : 'text-[#4f5157] hover:bg-[#1f2023]/7 hover:text-[#1f2023]';

  const dividerCls = isDark ? 'bg-white/12' : 'bg-[#1f2023]/12';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Collapse / Expand toggle chip attached cleanly to top edge of dock */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className={`pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
          isDark
            ? 'bg-[#1a1d24]/92 text-white/80 border border-white/12 hover:text-white'
            : 'bg-[#faf8f4]/94 text-[#3b3d42] border border-[#1f2023]/12 hover:text-[#1f2023]'
        }`}
        aria-expanded={!collapsed}
        title="Toggle controls (H)"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Show controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span>Hide controls</span>
          </>
        )}
      </button>

      {/* Collapsible Settings Drawer sitting neatly above dock */}
      {!collapsed && settingsOpen && (
        <div
          className={`pointer-events-auto mb-2 w-full max-w-[680px] rounded-xl px-4 py-3 ${panelCls}`}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Wall cutaway height */}
            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className={isDark ? 'text-white/75' : 'text-[#52545a]'}>Wall height</span>
                <span className="font-mono-nums font-medium">{Math.round(wallScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1.0}
                step={0.05}
                value={wallScale}
                onChange={(e) => onChangeWallScale(parseFloat(e.target.value))}
                className={`studio-slider w-full ${isDark ? 'studio-slider-dark' : ''}`}
              />
            </label>

            {/* Scene display toggles */}
            {!isUploaded ? (
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={onToggleFurniture}
                  className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    showFurniture
                      ? isDark
                        ? 'border-white/25 bg-white/15 text-white'
                        : 'border-[#1f2023]/20 bg-[#1f2023]/8 text-[#1f2023]'
                      : isDark
                        ? 'border-white/10 text-white/55 hover:text-white'
                        : 'border-[#1f2023]/10 text-[#666870] hover:text-[#1f2023]'
                  }`}
                >
                  <Sofa className="h-3.5 w-3.5" />
                  <span>{showFurniture ? 'Hide furniture' : 'Show furniture'}</span>
                </button>
              </div>
            ) : (
              uploadedPlan && (
                <label className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={isDark ? 'text-white/75' : 'text-[#52545a]'}>Plan overlay</span>
                    <span className="font-mono-nums font-medium">
                      {Math.round(uploadedPlan.overlayOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={uploadedPlan.overlayOpacity}
                    onChange={(e) => onUpdateUploaded({ overlayOpacity: parseFloat(e.target.value) })}
                    className={`studio-slider w-full ${isDark ? 'studio-slider-dark' : ''}`}
                  />
                </label>
              )
            )}

            {/* Uploaded blueprint wall extraction tuning */}
            {isUploaded && uploadedPlan && (
              <>
                <label className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={isDark ? 'text-white/75' : 'text-[#52545a]'}>Wall threshold</span>
                    <span className="font-mono-nums font-medium">{uploadedPlan.threshold}</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={220}
                    step={4}
                    value={uploadedPlan.threshold}
                    onChange={(e) => onUpdateUploaded({ threshold: parseInt(e.target.value, 10) })}
                    className={`studio-slider w-full ${isDark ? 'studio-slider-dark' : ''}`}
                  />
                </label>

                <div className="flex items-end gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateUploaded({ invert: !uploadedPlan.invert })}
                    className={`flex h-8 flex-1 items-center justify-center rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      uploadedPlan.invert
                        ? isDark
                          ? 'border-white/25 bg-white/15 text-white'
                          : 'border-[#1f2023]/20 bg-[#1f2023]/8 text-[#1f2023]'
                        : isDark
                          ? 'border-white/10 text-white/65 hover:text-white'
                          : 'border-[#1f2023]/10 text-[#5d5f66] hover:text-[#1f2023]'
                    }`}
                  >
                    {uploadedPlan.invert ? 'Light-on-dark plan' : 'Dark-on-light plan'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main unified horizontal bottom control dock */}
      <div
        className={`pointer-events-auto flex max-w-[min(960px,95vw)] items-center gap-1.5 overflow-x-auto rounded-2xl px-2.5 py-2 transition-all duration-200 ${panelCls} ${
          collapsed ? 'pointer-events-none translate-y-[125%] opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Upload floor plan image + Camera VR / AR launch buttons */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              isDark
                ? 'bg-[#c5a264] text-[#15171c] hover:bg-[#d1b177]'
                : 'bg-[#1f2023] text-[#faf8f4] hover:bg-[#34363c]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload plan</span>
          </button>
          <button
            type="button"
            onClick={onOpenAr}
            className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              isDark
                ? 'border-[#d6b16c]/60 text-[#f2d699] hover:bg-[#d6b16c]/15'
                : 'border-[#1f2023]/25 bg-[#ece8df] text-[#1f2023] hover:bg-[#e1dcd1]'
            }`}
            title="Open Camera VR / AR area view"
          >
            <Video className="h-3.5 w-3.5" />
            <span>Camera VR</span>
          </button>
        </div>

        <div className={`mx-1 h-5 w-px shrink-0 ${dividerCls}`} />

        {/* Scene & floor plan selector */}
        <div className="flex shrink-0 items-center gap-1">
          {onSelectTwinTowers && (
            <button
              type="button"
              onClick={onSelectTwinTowers}
              className={`h-8 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${subtleBtn(
                false,
              )}`}
            >
              Twin Towers
            </button>
          )}
          {samplePlans.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPlan(p.id)}
              className={`h-8 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${subtleBtn(
                activePlanId === p.id,
              )}`}
            >
              {p.id === 'courtyard' ? 'Courtyard' : 'Loft'}
            </button>
          ))}
          {uploadedPlan && (
            <button
              type="button"
              onClick={() => onSelectPlan(uploadedPlan.id)}
              className={`h-8 max-w-[130px] truncate rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${subtleBtn(
                activePlanId === uploadedPlan.id,
              )}`}
              title={uploadedPlan.name}
            >
              {uploadedPlan.name}
            </button>
          )}
        </div>

        <div className={`mx-1 h-5 w-px shrink-0 ${dividerCls}`} />

        {/* Camera preset buttons */}
        <div className="flex shrink-0 items-center gap-1">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              className={`h-8 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${subtleBtn(
                activePresetId === preset.id,
              )}`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className={`mx-1 h-5 w-px shrink-0 ${dividerCls}`} />

        {/* Lighting / Model Style switcher */}
        <div className="flex shrink-0 items-center gap-1">
          {(['daylight', 'evening', 'clay'] as LightingMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeLighting(mode)}
              className={`h-8 rounded-lg px-2.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${subtleBtn(
                lightingMode === mode,
              )}`}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className={`mx-1 h-5 w-px shrink-0 ${dividerCls}`} />

        {/* Compact action icons */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${subtleBtn(
              settingsOpen,
            )}`}
            aria-label="Scene settings"
            title="Wall height, furniture, labels"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetView}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${subtleBtn(
              false,
            )}`}
            aria-label="Reset camera"
            title="Reset view"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onExportPng}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${subtleBtn(
              false,
            )}`}
            aria-label="Save snapshot"
            title="Export PNG snapshot"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
