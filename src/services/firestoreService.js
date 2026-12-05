import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  getDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  SEED_INSTITUTION,
  SEED_DEPARTMENTS,
  SEED_SEMESTERS,
  SEED_TEACHERS,
  SEED_STUDENT_GROUPS,
  SEED_ROOMS,
  SEED_SUBJECTS,
  SEED_ASSIGNMENTS,
} from '../lib/seedData';

export const COLLECTIONS = {
  settings: 'settings',
  departments: 'departments',
  semesters: 'semesters',
  teachers: 'teachers',
  studentGroups: 'studentGroups',
  rooms: 'rooms',
  subjects: 'subjects',
  assignments: 'assignments',
  schedules: 'schedules',
};

export function subscribeCollection(colName, onData, onError) {
  const ref = collection(db, colName);
  return onSnapshot(
    ref,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(items);
    },
    (err) => {
      console.error(`Firestore error (${colName}):`, err);
      if (onError) onError(err);
    }
  );
}

export function subscribeDocument(colName, docId, onData, onError) {
  const ref = doc(db, colName, docId);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        onData({ id: snapshot.id, ...snapshot.data() });
      } else {
        onData(null);
      }
    },
    (err) => {
      console.error(`Firestore doc error (${colName}/${docId}):`, err);
      if (onError) onError(err);
    }
  );
}

export async function saveRecord(colName, data) {
  const id = data.id || `${colName.slice(0, 3)}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const ref = doc(db, colName, id);
  const payload = { ...data, id, updatedAt: new Date().toISOString() };
  await setDoc(ref, payload, { merge: true });
  return payload;
}

export async function removeRecord(colName, id) {
  const ref = doc(db, colName, id);
  await deleteDoc(ref);
}

export async function saveInstitution(data) {
  const ref = doc(db, COLLECTIONS.settings, 'institution');
  await setDoc(ref, { ...data, id: 'institution', updatedAt: new Date().toISOString() }, { merge: true });
}

export async function saveSchedule(semesterId, scheduleData) {
  const ref = doc(db, COLLECTIONS.schedules, semesterId);
  const payload = {
    ...scheduleData,
    id: semesterId,
    semesterId,
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, payload);
  return payload;
}

export async function getInstitutionOnce() {
  const snap = await getDoc(doc(db, COLLECTIONS.settings, 'institution'));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function seedAllData() {
  const batch = writeBatch(db);

  batch.set(doc(db, COLLECTIONS.settings, 'institution'), {
    ...SEED_INSTITUTION,
    updatedAt: new Date().toISOString(),
  });

  const groups = [
    [COLLECTIONS.departments, SEED_DEPARTMENTS],
    [COLLECTIONS.semesters, SEED_SEMESTERS],
    [COLLECTIONS.teachers, SEED_TEACHERS],
    [COLLECTIONS.studentGroups, SEED_STUDENT_GROUPS],
    [COLLECTIONS.rooms, SEED_ROOMS],
    [COLLECTIONS.subjects, SEED_SUBJECTS],
    [COLLECTIONS.assignments, SEED_ASSIGNMENTS],
  ];

  for (const [colName, items] of groups) {
    for (const item of items) {
      batch.set(doc(db, colName, item.id), {
        ...item,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  await batch.commit();
}
