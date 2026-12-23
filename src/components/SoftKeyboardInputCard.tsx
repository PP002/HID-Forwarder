import React, { useRef, useState } from 'react';
import { Keyboard, KeyboardOff } from 'lucide-react';
import {
  charToHidUsage,
  domEventToHidUsage,
  domModifierMask,
} from '../hid/hidKeyMapping';
import { LocalizedStrings } from '../i18n/languages';

interface SoftKeyboardInputCardProps {
  strings: LocalizedStrings;
  isConnected: boolean;
  onKeystroke: (modifier: number, usage: number, label: string) => void;
  onComposingBlocked: (text: string) => void;
  onImeFocusChange: (focused: boolean) => void;
}

export const SoftKeyboardInputCard: React.FC<SoftKeyboardInputCardProps> = ({
  strings,
  isConnected,
  onKeystroke,
  onComposingBlocked,
  onImeFocusChange,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isImeActive, setIsImeActive] = useState(false);

  const handleToggleIme = () => {
    if (!isConnected) return;
    if (isImeActive) {
      inputRef.current?.blur();
      setIsImeActive(false);
      onImeFocusChange(false);
    } else {
      inputRef.current?.focus();
      setIsImeActive(true);
      onImeFocusChange(true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isConnected) return;
    if (e.nativeEvent.isComposing || e.key === 'Process') {
      return;
    }
    const usage = domEventToHidUsage(e.code, e.key);
    if (usage !== 0) {
      e.preventDefault();
      const mod = domModifierMask(e);
      onKeystroke(mod, usage, e.key.length === 1 ? e.key : e.code);
    }
  };

  const handleCompositionUpdate = (e: React.CompositionEvent<HTMLInputElement>) => {
    if (e.data) {
      onComposingBlocked(e.data);
    }
  };

  const handleInput = (e: React.FormEvent<HTMLInputElement>) => {
    const val = e.currentTarget.value;
    if (!val) return;
    e.currentTarget.value = '';
    if (!isConnected) return;
    for (const ch of val) {
      if (ch.charCodeAt(0) > 127) {
        onComposingBlocked(ch);
      } else {
        const mapped = charToHidUsage(ch);
        if (mapped.usage !== 0) {
          onKeystroke(mapped.modifier, mapped.usage, ch);
        }
      }
    }
  };

  return (
    <section className="rounded-xl border border-[#27272A] bg-[#09090B] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Keyboard className="h-5 w-5 shrink-0 text-[#22D3EE]" />
          <h2 className="truncate text-[14px] font-bold text-[#FAFAFA]">
            {strings.softKeyboardCardTitle}
          </h2>
        </div>
        {!isConnected && (
          <span className="shrink-0 text-xs text-[#E4E4E7]">{strings.needConnectFirst}</span>
        )}
      </div>

      {/* Embedded Raw HID Input Box */}
      <div
        className={`mt-2.5 flex h-7 w-full items-center rounded-md border bg-black px-2 transition-colors ${
          isImeActive ? 'border-[#10B981]/70' : 'border-[#27272A]'
        }`}
      >
        <input
          ref={inputRef}
          type="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={!isConnected}
          onFocus={() => {
            setIsImeActive(true);
            onImeFocusChange(true);
          }}
          onBlur={() => {
            setIsImeActive(false);
          }}
          onKeyDown={handleKeyDown}
          onCompositionUpdate={handleCompositionUpdate}
          onInput={handleInput}
          placeholder={isConnected ? 'TYPE_NULL raw HID capture...' : ''}
          className="w-full bg-transparent font-mono text-[11px] text-[#FAFAFA] placeholder-[#52525B] focus:outline-none disabled:cursor-not-allowed"
        />
      </div>

      {/* Show / Hide Keyboard Button */}
      <button
        type="button"
        disabled={!isConnected}
        onClick={handleToggleIme}
        className={`mt-2 flex h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] font-bold transition-colors disabled:cursor-not-allowed disabled:bg-[#141417] disabled:text-[#A1A1AA] ${
          isImeActive ? 'bg-[#10B981] text-black' : 'bg-[#22D3EE] text-black hover:opacity-90'
        }`}
      >
        {isImeActive ? (
          <KeyboardOff className="h-5 w-5 shrink-0" />
        ) : (
          <Keyboard className="h-5 w-5 shrink-0" />
        )}
        <span>{isImeActive ? strings.btnToggleImeHide : strings.btnToggleImeShow}</span>
      </button>

      <p className="mt-1.5 text-[11px] leading-relaxed text-[#A1A1AA]">
        {strings.softKeyboardHint}
      </p>
    </section>
  );
};
