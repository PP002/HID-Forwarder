export enum AppLanguage {
  AUTO = 'AUTO',
  ZH_TW = 'ZH_TW',
  ZH_CN = 'ZH_CN',
  EN = 'EN',
  JA = 'JA',
  KO = 'KO',
  ES = 'ES',
  FR = 'FR',
  DE = 'DE',
  RU = 'RU',
  PT = 'PT',
}

export enum LogLevel {
  INFO = 'INFO',
  SUCCESS = 'SUCCESS',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

export enum HidState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  DISCONNECTING = 'DISCONNECTING',
}

export enum HidProfileMode {
  COMBO = 'COMBO',
  WACOM_PEN = 'WACOM_PEN',
  KEYBOARD = 'KEYBOARD',
  MOUSE = 'MOUSE',
}

export enum ReportIdMode {
  AUTO = 'AUTO',
  FORCE_1 = 'FORCE_1',
  FORCE_0 = 'FORCE_0',
}

export enum WacomState {
  STOPPED = 'STOPPED',
  WAITING_FOR_DEVICE = 'WAITING_FOR_DEVICE',
  REQUESTING_PERMISSION = 'REQUESTING_PERMISSION',
  ACTIVE = 'ACTIVE',
}

export enum WacomOrientation {
  LANDSCAPE_0 = 'LANDSCAPE_0',
  PORTRAIT_270_USB_TOP = 'PORTRAIT_270_USB_TOP',
  PORTRAIT_90 = 'PORTRAIT_90',
  LANDSCAPE_180 = 'LANDSCAPE_180',
}

export enum WacomPressureCurve {
  GAMMA_1_2 = 'GAMMA_1_2',
  LINEAR_1_0 = 'LINEAR_1_0',
  LINEAR_INVERTED = 'LINEAR_INVERTED',
}

export enum WacomButtonMode {
  STYLUS_ONLY = 'STYLUS_ONLY',
  STYLUS_PLUS_SHORTCUTS = 'STYLUS_PLUS_SHORTCUTS',
}

export enum MouseRelayState {
  STOPPED = 'STOPPED',
  WAITING_FOR_DEVICE = 'WAITING_FOR_DEVICE',
  REQUESTING_PERMISSION = 'REQUESTING_PERMISSION',
  ACTIVE = 'ACTIVE',
}

export interface WacomModelSpec {
  vendorId: number;
  productId: number;
  modelName: string;
  maxX: number;
  maxY: number;
  maxPressure: number;
}

export interface WacomPenSample {
  inRange: boolean;
  tipSwitch: boolean;
  button1: boolean;
  button2: boolean;
  rawX: number;
  rawY: number;
  rawPressure: number;
  hidX: number;
  hidY: number;
  hidPressure: number;
}

export interface ConnectedUsbKeyboard {
  id: string;
  name: string;
}

export interface ConnectedUsbMouse {
  id: string;
  name: string;
}

export interface MouseTelemetrySample {
  buttonsMask: number;
  lastDx: number;
  lastDy: number;
  lastWheel: number;
}

export interface BondedDevice {
  name: string;
  address: string;
  type: string;
}

export enum LogKey {
  SERVICE_INIT = 'SERVICE_INIT',
  HID_PROXY_CONNECTED = 'HID_PROXY_CONNECTED',
  HID_SDP_REGISTERED = 'HID_SDP_REGISTERED',
  HID_PROFILE_SWITCHED = 'HID_PROFILE_SWITCHED',
  REPORT_ID_SWITCHED = 'REPORT_ID_SWITCHED',
  REPORT_ID_RESYNC_WARN = 'REPORT_ID_RESYNC_WARN',
  DISCOVERABLE_REQUESTED = 'DISCOVERABLE_REQUESTED',
  HID_HOST_STATE_CHANGED = 'HID_HOST_STATE_CHANGED',
  DISCONNECTING_HOST = 'DISCONNECTING_HOST',
  NO_CONNECTED_TARGET = 'NO_CONNECTED_TARGET',
  TCP_SERVER_STARTED = 'TCP_SERVER_STARTED',
  HID_TX_OK = 'HID_TX_OK',
  HID_SKIP_NO_HOST = 'HID_SKIP_NO_HOST',
  HID_CANNOT_SEND_COMPOSED_CHAR = 'HID_CANNOT_SEND_COMPOSED_CHAR',
  USB_FG_DETECTED = 'USB_FG_DETECTED',
  IME_IC_CONNECTED = 'IME_IC_CONNECTED',
  IME_KEY_MAPPED = 'IME_KEY_MAPPED',
  IME_UNICODE_MAPPED = 'IME_UNICODE_MAPPED',
  IME_COMPOSING_BLOCKED = 'IME_COMPOSING_BLOCKED',
  IME_TOGGLE_FOCUS_STATUS = 'IME_TOGGLE_FOCUS_STATUS',
  WACOM_STARTING = 'WACOM_STARTING',
  WACOM_DEVICE_DETECTED = 'WACOM_DEVICE_DETECTED',
  WACOM_MODE_UNLOCKED = 'WACOM_MODE_UNLOCKED',
  WACOM_NO_DEVICE_WAITING = 'WACOM_NO_DEVICE_WAITING',
  WACOM_STOPPED = 'WACOM_STOPPED',
  WACOM_ORIENTATION_CHANGED = 'WACOM_ORIENTATION_CHANGED',
  WACOM_PRESSURE_CURVE_CHANGED = 'WACOM_PRESSURE_CURVE_CHANGED',
  WACOM_BUTTON_MODE_CHANGED = 'WACOM_BUTTON_MODE_CHANGED',
  MOUSE_STARTING = 'MOUSE_STARTING',
  MOUSE_DEVICE_DETECTED = 'MOUSE_DEVICE_DETECTED',
  MOUSE_READER_ACTIVE = 'MOUSE_READER_ACTIVE',
  MOUSE_NO_DEVICE_WAITING = 'MOUSE_NO_DEVICE_WAITING',
  MOUSE_STOPPED = 'MOUSE_STOPPED',
  MOUSE_SENSITIVITY_CHANGED = 'MOUSE_SENSITIVITY_CHANGED',
}

export interface LogEntry {
  id: number;
  timestamp: string;
  level: LogLevel;
  key?: LogKey;
  args?: (string | number | boolean)[];
  message?: string;
}
