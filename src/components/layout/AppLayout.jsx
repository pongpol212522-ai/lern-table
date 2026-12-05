import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarClock,
  Printer,
  ClipboardList,
  Building2,
  CalendarRange,
  Layers,
  Users,
  GraduationCap,
  DoorOpen,
  BookOpen,
  Menu,
  X,
  Database,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useData } from '../../context/DataContext';

const NAV_GROUPS = [
  {
    title: 'ภาพรวมและจัดตาราง',
    items: [
      { id: 'dashboard', label: 'แดชบอร์ด', icon: LayoutDashboard },
      { id: 'assignments', label: 'มอบหมายงานสอน', icon: ClipboardList },
      { id: 'scheduler', label: 'จัดตารางสอน', icon: CalendarClock },
      { id: 'print', label: 'พิมพ์ตารางสอน', icon: Printer },
    ],
  },
  {
    title: 'ข้อมูลพื้นฐาน (CRUD)',
    items: [
      { id: 'institution', label: 'ข้อมูลสถานศึกษา', icon: Building2 },
      { id: 'semesters', label: 'ข้อมูลภาคเรียน', icon: CalendarRange },
      { id: 'departments', label: 'ข้อมูลแผนกวิชา', icon: Layers },
      { id: 'teachers', label: 'ข้อมูลครู & เงื่อนไข', icon: Users },
      { id: 'groups', label: 'ข้อมูลกลุ่มเรียน', icon: GraduationCap },
      { id: 'rooms', label: 'ข้อมูลห้องเรียน', icon: DoorOpen },
      { id: 'subjects', label: 'ข้อมูลรายวิชา', icon: BookOpen },
    ],
  },
];

export default function AppLayout({ activePage, onNavigate, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const {
    institution,
    semesters,
    activeSemesterId,
    setActiveSemesterId,
    dbError,
    toast,
    setToast,
  } = useData();

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-slate-900 text-slate-200 flex flex-col shrink-0 transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-500 flex items-center justify-center text-white font-bold shrink-0 shadow-sm">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-heading font-semibold text-sm text-white truncate">
                Lern-Table
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {institution?.name || 'ระบบจัดตารางสอน'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="px-4 py-3 border-t border-slate-800 text-xs text-slate-400 flex items-center gap-2">
          <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">Firebase: lern-table</span>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block text-sm text-slate-600">
              <span className="font-semibold text-slate-800">
                {institution?.name || 'วิทยาลัยเทคนิคระยอง'}
              </span>
              <span className="mx-2 text-slate-300">|</span>
              <span>ระบบจัดตารางสอนอัตโนมัติ</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {semesters.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 hidden sm:inline">ภาคเรียน:</span>
                <select
                  value={activeSemesterId}
                  onChange={(e) => setActiveSemesterId(e.target.value)}
                  className="text-sm font-medium bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  {semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      ภาคเรียนที่ {s.term}/{s.year} {s.isActive ? '(ปัจจุบัน)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </header>

        {/* Global DB Error */}
        {dbError && (
          <div className="mx-4 lg:mx-6 mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2 no-print">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{dbError}</span>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 no-print">
            <div
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
                toast.type === 'error'
                  ? 'bg-rose-600 text-white border-rose-700'
                  : 'bg-slate-900 text-white border-slate-800'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="ml-2 opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
