import React from 'react';
import { Bluetooth } from 'lucide-react';
import { BondedDevice } from '../hid/hidTypes';
import { LocalizedStrings } from '../i18n/languages';

interface BondedDevicesDialogProps {
  isOpen: boolean;
  strings: LocalizedStrings;
  devices: BondedDevice[];
  onSelectDevice: (device: BondedDevice) => void;
  onClose: () => void;
}

export const BondedDevicesDialog: React.FC<BondedDevicesDialogProps> = ({
  isOpen,
  strings,
  devices,
  onSelectDevice,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-sm rounded-2xl border border-[#27272A] bg-[#09090B] p-5 text-[#FAFAFA] shadow-2xl"
      >
        <h3 className="text-base font-bold text-white">{strings.bondedDialogTitle}</h3>

        <div className="mt-4 max-h-[260px] space-y-2 overflow-y-auto">
          {devices.length === 0 ? (
            <p className="whitespace-pre-line text-sm text-[#A1A1AA]">{strings.noBondedDevices}</p>
          ) : (
            devices.map((device) => (
              <button
                key={device.address}
                type="button"
                onClick={() => onSelectDevice(device)}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[#27272A] bg-[#141417] p-3 text-left transition-colors hover:border-[#22D3EE]"
              >
                <div>
                  <p className="text-sm font-bold text-[#FAFAFA]">{device.name}</p>
                  <p className="font-mono text-xs text-[#A1A1AA]">{device.address}</p>
                </div>
                <Bluetooth className="h-5 w-5 shrink-0 text-[#22D3EE]" />
              </button>
            ))
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold text-white hover:bg-[#141417]"
          >
            {strings.btnOk}
          </button>
        </div>
      </div>
    </div>
  );
};
