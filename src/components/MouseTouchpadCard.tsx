import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Mouse, Pointer, Usb } from 'lucide-react';
import {
  ConnectedUsbMouse,
  MouseRelayState,
  MouseTelemetrySample,
} from '../hid/hidTypes';
import { LocalizedStrings } from '../i18n/languages';

interface MouseTouchpadCardProps {
  strings: LocalizedStrings;
  isConnected: boolean;
  mouseState: MouseRelayState;
  activeUsbMice: ConnectedUsbMouse[];
  sensitivity: number;
  telemetry: MouseTelemetrySample | null;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onToggleStartStop: () => void;
  onSensitivityChange: (scale: number) => void;
  onRelativeMove: (buttonsMask: number | null, dx: number, dy: number, wheel: number) => void;
  onButtonState: (buttonsMask: number) => void;
  onPageNav: (isUp: boolean, pressed: boolean) => void;
}

const SENSITIVITIES = [0.5, 1.0, 1.5, 2.5];

export const MouseTouchpadCard: React.FC<MouseTouchpadCardProps> = ({
  strings,
  isConnected,
  mouseState,
  activeUsbMice,
  sensitivity,
  telemetry,
  isExpanded,
  onToggleExpand,
  onToggleStartStop,
  onSensitivityChange,
  onRelativeMove,
  onButtonState,
  onPageNav,
}) => {
  const touchpadRef = useRef<HTMLDivElement | null>(null);
  const [isPointerCaptured, setIsPointerCaptured] = useState(false);
  const [heldButtons, setHeldButtons] = useState<Record<string, boolean>>({});
  const dragRef = useRef<{
    active: boolean;
    prevX: number;
    prevY: number;
    downX: number;
    downY: number;
    downTime: number;
    remX: number;
    remY: number;
    moved: boolean;
  }>({
    active: false,
    prevX: 0,
    prevY: 0,
    downX: 0,
    downY: 0,
    downTime: 0,
    remX: 0,
    remY: 0,
    moved: false,
  });

  const isRunning = mouseState !== MouseRelayState.STOPPED;
  const totalActive = activeUsbMice.length;

  useEffect(() => {
    const handleLockChange = () => {
      const locked = document.pointerLockElement === touchpadRef.current;
      setIsPointerCaptured(locked);
      if (!locked) {
        onButtonState(0);
      }
    };
    document.addEventListener('pointerlockchange', handleLockChange);
    return () => document.removeEventListener('pointerlockchange', handleLockChange);
  }, [onButtonState]);

  const subtitleText =
    telemetry && (totalActive > 0 || isRunning)
      ? `OTG:${totalActive}  BTN:0x${telemetry.buttonsMask.toString(16).toUpperCase().padStart(2, '0')}  dX:${telemetry.lastDx} dY:${telemetry.lastDy} W:${telemetry.lastWheel}`
      : activeUsbMice.length > 0
        ? activeUsbMice.map((m) => m.name).join(', ')
        : strings.mouseNoneConnected;

  const togglePointerCapture = () => {
    const el = touchpadRef.current;
    if (!el) return;
    if (isPointerCaptured) {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      setIsPointerCaptured(false);
    } else if (el.requestPointerLock) {
      el.requestPointerLock();
    }
  };

  const handleTouchpadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPointerCaptured) {
      onRelativeMove(e.buttons & 0x1f, 0, 0, 0);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      prevX: e.clientX,
      prevY: e.clientY,
      downX: e.clientX,
      downY: e.clientY,
      downTime: performance.now(),
      remX: 0,
      remY: 0,
      moved: false,
    };
  };

  const handleTouchpadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPointerCaptured) {
      const dx = Math.round(e.movementX * sensitivity);
      const dy = Math.round(e.movementY * sensitivity);
      if (dx !== 0 || dy !== 0) {
        onRelativeMove(e.buttons & 0x1f, dx, dy, 0);
      }
      return;
    }
    const d = dragRef.current;
    if (!d.active) return;
    const rawDx = (e.clientX - d.prevX) * sensitivity;
    const rawDy = (e.clientY - d.prevY) * sensitivity;
    d.prevX = e.clientX;
    d.prevY = e.clientY;
    if (Math.hypot(e.clientX - d.downX, e.clientY - d.downY) > 6) {
      d.moved = true;
    }
    const totX = rawDx + d.remX;
    const totY = rawDy + d.remY;
    const ix = Math.round(totX);
    const iy = Math.round(totY);
    d.remX = totX - ix;
    d.remY = totY - iy;
    if (ix !== 0 || iy !== 0) {
      onRelativeMove(null, ix, iy, 0);
    }
  };

  const handleTouchpadPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPointerCaptured) {
      onRelativeMove(e.buttons & 0x1f, 0, 0, 0);
      return;
    }
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    const elapsed = performance.now() - d.downTime;
    if (!d.moved && elapsed < 260) {
      const clickBit = e.button === 2 ? 0x02 : 0x01;
      onButtonState(clickBit);
      window.setTimeout(() => onButtonState(0), 35);
    }
  };

  const handleTouchpadWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const dir = e.deltaY < 0 ? 1 : e.deltaY > 0 ? -1 : 0;
    if (dir !== 0) {
      onRelativeMove(null, 0, 0, dir);
    }
  };

  const setMouseBarHold = (key: string, bit: number, down: boolean) => {
    setHeldButtons((prev) => ({ ...prev, [key]: down }));
    onButtonState(down ? bit : 0);
  };

  const setPageHold = (key: string, isUp: boolean, down: boolean) => {
    setHeldButtons((prev) => ({ ...prev, [key]: down }));
    onPageNav(isUp, down);
  };

  return (
    <section
      className={`rounded-xl border bg-[#09090B] px-3.5 py-2.5 ${
        totalActive > 0 || isPointerCaptured ? 'border-[#10B981]/60' : 'border-[#27272A]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Mouse
            className={`h-5 w-5 shrink-0 ${
              totalActive > 0 || isPointerCaptured ? 'text-[#34D399]' : 'text-[#22D3EE]'
            }`}
          />
          <div className="min-w-0">
            <h2 className="truncate text-[14px] font-bold text-[#FAFAFA]">{strings.mouseTitle}</h2>
            <p
              className={`truncate text-[11px] ${
                totalActive > 0 || mouseState === MouseRelayState.ACTIVE
                  ? 'text-white'
                  : 'text-[#A1A1AA]'
              } ${telemetry ? 'font-mono' : ''}`}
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
            <span>{isRunning ? strings.mouseBtnStop : strings.mouseBtnStart}</span>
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
          {/* Sensitivity & Capture Pointer */}
          <div>
            <p className="mb-1.5 text-xs font-bold text-white">{strings.mouseSensitivityLabel}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {SENSITIVITIES.map((scale) => {
                const selected = Math.abs(sensitivity - scale) < 0.05;
                return (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => onSensitivityChange(scale)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-[#22D3EE] bg-[#22D3EE]/20 text-white'
                        : 'border-[#27272A] bg-transparent text-[#E4E4E7] hover:bg-[#141417]'
                    }`}
                  >
                    {scale.toFixed(1)}x
                  </button>
                );
              })}

              <button
                type="button"
                disabled={!isConnected}
                onClick={togglePointerCapture}
                className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  isPointerCaptured
                    ? 'border-[#10B981] bg-[#10B981]/15 text-white'
                    : 'border-[#27272A] bg-transparent text-white hover:bg-[#141417]'
                }`}
              >
                <Pointer className="h-4 w-4" />
                <span>
                  {isPointerCaptured ? strings.mouseReleaseBtn : strings.mouseCaptureBtn}
                </span>
              </button>
            </div>
          </div>

          {/* 240px Touchpad & Pointer Capture Surface */}
          <div
            ref={touchpadRef}
            onPointerDown={handleTouchpadPointerDown}
            onPointerMove={handleTouchpadPointerMove}
            onPointerUp={handleTouchpadPointerUp}
            onWheel={handleTouchpadWheel}
            onContextMenu={(e) => {
              e.preventDefault();
              onButtonState(0x02);
              window.setTimeout(() => onButtonState(0), 35);
            }}
            className={`relative flex h-[240px] w-full select-none items-center justify-center rounded-[10px] border bg-black touch-none ${
              isPointerCaptured ? 'border-[#10B981]' : 'border-[#27272A]'
            }`}
          >
            <span
              className={`pointer-events-none px-4 text-center text-[11px] ${
                isPointerCaptured ? 'text-white' : 'text-[#A1A1AA]'
              }`}
            >
              {isPointerCaptured ? strings.mouseReleaseBtn : strings.mouseTouchpadHint}
            </span>
          </div>

          {/* Tactile Mouse & Page Up/Down Bar: [Left] [PgUp] [Middle] [PgDn] [Right] */}
          <div className="grid grid-cols-5 gap-1.5">
            <button
              type="button"
              onPointerDown={() => setMouseBarHold('left', 0x01, true)}
              onPointerUp={() => setMouseBarHold('left', 0x01, false)}
              onPointerLeave={() => heldButtons.left && setMouseBarHold('left', 0x01, false)}
              className={`flex h-12 cursor-pointer items-center justify-center rounded-lg border text-[11px] font-semibold select-none ${
                heldButtons.left
                  ? 'border-[#22D3EE] bg-[#22D3EE]/25 text-white'
                  : 'border-[#27272A] bg-[#141417] text-[#FAFAFA]'
              }`}
            >
              {strings.mouseBtnLeft}
            </button>

            <button
              type="button"
              onPointerDown={() => setPageHold('pgup', true, true)}
              onPointerUp={() => setPageHold('pgup', true, false)}
              onPointerLeave={() => heldButtons.pgup && setPageHold('pgup', true, false)}
              className={`flex h-12 cursor-pointer flex-col items-center justify-center rounded-lg border select-none ${
                heldButtons.pgup
                  ? 'border-[#22D3EE] bg-[#22D3EE]/25 text-white'
                  : 'border-[#27272A] bg-[#141417] text-[#FAFAFA]'
              }`}
            >
              <ChevronUp className="h-4 w-4" />
              <span className="text-[9px] font-semibold text-[#E4E4E7]">PgUp</span>
            </button>

            <button
              type="button"
              onPointerDown={() => setMouseBarHold('middle', 0x04, true)}
              onPointerUp={() => setMouseBarHold('middle', 0x04, false)}
              onPointerLeave={() => heldButtons.middle && setMouseBarHold('middle', 0x04, false)}
              className={`flex h-12 cursor-pointer items-center justify-center rounded-lg border text-[11px] font-semibold select-none ${
                heldButtons.middle
                  ? 'border-[#22D3EE] bg-[#22D3EE]/25 text-white'
                  : 'border-[#27272A] bg-[#141417] text-[#FAFAFA]'
              }`}
            >
              {strings.mouseBtnMiddle}
            </button>

            <button
              type="button"
              onPointerDown={() => setPageHold('pgdn', false, true)}
              onPointerUp={() => setPageHold('pgdn', false, false)}
              onPointerLeave={() => heldButtons.pgdn && setPageHold('pgdn', false, false)}
              className={`flex h-12 cursor-pointer flex-col items-center justify-center rounded-lg border select-none ${
                heldButtons.pgdn
                  ? 'border-[#22D3EE] bg-[#22D3EE]/25 text-white'
                  : 'border-[#27272A] bg-[#141417] text-[#FAFAFA]'
              }`}
            >
              <ChevronDown className="h-4 w-4" />
              <span className="text-[9px] font-semibold text-[#E4E4E7]">PgDn</span>
            </button>

            <button
              type="button"
              onPointerDown={() => setMouseBarHold('right', 0x02, true)}
              onPointerUp={() => setMouseBarHold('right', 0x02, false)}
              onPointerLeave={() => heldButtons.right && setMouseBarHold('right', 0x02, false)}
              className={`flex h-12 cursor-pointer items-center justify-center rounded-lg border text-[11px] font-semibold select-none ${
                heldButtons.right
                  ? 'border-[#22D3EE] bg-[#22D3EE]/25 text-white'
                  : 'border-[#27272A] bg-[#141417] text-[#FAFAFA]'
              }`}
            >
              {strings.mouseBtnRight}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
