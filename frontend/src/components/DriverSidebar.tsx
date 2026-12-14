import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    Map,
    History,
    LogOut,
    Recycle
} from 'lucide-react';
import TimeSimulator from './TimeSimulator';
import SettingsToggle from './SettingsToggle';
import { useLanguage } from '../contexts/LanguageContext';

interface DriverSidebarProps {
    activeTab?: string;
}

const DriverSidebar: React.FC<DriverSidebarProps> = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { t } = useLanguage();
    const currentPath = location.pathname;

    const menuItems = [
        { id: 'dashboard', icon: LayoutDashboard, label: t('sidebar.driver_dashboard'), path: '/driver' },
        { id: 'route', icon: Map, label: 'My Route', path: '/driver/route' },
        { id: 'history', icon: History, label: t('sidebar.driver_history'), path: '/driver/history' },
    ];

    const handleNavigation = (path: string) => {
        navigate(path);
    };

    return (
        <div className="w-64 bg-white dark:bg-gray-900 h-full shadow-lg flex flex-col transition-colors duration-300">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-3">
                    <div className="bg-green-600 p-2 rounded-lg">
                        <Recycle className="text-white" size={24} strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-gray-800 dark:text-white">EcoWaste</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Driver Portal</p>
                    </div>
                </div>
                {/* Settings Toggle */}
                <div className="mt-4">
                    <SettingsToggle />
                </div>
            </div>

            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentPath === item.path;
                    return (
                        <button
                            key={item.id}
                            onClick={() => handleNavigation(item.path)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                                ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 font-medium shadow-sm'
                                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                                }`}
                        >
                            <Icon size={20} className={isActive ? 'text-green-600' : 'text-gray-400'} />
                            <span>{item.label}</span>
                            {isActive && (
                                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-green-600" />
                            )}
                        </button>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-gray-100 dark:border-gray-800">
                <TimeSimulator />
                <button
                    onClick={() => navigate('/')}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                    <LogOut size={20} />
                    <span>{t('common.logout')}</span>
                </button>
            </div>
        </div>
    );
};

export default DriverSidebar;
