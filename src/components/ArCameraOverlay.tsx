import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Compass,
  Footprints,
  RefreshCw,
  X,
} from 'lucide-react';
import { ArFootprintMetrics, ArSubMode } from '../floorplan/arHelpers';

interface ArCameraOverlayProps {
  metrics: ArFootprintMetrics;
  targetSqFt: number;
  onChangeTargetSqFt: (val: number) => void;
  arSubMode: ArSubMode;
  onChangeSubMode: (mode: ArSubMode) => void;
  cameraStatus: 'requesting' | 'live' | 'fallback';
  cameraMessage: string | null;
  onFlipCamera: () => void;
  gyroEnabled: boolean;
  onToggleGyro: () => void;
  onStepWalk: (forward: number, strafe: number) => void;
  onExit: () => void;
}

const AREA_PRESETS = [500, 1000, 1500, 2000];

export function ArCameraOverlay({
  metrics,
  targetSqFt,
  onChangeTargetSqFt,
  arSubMode,
  onChangeSubMode,
  cameraStatus,
  cameraMessage,
  onFlipCamera,
  gyroEnabled,
  onToggleGyro,
  onStepWalk,
  onExit,
}: ArCameraOverlayProps) {
  return (
    <>
      {/* Minimal top-right Exit + Flip Camera actions */}
      <div className="pointer-events-auto fixed right-5 top-5 z-30 flex items-center gap-2">
        {cameraStatus === 'live' && (
          <button
            type="button"
            onClick={onFlipCamera}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#15181f]/90 px-3 text-xs font-medium text-[#f4f1eb] hover:bg-[#1f242e]"
            title="Switch front/rear camera"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Flip</span>
          </button>
        )}
        <button
          type="button"
          onClick={onToggleGyro}
          className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
            gyroEnabled
              ? 'border-[#d6b16c] bg-[#d6b16c] text-[#15181f]'
              : 'border-white/15 bg-[#15181f]/90 text-[#f4f1eb] hover:bg-[#1f242e]'
          }`}
          title="Toggle phone motion tracking"
        >
          <Compass className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Motion</span>
        </button>
        <button
          type="button"
          onClick={onExit}
          className="flex h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-[#15181f]/92 px-3 text-xs font-semibold text-white hover:bg-[#242934]"
        >
          <X className="h-3.5 w-3.5" />
          <span>Exit VR</span>
        </button>
      </div>

      {/* Subtle status notice when device camera is unavailable or denied */}
      {cameraStatus === 'fallback' && cameraMessage && (
        <div className="pointer-events-none fixed left-1/2 top-5 z-30 -translate-x-1/2 rounded-lg border border-white/15 bg-[#15181f]/90 px-3.5 py-1.5 text-[11px] font-medium text-[#f2ede4]">
          {cameraMessage}
        </div>
      )}

      {/* Touch-friendly step controls when inside 1:1 VR Walkthrough */}
      {arSubMode === 'walk' && (
        <div className="pointer-events-auto fixed bottom-36 right-5 z-30 grid grid-cols-3 gap-1.5 sm:bottom-28">
          <div />
          <button
            type="button"
            onClick={() => onStepWalk(1, 0)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/18 bg-[#15181f]/88 text-white active:bg-[#d6b16c] active:text-[#15181f]"
            aria-label="Step forward"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />
          <button
            type="button"
            onClick={() => onStepWalk(0, -1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/18 bg-[#15181f]/88 text-white active:bg-[#d6b16c] active:text-[#15181f]"
            aria-label="Step left"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onStepWalk(-1, 0)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/18 bg-[#15181f]/88 text-white active:bg-[#d6b16c] active:text-[#15181f]"
            aria-label="Step back"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onStepWalk(0, 1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/18 bg-[#15181f]/88 text-white active:bg-[#d6b16c] active:text-[#15181f]"
            aria-label="Step right"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Compact bottom AR Area-Scale & View Switch dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex flex-col items-center px-3">
        <div className="pointer-events-auto flex w-full max-w-[780px] flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/14 bg-[#15181f]/94 px-3.5 py-2.5 text-[#f4f1eb] shadow-[0_14px_36px_rgba(0,0,0,0.5)]">
          {/* Calculated real-world footprint readout */}
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <span className="font-mono-nums text-[#e6be72]">
                {Math.round(metrics.targetSqFt).toLocaleString()} sq ft
              </span>
              <span className="text-white/35">·</span>
              <span className="font-mono-nums text-white/85">
                {metrics.widthFt.toFixed(1)} × {metrics.depthFt.toFixed(1)} ft
              </span>
            </div>
            <div className="text-[11px] text-white/55">
              {arSubMode === 'walk'
                ? '1:1 eye-level · drag or use arrow keys'
                : `AR scale ×${metrics.scaleFactor.toFixed(2)} · drag to position`}
            </div>
          </div>

          {/* Target Area presets + custom numeric input */}
          <div className="flex items-center gap-1">
            {AREA_PRESETS.map((sq) => (
              <button
                key={sq}
                type="button"
                onClick={() => onChangeTargetSqFt(sq)}
                className={`h-8 rounded-lg px-2.5 font-mono-nums text-xs font-medium transition-colors whitespace-nowrap ${
                  Math.round(targetSqFt) === sq
                    ? 'bg-[#e6be72] text-[#15181f]'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {sq}
              </button>
            ))}
            <input
              type="number"
              min={200}
              max={6000}
              step={50}
              value={targetSqFt}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n) && n >= 100) onChangeTargetSqFt(Math.min(10000, n));
              }}
              aria-label="Target area in square feet"
              className="ml-1 h-8 w-20 rounded-lg border border-white/15 bg-white/8 px-2 text-center font-mono-nums text-xs text-white outline-none focus:border-[#e6be72]"
            />
          </div>

          {/* AR Tabletop vs 1:1 VR Walk toggle */}
          <div className="flex items-center gap-1 rounded-lg bg-white/8 p-0.5">
            <button
              type="button"
              onClick={() => onChangeSubMode('tabletop')}
              className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                arSubMode === 'tabletop'
                  ? 'bg-[#f4f1eb] text-[#15181f]'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>AR View</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSubMode('walk')}
              className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                arSubMode === 'walk'
                  ? 'bg-[#f4f1eb] text-[#15181f]'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <Footprints className="h-3.5 w-3.5" />
              <span>VR Walk</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
