import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Containers from './pages/Containers';
import Fleet from './pages/Fleet';
import RouteOptimization from './pages/RouteOptimization';
import LiveMap from './pages/LiveMap';
import Settings from './pages/Settings';
import Employees from './pages/Employees';
import CalendarHistory from './pages/CalendarHistory';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import DriverDashboard from './pages/DriverDashboard';
import DriverDashboardMain from './pages/DriverDashboardMain';
import DriverHistory from './pages/DriverHistory';
import CitizenPortal from './pages/CitizenPortal';
import MyReports from './pages/MyReports';
import Community from './pages/Community';
import Reports from './pages/Reports';
import DriverLayout from './components/DriverLayout';
import CitizenLayout from './components/CitizenLayout';
import { AnimatePresence } from 'framer-motion';

// Layout for Manager View (with Sidebar)
const ManagerLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const location = useLocation();

  // Update active tab based on current path
  React.useEffect(() => {
    const path = location.pathname.split('/').pop() || 'dashboard';
    setActiveTab(path);
  }, [location]);

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="flex-1 overflow-auto">
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="containers" element={<Containers />} />
            <Route path="fleet" element={<Fleet />} />
            <Route path="routes" element={<RouteOptimization />} />
            <Route path="employees" element={<Employees />} />
            <Route path="history" element={<CalendarHistory />} />
            <Route path="map" element={<LiveMap />} />
            <Route path="settings" element={<Settings />} />
            <Route path="reports" element={<Reports />} />
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Routes>
        </AnimatePresence>
      </div>
    </div>
  );
};



function App() {
  return (
    <Router>
      <Routes>
        {/* Landing Page (Public Marketing Site) */}
        <Route path="/" element={<LandingPage />} />

        {/* Login Page */}
        <Route path="/login" element={<LoginPage />} />

        {/* Manager View (Version 2.0) */}
        <Route path="/manager/*" element={<ManagerLayout />} />

        {/* Driver Routes */}
        <Route path="/driver" element={<DriverLayout />}>
          <Route index element={<DriverDashboardMain />} />
          <Route path="route" element={<DriverDashboard />} />
          <Route path="history" element={<DriverHistory />} />
        </Route>

        {/* Citizen Routes */}
        <Route path="/citizen" element={<CitizenLayout />}>
          <Route index element={<CitizenPortal />} />
          <Route path="reports" element={<MyReports />} />
          <Route path="community" element={<Community />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
