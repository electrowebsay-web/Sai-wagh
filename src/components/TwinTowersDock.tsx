import { useState } from 'react';
import {
  Building2,
  Camera,
  ChevronDown,
  ChevronUp,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Sunset,
  Trees,
} from 'lucide-react';
import { FloorPlanDef } from '../floorplan/types';
import { TowerLightingMode, TowerPreset } from '../twintowers/buildTwinTowers';

interface TwinTowersDockProps {
  samplePlans: FloorPlanDef[];
  onSwitchToFloorPlan: (planId: string) => void;
  presets: TowerPreset[];
  activePresetId: string;
  onSelectPreset: (preset: TowerPreset) => void;
  lightingMode: TowerLightingMode;
  onChangeLighting: (mode: TowerLightingMode) => void;
  showTrees: boolean;
  onToggleTrees: () => void;
  showContext: boolean;
  onToggleContext: () => void;
  onResetView: () => void;
  onExportPng: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

const LIGHTING_OPTIONS: Array<{
  mode: TowerLightingMode;
  label: string;
  Icon: typeof Sun;
}> = [
  { mode: 'day', label: 'Day', Icon: Sun },
  { mode: 'twilight', label: 'Twilight', Icon: Sunset },
  { mode: 'night', label: 'Night', Icon: Moon },
];

export function TwinTowersDock({
  samplePlans,
  onSwitchToFloorPlan,
  presets,
  activePresetId,
  onSelectPreset,
  lightingMode,
  onChangeLighting,
  showTrees,
  onToggleTrees,
  showContext,
  onToggleContext,
  onResetView,
  onExportPng,
  collapsed,
  onToggleCollapsed,
}: TwinTowersDockProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const isDark = lightingMode !== 'day';

  // Solid / rgba surfaces only (no backdrop-blur over WebGL canvas)
  const panelCls = isDark
    ? 'bg-[#131823]/94 border border-white/14 text-[#f2efe9] shadow-[0_12px_32px_rgba(0,0,0,0.52)]'
    : 'bg-[#faf8f4]/96 border border-[#1f2023]/12 text-[#1f2023] shadow-[0_10px_28px_rgba(24,22,18,0.12)]';

  const subtleBtn = (active: boolean) =>
    active
      ? isDark
        ? 'bg-[#f2efe9] text-[#131823]'
        : 'bg-[#1f2023] text-[#faf8f4]'
      : isDark
        ? 'text-white/75 hover:bg-white/10 hover:text-white'
        : 'text-[#4f5157] hover:bg-[#1f2023]/7 hover:text-[#1f2023]';

  const dividerCls = isDark ? 'bg-white/14' : 'bg-[#1f2023]/12';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-3">
      {/* Collapse / Expand toggle chip */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className={`pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
          isDark
            ? 'bg-[#131823]/92 text-white/82 border border-white/14 hover:text-white'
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

      {/* Collapsible Settings Drawer */}
      {!collapsed && settingsOpen && (
        <div
          className={`pointer-events-auto mb-2 w-full max-w-[440px] rounded-xl px-3.5 py-3 ${panelCls}`}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onToggleTrees}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                showTrees
                  ? isDark
                    ? 'border-[#d6b16c]/45 bg-[#d6b16c]/16 text-[#f6dfb0]'
                    : 'border-[#1f2023]/20 bg-[#1f2023]/8 text-[#1f2023]'
                  : isDark
                    ? 'border-white/10 text-white/55 hover:text-white'
                    : 'border-[#1f2023]/10 text-[#666870] hover:text-[#1f2023]'
              }`}
            >
              <Trees className="h-3.5 w-3.5" />
              <span>{showTrees ? 'Trees on' : 'Trees off'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleContext}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                showContext
                  ? isDark
                    ? 'border-[#d6b16c]/45 bg-[#d6b16c]/16 text-[#f6dfb0]'
                    : 'border-[#1f2023]/20 bg-[#1f2023]/8 text-[#1f2023]'
                  : isDark
                    ? 'border-white/10 text-white/55 hover:text-white'
                    : 'border-[#1f2023]/10 text-[#666870] hover:text-[#1f2023]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>{showContext ? 'City context on' : 'City context off'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main unified horizontal bottom control dock */}
      <div
        className={`pointer-events-auto flex max-w-[min(980px,95vw)] items-center gap-1.5 overflow-x-auto rounded-2xl px-2.5 py-2 transition-all duration-200 ${panelCls} ${
          collapsed ? 'pointer-events-none translate-y-[125%] opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Lighting mode switcher — prominently placed for Day / Twilight / Night */}
        <div className="flex shrink-0 items-center gap-1">
          {LIGHTING_OPTIONS.map(({ mode, label, Icon }) => {
            const active = lightingMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeLighting(mode)}
                className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? mode === 'night'
                      ? 'bg-[#d6b16c] text-[#111622]'
                      : isDark
                        ? 'bg-[#f2efe9] text-[#131823]'
                        : 'bg-[#1f2023] text-[#faf8f4]'
                    : isDark
                      ? 'text-white/75 hover:bg-white/10 hover:text-white'
                      : 'text-[#4f5157] hover:bg-[#1f2023]/7 hover:text-[#1f2023]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className={`mx-1 h-5 w-px shrink-0 ${dividerCls}`} />

        {/* Camera angle presets */}
        <div className="flex shrink-0 items-center gap-1">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              className={`h-8 shrink-0 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${subtleBtn(
                activePresetId === preset.id,
              )}`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className={`mx-1 h-5 w-px shrink-0 ${dividerCls}`} />

        {/* Scene switcher: Twin Towers + existing floor plans */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            className={`h-8 shrink-0 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${subtleBtn(
              true,
            )}`}
            aria-current="page"
          >
            Twin Towers
          </button>
          {samplePlans.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSwitchToFloorPlan(p.id)}
              className={`h-8 shrink-0 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${subtleBtn(
                false,
              )}`}
            >
              {p.id === 'courtyard' ? 'Courtyard' : 'Loft'}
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
            title="Trees and city context"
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
