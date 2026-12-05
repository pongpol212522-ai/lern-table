import React, { useState, useMemo, useEffect } from 'react';
import { Printer, FileSpreadsheet, Users, GraduationCap, DoorOpen } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useData } from '../context/DataContext';
import { DAYS, PERIODS, FLAG_CEREMONY_TIME } from '../lib/constants';
import { PageHeader, Card, Button, inputClass } from '../components/common/UI';

export default function PrintTimetablePage() {
  const {
    institution,
    activeSemester,
    departments,
    teachers,
    studentGroups,
    rooms,
    subjects,
    schedule,
    notify,
  } = useData();

  const [mode, setMode] = useState('teacher'); // 'teacher' | 'group' | 'room'
  const [selectedId, setSelectedId] = useState('');

  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d])), [departments]);
  const teacherMap = useMemo(() => Object.fromEntries(teachers.map((t) => [t.id, t])), [teachers]);
  const groupMap = useMemo(() => Object.fromEntries(studentGroups.map((g) => [g.id, g])), [studentGroups]);
  const roomMap = useMemo(() => Object.fromEntries(rooms.map((r) => [r.id, r])), [rooms]);
  const subjectByCode = useMemo(() => {
    const m = {};
    for (const s of subjects) {
      if (!m[s.code]) m[s.code] = s;
    }
    return m;
  }, [subjects]);

  const entityList = mode === 'teacher' ? teachers : mode === 'group' ? studentGroups : rooms;

  useEffect(() => {
    if (entityList.length > 0 && !entityList.some((x) => x.id === selectedId)) {
      setSelectedId(entityList[0].id);
    }
  }, [mode, entityList, selectedId]);

  const allEntries = schedule?.entries || [];

  const filteredEntries = useMemo(() => {
    if (!selectedId) return [];
    if (mode === 'teacher') {
      return allEntries.filter((e) => e.teacherId === selectedId || e.type === 'activity');
    }
    if (mode === 'group') {
      return allEntries.filter((e) => (e.groupIds || []).includes(selectedId));
    }
    return allEntries.filter((e) => e.roomId === selectedId);
  }, [allEntries, mode, selectedId]);

  // Summarize subjects for the top-right 2-column table
  const subjectSummary = useMemo(() => {
    const map = {};
    for (const e of filteredEntries) {
      const key = `${e.subjectCode}|${e.subjectName}`;
      if (!map[key]) {
        const meta = subjectByCode[e.subjectCode];
        map[key] = {
          code: e.subjectCode,
          name: e.subjectName,
          theory: e.type === 'activity' ? 0 : meta?.theory ?? '',
          practice: e.type === 'activity' ? 2 : meta?.practice ?? '',
          credit: e.type === 'activity' ? 0 : meta?.credit ?? '',
          hours: 0,
        };
      }
      map[key].hours += Number(e.duration || 0);
    }
    return Object.values(map).sort((a, b) => a.code.localeCompare(b.code));
  }, [filteredEntries, subjectByCode]);

  const totals = useMemo(() => {
    return subjectSummary.reduce(
      (acc, s) => ({
        theory: acc.theory + (Number(s.theory) || 0),
        practice: acc.practice + (Number(s.practice) || 0),
        credit: acc.credit + (Number(s.credit) || 0),
        hours: acc.hours + (Number(s.hours) || 0),
      }),
      { theory: 0, practice: 0, credit: 0, hours: 0 }
    );
  }, [subjectSummary]);

  const leftRows = subjectSummary.slice(0, 6);
  const rightRows = subjectSummary.slice(6, 12);

  // Build cell map for merged timetable rendering
  const { cellMap, covered } = useMemo(() => {
    const cm = {};
    const cov = new Set();
    for (const e of filteredEntries) {
      const k = `${e.day}-${e.startPeriod}`;
      if (!cm[k]) {
        cm[k] = e;
        for (let p = e.startPeriod + 1; p < e.startPeriod + e.duration; p++) {
          cov.add(`${e.day}-${p}`);
        }
      }
    }
    return { cellMap: cm, covered: cov };
  }, [filteredEntries]);

  const selectedEntity =
    mode === 'teacher'
      ? teacherMap[selectedId]
      : mode === 'group'
      ? groupMap[selectedId]
      : roomMap[selectedId];

  const handleExportExcel = () => {
    if (!selectedEntity) return;
    const headerRow = ['วัน / คาบ', `หน้าเสาธง (${FLAG_CEREMONY_TIME})`, ...PERIODS.map((p) => `คาบ ${p.num} (${p.label})`)];
    const rows = [
      [institution?.name || 'วิทยาลัยเทคนิคระยอง', `ภาคเรียนที่ ${activeSemester?.label || '-'}`],
      [
        mode === 'teacher'
          ? `ผู้สอน: ${selectedEntity.name}`
          : mode === 'group'
          ? `กลุ่มเรียน: ${selectedEntity.shortName} ${selectedEntity.name}`
          : `ห้องเรียน: ${selectedEntity.code} ${selectedEntity.name}`,
      ],
      [],
      headerRow,
    ];

    for (const day of DAYS) {
      const row = [day.label, 'กิจกรรมหน้าเสาธง'];
      for (const p of PERIODS) {
        const entry = filteredEntries.find(
          (e) => e.day === day.id && e.startPeriod <= p.num && e.startPeriod + e.duration - 1 >= p.num
        );
        if (entry) {
          const roomCode = roomMap[entry.roomId]?.code || '';
          const grp = (entry.groupIds || []).map((g) => groupMap[g]?.shortName || g).join(',');
          row.push(`${entry.subjectCode} ${roomCode} ${grp}`.trim());
        } else {
          row.push('');
        }
      }
      rows.push(row);
    }

    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ตารางสอน');
    const filename = `ตารางสอน_${selectedEntity.shortName || selectedEntity.code || 'export'}_${
      activeSemester?.label?.replace('/', '-') || 'term'
    }.xlsx`;
    XLSX.writeFile(wb, filename);
    notify(`ส่งออกไฟล์ Excel (${filename}) เรียบร้อยแล้ว`);
  };

  const signatories = institution?.signatories || [];

  return (
    <div className="space-y-5">
      <div className="no-print">
        <PageHeader
          title="พิมพ์ตารางสอนตามแบบฟอร์มทางการ"
          subtitle="จัดรูปแบบ A4 แนวนอนตามแบบฟอร์มวิทยาลัยเทคนิคระยอง พร้อมรองรับพิมพ์ PDF และส่งออก Excel"
          actions={
            <>
              <Button variant="secondary" onClick={handleExportExcel} disabled={!selectedEntity}>
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> ส่งออก Excel (.xlsx)
              </Button>
              <Button onClick={() => window.print()} disabled={!selectedEntity}>
                <Printer className="w-4 h-4" /> พิมพ์ / บันทึก PDF
              </Button>
            </>
          }
        />

        <Card padding="p-4" className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex gap-1.5">
            {[
              { id: 'teacher', label: 'ตารางสอนครู', icon: Users },
              { id: 'group', label: 'ตารางเรียนกลุ่ม', icon: GraduationCap },
              { id: 'room', label: 'ตารางใช้ห้อง', icon: DoorOpen },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                    mode === m.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 max-w-md">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className={inputClass}
            >
              {entityList.map((item) => (
                <option key={item.id} value={item.id}>
                  {mode === 'teacher'
                    ? `${item.code} - ${item.name}`
                    : mode === 'group'
                    ? `${item.shortName} (${item.level}) - ${item.name}`
                    : `${item.code} - ${item.name}`}
                </option>
              ))}
            </select>
          </div>
        </Card>
      </div>

      {/* Printable Official Form */}
      {!selectedEntity ? (
        <Card className="py-12 text-center text-slate-400">
          ยังไม่มีข้อมูลสำหรับแสดงแบบฟอร์มตารางสอน
        </Card>
      ) : (
        <div className="print-page bg-white rounded-xl border border-slate-300 shadow-sm p-5 text-black">
          {/* Top Header Section */}
          <div className="grid grid-cols-12 gap-3 mb-3 items-start">
            {/* Left Info Box */}
            <div className="col-span-12 lg:col-span-4 print:col-span-4 space-y-1 text-xs leading-snug">
              <div className="flex items-center gap-2.5 mb-2">
                {institution?.logoUrl ? (
                  <img
                    src={institution.logoUrl}
                    alt="logo"
                    className="w-12 h-12 object-contain shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full border-2 border-slate-800 flex items-center justify-center font-bold text-xs shrink-0">
                    สอศ.
                  </div>
                )}
                <div>
                  <div className="font-bold text-sm">{institution?.name || 'วิทยาลัยเทคนิคระยอง'}</div>
                  <div className="font-semibold">
                    ภาคเรียน {activeSemester ? `${activeSemester.term}/${activeSemester.year}` : '-'}
                  </div>
                </div>
              </div>

              {mode === 'teacher' && (
                <>
                  <div>
                    <span className="font-semibold">ผู้สอน:</span> {selectedEntity.name}
                  </div>
                  <div>
                    <span className="font-semibold">วุฒิการศึกษา:</span> {selectedEntity.education || '-'}
                  </div>
                  <div>
                    <span className="font-semibold">แผนกวิชา:</span>{' '}
                    {deptMap[selectedEntity.departmentId]?.name || 'เทคโนโลยีสารสนเทศและการสื่อสาร'}
                  </div>
                  <div>
                    <span className="font-semibold">หน้าที่พิเศษ:</span> {selectedEntity.position || '-'}
                  </div>
                </>
              )}

              {mode === 'group' && (
                <>
                  <div>
                    <span className="font-semibold">กลุ่มเรียน:</span> {selectedEntity.shortName} ({selectedEntity.code})
                  </div>
                  <div>
                    <span className="font-semibold">ชื่อกลุ่ม:</span> {selectedEntity.name}
                  </div>
                  <div>
                    <span className="font-semibold">ระดับชั้น:</span> {selectedEntity.level} • จำนวน {selectedEntity.studentCount || 0} คน
                  </div>
                  <div>
                    <span className="font-semibold">แผนกวิชา:</span>{' '}
                    {deptMap[selectedEntity.departmentId]?.name || 'เทคโนโลยีสารสนเทศและการสื่อสาร'}
                  </div>
                </>
              )}

              {mode === 'room' && (
                <>
                  <div>
                    <span className="font-semibold">ห้องเรียน / สถานที่:</span> {selectedEntity.code}
                  </div>
                  <div>
                    <span className="font-semibold">ชื่อห้อง:</span> {selectedEntity.name}
                  </div>
                  <div>
                    <span className="font-semibold">ความจุ:</span> {selectedEntity.capacity} ที่นั่ง
                  </div>
                </>
              )}
            </div>

            {/* Right 2-column Subject Summary Table */}
            <div className="col-span-12 lg:col-span-8 print:col-span-8">
              <table className="w-full border-collapse border border-black text-[10px]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-black px-1.5 py-1 w-20">รหัสวิชา</th>
                    <th className="border border-black px-1.5 py-1 text-left">ชื่อรายวิชา</th>
                    <th className="border border-black px-1 py-1 w-6">ท.</th>
                    <th className="border border-black px-1 py-1 w-6">ป.</th>
                    <th className="border border-black px-1 py-1 w-6">น.</th>
                    <th className="border border-black px-1 py-1 w-6">ช.</th>
                    <th className="border border-black px-1.5 py-1 w-20">รหัสวิชา</th>
                    <th className="border border-black px-1.5 py-1 text-left">ชื่อรายวิชา</th>
                    <th className="border border-black px-1 py-1 w-6">ท.</th>
                    <th className="border border-black px-1 py-1 w-6">ป.</th>
                    <th className="border border-black px-1 py-1 w-6">น.</th>
                    <th className="border border-black px-1 py-1 w-6">ช.</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: Math.max(5, leftRows.length, rightRows.length) }).map((_, i) => {
                    const L = leftRows[i];
                    const R = rightRows[i];
                    return (
                      <tr key={i}>
                        <td className="border border-black px-1 py-0.5 text-center font-mono">{L?.code || ''}</td>
                        <td className="border border-black px-1 py-0.5 truncate max-w-[150px]">{L?.name || ''}</td>
                        <td className="border border-black px-1 py-0.5 text-center">{L?.theory ?? ''}</td>
                        <td className="border border-black px-1 py-0.5 text-center">{L?.practice ?? ''}</td>
                        <td className="border border-black px-1 py-0.5 text-center">{L?.credit ?? ''}</td>
                        <td className="border border-black px-1 py-0.5 text-center font-semibold">{L?.hours || ''}</td>

                        <td className="border border-black px-1 py-0.5 text-center font-mono">{R?.code || ''}</td>
                        <td className="border border-black px-1 py-0.5 truncate max-w-[150px]">{R?.name || ''}</td>
                        <td className="border border-black px-1 py-0.5 text-center">{R?.theory ?? ''}</td>
                        <td className="border border-black px-1 py-0.5 text-center">{R?.practice ?? ''}</td>
                        <td className="border border-black px-1 py-0.5 text-center">{R?.credit ?? ''}</td>
                        <td className="border border-black px-1 py-0.5 text-center font-semibold">{R?.hours || ''}</td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={2} className="border border-black px-1.5 py-0.5 text-right">
                      รวมทั้งหมด
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center">{totals.theory}</td>
                    <td className="border border-black px-1 py-0.5 text-center">{totals.practice}</td>
                    <td className="border border-black px-1 py-0.5 text-center">{totals.credit}</td>
                    <td className="border border-black px-1 py-0.5 text-center">{totals.hours}</td>
                    <td colSpan={6} className="border border-black px-1.5 py-0.5 text-center font-normal text-slate-600">
                      (จันทร์–ศุกร์ 11 คาบ เวลา 08:30–19:30 น.)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Main Timetable Matrix */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-black text-[10px] text-center">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-black px-1.5 py-1 w-20">เวลา</th>
                  <th className="border border-black px-1 py-1 w-14 text-[9px]">{FLAG_CEREMONY_TIME}</th>
                  {PERIODS.map((p) => (
                    <th key={p.num} className="border border-black px-1 py-1 text-[9px]">
                      {p.label}
                    </th>
                  ))}
                </tr>
                <tr className="bg-slate-50">
                  <th className="border border-black px-1.5 py-1">วัน / คาบ</th>
                  <th className="border border-black px-1 py-1 text-[9px]">หน้าเสาธง</th>
                  {PERIODS.map((p) => (
                    <th key={p.num} className="border border-black px-1 py-1 font-bold">
                      {p.num}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day, dIdx) => (
                  <tr key={day.id} className="h-14">
                    <td className="border border-black px-1.5 py-1 font-semibold bg-slate-50/70">
                      {day.label}
                    </td>

                    {dIdx === 0 && (
                      <td
                        rowSpan={DAYS.length}
                        className="border border-black px-1 py-1 bg-slate-50/40 text-[9px] font-medium align-middle"
                      >
                        <div className="[writing-mode:vertical-rl] rotate-180 mx-auto tracking-wide">
                          กิจกรรมหน้าเสาธง
                        </div>
                      </td>
                    )}

                    {PERIODS.map((p) => {
                      const key = `${day.id}-${p.num}`;
                      if (covered.has(key)) return null;
                      const entry = cellMap[key];

                      if (!entry) {
                        return (
                          <td key={p.num} className="border border-black px-1 py-1">
                            &nbsp;
                          </td>
                        );
                      }

                      const room = roomMap[entry.roomId];
                      const teacher = teacherMap[entry.teacherId];
                      const groupLabels = (entry.groupIds || [])
                        .map((gid) => {
                          const g = groupMap[gid];
                          if (!g) return gid;
                          return `${g.shortName}${g.studentCount ? ` (${g.studentCount})` : ''}`;
                        })
                        .join(', ');

                      return (
                        <td
                          key={p.num}
                          colSpan={entry.duration}
                          className={`border border-black px-1 py-1 leading-tight align-middle ${
                            entry.type === 'activity'
                              ? 'bg-emerald-50/70'
                              : entry.type === 'homeroom'
                              ? 'bg-purple-50/70'
                              : 'bg-white'
                          }`}
                        >
                          <div className="font-bold font-mono">{entry.subjectCode}</div>
                          <div className="font-semibold">{room?.code || ''}</div>
                          {mode !== 'group' && entry.type !== 'activity' && (
                            <div className="text-[9px]">{groupLabels}</div>
                          )}
                          {mode !== 'teacher' && entry.type !== 'activity' && (
                            <div className="text-[9px]">{teacher?.name || ''}</div>
                          )}
                          {entry.type === 'activity' && (
                            <div className="text-[9px]">คาบกิจกรรม</div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Official 4-Position Signature Footer */}
          {signatories.length > 0 && (
            <div
              className="grid gap-4 mt-8 pt-2 text-[11px] text-center"
              style={{ gridTemplateColumns: `repeat(${signatories.length}, minmax(0, 1fr))` }}
            >
              {signatories.map((sig, idx) => (
                <div key={idx} className="space-y-1">
                  <div>ลงชื่อ......................................................</div>
                  <div>({sig.name || '...........................................'})</div>
                  <div className="font-semibold">{sig.role}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
