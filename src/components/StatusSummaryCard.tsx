import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  ConnectedUsbKeyboard,
  HidState,
  MouseRelayState,
  WacomModelSpec,
  WacomState,
} from '../hid/hidTypes';
import { LocalizedStrings } from '../i18n/languages';

interface StatusSummaryCardProps {
  strings: LocalizedStrings;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isHidRegistered: boolean;
  connectionState: HidState;
  connectedHost: string | null;
  isSocketListening: boolean;
  isClientConnected: boolean;
  packetsForwarded: number;
  activeKeyboards: ConnectedUsbKeyboard[];
  wacomState: WacomState;
  wacomModel: WacomModelSpec | null;
  mouseState: MouseRelayState;
  activeMouseCount: number;
  onToggleWacom: () => void;
  onToggleMouse: () => void;
}

export const StatusSummaryCard: React.FC<StatusSummaryCardProps> = ({
  strings,
  isExpanded,
  onToggleExpand,
  isHidRegistered,
  connectionState,
  connectedHost,
  isSocketListening,
  isClientConnected,
  packetsForwarded,
  activeKeyboards,
  wacomState,
  wacomModel,
  mouseState,
  activeMouseCount,
  onToggleWacom,
  onToggleMouse,
}) => {
  const statusDotColor =
    connectionState === HidState.CONNECTED
      ? 'bg-[#10B981]'
      : isHidRegistered
        ? 'bg-[#22D3EE]'
        : 'bg-[#F59E0B]';

  const summaryText =
    connectionState === HidState.CONNECTED
      ? `${strings.deviceConnected}: ${connectedHost ?? ''}`
      : connectionState === HidState.CONNECTING
        ? strings.chipHostConnecting
        : connectionState === HidState.DISCONNECTING
          ? strings.chipHostDisconnecting
          : isHidRegistered
            ? strings.btHidReady
            : strings.btHidInit;

  const mouseChipLabel =
    activeMouseCount > 0
      ? strings.mouseActiveChipFmt.replace('%d', String(activeMouseCount))
      : mouseState === MouseRelayState.WAITING_FOR_DEVICE
        ? strings.mouseWaitingChip
        : mouseState === MouseRelayState.REQUESTING_PERMISSION
          ? strings.mousePermChip
          : mouseState === MouseRelayState.ACTIVE
            ? strings.mouseActiveChipFmt.replace('%d', '1')
            : strings.mouseStoppedChip;

  const mouseDotColor =
    activeMouseCount > 0 || mouseState === MouseRelayState.ACTIVE
      ? 'bg-[#10B981]'
      : mouseState === MouseRelayState.WAITING_FOR_DEVICE ||
          mouseState === MouseRelayState.REQUESTING_PERMISSION
        ? 'bg-[#F59E0B]'
        : 'bg-[#A1A1AA]';

  const shortWacomModel = wacomModel?.modelName.split(' (')[0] ?? 'Wacom';
  const wacomChipLabel =
    wacomState === WacomState.ACTIVE
      ? strings.wacomActiveChipFmt.replace('%s', shortWacomModel)
      : wacomState === WacomState.WAITING_FOR_DEVICE
        ? strings.wacomWaitingChip
        : wacomState === WacomState.REQUESTING_PERMISSION
          ? strings.wacomPermChip
          : strings.wacomStoppedChip;

  const wacomDotColor =
    wacomState === WacomState.ACTIVE
      ? 'bg-[#10B981]'
      : wacomState === WacomState.WAITING_FOR_DEVICE ||
          wacomState === WacomState.REQUESTING_PERMISSION
        ? 'bg-[#F59E0B]'
        : 'bg-[#A1A1AA]';

  return (
    <section className="rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-2.5">
      <div
        onClick={onToggleExpand}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleExpand();
          }
        }}
        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${statusDotColor}`} />
          <div className="min-w-0">
            <h2 className="text-[13px] font-bold text-white">{strings.systemStatusTitle}</h2>
            {!isExpanded && (
              <p
                className={`truncate text-[11px] ${
                  connectionState === HidState.CONNECTED ? 'text-white' : 'text-[#A1A1AA]'
                }`}
              >
                {summaryText}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <span className="font-mono text-xs font-bold text-[#E4E4E7]"># {packetsForwarded}</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#22D3EE] hover:bg-[#141417]"
            aria-label={strings.cdToggleExpand}
          >
            {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-2 border-t border-[#27272A] pt-2.5">
          <div className="flex flex-wrap gap-2">
            {/* HID Status Chip */}
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-xs text-[#FAFAFA]">
              <span
                className={`h-2 w-2 rounded-full ${isHidRegistered ? 'bg-[#10B981]' : 'bg-[#F59E0B]'}`}
              />
              <span>{isHidRegistered ? strings.btHidReady : strings.btHidInit}</span>
            </div>

            {/* Host Connection Status Chip */}
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-xs text-[#FAFAFA]">
              <span
                className={`h-2 w-2 rounded-full ${
                  connectionState === HidState.CONNECTED ? 'bg-[#10B981]' : 'bg-[#A1A1AA]'
                }`}
              />
              <span>
                {connectionState === HidState.CONNECTED
                  ? `${strings.deviceConnected}: ${connectedHost ?? ''}`
                  : connectionState === HidState.CONNECTING
                    ? strings.chipHostConnecting
                    : connectionState === HidState.DISCONNECTING
                      ? strings.chipHostDisconnecting
                      : strings.deviceDisconnected}
              </span>
            </div>

            {/* Foreground USB Keyboard Status Chip */}
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-xs text-[#FAFAFA]">
              <span
                className={`h-2 w-2 rounded-full ${
                  activeKeyboards.length > 0 ? 'bg-[#10B981]' : 'bg-[#22D3EE]'
                }`}
              />
              <span>
                {activeKeyboards.length > 0
                  ? `${strings.chipUsbKbForeground} (${activeKeyboards.length})`
                  : strings.chipUsbKbForeground}
              </span>
            </div>

            {/* USB Mouse Status Chip */}
            <button
              type="button"
              onClick={onToggleMouse}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-xs text-[#FAFAFA] hover:border-[#3F3F46]"
            >
              <span className={`h-2 w-2 rounded-full ${mouseDotColor}`} />
              <span>{mouseChipLabel}</span>
            </button>

            {/* Wacom OTG Pen Status Chip */}
            <button
              type="button"
              onClick={onToggleWacom}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-xs text-[#FAFAFA] hover:border-[#3F3F46]"
            >
              <span className={`h-2 w-2 rounded-full ${wacomDotColor}`} />
              <span>{wacomChipLabel}</span>
            </button>

            {/* Socket Relay Status Chip */}
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141417] px-2.5 py-1.5 text-xs text-[#FAFAFA]">
              <span
                className={`h-2 w-2 rounded-full ${
                  isClientConnected
                    ? 'bg-[#10B981]'
                    : isSocketListening
                      ? 'bg-[#22D3EE]'
                      : 'bg-[#F43F5E]'
                }`}
              />
              <span>
                {isClientConnected
                  ? strings.socketClientConnected
                  : isSocketListening
                    ? strings.socketListening
                    : strings.socketInactive}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
