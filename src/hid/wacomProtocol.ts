import {
  WacomModelSpec,
  WacomOrientation,
  WacomPenSample,
  WacomPressureCurve,
} from './hidTypes';

export const WACOM_VENDOR_ID = 0x056a;
export const CTL_471_PRODUCT_ID = 0x0300;
export const HID_MAX_COORD = 32767;
export const HID_MAX_PRESSURE = 2047;

export const KNOWN_WACOM_MODELS: WacomModelSpec[] = [
  { vendorId: WACOM_VENDOR_ID, productId: 0x0300, modelName: 'Wacom CTL-471 (One / Bamboo)', maxX: 15200, maxY: 9500, maxPressure: 1023 },
  { vendorId: WACOM_VENDOR_ID, productId: 0x0301, modelName: 'Wacom CTL-671 (One M)', maxX: 21648, maxY: 13530, maxPressure: 1023 },
  { vendorId: WACOM_VENDOR_ID, productId: 0x037a, modelName: 'Wacom CTL-472 (One S)', maxX: 15200, maxY: 9500, maxPressure: 2047 },
  { vendorId: WACOM_VENDOR_ID, productId: 0x037b, modelName: 'Wacom CTL-672 (One M)', maxX: 21600, maxY: 13500, maxPressure: 2047 },
  { vendorId: WACOM_VENDOR_ID, productId: 0x030e, modelName: 'Wacom CTL-480 (Intuos S)', maxX: 15200, maxY: 9500, maxPressure: 1023 },
  { vendorId: WACOM_VENDOR_ID, productId: 0x030f, modelName: 'Wacom CTH-480 (Intuos Pen & Touch)', maxX: 15200, maxY: 9500, maxPressure: 1023 },
  { vendorId: WACOM_VENDOR_ID, productId: 0x033b, modelName: 'Wacom CTL-490 (Intuos Draw)', maxX: 15200, maxY: 9500, maxPressure: 1023 },
  { vendorId: WACOM_VENDOR_ID, productId: 0x0374, modelName: 'Wacom CTL-4100 (Intuos S)', maxX: 15200, maxY: 9500, maxPressure: 4095 },
];

export function resolveWacomModel(
  vendorId: number,
  productId: number,
  productName?: string
): WacomModelSpec | null {
  if (vendorId !== WACOM_VENDOR_ID) return null;
  const known = KNOWN_WACOM_MODELS.find((m) => m.productId === productId);
  if (known) return known;
  return {
    vendorId,
    productId,
    modelName: productName?.trim() || `Wacom Tablet (0x${productId.toString(16).toUpperCase()})`,
    maxX: 15200,
    maxY: 9500,
    maxPressure: 1023,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function buildNormalizedPenSample(params: {
  inRange: boolean;
  rawTip: boolean;
  button1: boolean;
  button2: boolean;
  rawX: number;
  rawY: number;
  rawPressure: number;
  spec: WacomModelSpec;
  orientation: WacomOrientation;
  pressureCurve: WacomPressureCurve;
}): WacomPenSample {
  const { inRange, rawTip, button1, button2, rawX, rawY, rawPressure, spec, orientation, pressureCurve } = params;
  const nx = clamp(rawX / Math.max(spec.maxX, 1), 0, 1);
  const ny = clamp(rawY / Math.max(spec.maxY, 1), 0, 1);

  let rotX = nx;
  let rotY = ny;
  switch (orientation) {
    case WacomOrientation.LANDSCAPE_0:
      rotX = nx;
      rotY = ny;
      break;
    case WacomOrientation.PORTRAIT_270_USB_TOP:
      rotX = 1.0 - ny;
      rotY = nx;
      break;
    case WacomOrientation.PORTRAIT_90:
      rotX = ny;
      rotY = 1.0 - nx;
      break;
    case WacomOrientation.LANDSCAPE_180:
      rotX = 1.0 - nx;
      rotY = 1.0 - ny;
      break;
  }

  const hidX = clamp(Math.round(rotX * HID_MAX_COORD), 0, HID_MAX_COORD);
  const hidY = clamp(Math.round(rotY * HID_MAX_COORD), 0, HID_MAX_COORD);

  const pressureTapThreshold = Math.max(Math.floor(spec.maxPressure / 25), 16);
  const tipSwitch = rawTip || (inRange && rawPressure >= pressureTapThreshold);

  let hidPressure = 0;
  if (inRange && tipSwitch) {
    if (rawPressure > 0) {
      const normP = clamp(rawPressure / Math.max(spec.maxPressure, 1), 0, 1);
      let curved = normP;
      switch (pressureCurve) {
        case WacomPressureCurve.GAMMA_1_2:
          curved = Math.pow(normP, 1.2);
          break;
        case WacomPressureCurve.LINEAR_1_0:
          curved = normP;
          break;
        case WacomPressureCurve.LINEAR_INVERTED:
          curved = 1.0 - normP;
          break;
      }
      hidPressure = clamp(Math.round(curved * HID_MAX_PRESSURE), 1, HID_MAX_PRESSURE);
    } else {
      hidPressure = 1;
    }
  }

  return {
    inRange,
    tipSwitch,
    button1,
    button2,
    rawX,
    rawY,
    rawPressure,
    hidX,
    hidY,
    hidPressure,
  };
}

/**
 * Packs a 7-byte Bluetooth HID Pen Input Report (Report ID 2 payload):
 * [flags(1), xLo, xHi, yLo, yHi, pressureLo, pressureHi]
 */
export function buildPenHidReport(sample: WacomPenSample): Uint8Array {
  let flags = 0;
  if (sample.inRange) {
    if (sample.tipSwitch) flags |= 0x01;
    if (sample.button1) flags |= 0x02;
    if (sample.button2) flags |= 0x04;
    flags |= 0x20;
  }
  const cx = clamp(sample.hidX, 0, HID_MAX_COORD);
  const cy = clamp(sample.hidY, 0, HID_MAX_COORD);
  const cp = sample.inRange && sample.tipSwitch ? clamp(sample.hidPressure, 0, HID_MAX_PRESSURE) : 0;

  return new Uint8Array([
    flags & 0xff,
    cx & 0xff,
    (cx >> 8) & 0xff,
    cy & 0xff,
    (cy >> 8) & 0xff,
    cp & 0xff,
    (cp >> 8) & 0xff,
  ]);
}
