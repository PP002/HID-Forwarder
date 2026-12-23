import React, { useRef } from 'react';
import { ChevronDown, ChevronUp, PenTool, Usb } from 'lucide-react';
import {
  WacomButtonMode,
  WacomModelSpec,
  WacomOrientation,
  WacomPenSample,
  WacomPressureCurve,
  WacomState,
} from '../hid/hidTypes';
import { buildNormalizedPenSample } from '../hid/wacomProtocol';
import { LocalizedStrings } from '../i18n/languages';

interface WacomTabletCardProps {
  strings: LocalizedStrings;
  wacomState: WacomState;
  detectedModel: WacomModelSpec | null;
  liveSample: WacomPenSample | null;
  orientation: WacomOrientation;
  pressureCurve: WacomPressureCurve;
  buttonMode: WacomButtonMode;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onToggleStartStop: () => void;
  onSelectOrientation: (orientation: WacomOrientation) => void;
  onSelectPressureCurve: (curve: WacomPressureCurve) => void;
  onSelectButtonMode: (mode: WacomButtonMode) => void;
  onPenSample: (sample: WacomPenSample) => void;
}

export const WacomTabletCard: React.FC<WacomTabletCardProps> = ({
  strings,
  wacomState,
  detectedModel,
  liveSample,
  orientation,
  pressureCurve,
  buttonMode,
  isExpanded,
  onToggleExpand,
  onToggleStartStop,
  onSelectOrientation,
  onSelectPressureCurve,
  onSelectButtonMode,
  onPenSample,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const isRunning = wacomState !== WacomState.STOPPED;
  const isActive = wacomState === WacomState.ACTIVE;

  const showTelemetry = liveSample !== null && isActive;
  const subtitleText = showTelemetry
    ? `${
        liveSample.tipSwitch
          ? strings.wacomStateTip
          : liveSample.inRange
            ? strings.wacomStateHover
            : strings.wacomStateIdle
      }  X:${liveSample.hidX} Y:${liveSample.hidY}  P:${liveSample.hidPressure}`
    : detectedModel?.modelName ?? strings.wacomModelNone;

  const emitFromPointer = (e: React.PointerEvent<HTMLDivElement>, inRange: boolean) => {
    if (!isActive || !detectedModel || !padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(rect.height, 1)));
    const rawX = Math.round(nx * detectedModel.maxX);
    const rawY = Math.round(ny * detectedModel.maxY);
    const isPressed = (e.buttons & 1) !== 0;
    const pressureNorm = isPressed ? (e.pressure > 0 && e.pressure <= 1 ? e.pressure : 0.65) : 0;
    const rawPressure = Math.round(pressureNorm * detectedModel.maxPressure);

    const sample = buildNormalizedPenSample({
      inRange,
      rawTip: isPressed,
      button1: (e.buttons & 2) !== 0,
      button2: (e.buttons & 4) !== 0,
      rawX,
      rawY,
      rawPressure,
      spec: detectedModel,
      orientation,
      pressureCurve,
    });
    onPenSample(sample);
  };

  const orientations: { id: WacomOrientation; label: string }[] = [
    { id: WacomOrientation.LANDSCAPE_0, label: strings.orientLandscape0 },
    { id: WacomOrientation.PORTRAIT_270_USB_TOP, label: strings.orientPortrait270 },
    { id: WacomOrientation.PORTRAIT_90, label: strings.orientPortrait90 },
    { id: WacomOrientation.LANDSCAPE_180, label: strings.orientLandscape180 },
  ];

  const pressureCurves: { id: WacomPressureCurve; label: string }[] = [
    { id: WacomPressureCurve.GAMMA_1_2, label: strings.pressureGamma12 },
    { id: WacomPressureCurve.LINEAR_1_0, label: strings.pressureLinear },
    { id: WacomPressureCurve.LINEAR_INVERTED, label: strings.pressureInverted },
  ];

  const buttonModes: { id: WacomButtonMode; label: string }[] = [
    { id: WacomButtonMode.STYLUS_ONLY, label: strings.btnModeStylusOnly },
    { id: WacomButtonMode.STYLUS_PLUS_SHORTCUTS, label: strings.btnModeShortcuts },
  ];

  return (
    <section
      className={`rounded-xl border bg-[#09090B] px-3.5 py-2.5 ${
        isActive ? 'border-[#10B981]/60' : 'border-[#27272A]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <PenTool className={`h-5 w-5 shrink-0 ${isActive ? 'text-[#34D399]' : 'text-[#22D3EE]'}`} />
          <div className="min-w-0">
            <h2 className="truncate text-[14px] font-bold text-[#FAFAFA]">{strings.wacomTitle}</h2>
            <p
              className={`truncate text-[11px] ${
                isActive ? 'text-white' : 'text-[#A1A1AA]'
              } ${showTelemetry ? 'font-mono' : ''}`}
            >
              {subtitleText}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onToggleStartStop}
            className={`flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-opacity hover:opacity-90 ${
              isRunning ? 'bg-[#F43F5E] text-white' : 'bg-[#22D3EE] text-black'
            }`}
          >
            <Usb className="h-4 w-4 shrink-0" />
            <span>{isRunning ? strings.wacomBtnStop : strings.wacomBtnStart}</span>
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            className="flex h-11 w-10 cursor-pointer items-center justify-center rounded-lg text-[#22D3EE] hover:bg-[#141417]"
            aria-label={strings.cdToggleExpand}
          >
            {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-2.5 space-y-2.5 border-t border-[#27272A] pt-2.5">
          {/* Orientation selector */}
          <div>
            <p className="mb-1.5 text-xs font-bold text-white">{strings.wacomOrientationLabel}</p>
            <div className="flex flex-wrap gap-1.5">
              {orientations.map(({ id, label }) => {
                const selected = orientation === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectOrientation(id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-[#22D3EE] bg-[#22D3EE]/20 text-white'
                        : 'border-[#27272A] bg-transparent text-[#E4E4E7] hover:bg-[#141417]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pressure curve selector */}
          <div>
            <p className="mb-1.5 text-xs font-bold text-white">{strings.wacomPressureLabel}</p>
            <div className="flex flex-wrap gap-1.5">
              {pressureCurves.map(({ id, label }) => {
                const selected = pressureCurve === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectPressureCurve(id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-[#22D3EE] bg-[#22D3EE]/20 text-white'
                        : 'border-[#27272A] bg-transparent text-[#E4E4E7] hover:bg-[#141417]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Barrel button mode selector */}
          <div>
            <p className="mb-1.5 text-xs font-bold text-white">{strings.wacomButtonModeLabel}</p>
            <div className="flex flex-wrap gap-1.5">
              {buttonModes.map(({ id, label }) => {
                const selected = buttonMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectButtonMode(id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-[#22D3EE] bg-[#22D3EE]/20 text-white'
                        : 'border-[#27272A] bg-transparent text-[#E4E4E7] hover:bg-[#141417]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Wacom Digitizer Surface (PointerEvent pressure + coordinates) */}
          <div
            ref={padRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              emitFromPointer(e, true);
            }}
            onPointerMove={(e) => emitFromPointer(e, true)}
            onPointerUp={(e) => emitFromPointer(e, true)}
            onPointerLeave={(e) => emitFromPointer(e, false)}
            onContextMenu={(e) => e.preventDefault()}
            className={`relative flex h-32 w-full select-none items-center justify-center overflow-hidden rounded-[10px] border bg-black touch-none ${
              isActive ? 'border-[#10B981]/60 cursor-crosshair' : 'border-[#27272A]'
            }`}
          >
            {isActive && liveSample && liveSample.inRange && (
              <div
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#22D3EE] bg-[#22D3EE]/25 transition-none"
                style={{
                  left: `${(liveSample.rawX / Math.max(detectedModel?.maxX ?? 15200, 1)) * 100}%`,
                  top: `${(liveSample.rawY / Math.max(detectedModel?.maxY ?? 9500, 1)) * 100}%`,
                  width: `${liveSample.tipSwitch ? 14 + (liveSample.hidPressure / 2047) * 18 : 12}px`,
                  height: `${liveSample.tipSwitch ? 14 + (liveSample.hidPressure / 2047) * 18 : 12}px`,
                }}
              />
            )}
            <span className="pointer-events-none px-4 text-center font-mono text-[11px] text-[#A1A1AA]">
              {isActive
                ? showTelemetry
                  ? subtitleText
                  : detectedModel?.modelName
                : strings.wacomModelNone}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
