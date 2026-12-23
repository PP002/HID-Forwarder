import React, { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Copy, Terminal, Trash2 } from 'lucide-react';
import { AppLanguage, LogEntry, LogLevel } from '../hid/hidTypes';
import { LocalizedStrings } from '../i18n/languages';
import { resolveLogMessage } from '../i18n/logLocalizer';

interface TerminalLogsCardProps {
  strings: LocalizedStrings;
  currentLanguage: AppLanguage;
  logs: LogEntry[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onClearLogs: () => void;
  onCopyLogs: () => void;
  fillRemaining: boolean;
}

export const TerminalLogsCard: React.FC<TerminalLogsCardProps> = ({
  strings,
  currentLanguage,
  logs,
  isExpanded,
  onToggleExpand,
  onClearLogs,
  onCopyLogs,
  fillRemaining,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isExpanded && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs.length, isExpanded]);

  return (
    <section
      className={`flex flex-col rounded-xl border border-[#27272A] bg-[#09090B] p-3 ${
        isExpanded && fillRemaining ? 'min-h-[220px] flex-1' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex cursor-pointer items-center gap-1.5 text-left"
        >
          <span className="flex h-6 w-6 items-center justify-center text-[#22D3EE]">
            {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </span>
          <Terminal className="h-[18px] w-[18px] text-[#E4E4E7]" />
          <h2 className="text-[14px] font-bold text-[#FAFAFA]">{strings.terminalLogsTitle}</h2>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onClearLogs}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-[#141417] hover:text-white"
            aria-label={strings.btnClear}
            title={strings.btnClear}
          >
            <Trash2 className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={onCopyLogs}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#22D3EE] hover:bg-[#141417]"
            aria-label={strings.btnCopy}
            title={strings.btnCopy}
          >
            <Copy className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div
          ref={scrollRef}
          className={`mt-2 overflow-y-auto rounded-lg border border-[#27272A] bg-black p-2 font-mono text-[11px] ${
            fillRemaining ? 'min-h-[180px] flex-1' : 'h-[200px]'
          }`}
        >
          {logs.length === 0 ? (
            <div className="flex h-full items-center justify-center text-[#A1A1AA]">
              {strings.noLogsYet}
            </div>
          ) : (
            <div className="space-y-0.5">
              {logs.map((entry) => {
                const textColor =
                  entry.level === LogLevel.SUCCESS || entry.level === LogLevel.ERROR
                    ? 'text-white'
                    : 'text-[#E4E4E7]';
                return (
                  <div key={entry.id} className="flex items-start gap-1 leading-[1.45]">
                    <span className="shrink-0 text-[#A1A1AA]">[{entry.timestamp}]</span>
                    <span className={`break-words ${textColor}`}>
                      {resolveLogMessage(entry, currentLanguage)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
