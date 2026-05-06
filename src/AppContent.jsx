// src/AppContent.jsx
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from './contexts/AuthContext';
import { useTranslation } from './contexts/TranslationContext';
import { NotificationProvider } from './contexts/NotificationContext';

import Login from './pages/Login/Login';
import SplashScreen from './pages/SpashScreen/SplashScreen';
import Home from './pages/Home/Home';
import Sidebar from './components/Sidebar/Sidebar';
import Settings from './pages/Settings/Settings';
import Post from './pages/Post/Post';
import Reports from './pages/Reports/Reports';
import Report from './pages/ReportDetails/Report';
import AdminDashboard from './pages/Admin/AdminDashboard';
import DeptAdminDashboard from './pages/DeptAdmin/DeptAdminDashboard';
import Notifications from './pages/Notifications/Notifications';

// Create a context for scroll state
export const ScrollContext = React.createContext(null);

export const useScroll = () => {
    const context = React.useContext(ScrollContext);
    if (!context) {
        throw new Error('useScroll must be used within ScrollProvider');
    }
    return context;
};

const ScrollProvider = ({ children }) => {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const scrollContainer = document.querySelector('.main-app-cont');
        if (!scrollContainer) return;

        const handleScroll = () => {
            setScrolled(scrollContainer.scrollTop > 50);
        };

        scrollContainer.addEventListener('scroll', handleScroll);
        handleScroll();

        return () => scrollContainer.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <ScrollContext.Provider value={{ scrolled }}>
            {children}
        </ScrollContext.Provider>
    );
};

// Layout wrapper for authenticated user pages (sidebar + content area)
function AuthenticatedLayout({ sidebarCollapsed, setSidebarCollapsed, isRTL }) {
    return (
        <NotificationProvider>
            <div style={{ display: "flex", flexDirection: "row", backgroundColor: "var(--bg-primary)" }}>
                <Sidebar
                    collapsed={sidebarCollapsed}
                    setCollapsed={setSidebarCollapsed}
                />
                <div className={`main-app-cont ${sidebarCollapsed ? "collapse" : "expand"} ${isRTL ? "rtl" : ""}`}>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/reports" element={<Reports />} />
                        <Route path="/report/:id" element={<Report />} />
                        <Route path="/post" element={<Post />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="/notifications" element={<Notifications />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </div>
            </div>
        </NotificationProvider>
    );
}

export default function AppContent() {
    const { user, loading: authLoading } = useAuth();
    const { isRTL } = useTranslation();
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
        try {
            const saved = localStorage.getItem('sidebarCollapsed');
            return saved !== null ? JSON.parse(saved) : false;
        } catch {
            return false;
        }
    });
    const [showSplash, setShowSplash] = useState(true);

    useEffect(() => {
        localStorage.setItem('sidebarCollapsed', JSON.stringify(sidebarCollapsed));
    }, [sidebarCollapsed]);

    useEffect(() => {
        const timer = setTimeout(() => setShowSplash(false), 1000);
        return () => clearTimeout(timer);
    }, []);

    // Wait for auth to resolve
    if (authLoading || showSplash) {
        return <SplashScreen />;
    }

    // Not authenticated
    if (!user) {
        return (
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        );
    }

    // Authenticated
    return (
        <ScrollProvider>
            <Routes>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/dept-admin" element={<DeptAdminDashboard />} />
                <Route
                    path="/*"
                    element={
                        <AuthenticatedLayout
                            sidebarCollapsed={sidebarCollapsed}
                            setSidebarCollapsed={setSidebarCollapsed}
                            isRTL={isRTL}
                        />
                    }
                />
            </Routes>
        </ScrollProvider>
    );
}
