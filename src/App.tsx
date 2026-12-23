import { useCallback, useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import {
  AppLanguage,
  BondedDevice,
  ConnectedUsbKeyboard,
  ConnectedUsbMouse,
  HidProfileMode,
  HidState,
  LogEntry,
  LogKey,
  LogLevel,
  MouseRelayState,
  MouseTelemetrySample,
  WacomButtonMode,
  WacomModelSpec,
  WacomOrientation,
  WacomPenSample,
  WacomPressureCurve,
  WacomState,
} from './hid/hidTypes';
import {
  buildKeyboardHidReport,
  buildMouseHidReport,
  domEventToHidUsage,
  domModifierMask,
  formatHexBytes,
} from './hid/hidKeyMapping';
import { buildPenHidReport, KNOWN_WACOM_MODELS } from './hid/wacomProtocol';
import { getStrings } from './i18n/languages';
import { resolveLogMessage } from './i18n/logLocalizer';
import { SidebarDrawer } from './components/SidebarDrawer';
import { StatusSummaryCard } from './components/StatusSummaryCard';
import { TargetDeviceCard } from './components/TargetDeviceCard';
import { WacomTabletCard } from './components/WacomTabletCard';
import { MouseTouchpadCard } from './components/MouseTouchpadCard';
import { SoftKeyboardInputCard } from './components/SoftKeyboardInputCard';
import { TerminalLogsCard } from './components/TerminalLogsCard';
import { BondedDevicesDialog } from './components/BondedDevicesDialog';

const DEFAULT_BONDED_DEVICES: BondedDevice[] = [
  { name: 'Kindle Scribe / E-Reader', address: '48:78:5E:7D:96:C1', type: 'HID Host' },
  { name: 'MacBook Pro', address: 'A4:83:E7:2B:19:4C', type: 'HID Host' },
  { name: 'Linux Workstation', address: 'DC:A6:32:90:14:FE', type: 'HID Host' },
];

function nowTimestamp(): string {
  const d = new Date();
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const pad3 = (n: number) => String(n).padStart(3, '0');
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}.${pad3(d.getMilliseconds())}`;
}

export function App() {
  const logIdRef = useRef(1);
  const [currentLanguage, setCurrentLanguage] = useState<AppLanguage>(AppLanguage.AUTO);
  const strings = getStrings(currentLanguage);

  // Drawer & Dialogs
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showBondedDialog, setShowBondedDialog] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Expandable cards
  const [isStatusExpanded, setIsStatusExpanded] = useState(false);
  const [isWacomCardExpanded, setIsWacomCardExpanded] = useState(false);
  const [isMouseCardExpanded, setIsMouseCardExpanded] = useState(false);
  const [isConsoleExpanded, setIsConsoleExpanded] = useState(true);

  // RelayManager state
  const [isHidRegistered, setIsHidRegistered] = useState(false);
  const [connectionState, setConnectionState] = useState<HidState>(HidState.DISCONNECTED);
  const [connectedHostName, setConnectedHostName] = useState<string | null>(null);
  const [connectedHostAddress, setConnectedHostAddress] = useState<string | null>(null);
  const [isSocketListening, setIsSocketListening] = useState(false);
  const [isClientConnected] = useState(false);
  const [hidProfileMode, setHidProfileMode] = useState<HidProfileMode>(HidProfileMode.COMBO);
  const [packetsForwarded, setPacketsForwarded] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  // USB Keyboard state
  const [activeKeyboards, setActiveKeyboards] = useState<ConnectedUsbKeyboard[]>([
    { id: 'fg-kb-0', name: 'Browser Hardware Keyboard' },
  ]);

  // Wacom state
  const [wacomState, setWacomState] = useState<WacomState>(WacomState.STOPPED);
  const [wacomModel, setWacomModel] = useState<WacomModelSpec | null>(null);
  const [wacomLiveSample, setWacomLiveSample] = useState<WacomPenSample | null>(null);
  const [wacomOrientation, setWacomOrientation] = useState<WacomOrientation>(
    WacomOrientation.LANDSCAPE_0
  );
  const [wacomPressureCurve, setWacomPressureCurve] = useState<WacomPressureCurve>(
    WacomPressureCurve.GAMMA_1_2
  );
  const [wacomButtonMode, setWacomButtonMode] = useState<WacomButtonMode>(
    WacomButtonMode.STYLUS_ONLY
  );

  // Mouse state
  const [mouseState, setMouseState] = useState<MouseRelayState>(MouseRelayState.STOPPED);
  const [activeUsbMice, setActiveUsbMice] = useState<ConnectedUsbMouse[]>([]);
  const [mouseSensitivity, setMouseSensitivity] = useState<number>(1.0);
  const [mouseTelemetry, setMouseTelemetry] = useState<MouseTelemetrySample | null>(null);
  const mouseButtonsRef = useRef(0);

  const appendLog = useCallback(
    (key: LogKey, level: LogLevel = LogLevel.INFO, ...args: (string | number | boolean)[]) => {
      const entry: LogEntry = {
        id: logIdRef.current++,
        timestamp: nowTimestamp(),
        level,
        key,
        args,
      };
      setLogs((prev) => [...prev.slice(-199), entry]);
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2200);
  }, []);

  // Boot initialization sequence matching RelayManager.kt
  useEffect(() => {
    appendLog(LogKey.SERVICE_INIT, LogLevel.INFO);
    const t1 = window.setTimeout(() => {
      appendLog(LogKey.HID_PROXY_CONNECTED, LogLevel.INFO);
    }, 180);
    const t2 = window.setTimeout(() => {
      setIsHidRegistered(true);
      setIsSocketListening(true);
      appendLog(LogKey.HID_SDP_REGISTERED, LogLevel.SUCCESS);
      appendLog(LogKey.TCP_SERVER_STARTED, LogLevel.SUCCESS, 9876);
      appendLog(LogKey.USB_FG_DETECTED, LogLevel.INFO, 'Browser Hardware Keyboard');
    }, 420);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [appendLog]);

  // Foreground hardware keyboard capture (when connected and not typing into an input element)
  const sendKeyboardReport = useCallback(
    (modifier: number, usage: number, label: string) => {
      if (connectionState !== HidState.CONNECTED) {
        appendLog(LogKey.HID_SKIP_NO_HOST, LogLevel.WARN);
        return;
      }
      if (hidProfileMode !== HidProfileMode.COMBO && hidProfileMode !== HidProfileMode.KEYBOARD) {
        return;
      }
      const report = buildKeyboardHidReport(modifier, [usage]);
      const hex = formatHexBytes(report);
      setPacketsForwarded((n) => n + 2);
      appendLog(LogKey.IME_KEY_MAPPED, LogLevel.INFO, 'HID', label, `0x${usage.toString(16).toUpperCase().padStart(2, '0')}`);
      appendLog(LogKey.HID_TX_OK, LogLevel.INFO, 1, hex);
    },
    [appendLog, connectionState, hidProfileMode]
  );

  useEffect(() => {
    if (connectionState !== HidState.CONNECTED) return;
    if (hidProfileMode !== HidProfileMode.COMBO && hidProfileMode !== HidProfileMode.KEYBOARD) return;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.isComposing || e.key === 'Process') return;
      const usage = domEventToHidUsage(e.code, e.key);
      if (usage !== 0) {
        if (activeKeyboards.length === 0) {
          setActiveKeyboards([{ id: 'fg-kb-0', name: 'Browser Hardware Keyboard' }]);
        }
        sendKeyboardReport(domModifierMask(e), usage, e.key.length === 1 ? e.key : e.code);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [activeKeyboards.length, connectionState, hidProfileMode, sendKeyboardReport]);

  const handleSelectHidProfileMode = (mode: HidProfileMode) => {
    if (mode === hidProfileMode) return;
    setHidProfileMode(mode);
    appendLog(LogKey.HID_PROFILE_SWITCHED, LogLevel.INFO, mode);
    appendLog(LogKey.REPORT_ID_RESYNC_WARN, LogLevel.WARN);
  };

  const handleConnectDevice = (device: BondedDevice) => {
    setShowBondedDialog(false);
    setConnectionState(HidState.CONNECTING);
    appendLog(LogKey.HID_HOST_STATE_CHANGED, LogLevel.INFO, device.address, 'CONNECTING');
    window.setTimeout(() => {
      setConnectionState(HidState.CONNECTED);
      setConnectedHostName(device.name);
      setConnectedHostAddress(device.address);
      appendLog(LogKey.HID_HOST_STATE_CHANGED, LogLevel.SUCCESS, device.address, '>>> CONNECTED');
    }, 350);
  };

  const handleMakeDiscoverable = () => {
    appendLog(LogKey.DISCOVERABLE_REQUESTED, LogLevel.INFO, 300);
    if (connectionState === HidState.DISCONNECTED) {
      setShowBondedDialog(true);
    }
  };

  const handleDisconnectTarget = () => {
    if (connectionState !== HidState.CONNECTED || !connectedHostAddress) {
      appendLog(LogKey.NO_CONNECTED_TARGET, LogLevel.WARN);
      return;
    }
    const addr = connectedHostAddress;
    setConnectionState(HidState.DISCONNECTING);
    appendLog(LogKey.DISCONNECTING_HOST, LogLevel.INFO, addr);
    window.setTimeout(() => {
      setConnectionState(HidState.DISCONNECTED);
      setConnectedHostName(null);
      setConnectedHostAddress(null);
      appendLog(LogKey.HID_HOST_STATE_CHANGED, LogLevel.INFO, addr, 'DISCONNECTED');
    }, 200);
  };

  const handleToggleWacom = (enable: boolean) => {
    if (enable) {
      appendLog(LogKey.WACOM_STARTING, LogLevel.INFO);
      const ctl471 = KNOWN_WACOM_MODELS[0];
      setWacomModel(ctl471);
      setWacomState(WacomState.ACTIVE);
      appendLog(LogKey.WACOM_DEVICE_DETECTED, LogLevel.INFO, ctl471.modelName, '0x056A:0x0300');
      appendLog(LogKey.WACOM_MODE_UNLOCKED, LogLevel.SUCCESS, ctl471.modelName, 8);
    } else {
      setWacomState(WacomState.STOPPED);
      setWacomModel(null);
      setWacomLiveSample(null);
      appendLog(LogKey.WACOM_STOPPED, LogLevel.INFO);
    }
  };

  const handlePenSample = useCallback(
    (sample: WacomPenSample) => {
      setWacomLiveSample(sample);
      if (connectionState !== HidState.CONNECTED) return;
      if (hidProfileMode !== HidProfileMode.COMBO && hidProfileMode !== HidProfileMode.WACOM_PEN) {
        return;
      }
      const report = buildPenHidReport(sample);
      setPacketsForwarded((n) => n + 1);
      if (sample.tipSwitch) {
        appendLog(LogKey.HID_TX_OK, LogLevel.INFO, 2, formatHexBytes(report));
      }
    },
    [appendLog, connectionState, hidProfileMode]
  );

  const handleToggleMouse = (enable: boolean) => {
    if (enable) {
      appendLog(LogKey.MOUSE_STARTING, LogLevel.INFO);
      const usbMouse: ConnectedUsbMouse = { id: 'usb-mouse-1', name: 'USB HID Optical Mouse' };
      setActiveUsbMice([usbMouse]);
      setMouseState(MouseRelayState.ACTIVE);
      appendLog(LogKey.MOUSE_DEVICE_DETECTED, LogLevel.INFO, usbMouse.name, '0x046D:0xC077');
      appendLog(LogKey.MOUSE_READER_ACTIVE, LogLevel.SUCCESS, usbMouse.name, 0);
    } else {
      setMouseState(MouseRelayState.STOPPED);
      setActiveUsbMice([]);
      setMouseTelemetry(null);
      mouseButtonsRef.current = 0;
      appendLog(LogKey.MOUSE_STOPPED, LogLevel.INFO);
    }
  };

  const handleMouseRelativeMove = useCallback(
    (buttonsMask: number | null, dx: number, dy: number, wheel: number) => {
      const nextButtons = buttonsMask !== null ? buttonsMask : mouseButtonsRef.current;
      mouseButtonsRef.current = nextButtons;
      setMouseTelemetry({ buttonsMask: nextButtons, lastDx: dx, lastDy: dy, lastWheel: wheel });
      if (connectionState !== HidState.CONNECTED) return;
      if (hidProfileMode !== HidProfileMode.COMBO && hidProfileMode !== HidProfileMode.MOUSE) return;
      const report = buildMouseHidReport(nextButtons, dx, dy, wheel);
      setPacketsForwarded((n) => n + 1);
      if (wheel !== 0 || nextButtons !== 0) {
        appendLog(LogKey.HID_TX_OK, LogLevel.INFO, 3, formatHexBytes(report));
      }
    },
    [appendLog, connectionState, hidProfileMode]
  );

  const handleMouseButtonState = useCallback(
    (buttonsMask: number) => {
      mouseButtonsRef.current = buttonsMask;
      setMouseTelemetry((prev) => ({
        buttonsMask,
        lastDx: prev?.lastDx ?? 0,
        lastDy: prev?.lastDy ?? 0,
        lastWheel: prev?.lastWheel ?? 0,
      }));
      if (connectionState !== HidState.CONNECTED) return;
      if (hidProfileMode !== HidProfileMode.COMBO && hidProfileMode !== HidProfileMode.MOUSE) return;
      const report = buildMouseHidReport(buttonsMask, 0, 0, 0);
      setPacketsForwarded((n) => n + 1);
      appendLog(LogKey.HID_TX_OK, LogLevel.INFO, 3, formatHexBytes(report));
    },
    [appendLog, connectionState, hidProfileMode]
  );

  const handlePageNav = useCallback(
    (isUp: boolean, pressed: boolean) => {
      if (!pressed) return;
      if (hidProfileMode === HidProfileMode.COMBO || hidProfileMode === HidProfileMode.KEYBOARD) {
        sendKeyboardReport(0, isUp ? 0x4b : 0x4e, isUp ? 'PageUp' : 'PageDown');
      } else {
        handleMouseRelativeMove(null, 0, 0, isUp ? 5 : -5);
      }
    },
    [handleMouseRelativeMove, hidProfileMode, sendKeyboardReport]
  );

  const handleCopyLogs = async () => {
    const text = logs
      .map((entry) => `[${entry.timestamp}] ${resolveLogMessage(entry, currentLanguage)}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    showToast(strings.logCopied);
  };

  const anyUpperExpanded = isMouseCardExpanded || isWacomCardExpanded || isStatusExpanded;
  const connectedHostLabel = connectedHostName ?? connectedHostAddress;

  return (
    <div className="flex min-h-screen flex-col bg-black text-[#FAFAFA]">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-[#18181B] bg-black/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 w-full max-w-xl items-center gap-2 px-3">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#22D3EE] hover:bg-[#141417]"
            aria-label={strings.cdMenu}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[16px] font-bold leading-tight text-white">
              {strings.appTitle}
            </h1>
            <p className="truncate text-[11px] text-[#A1A1AA]">{strings.subtitle}</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-3 px-4 py-3">
        <StatusSummaryCard
          strings={strings}
          isExpanded={isStatusExpanded}
          onToggleExpand={() => setIsStatusExpanded((v) => !v)}
          isHidRegistered={isHidRegistered}
          connectionState={connectionState}
          connectedHost={connectedHostLabel}
          isSocketListening={isSocketListening}
          isClientConnected={isClientConnected}
          packetsForwarded={packetsForwarded}
          activeKeyboards={activeKeyboards}
          wacomState={wacomState}
          wacomModel={wacomModel}
          mouseState={mouseState}
          activeMouseCount={activeUsbMice.length}
          onToggleWacom={() => handleToggleWacom(wacomState === WacomState.STOPPED)}
          onToggleMouse={() => handleToggleMouse(mouseState === MouseRelayState.STOPPED)}
        />

        <TargetDeviceCard
          strings={strings}
          connectionState={connectionState}
          connectedHost={connectedHostLabel}
          onMakeDiscoverable={handleMakeDiscoverable}
          onDisconnectTarget={handleDisconnectTarget}
          onChooseBonded={() => setShowBondedDialog(true)}
        />

        {(hidProfileMode === HidProfileMode.COMBO ||
          hidProfileMode === HidProfileMode.WACOM_PEN) && (
          <WacomTabletCard
            strings={strings}
            wacomState={wacomState}
            detectedModel={wacomModel}
            liveSample={wacomLiveSample}
            orientation={wacomOrientation}
            pressureCurve={wacomPressureCurve}
            buttonMode={wacomButtonMode}
            isExpanded={isWacomCardExpanded}
            onToggleExpand={() => setIsWacomCardExpanded((v) => !v)}
            onToggleStartStop={() => handleToggleWacom(wacomState === WacomState.STOPPED)}
            onSelectOrientation={(orient) => {
              setWacomOrientation(orient);
              appendLog(LogKey.WACOM_ORIENTATION_CHANGED, LogLevel.INFO, orient);
            }}
            onSelectPressureCurve={(curve) => {
              setWacomPressureCurve(curve);
              appendLog(LogKey.WACOM_PRESSURE_CURVE_CHANGED, LogLevel.INFO, curve);
            }}
            onSelectButtonMode={(mode) => {
              setWacomButtonMode(mode);
              appendLog(LogKey.WACOM_BUTTON_MODE_CHANGED, LogLevel.INFO, mode);
            }}
            onPenSample={handlePenSample}
          />
        )}

        {(hidProfileMode === HidProfileMode.COMBO || hidProfileMode === HidProfileMode.MOUSE) && (
          <MouseTouchpadCard
            strings={strings}
            isConnected={connectionState === HidState.CONNECTED}
            mouseState={mouseState}
            activeUsbMice={activeUsbMice}
            sensitivity={mouseSensitivity}
            telemetry={mouseTelemetry}
            isExpanded={isMouseCardExpanded}
            onToggleExpand={() => setIsMouseCardExpanded((v) => !v)}
            onToggleStartStop={() => handleToggleMouse(mouseState === MouseRelayState.STOPPED)}
            onSensitivityChange={(scale) => {
              setMouseSensitivity(scale);
              appendLog(LogKey.MOUSE_SENSITIVITY_CHANGED, LogLevel.INFO, `${scale.toFixed(1)}x`);
            }}
            onRelativeMove={handleMouseRelativeMove}
            onButtonState={handleMouseButtonState}
            onPageNav={handlePageNav}
          />
        )}

        {(hidProfileMode === HidProfileMode.COMBO ||
          hidProfileMode === HidProfileMode.KEYBOARD) && (
          <SoftKeyboardInputCard
            strings={strings}
            isConnected={connectionState === HidState.CONNECTED}
            onKeystroke={sendKeyboardReport}
            onComposingBlocked={(text) =>
              appendLog(LogKey.IME_COMPOSING_BLOCKED, LogLevel.WARN, text)
            }
            onImeFocusChange={(focused) =>
              appendLog(LogKey.IME_TOGGLE_FOCUS_STATUS, LogLevel.INFO, focused, focused)
            }
          />
        )}

        <TerminalLogsCard
          strings={strings}
          currentLanguage={currentLanguage}
          logs={logs}
          isExpanded={isConsoleExpanded}
          onToggleExpand={() => setIsConsoleExpanded((v) => !v)}
          onClearLogs={() => setLogs([])}
          onCopyLogs={handleCopyLogs}
          fillRemaining={!anyUpperExpanded}
        />
      </main>

      {/* Sidebar Drawer */}
      <SidebarDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        strings={strings}
        currentLanguage={currentLanguage}
        onSelectLanguage={setCurrentLanguage}
        hidProfileMode={hidProfileMode}
        onSelectHidProfileMode={handleSelectHidProfileMode}
        activeKeyboards={activeKeyboards}
        activeUsbMice={activeUsbMice}
        mouseState={mouseState}
        onToggleMouse={handleToggleMouse}
        wacomState={wacomState}
        wacomModel={wacomModel}
        onToggleWacom={handleToggleWacom}
      />

      {/* Paired Bluetooth Devices Dialog */}
      <BondedDevicesDialog
        isOpen={showBondedDialog}
        strings={strings}
        devices={DEFAULT_BONDED_DEVICES}
        onSelectDevice={handleConnectDevice}
        onClose={() => setShowBondedDialog(false)}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#27272A] bg-[#141417] px-4 py-2 text-xs font-medium text-white shadow-xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
