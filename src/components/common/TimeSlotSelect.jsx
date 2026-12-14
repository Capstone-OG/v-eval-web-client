import React, { useMemo, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import dayjs from 'dayjs';
import { Clock, ChevronDown, Check } from 'lucide-react';

export const STANDARD_SHIFT_PRESETS = [
  { id: 'morning-1', label: 'Sáng 1', start: '07:30', end: '09:30' },
  { id: 'morning-2', label: 'Sáng 2', start: '09:30', end: '11:30' },
  { id: 'afternoon-1', label: 'Chiều 1', start: '13:30', end: '15:30' },
  { id: 'afternoon-2', label: 'Chiều 2', start: '15:30', end: '17:30' },
  { id: 'evening', label: 'Tối', start: '18:00', end: '20:00' }
];

export function parseTimeToDayjs(hhmm) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return dayjs().hour(h).minute(m).second(0).millisecond(0);
}

export function formatDurationVietnamese(diffMinutes) {
  if (!Number.isFinite(diffMinutes) || diffMinutes <= 0) return '';
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hours > 0 && mins > 0) return `${hours}g${String(mins).padStart(2, '0')}`;
  if (hours > 0) return `${hours} giờ`;
  return `${mins} phút`;
}

export function computeSlotDurationLabel(startTime, endTime) {
  const s = parseTimeToDayjs(startTime);
  const e = parseTimeToDayjs(endTime);
  if (!s || !e) return '';
  const diff = e.diff(s, 'minute');
  return diff > 0 ? formatDurationVietnamese(diff) : '';
}

export function resolveNextValidEndTime(newStart, prevStart, prevEnd, maxHour = 22) {
  const sNew = parseTimeToDayjs(newStart);
  if (!sNew) return prevEnd || '20:00';

  const sPrev = parseTimeToDayjs(prevStart);
  const ePrev = parseTimeToDayjs(prevEnd);
  const prevDiff = sPrev && ePrev ? ePrev.diff(sPrev, 'minute') : 120;
  const targetDiff = prevDiff >= 30 && prevDiff <= 240 ? prevDiff : 120;

  let candidate = sNew.add(targetDiff, 'minute');
  const maxAllowed = dayjs().hour(maxHour).minute(0).second(0).millisecond(0);
  if (candidate.isAfter(maxAllowed)) {
    candidate = maxAllowed;
  }
  if (!candidate.isAfter(sNew)) {
    candidate = sNew.add(30, 'minute');
  }
  return candidate.format('HH:mm');
}

function buildTimeSlots({ startHour = 7, endHour = 22, stepMinutes = 30, includeValue = '' }) {
  const slots = [];
  let cursor = dayjs().hour(startHour).minute(0).second(0).millisecond(0);
  const limit = dayjs().hour(endHour).minute(0).second(0).millisecond(0);

  while (cursor.isBefore(limit) || cursor.isSame(limit)) {
    slots.push(cursor.format('HH:mm'));
    cursor = cursor.add(stepMinutes, 'minute');
  }

  const normalized = parseTimeToDayjs(includeValue)?.format('HH:mm');
  if (normalized && !slots.includes(normalized)) {
    slots.push(normalized);
    slots.sort();
  }
  return slots;
}

export default function TimeSlotSelect({
  value,
  onChange,
  ariaLabel = 'Chọn giờ',
  minTime = null,
  maxTime = null,
  startHour = 7,
  endHour = 22,
  stepMinutes = 30,
  showDurationFrom = null,
  placeholder = 'Chọn giờ'
}) {
  const [open, setOpen] = useState(false);

  const normalizedValue = useMemo(
    () => parseTimeToDayjs(value)?.format('HH:mm') || '',
    [value]
  );

  const options = useMemo(() => {
    const raw = buildTimeSlots({
      startHour,
      endHour,
      stepMinutes,
      includeValue: normalizedValue
    });
    const minD = parseTimeToDayjs(minTime);
    const maxD = parseTimeToDayjs(maxTime);
    const baseD = parseTimeToDayjs(showDurationFrom);

    return raw
      .filter((hhmm) => {
        const cur = parseTimeToDayjs(hhmm);
        if (!cur) return false;
        if (minD && !cur.isAfter(minD)) return false;
        if (maxD && cur.isAfter(maxD)) return false;
        return true;
      })
      .map((hhmm) => {
        const cur = parseTimeToDayjs(hhmm);
        const diff = baseD && cur ? cur.diff(baseD, 'minute') : null;
        return {
          value: hhmm,
          duration: diff && diff > 0 ? formatDurationVietnamese(diff) : ''
        };
      });
  }, [startHour, endHour, stepMinutes, normalizedValue, minTime, maxTime, showDurationFrom]);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          className={`w-full h-10 px-3 rounded-xl border-2 bg-white text-xs font-bold flex items-center justify-between gap-2 shadow-[0_3px_10px_-4px_rgba(15,23,42,0.08)] cursor-pointer transition-all focus:outline-none ${
            open
              ? 'border-blue-600 ring-2 ring-blue-600/15 text-slate-950'
              : 'border-slate-300/90 hover:border-slate-500 text-slate-900'
          }`}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Clock className={`w-3.5 h-3.5 shrink-0 ${open ? 'text-blue-700' : 'text-slate-500'}`} />
            <span className="font-mono text-[13px] font-extrabold tabular-nums">
              {normalizedValue || placeholder}
            </span>
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 text-slate-500 transition-transform duration-150 ${
              open ? 'rotate-180 text-blue-700' : ''
            }`}
          />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-[80] w-[264px] rounded-2xl border-2 border-slate-300 bg-white p-2.5 shadow-[0_22px_48px_-10px_rgba(15,23,42,0.26),0_8px_18px_-4px_rgba(15,23,42,0.12)] outline-none"
        >
          <div className="flex items-center justify-between px-1 pb-2 mb-2 border-b border-slate-200">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
              {ariaLabel} (24h)
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-400">
              Bước {stepMinutes}p
            </span>
          </div>

          {options.length === 0 ? (
            <div className="py-5 text-center text-xs font-medium text-slate-500">
              Không có khung giờ hợp lệ.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 max-h-[224px] overflow-y-auto pr-0.5">
              {options.map((opt) => {
                const isSelected = opt.value === normalizedValue;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`px-2 py-2 rounded-xl border-2 text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                      isSelected
                        ? 'bg-blue-700 border-blue-700 text-white shadow-xs'
                        : 'bg-white border-slate-200 hover:border-blue-500 text-slate-800 hover:text-blue-800 hover:bg-blue-50/60'
                    }`}
                  >
                    <span className="font-mono text-xs font-extrabold tabular-nums leading-none inline-flex items-center gap-1">
                      <span>{opt.value}</span>
                      {isSelected && <Check className="w-3 h-3 shrink-0" />}
                    </span>
                    {opt.duration && (
                      <span
                        className={`font-mono text-[10px] font-semibold mt-1 leading-none ${
                          isSelected ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        +{opt.duration}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
