import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Recycle,
    Truck,
    Map,
    Settings,
    Route as RouteIcon,
    Users,
    Calendar,
    LogOut,
    FileText
} from 'lucide-react';
import TimeSimulator from './TimeSimulator';
import NotificationIcon from './NotificationIcon';
import SettingsToggle from './SettingsToggle';
import { useLanguage } from '../contexts/LanguageContext';

interface SidebarProps {
    activeTab: string;
    setActiveTab: (tab: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
    const navigate = useNavigate();
    const { t } = useLanguage();

    const menuItems = [
        { id: 'dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard'), path: '/manager/dashboard' },
        { id: 'containers', icon: Recycle, label: t('sidebar.containers'), path: '/manager/containers' },
        { id: 'fleet', icon: Truck, label: t('sidebar.fleet'), path: '/manager/fleet' },
        { id: 'employees', icon: Users, label: t('sidebar.employees'), path: '/manager/employees' },
        { id: 'routes', icon: RouteIcon, label: t('sidebar.routes'), path: '/manager/routes' },
        { id: 'history', icon: Calendar, label: t('sidebar.history'), path: '/manager/history' },
        { id: 'reports', icon: FileText, label: t('sidebar.reports'), path: '/manager/reports' },
        { id: 'map', icon: Map, label: t('sidebar.map'), path: '/manager/map' },
        { id: 'settings', icon: Settings, label: t('sidebar.settings'), path: '/manager/settings' },
    ];

    const handleNavigation = (id: string, path: string) => {
        setActiveTab(id);
        navigate(path);
    };

    return (
        <div className="w-64 bg-white dark:bg-gray-900 h-full shadow-lg flex flex-col transition-colors duration-300">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="bg-eco-600 p-2 rounded-lg">
                            <Recycle className="text-white" size={24} strokeWidth={2.5} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-800 dark:text-white">EcoWaste</h1>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Manager V3.0</p>
                        </div>
                    </div>
                    <NotificationIcon />
                </div>
                {/* Settings Toggle */}
                <div className="mt-4">
                    <SettingsToggle />
                </div>
            </div>

            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;

                    return (
                        <button
                            key={item.id}
                            onClick={() => handleNavigation(item.id, item.path)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                                ? 'bg-eco-50 dark:bg-eco-900/20 text-eco-700 dark:text-eco-400 font-medium shadow-sm'
                                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                                }`}
                        >
                            <Icon size={20} className={isActive ? 'text-eco-600' : 'text-gray-400'} />
                            <span>{item.label}</span>
                            {isActive && (
                                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-eco-600" />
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

export default Sidebar;
