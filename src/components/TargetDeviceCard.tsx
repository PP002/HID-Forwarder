import React from 'react';
import { BluetoothSearching, Link2Off, MonitorSmartphone } from 'lucide-react';
import { HidState } from '../hid/hidTypes';
import { LocalizedStrings } from '../i18n/languages';

interface TargetDeviceCardProps {
  strings: LocalizedStrings;
  connectionState: HidState;
  connectedHost: string | null;
  onMakeDiscoverable: () => void;
  onDisconnectTarget: () => void;
  onChooseBonded: () => void;
}

export const TargetDeviceCard: React.FC<TargetDeviceCardProps> = ({
  strings,
  connectionState,
  connectedHost,
  onMakeDiscoverable,
  onDisconnectTarget,
  onChooseBonded,
}) => {
  const isConnected = connectionState === HidState.CONNECTED;

  return (
    <section className="rounded-xl border border-[#27272A] bg-[#09090B] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-bold text-[#FAFAFA]">{strings.targetDeviceCardTitle}</h2>
        {isConnected && connectedHost && (
          <span className="truncate text-xs font-semibold text-white">{connectedHost}</span>
        )}
      </div>

      {!isConnected && (
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#A1A1AA]">
          {strings.connectByTargetHint}
        </p>
      )}

      <div className="mt-2.5 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onMakeDiscoverable}
            className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#22D3EE] px-3 text-[13px] font-semibold text-black transition-opacity hover:opacity-90 active:scale-[0.99]"
          >
            <BluetoothSearching className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate">{strings.btnMakeDiscoverable}</span>
          </button>

          <button
            type="button"
            onClick={onChooseBonded}
            className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#27272A] bg-transparent px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#141417] active:scale-[0.99]"
          >
            <MonitorSmartphone className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate">{strings.btnBondedList}</span>
          </button>
        </div>

        {isConnected && (
          <button
            type="button"
            onClick={onDisconnectTarget}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#F43F5E] px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 active:scale-[0.99]"
          >
            <Link2Off className="h-[18px] w-[18px] shrink-0" />
            <span>{strings.btnDisconnect}</span>
          </button>
        )}
      </div>
    </section>
  );
};
