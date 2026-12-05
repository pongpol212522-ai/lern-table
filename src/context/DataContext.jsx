import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import {
  COLLECTIONS,
  subscribeCollection,
  subscribeDocument,
  seedAllData,
  saveSchedule,
} from '../services/firestoreService';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [institution, setInstitution] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [studentGroups, setStudentGroups] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [schedule, setSchedule] = useState(null);

  const [activeSemesterId, setActiveSemesterId] = useState('');
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [dbError, setDbError] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3400 ? null : prev));
    }, 3500);
  }, []);

  // Subscribe to core collections
  useEffect(() => {
    let loadedCount = 0;
    const totalSubs = 8;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= totalSubs) setLoading(false);
    };
    const handleErr = (err) => {
      setDbError(err?.message || 'ไม่สามารถเชื่อมต่อ Firebase Firestore ได้');
      setLoading(false);
    };

    const unsubs = [
      subscribeDocument(
        COLLECTIONS.settings,
        'institution',
        (d) => {
          setInstitution(d);
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.departments,
        (d) => {
          setDepartments(d.sort((a, b) => (a.code || '').localeCompare(b.code || '')));
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.semesters,
        (d) => {
          const sorted = d.sort((a, b) => `${b.year}-${b.term}`.localeCompare(`${a.year}-${a.term}`));
          setSemesters(sorted);
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.teachers,
        (d) => {
          setTeachers(d.sort((a, b) => (a.code || '').localeCompare(b.code || '')));
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.studentGroups,
        (d) => {
          setStudentGroups(d.sort((a, b) => `${a.level}-${a.shortName}`.localeCompare(`${b.level}-${b.shortName}`)));
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.rooms,
        (d) => {
          setRooms(d.sort((a, b) => (a.code || '').localeCompare(b.code || '')));
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.subjects,
        (d) => {
          setSubjects(d.sort((a, b) => `${a.level}-${a.code}`.localeCompare(`${b.level}-${b.code}`)));
          markLoaded();
        },
        handleErr
      ),
      subscribeCollection(
        COLLECTIONS.assignments,
        (d) => {
          setAssignments(d.sort((a, b) => (a.id || '').localeCompare(b.id || '')));
          markLoaded();
        },
        handleErr
      ),
    ];

    return () => unsubs.forEach((u) => u && u());
  }, []);

  // Auto-select active semester when semesters load
  useEffect(() => {
    if (semesters.length === 0) return;
    if (!activeSemesterId || !semesters.some((s) => s.id === activeSemesterId)) {
      const preferred = semesters.find((s) => s.isActive) || semesters[0];
      setActiveSemesterId(preferred.id);
    }
  }, [semesters, activeSemesterId]);

  // Subscribe to schedule for active semester
  useEffect(() => {
    if (!activeSemesterId) {
      setSchedule(null);
      return undefined;
    }
    const unsub = subscribeDocument(
      COLLECTIONS.schedules,
      activeSemesterId,
      (d) => setSchedule(d),
      (err) => console.error(err)
    );
    return () => unsub && unsub();
  }, [activeSemesterId]);

  const activeSemester = useMemo(
    () => semesters.find((s) => s.id === activeSemesterId) || null,
    [semesters, activeSemesterId]
  );

  const semesterAssignments = useMemo(
    () => assignments.filter((a) => !activeSemesterId || a.semesterId === activeSemesterId),
    [assignments, activeSemesterId]
  );

  const isEmpty = useMemo(
    () => !loading && teachers.length === 0 && subjects.length === 0 && studentGroups.length === 0,
    [loading, teachers.length, subjects.length, studentGroups.length]
  );

  const handleSeedData = useCallback(async () => {
    try {
      setSeeding(true);
      await seedAllData();
      notify('นำเข้าข้อมูลตั้งต้นจากไฟล์ Excel ลง Firebase เรียบร้อยแล้ว');
    } catch (err) {
      console.error(err);
      notify(`นำเข้าข้อมูลไม่สำเร็จ: ${err.message}`, 'error');
    } finally {
      setSeeding(false);
    }
  }, [notify]);

  const updateSchedule = useCallback(
    async (schedulePayload) => {
      if (!activeSemesterId) return;
      await saveSchedule(activeSemesterId, schedulePayload);
    },
    [activeSemesterId]
  );

  const value = {
    institution,
    departments,
    semesters,
    activeSemesterId,
    setActiveSemesterId,
    activeSemester,
    teachers,
    studentGroups,
    rooms,
    subjects,
    assignments,
    semesterAssignments,
    schedule,
    updateSchedule,
    loading,
    seeding,
    isEmpty,
    dbError,
    toast,
    setToast,
    notify,
    handleSeedData,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
