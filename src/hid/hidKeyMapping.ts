export interface HidKeyMapping {
  modifier: number;
  usage: number;
}

const SHIFT = 0x02;

const CHAR_MAP: Record<string, HidKeyMapping> = {
  ' ': { modifier: 0, usage: 0x2c },
  '\n': { modifier: 0, usage: 0x28 },
  '\t': { modifier: 0, usage: 0x2b },
  '\b': { modifier: 0, usage: 0x2a },
  '-': { modifier: 0, usage: 0x2d },
  '_': { modifier: SHIFT, usage: 0x2d },
  '=': { modifier: 0, usage: 0x2e },
  '+': { modifier: SHIFT, usage: 0x2e },
  '[': { modifier: 0, usage: 0x2f },
  '{': { modifier: SHIFT, usage: 0x2f },
  ']': { modifier: 0, usage: 0x30 },
  '}': { modifier: SHIFT, usage: 0x30 },
  '\\': { modifier: 0, usage: 0x31 },
  '|': { modifier: SHIFT, usage: 0x31 },
  ';': { modifier: 0, usage: 0x33 },
  ':': { modifier: SHIFT, usage: 0x33 },
  "'": { modifier: 0, usage: 0x34 },
  '"': { modifier: SHIFT, usage: 0x34 },
  '`': { modifier: 0, usage: 0x35 },
  '~': { modifier: SHIFT, usage: 0x35 },
  ',': { modifier: 0, usage: 0x36 },
  '<': { modifier: SHIFT, usage: 0x36 },
  '.': { modifier: 0, usage: 0x37 },
  '>': { modifier: SHIFT, usage: 0x37 },
  '/': { modifier: 0, usage: 0x38 },
  '?': { modifier: SHIFT, usage: 0x38 },
  '!': { modifier: SHIFT, usage: 0x1e },
  '@': { modifier: SHIFT, usage: 0x1f },
  '#': { modifier: SHIFT, usage: 0x20 },
  '$': { modifier: SHIFT, usage: 0x21 },
  '%': { modifier: SHIFT, usage: 0x22 },
  '^': { modifier: SHIFT, usage: 0x23 },
  '&': { modifier: SHIFT, usage: 0x24 },
  '*': { modifier: SHIFT, usage: 0x25 },
  '(': { modifier: SHIFT, usage: 0x26 },
  ')': { modifier: SHIFT, usage: 0x27 },
  '0': { modifier: 0, usage: 0x27 },
};

export function charToHidUsage(ch: string): HidKeyMapping {
  if (!ch) return { modifier: 0, usage: 0 };
  const code = ch.charCodeAt(0);
  if (code >= 97 && code <= 122) {
    return { modifier: 0, usage: 0x04 + (code - 97) };
  }
  if (code >= 65 && code <= 90) {
    return { modifier: SHIFT, usage: 0x04 + (code - 65) };
  }
  if (code >= 49 && code <= 57) {
    return { modifier: 0, usage: 0x1e + (code - 49) };
  }
  return CHAR_MAP[ch] ?? { modifier: 0, usage: 0 };
}

const DOM_CODE_TO_HID: Record<string, number> = {
  Enter: 0x28,
  NumpadEnter: 0x28,
  Escape: 0x29,
  Backspace: 0x2a,
  Tab: 0x2b,
  Space: 0x2c,
  Minus: 0x2d,
  Equal: 0x2e,
  BracketLeft: 0x2f,
  BracketRight: 0x30,
  Backslash: 0x31,
  Semicolon: 0x33,
  Quote: 0x34,
  Backquote: 0x35,
  Comma: 0x36,
  Period: 0x37,
  Slash: 0x38,
  CapsLock: 0x39,
  F1: 0x3a,
  F2: 0x3b,
  F3: 0x3c,
  F4: 0x3d,
  F5: 0x3e,
  F6: 0x3f,
  F7: 0x40,
  F8: 0x41,
  F9: 0x42,
  F10: 0x43,
  F11: 0x44,
  F12: 0x45,
  Insert: 0x49,
  Home: 0x4a,
  PageUp: 0x4b,
  Delete: 0x4c,
  End: 0x4d,
  PageDown: 0x4e,
  ArrowRight: 0x4f,
  ArrowLeft: 0x50,
  ArrowDown: 0x51,
  ArrowUp: 0x52,
};

export function domEventToHidUsage(code: string, key: string): number {
  if (code.startsWith('Key') && code.length === 4) {
    const c = code.charCodeAt(3);
    if (c >= 65 && c <= 90) return 0x04 + (c - 65);
  }
  if (code.startsWith('Digit') && code.length === 6) {
    const d = code.charCodeAt(5);
    if (d === 48) return 0x27;
    if (d >= 49 && d <= 57) return 0x1e + (d - 49);
  }
  if (DOM_CODE_TO_HID[code]) return DOM_CODE_TO_HID[code];
  if (key.length === 1 && key.charCodeAt(0) <= 127) {
    return charToHidUsage(key).usage;
  }
  return 0;
}

export function domModifierMask(e: {
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}): number {
  let mod = 0;
  if (e.ctrlKey) mod |= 0x01;
  if (e.shiftKey) mod |= 0x02;
  if (e.altKey) mod |= 0x04;
  if (e.metaKey) mod |= 0x08;
  return mod;
}

export function buildKeyboardHidReport(modifier: number, keys: number[]): Uint8Array {
  const report = new Uint8Array(8);
  report[0] = modifier & 0xff;
  report[1] = 0x00;
  for (let i = 0; i < Math.min(6, keys.length); i++) {
    report[2 + i] = keys[i] & 0xff;
  }
  return report;
}

export function buildMouseHidReport(
  buttonsMask: number,
  dx: number,
  dy: number,
  wheel: number
): Uint8Array {
  const clampI8 = (v: number) => Math.max(-127, Math.min(127, Math.round(v))) & 0xff;
  return new Uint8Array([
    buttonsMask & 0x1f,
    clampI8(dx),
    clampI8(dy),
    clampI8(wheel),
  ]);
}

export function formatHexBytes(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}
