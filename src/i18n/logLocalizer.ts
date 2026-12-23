import {
  AppLanguage,
  HidProfileMode,
  LogEntry,
  LogKey,
  WacomButtonMode,
  WacomOrientation,
  WacomPressureCurve,
} from '../hid/hidTypes';
import { getStrings, resolveLanguage } from './languages';

function str(args: (string | number | boolean)[] | undefined, idx: number): string {
  return args && args[idx] !== undefined ? String(args[idx]) : '';
}

function hidProfileName(lang: AppLanguage, mode: string): string {
  const s = getStrings(lang);
  switch (mode) {
    case HidProfileMode.COMBO:
      return s.hidProfileCombo;
    case HidProfileMode.WACOM_PEN:
      return s.hidProfileWacom;
    case HidProfileMode.KEYBOARD:
      return s.hidProfileKeyboard;
    case HidProfileMode.MOUSE:
      return s.hidProfileMouse;
    default:
      return mode;
  }
}

function orientationName(lang: AppLanguage, orient: string): string {
  const s = getStrings(lang);
  switch (orient) {
    case WacomOrientation.LANDSCAPE_0:
      return s.orientLandscape0;
    case WacomOrientation.PORTRAIT_270_USB_TOP:
      return s.orientPortrait270;
    case WacomOrientation.PORTRAIT_90:
      return s.orientPortrait90;
    case WacomOrientation.LANDSCAPE_180:
      return s.orientLandscape180;
    default:
      return orient;
  }
}

function pressureName(lang: AppLanguage, curve: string): string {
  const s = getStrings(lang);
  switch (curve) {
    case WacomPressureCurve.GAMMA_1_2:
      return s.pressureGamma12;
    case WacomPressureCurve.LINEAR_1_0:
      return s.pressureLinear;
    case WacomPressureCurve.LINEAR_INVERTED:
      return s.pressureInverted;
    default:
      return curve;
  }
}

function buttonModeName(lang: AppLanguage, mode: string): string {
  const s = getStrings(lang);
  switch (mode) {
    case WacomButtonMode.STYLUS_ONLY:
      return s.btnModeStylusOnly;
    case WacomButtonMode.STYLUS_PLUS_SHORTCUTS:
      return s.btnModeShortcuts;
    default:
      return mode;
  }
}

export function resolveLogMessage(entry: LogEntry, lang: AppLanguage): string {
  if (!entry.key) return entry.message ?? '';
  const target = resolveLanguage(lang);
  const a = entry.args ?? [];
  const isZhTw = target === AppLanguage.ZH_TW;
  const isZhCn = target === AppLanguage.ZH_CN;
  const isJa = target === AppLanguage.JA;

  switch (entry.key) {
    case LogKey.SERVICE_INIT:
      if (isZhTw) return 'HID Relay Service 初始化完成';
      if (isZhCn) return 'HID Relay Service 初始化完成';
      if (isJa) return 'HID リレーサービス初期化完了';
      return 'HID Relay Service initialized';
    case LogKey.HID_PROXY_CONNECTED:
      if (isZhTw) return '已取得 BluetoothHidDevice Proxy，正在向系統註冊 SDP 設定檔...';
      if (isZhCn) return '已获取 BluetoothHidDevice Proxy，正在向系统注册 SDP 配置文件...';
      if (isJa) return 'Proxy を取得しました。SDP プロファイルを登録しています...';
      return 'Obtained BluetoothHidDevice Proxy, registering SDP profile...';
    case LogKey.HID_SDP_REGISTERED:
      if (isZhTw) return '>>> HID SDP 註冊成功！已進入周邊 HID 模式';
      if (isZhCn) return '>>> HID SDP 注册成功！已进入外设 HID 模式';
      if (isJa) return '>>> HID SDP 登録成功！周辺機器 HID モードに入りました';
      return '>>> HID SDP registered! Peripheral HID mode active';
    case LogKey.HID_PROFILE_SWITCHED: {
      const label = hidProfileName(target, str(a, 0));
      if (isZhTw) return `切換藍牙 HID 裝置模式: ${label}`;
      if (isZhCn) return `切换蓝牙 HID 设备模式: ${label}`;
      if (isJa) return `Bluetooth HID プロファイル切替: ${label}`;
      return `Switched Bluetooth HID Profile: ${label}`;
    }
    case LogKey.REPORT_ID_RESYNC_WARN:
      if (isZhTw) return '已依新模式重新註冊 SDP 描述檔；若目標裝置先前已配對且仍無反應，請取消配對後重連';
      if (isZhCn) return '已按新模式重新注册 SDP 描述文件；若目标设备此前已配对且仍无反应，请取消配对后重连';
      if (isJa) return '新モードで SDP を再登録しました。反応しない場合は再ペアリングしてください';
      return 'Re-registered SDP descriptor for new mode; if a paired target does not respond, unpair and reconnect';
    case LogKey.DISCOVERABLE_REQUESTED:
      if (isZhTw) return `已請求藍牙進入可被發現模式 (持續 ${str(a, 0)} 秒)`;
      if (isZhCn) return `已请求蓝牙进入可被发现模式 (持续 ${str(a, 0)} 秒)`;
      if (isJa) return `Bluetooth 検出可能モードを要求 (${str(a, 0)}秒)`;
      return `Requested Bluetooth discoverable mode (${str(a, 0)}s)`;
    case LogKey.HID_HOST_STATE_CHANGED:
      if (isZhTw) return `主機 [${str(a, 0)}] 連線狀態: ${str(a, 1)}`;
      if (isZhCn) return `主机 [${str(a, 0)}] 连接状态: ${str(a, 1)}`;
      if (isJa) return `ホスト [${str(a, 0)}] 接続状態: ${str(a, 1)}`;
      return `Host [${str(a, 0)}] connection state: ${str(a, 1)}`;
    case LogKey.DISCONNECTING_HOST:
      if (isZhTw) return `正在主動中斷與 [${str(a, 0)}] 的 HID 連線...`;
      if (isZhCn) return `正在主动断开与 [${str(a, 0)}] 的 HID 连接...`;
      if (isJa) return `[${str(a, 0)}] との HID 接続を切断中...`;
      return `Disconnecting HID link from [${str(a, 0)}]...`;
    case LogKey.NO_CONNECTED_TARGET:
      if (isZhTw) return '目前沒有已連線的目標裝置';
      if (isZhCn) return '当前没有已连接的目标设备';
      return 'No target device is currently connected';
    case LogKey.TCP_SERVER_STARTED:
      if (isZhTw) return `本地 TCP Relay 伺服器啟動: 127.0.0.1:${str(a, 0)}`;
      if (isZhCn) return `本地 TCP Relay 服务器启动: 127.0.0.1:${str(a, 0)}`;
      return `Local TCP Relay server started: 127.0.0.1:${str(a, 0)}`;
    case LogKey.HID_TX_OK:
      return `[HID TX] id=${str(a, 0)} [${str(a, 1)}] -> ok=true`;
    case LogKey.HID_SKIP_NO_HOST:
      if (isZhTw) return '略過發送: 尚未連線目標裝置 (host == null)';
      if (isZhCn) return '跳过发送: 尚未连接目标设备 (host == null)';
      return 'Skipped report send: Target device not connected (host == null)';
    case LogKey.HID_CANNOT_SEND_COMPOSED_CHAR:
      if (isZhTw) return `HID 不能傳送組好的文字: '${str(a, 0)}'`;
      if (isZhCn) return `HID 不能发送组好的文字: '${str(a, 0)}'`;
      return `HID cannot send composed text: '${str(a, 0)}'`;
    case LogKey.USB_FG_DETECTED:
      if (isZhTw) return `[USB 前景模式] 已偵測外接鍵盤 (${str(a, 0)})，正在轉送按鍵至目標`;
      if (isZhCn) return `[USB 前台模式] 已检测到外接键盘 (${str(a, 0)})，正在转发按键至目标`;
      return `[USB Foreground] Detected external keyboard (${str(a, 0)}), forwarding keys to target`;
    case LogKey.IME_IC_CONNECTED:
      return '[IME] Raw HID input channel linked (TYPE_NULL)';
    case LogKey.IME_KEY_MAPPED:
      return `[IME] ${str(a, 0)} key=${str(a, 1)} -> HID=${str(a, 2)}`;
    case LogKey.IME_UNICODE_MAPPED:
      return `[IME] ${str(a, 0)} char='${str(a, 1)}' -> HID=${str(a, 2)}`;
    case LogKey.IME_COMPOSING_BLOCKED:
      if (isZhTw) return `HID 不能傳送組好的文字 (輸入法組字中: "${str(a, 0)}"，請切換為純英文 QWERTY)`;
      if (isZhCn) return `HID 不能发送组好的文字 (输入法组字中: "${str(a, 0)}"，请切换为纯英文 QWERTY)`;
      return `HID cannot send composed text (IME composing: "${str(a, 0)}", switch to English QWERTY)`;
    case LogKey.IME_TOGGLE_FOCUS_STATUS:
      if (isZhTw) return `軟鍵盤焦點=${str(a, 0)}, 呼叫輸入法=${str(a, 1)}`;
      if (isZhCn) return `软键盘焦点=${str(a, 0)}, 唤起输入法=${str(a, 1)}`;
      return `Soft keyboard focus=${str(a, 0)}, IME shown=${str(a, 1)}`;
    case LogKey.WACOM_STARTING:
      if (isZhTw) return '[Wacom] 正在啟動 USB OTG Wacom 轉送...';
      if (isZhCn) return '[Wacom] 正在启动 USB OTG Wacom 转发...';
      return '[Wacom] Starting USB OTG digitizer relay...';
    case LogKey.WACOM_DEVICE_DETECTED:
      if (isZhTw) return `[Wacom] 偵測到數位板: ${str(a, 0)} (${str(a, 1)})`;
      if (isZhCn) return `[Wacom] 检测到数位板: ${str(a, 0)} (${str(a, 1)})`;
      return `[Wacom] Tablet detected: ${str(a, 0)} (${str(a, 1)})`;
    case LogKey.WACOM_MODE_UNLOCKED:
      if (isZhTw) return `[Wacom] ${str(a, 0)} 壓感模式已啟用 (ctrl=${str(a, 1)})，開始轉發至藍牙 HID`;
      if (isZhCn) return `[Wacom] ${str(a, 0)} 压感模式已启用 (ctrl=${str(a, 1)})，开始转发至蓝牙 HID`;
      return `[Wacom] ${str(a, 0)} pen mode active (feature ctrl=${str(a, 1)}), streaming via BT HID`;
    case LogKey.WACOM_NO_DEVICE_WAITING:
      if (isZhTw) return '[Wacom] 尚未連接 Wacom 數位板，待機等候 USB OTG 插入...';
      if (isZhCn) return '[Wacom] 尚未连接 Wacom 数位板，等待 USB OTG 插入...';
      return '[Wacom] No Wacom tablet attached, waiting for USB OTG connection...';
    case LogKey.WACOM_STOPPED:
      if (isZhTw) return '[Wacom] Wacom 數位板轉送已停止';
      if (isZhCn) return '[Wacom] Wacom 数位板转发已停止';
      return '[Wacom] Digitizer relay stopped';
    case LogKey.WACOM_ORIENTATION_CHANGED: {
      const label = orientationName(target, str(a, 0));
      if (isZhTw) return `[Wacom] 切換板面方向: ${label}`;
      if (isZhCn) return `[Wacom] 切换板面方向: ${label}`;
      return `[Wacom] Orientation changed: ${label}`;
    }
    case LogKey.WACOM_PRESSURE_CURVE_CHANGED: {
      const label = pressureName(target, str(a, 0));
      if (isZhTw) return `[Wacom] 切換壓感曲線: ${label}`;
      if (isZhCn) return `[Wacom] 切换压感曲线: ${label}`;
      return `[Wacom] Pressure curve: ${label}`;
    }
    case LogKey.WACOM_BUTTON_MODE_CHANGED: {
      const label = buttonModeName(target, str(a, 0));
      if (isZhTw) return `[Wacom] 切換筆側按鍵模式: ${label}`;
      if (isZhCn) return `[Wacom] 切换笔侧按键模式: ${label}`;
      return `[Wacom] Barrel button mode: ${label}`;
    }
    case LogKey.MOUSE_STARTING:
      if (isZhTw) return '[滑鼠] 正在啟動多裝置 USB OTG 滑鼠轉發...';
      if (isZhCn) return '[鼠标] 正在启动多设备 USB OTG 鼠标转发...';
      return '[Mouse] Starting multi-OTG USB mouse relay...';
    case LogKey.MOUSE_DEVICE_DETECTED:
      if (isZhTw) return `[滑鼠] 偵測到 USB 滑鼠: ${str(a, 0)} (${str(a, 1)})`;
      if (isZhCn) return `[鼠标] 检测到 USB 鼠标: ${str(a, 0)} (${str(a, 1)})`;
      return `[Mouse] USB mouse attached: ${str(a, 0)} (${str(a, 1)})`;
    case LogKey.MOUSE_READER_ACTIVE:
      if (isZhTw) return `[滑鼠] USB OTG 讀取運作中: ${str(a, 0)} (intf=${str(a, 1)})`;
      if (isZhCn) return `[鼠标] USB OTG 读取运行中: ${str(a, 0)} (intf=${str(a, 1)})`;
      return `[Mouse] Active USB OTG reader: ${str(a, 0)} (intf=${str(a, 1)})`;
    case LogKey.MOUSE_NO_DEVICE_WAITING:
      if (isZhTw) return '[滑鼠] 未偵測到 USB 滑鼠，等待 OTG 插入...';
      if (isZhCn) return '[鼠标] 未检测到 USB 鼠标，等待 OTG 插入...';
      return '[Mouse] No USB mouse attached, waiting for OTG connection...';
    case LogKey.MOUSE_STOPPED:
      if (isZhTw) return '[滑鼠] USB 滑鼠轉發已停止';
      if (isZhCn) return '[鼠标] USB 鼠标转发已停止';
      return '[Mouse] USB mouse relay stopped';
    case LogKey.MOUSE_SENSITIVITY_CHANGED:
      if (isZhTw) return `[滑鼠] 靈敏度調整為 ${str(a, 0)}`;
      if (isZhCn) return `[鼠标] 灵敏度调整为 ${str(a, 0)}`;
      return `[Mouse] Sensitivity set to ${str(a, 0)}`;
    default:
      return entry.message ?? entry.key;
  }
}
