import React from 'react';
import { Lock, Coffee, Sparkles, Home } from 'lucide-react';
import { DAYS, PERIODS, LUNCH_PERIODS, RESERVED_ACTIVITY } from '../../lib/constants';

const SUBJECT_PALETTE = [
  'bg-indigo-50 border-indigo-200 text-indigo-900 hover:bg-indigo-100/80',
  'bg-sky-50 border-sky-200 text-sky-900 hover:bg-sky-100/80',
  'bg-teal-50 border-teal-200 text-teal-900 hover:bg-teal-100/80',
  'bg-blue-50 border-blue-200 text-blue-900 hover:bg-blue-100/80',
  'bg-cyan-50 border-cyan-200 text-cyan-900 hover:bg-cyan-100/80',
  'bg-violet-50 border-violet-200 text-violet-900 hover:bg-violet-100/80',
];

function colorForCode(code = '') {
  let hash = 0;
  for (let i = 0; i < code.length; i++) hash = (hash * 31 + code.charCodeAt(i)) % SUBJECT_PALETTE.length;
  return SUBJECT_PALETTE[Math.abs(hash)];
}

export default function TimetableGrid({
  entries = [],
  viewMode = 'teacher', // 'teacher' | 'group' | 'room'
  selectedEntity = null,
  teacherMap = {},
  groupMap = {},
  roomMap = {},
  onSelectEntry,
  unavailableSlots = [],
}) {
  // Build lookup: day -> startPeriod -> entry, and track covered cells
  const cellMap = {};
  const covered = new Set();

  for (const e of entries) {
    const startKey = `${e.day}-${e.startPeriod}`;
    if (!cellMap[startKey]) {
      cellMap[startKey] = e;
      for (let p = e.startPeriod + 1; p < e.startPeriod + e.duration; p++) {
        covered.add(`${e.day}-${p}`);
      }
    }
  }

  const unavailSet = new Set(unavailableSlots || []);

  return (
    <div className="overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-xs">
      <table className="w-full border-collapse text-xs min-w-[980px]">
        <thead>
          <tr className="bg-slate-800 text-white">
            <th className="p-2.5 border border-slate-700 text-left w-28 font-semibold">
              วัน / คาบ
            </th>
            {PERIODS.map((p) => (
              <th
                key={p.num}
                className={`p-2 border border-slate-700 text-center font-medium ${
                  p.isLunchOption ? 'bg-slate-700/80' : ''
                }`}
              >
                <div className="font-bold text-sm">คาบ {p.num}</div>
                <div className="text-[10px] text-slate-300 font-normal">{p.label}</div>
                {p.isLunchOption && (
                  <div className="text-[9px] text-amber-300 mt-0.5">พัก 4/5</div>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((day) => {
            // Check which lunch period is free for this row
            const busy4 = entries.some(
              (e) => e.day === day.id && e.startPeriod <= 4 && e.startPeriod + e.duration - 1 >= 4
            );
            const busy5 = entries.some(
              (e) => e.day === day.id && e.startPeriod <= 5 && e.startPeriod + e.duration - 1 >= 5
            );
            const hasClassesToday = entries.some((e) => e.day === day.id && e.type !== 'activity');

            return (
              <tr key={day.id} className="h-24">
                <td className="p-2.5 border border-slate-200 bg-slate-50 font-semibold text-slate-800 align-middle">
                  <div>{day.label}</div>
                  {viewMode === 'group' && hasClassesToday && (
                    <div className="mt-1">
                      {!busy4 || !busy5 ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                          <Coffee className="w-3 h-3" /> พักคาบ {!busy4 ? '4' : '5'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                          ไม่มีพัก!
                        </span>
                      )}
                    </div>
                  )}
                </td>

                {PERIODS.map((p) => {
                  const key = `${day.id}-${p.num}`;
                  if (covered.has(key)) return null;

                  const entry = cellMap[key];
                  const isWedAct =
                    day.id === RESERVED_ACTIVITY.day && RESERVED_ACTIVITY.periods.includes(p.num);
                  const isUnavail = viewMode === 'teacher' && unavailSet.has(key);

                  if (entry) {
                    const room = roomMap[entry.roomId];
                    const teacher = teacherMap[entry.teacherId];
                    const groupsLabel = (entry.groupIds || [])
                      .map((gid) => groupMap[gid]?.shortName || gid)
                      .join(', ');

                    let cardStyle = colorForCode(entry.subjectCode);
                    if (entry.type === 'activity') {
                      cardStyle = 'bg-emerald-50 border-emerald-300 text-emerald-900';
                    } else if (entry.type === 'homeroom') {
                      cardStyle = 'bg-purple-50 border-purple-300 text-purple-900 hover:bg-purple-100/80';
                    }

                    return (
                      <td
                        key={p.num}
                        colSpan={entry.duration}
                        className="p-1 border border-slate-200 align-top"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectEntry && onSelectEntry(entry)}
                          className={`w-full h-full min-h-[84px] text-left p-2 rounded-lg border transition-all flex flex-col justify-between cursor-pointer ${cardStyle}`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono font-bold text-[11px] truncate flex items-center gap-1">
                                {entry.type === 'activity' && <Sparkles className="w-3 h-3 shrink-0" />}
                                {entry.type === 'homeroom' && <Home className="w-3 h-3 shrink-0" />}
                                {entry.subjectCode}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {entry.locked && <Lock className="w-3 h-3 text-slate-500" />}
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/70 font-semibold">
                                  {entry.duration} ชม.
                                </span>
                              </div>
                            </div>
                            <div className="font-medium text-[11px] leading-snug line-clamp-2 mt-0.5">
                              {entry.subjectName}
                            </div>
                          </div>

                          <div className="mt-1.5 pt-1 border-t border-black/5 flex flex-wrap items-center justify-between gap-1 text-[10px] opacity-85">
                            {viewMode !== 'room' && (
                              <span className="font-semibold">{room?.code || '-'}</span>
                            )}
                            {viewMode !== 'group' && entry.type !== 'activity' && (
                              <span className="truncate max-w-[140px]">{groupsLabel || '-'}</span>
                            )}
                            {viewMode !== 'teacher' && entry.type !== 'activity' && (
                              <span className="truncate max-w-[140px]">
                                {teacher?.name?.replace(/^(นาย|นางสาว|นาง)/, '') || '-'}
                              </span>
                            )}
                            {entry.type === 'activity' && <span>สงวนคาบกิจกรรม</span>}
                          </div>
                        </button>
                      </td>
                    );
                  }

                  // Empty cell
                  return (
                    <td
                      key={p.num}
                      className={`p-1 border border-slate-200 text-center align-middle ${
                        isWedAct
                          ? 'bg-emerald-50/40 text-emerald-600/70'
                          : isUnavail
                          ? 'bg-amber-50/70 text-amber-600'
                          : LUNCH_PERIODS.includes(p.num)
                          ? 'bg-slate-50/50'
                          : 'bg-white'
                      }`}
                    >
                      {isWedAct ? (
                        <span className="text-[10px] font-medium">สงวนกิจกรรม</span>
                      ) : isUnavail ? (
                        <span className="text-[10px] font-medium">งดสอน</span>
                      ) : (
                        <span className="text-slate-200">-</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
