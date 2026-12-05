import React from 'react';
import {
  Users,
  BookOpen,
  GraduationCap,
  DoorOpen,
  CalendarClock,
  DatabaseZap,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Printer,
  ClipboardList,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { calculateTeacherLoads } from '../scheduler/constraints';
import { HARD_LOAD_LIMITS, getRuleById } from '../lib/constants';
import { PageHeader, Card, Button, Badge } from '../components/common/UI';

export default function DashboardPage({ onNavigate }) {
  const {
    institution,
    activeSemester,
    teachers,
    studentGroups,
    rooms,
    subjects,
    semesterAssignments,
    schedule,
    loading,
    seeding,
    isEmpty,
    handleSeedData,
  } = useData();

  const teacherLoads = calculateTeacherLoads({
    teachers,
    assignments: semesterAssignments,
    includeActivity: true,
    includeHomeroom: true,
  });

  const okTeachers = teacherLoads.filter((t) => t.status === 'ok').length;
  const underTeachers = teacherLoads.filter((t) => t.status === 'under').length;
  const overTeachers = teacherLoads.filter((t) => t.status === 'over').length;

  const stats = [
    { label: 'ครูผู้สอน', value: teachers.length, icon: Users, color: 'bg-indigo-50 text-indigo-600', page: 'teachers' },
    { label: 'รายวิชา', value: subjects.length, icon: BookOpen, color: 'bg-blue-50 text-blue-600', page: 'subjects' },
    { label: 'กลุ่มเรียน', value: studentGroups.length, icon: GraduationCap, color: 'bg-purple-50 text-purple-600', page: 'groups' },
    { label: 'ห้องเรียน/สถานที่', value: rooms.length, icon: DoorOpen, color: 'bg-emerald-50 text-emerald-600', page: 'rooms' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="แดชบอร์ดระบบจัดตารางสอน"
        subtitle={`${institution?.name || 'วิทยาลัยเทคนิคระยอง'} • ${
          activeSemester ? `ภาคเรียนที่ ${activeSemester.term}/${activeSemester.year}` : 'ยังไม่ได้เลือกภาคเรียน'
        }`}
        actions={
          <>
            <Button variant="secondary" onClick={handleSeedData} disabled={seeding}>
              <DatabaseZap className="w-4 h-4 text-amber-600" />
              {seeding ? 'กำลังนำเข้า...' : 'นำเข้าข้อมูลตั้งต้น (Excel)'}
            </Button>
            <Button onClick={() => onNavigate('scheduler')}>
              <CalendarClock className="w-4 h-4" /> ไปหน้าจัดตารางสอน
            </Button>
          </>
        }
      />

      {/* First-time empty Firestore banner */}
      {isEmpty && !loading && (
        <Card className="border-indigo-200 bg-indigo-50/60">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-semibold text-indigo-950 flex items-center gap-2">
                <DatabaseZap className="w-5 h-5 text-indigo-600" />
                ยังไม่มีข้อมูลในฐานข้อมูล Firebase Firestore
              </h3>
              <p className="text-sm text-indigo-800">
                กดปุ่มด้านขวาเพื่อนำเข้าข้อมูลตั้งต้นทั้งหมดจากไฟล์ Excel (ครู 10 คน, กลุ่มเรียน 12 กลุ่ม, รายวิชา, ห้องเรียน และการมอบหมายงานสอนภาคเรียน 2/2569) ลงฐานข้อมูลทันที
              </p>
            </div>
            <Button onClick={handleSeedData} disabled={seeding} className="shrink-0">
              <DatabaseZap className="w-4 h-4" />
              {seeding ? 'กำลังนำเข้าข้อมูล...' : 'นำเข้าข้อมูลจาก Excel ทันที'}
            </Button>
          </div>
        </Card>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((st) => {
          const Icon = st.icon;
          return (
            <button
              key={st.label}
              type="button"
              onClick={() => onNavigate(st.page)}
              className="text-left bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs hover:border-indigo-300 hover:shadow-sm transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-xl ${st.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors" />
              </div>
              <div className="mt-4">
                <div className="text-2xl font-bold text-slate-900">{st.value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{st.label}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick status row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-slate-900">
                สรุปภาระงานสอนรายครู (เกณฑ์ Hard Constraint: {HARD_LOAD_LIMITS.min}–{HARD_LOAD_LIMITS.max} คาบ/สัปดาห์)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                รวมคาบสอน + กิจกรรมวันพุธ (2 คาบ) + Home Room (1 คาบ หากเปิดใช้งาน)
              </p>
            </div>
            <div className="flex gap-1.5">
              <Badge color="emerald">ผ่าน {okTeachers}</Badge>
              {underTeachers > 0 && <Badge color="amber">ต่ำกว่าเกณฑ์ {underTeachers}</Badge>}
              {overTeachers > 0 && <Badge color="rose">เกินเกณฑ์ {overTeachers}</Badge>}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-y border-slate-200 text-slate-600 text-xs">
                <tr>
                  <th className="px-3 py-2 font-semibold">ครูผู้สอน</th>
                  <th className="px-3 py-2 font-semibold text-center">คาบสอน</th>
                  <th className="px-3 py-2 font-semibold text-center">กิจกรรม/HR</th>
                  <th className="px-3 py-2 font-semibold text-center">รวม</th>
                  <th className="px-3 py-2 font-semibold">เกณฑ์เบิก</th>
                  <th className="px-3 py-2 font-semibold text-right">สถานะ (18–50)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teacherLoads.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-slate-400">
                      ยังไม่มีข้อมูลครู
                    </td>
                  </tr>
                ) : (
                  teacherLoads.map((tl) => {
                    const rule = getRuleById(tl.teacher.loadRuleId);
                    const pct = Math.min(100, Math.round((tl.totalHours / HARD_LOAD_LIMITS.max) * 100));
                    return (
                      <tr key={tl.teacher.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-slate-900">{tl.teacher.name}</div>
                          <div className="w-32 h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                tl.status === 'ok'
                                  ? 'bg-emerald-500'
                                  : tl.status === 'over'
                                  ? 'bg-rose-500'
                                  : 'bg-amber-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center font-medium text-slate-700">
                          {tl.classHours}
                        </td>
                        <td className="px-3 py-2.5 text-center text-slate-500">
                          {tl.activityHours + tl.homeroomHours}
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold text-slate-900">
                          {tl.totalHours}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-500">
                          {rule.minHours} ชม.
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {tl.status === 'ok' && <Badge color="emerald">ผ่านเกณฑ์</Badge>}
                          {tl.status === 'under' && <Badge color="amber">ขาด {HARD_LOAD_LIMITS.min - tl.totalHours} คาบ</Badge>}
                          {tl.status === 'over' && <Badge color="rose">เกิน {tl.totalHours - HARD_LOAD_LIMITS.max} คาบ</Badge>}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <h2 className="font-semibold text-slate-900 mb-3">สถานะตารางสอนปัจจุบัน</h2>
            {schedule?.entries?.length > 0 ? (
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="font-semibold">จัดตารางสอนแล้ว ({schedule.entries.length} ช่วงคาบ)</div>
                    <div className="text-xs text-emerald-600">
                      อัปเดตล่าสุด: {new Date(schedule.updatedAt).toLocaleString('th-TH')}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" className="flex-1" onClick={() => onNavigate('scheduler')}>
                    <CalendarClock className="w-4 h-4" /> ดู/แก้ไขตาราง
                  </Button>
                  <Button size="sm" className="flex-1" onClick={() => onNavigate('print')}>
                    <Printer className="w-4 h-4" /> พิมพ์ฟอร์ม
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="font-semibold">ยังไม่ได้จัดตารางสอนสำหรับภาคเรียนนี้</div>
                    <div className="text-xs text-amber-700">
                      มีการมอบหมายงานสอนทั้งหมด {semesterAssignments.length} รายการ
                    </div>
                  </div>
                </div>
                <Button className="w-full" onClick={() => onNavigate('scheduler')}>
                  <CalendarClock className="w-4 h-4" /> เริ่มจัดตารางสอนอัตโนมัติ
                </Button>
              </div>
            )}
          </Card>

          <Card>
            <h2 className="font-semibold text-slate-900 mb-3">สรุปเงื่อนไขการจัดตาราง</h2>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                <span><strong>Hard:</strong> จันทร์–ศุกร์ 11 คาบ (08:30–19:30) คาบละ 1 ชม.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                <span><strong>Hard:</strong> พักกลางวันกลุ่มละ 1 คาบ (คาบ 4 หรือ คาบ 5)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                <span><strong>Hard:</strong> วันพุธ คาบ 8–9 สงวนไว้สำหรับคาบกิจกรรม</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                <span><strong>Hard:</strong> ครูแต่ละคนสอน 18–50 คาบ/สัปดาห์</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 mt-1 shrink-0" />
                <span><strong>Soft:</strong> วัน/คาบที่ครูงดสอน และคาบ Home Room 1 คาบ</span>
              </li>
            </ul>
            <Button
              variant="ghost"
              size="sm"
              className="w-full mt-3 text-indigo-600"
              onClick={() => onNavigate('assignments')}
            >
              <ClipboardList className="w-4 h-4" /> จัดการการมอบหมายงานสอน ({semesterAssignments.length})
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
