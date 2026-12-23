import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import {
  AppLanguage,
  ConnectedUsbKeyboard,
  ConnectedUsbMouse,
  HidProfileMode,
  MouseRelayState,
  WacomModelSpec,
  WacomState,
} from '../hid/hidTypes';
import {
  detectSystemLanguage,
  getLanguageMeta,
  LANGUAGE_OPTIONS,
  LocalizedStrings,
} from '../i18n/languages';

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  strings: LocalizedStrings;
  currentLanguage: AppLanguage;
  onSelectLanguage: (lang: AppLanguage) => void;
  hidProfileMode: HidProfileMode;
  onSelectHidProfileMode: (mode: HidProfileMode) => void;
  activeKeyboards: ConnectedUsbKeyboard[];
  activeUsbMice: ConnectedUsbMouse[];
  mouseState: MouseRelayState;
  onToggleMouse: (enabled: boolean) => void;
  wacomState: WacomState;
  wacomModel: WacomModelSpec | null;
  onToggleWacom: (enabled: boolean) => void;
}

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  isOpen,
  onClose,
  strings,
  currentLanguage,
  onSelectLanguage,
  hidProfileMode,
  onSelectHidProfileMode,
  activeKeyboards,
  activeUsbMice,
  mouseState,
  onToggleMouse,
  wacomState,
  wacomModel,
  onToggleWacom,
}) => {
  const [isLanguageExpanded, setIsLanguageExpanded] = useState(false);

  if (!isOpen) return null;

  const activeMouseCount = activeUsbMice.length;
  const wacomCount = wacomModel ? 1 : 0;
  const hasAnyOtg = activeKeyboards.length > 0 || activeMouseCount > 0 || wacomCount > 0;
  const detectedLangMeta = getLanguageMeta(detectSystemLanguage());
  const currentLangMeta = getLanguageMeta(currentLanguage);

  const otgSummary = strings.otgSummaryFmt
    .replace('%d', String(activeKeyboards.length))
    .replace('%d', String(activeMouseCount))
    .replace('%d', String(wacomCount));

  const hubNames = [
    ...activeKeyboards.map((k) => `KB: ${k.name}`),
    ...activeUsbMice.map((m) => `Mouse: ${m.name}`),
    ...(wacomModel ? [`Pen: ${wacomModel.modelName}`] : []),
  ];

  const mouseStatusText =
    activeMouseCount > 0
      ? strings.mouseActiveChipFmt.replace('%d', String(activeMouseCount))
      : mouseState === MouseRelayState.WAITING_FOR_DEVICE
        ? strings.mouseWaitingChip
        : mouseState === MouseRelayState.REQUESTING_PERMISSION
          ? strings.mousePermChip
          : strings.mouseNoneConnected;

  const profileOptions: { mode: HidProfileMode; label: string }[] = [
    { mode: HidProfileMode.COMBO, label: strings.hidProfileCombo },
    { mode: HidProfileMode.WACOM_PEN, label: strings.hidProfileWacom },
    { mode: HidProfileMode.KEYBOARD, label: strings.hidProfileKeyboard },
    { mode: HidProfileMode.MOUSE, label: strings.hidProfileMouse },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 flex h-full w-full max-w-[320px] flex-col overflow-y-auto border-r border-[#27272A] bg-[#09090B] px-4 py-5 text-[#FAFAFA] shadow-2xl"
        aria-label={strings.sidebarTitle}
      >
        {/* Drawer Header */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <img
              src="/ic_app_logo_custom.png"
              alt={strings.appTitle}
              className="h-11 w-11 rounded-[10px] object-cover"
            />
            <div className="min-w-0">
              <h2 className="truncate text-[16px] font-bold text-white">{strings.appTitle}</h2>
              <p className="truncate text-[11px] text-[#A1A1AA]">{strings.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-[#141417] hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <hr className="my-2 border-[#27272A]" />

        {/* Multi-OTG USB Hub Summary */}
        <h3 className="py-1.5 text-xs font-bold text-white">{strings.sectionOtgHub}</h3>
        <div className="rounded-[10px] border border-[#27272A] bg-[#141417] p-3">
          <p className={`text-xs font-semibold ${hasAnyOtg ? 'text-white' : 'text-[#A1A1AA]'}`}>
            {otgSummary}
          </p>
          {hubNames.length > 0 && (
            <ul className="mt-1 space-y-0.5">
              {hubNames.map((label) => (
                <li key={label} className="truncate text-[10.5px] text-[#E4E4E7]">
                  • {label}
                </li>
              ))}
            </ul>
          )}
        </div>

        <hr className="my-3 border-[#27272A]" />

        {/* USB OTG Mouse Relay Section */}
        <h3 className="py-1.5 text-xs font-bold text-white">{strings.sectionMouse}</h3>
        <div className="rounded-[10px] border border-[#27272A] bg-[#141417] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#FAFAFA]">{strings.mouseTitle}</p>
              <p
                className={`mt-0.5 text-[11px] ${
                  activeMouseCount > 0 || mouseState === MouseRelayState.ACTIVE
                    ? 'text-white'
                    : mouseState === MouseRelayState.WAITING_FOR_DEVICE
                      ? 'text-[#E4E4E7]'
                      : 'text-[#A1A1AA]'
                }`}
              >
                {mouseStatusText}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={mouseState !== MouseRelayState.STOPPED}
              onClick={() => onToggleMouse(mouseState === MouseRelayState.STOPPED)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                mouseState !== MouseRelayState.STOPPED
                  ? 'border-[#22D3EE] bg-[#22D3EE]'
                  : 'border-[#3F3F46] bg-[#27272A]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                  mouseState !== MouseRelayState.STOPPED
                    ? 'translate-x-5 bg-black'
                    : 'translate-x-1 bg-[#A1A1AA]'
                }`}
              />
            </button>
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#A1A1AA]">{strings.mouseDesc}</p>
        </div>

        <hr className="my-3 border-[#27272A]" />

        {/* Wacom USB OTG Digitizer Section */}
        <h3 className="py-1.5 text-xs font-bold text-white">{strings.sectionWacom}</h3>
        <div className="rounded-[10px] border border-[#27272A] bg-[#141417] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#FAFAFA]">{strings.wacomTitle}</p>
              <p
                className={`mt-0.5 text-[11px] ${
                  wacomState === WacomState.ACTIVE
                    ? 'text-white'
                    : wacomState === WacomState.WAITING_FOR_DEVICE
                      ? 'text-[#E4E4E7]'
                      : 'text-[#A1A1AA]'
                }`}
              >
                {wacomModel?.modelName ?? strings.wacomModelNone}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={wacomState !== WacomState.STOPPED}
              onClick={() => onToggleWacom(wacomState === WacomState.STOPPED)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                wacomState !== WacomState.STOPPED
                  ? 'border-[#22D3EE] bg-[#22D3EE]'
                  : 'border-[#3F3F46] bg-[#27272A]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                  wacomState !== WacomState.STOPPED
                    ? 'translate-x-5 bg-black'
                    : 'translate-x-1 bg-[#A1A1AA]'
                }`}
              />
            </button>
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#A1A1AA]">{strings.wacomDesc}</p>
        </div>

        <hr className="my-3 border-[#27272A]" />

        {/* Bluetooth HID Profile Mode Selector */}
        <h3 className="py-1.5 text-xs font-bold text-white">{strings.sectionHidProfile}</h3>
        <div className="space-y-1.5">
          {profileOptions.map(({ mode, label }) => {
            const isSelected = hidProfileMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onSelectHidProfileMode(mode)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  isSelected
                    ? 'border-[#22D3EE] bg-[#22D3EE]/15 font-bold text-white'
                    : 'border-[#27272A] bg-transparent font-medium text-[#E4E4E7] hover:bg-[#141417]'
                }`}
              >
                <span className="pr-2">{label}</span>
                {isSelected && <Check className="h-4 w-4 shrink-0 text-[#22D3EE]" />}
              </button>
            );
          })}
        </div>

        <hr className="my-3 border-[#27272A]" />

        {/* Multi-Language Selector (Foldable) */}
        <button
          type="button"
          onClick={() => setIsLanguageExpanded((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between rounded-lg py-1.5 text-left"
        >
          <div>
            <p className="text-xs font-bold text-white">{strings.sectionLanguage}</p>
            <p className="text-[11px] text-[#A1A1AA]">{currentLangMeta.displayName}</p>
          </div>
          {isLanguageExpanded ? (
            <ChevronUp className="h-5 w-5 text-white" />
          ) : (
            <ChevronDown className="h-5 w-5 text-white" />
          )}
        </button>

        {isLanguageExpanded && (
          <div className="mt-1.5 space-y-1.5">
            {LANGUAGE_OPTIONS.map((lang) => {
              const isSelected = currentLanguage === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => onSelectLanguage(lang.id)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                    isSelected
                      ? 'border-[#22D3EE] bg-[#22D3EE]/15'
                      : 'border-transparent bg-transparent hover:bg-[#141417]'
                  }`}
                >
                  <div>
                    <p
                      className={`text-xs ${
                        isSelected ? 'font-bold text-white' : 'font-medium text-[#E4E4E7]'
                      }`}
                    >
                      {lang.displayName}
                    </p>
                    <p className={`text-[11px] ${isSelected ? 'text-[#E4E4E7]' : 'text-[#A1A1AA]'}`}>
                      {lang.id === AppLanguage.AUTO
                        ? `${strings.autoDetectedLabel}: ${detectedLangMeta.displayName}`
                        : lang.subName}
                    </p>
                  </div>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-[#22D3EE]" />}
                </button>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
};
