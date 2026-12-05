import React, { useState } from 'react';
import { DataProvider } from './context/DataContext';
import AppLayout from './components/layout/AppLayout';
import DashboardPage from './pages/DashboardPage';
import AssignmentsPage from './pages/AssignmentsPage';
import SchedulerPage from './pages/SchedulerPage';
import PrintTimetablePage from './pages/PrintTimetablePage';
import InstitutionPage from './pages/InstitutionPage';
import SemestersPage from './pages/SemestersPage';
import DepartmentsPage from './pages/DepartmentsPage';
import TeachersPage from './pages/TeachersPage';
import StudentGroupsPage from './pages/StudentGroupsPage';
import RoomsPage from './pages/RoomsPage';
import SubjectsPage from './pages/SubjectsPage';

function AppShell() {
  const [activePage, setActivePage] = useState('dashboard');

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage onNavigate={setActivePage} />;
      case 'assignments':
        return <AssignmentsPage />;
      case 'scheduler':
        return <SchedulerPage onNavigate={setActivePage} />;
      case 'print':
        return <PrintTimetablePage />;
      case 'institution':
        return <InstitutionPage />;
      case 'semesters':
        return <SemestersPage />;
      case 'departments':
        return <DepartmentsPage />;
      case 'teachers':
        return <TeachersPage />;
      case 'groups':
        return <StudentGroupsPage />;
      case 'rooms':
        return <RoomsPage />;
      case 'subjects':
        return <SubjectsPage />;
      default:
        return <DashboardPage onNavigate={setActivePage} />;
    }
  };

  return (
    <AppLayout activePage={activePage} onNavigate={setActivePage}>
      {renderPage()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <DataProvider>
      <AppShell />
    </DataProvider>
  );
}
