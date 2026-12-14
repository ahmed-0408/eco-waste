import React from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Map, FileText, Users, LogOut, Clock } from 'lucide-react';
import TimeSimulator from './TimeSimulator';
import SettingsToggle from './SettingsToggle';
import { useLanguage } from '../contexts/LanguageContext';

const CitizenSidebar: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { t } = useLanguage();

    const handleLogout = () => {
        localStorage.removeItem('userRole');
        navigate('/login');
    };

    return (
        <div className="w-64 bg-white dark:bg-gray-900 h-full shadow-lg flex flex-col transition-colors duration-300">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-3">
                    <div className="bg-purple-600 p-2 rounded-lg">
                        <Clock className="text-white" size={24} strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-gray-800 dark:text-white">EcoWaste</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Citizen Portal</p>
                    </div>
                </div>
                {/* Settings Toggle */}
                <div className="mt-4">
                    <SettingsToggle />
                </div>
            </div>

            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                <Link
                    to="/citizen"
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${location.pathname === '/citizen' ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 font-medium shadow-sm' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                        }`}
                >
                    <Map size={20} className={location.pathname === '/citizen' ? 'text-purple-600' : 'text-gray-400'} />
                    <span>{t('sidebar.citizen_home')}</span>
                    {location.pathname === '/citizen' && (
                        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-600" />
                    )}
                </Link>
                <Link
                    to="/citizen/reports"
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${location.pathname === '/citizen/reports' ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 font-medium shadow-sm' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                        }`}
                >
                    <FileText size={20} className={location.pathname === '/citizen/reports' ? 'text-purple-600' : 'text-gray-400'} />
                    <span>{t('sidebar.citizen_reports')}</span>
                    {location.pathname === '/citizen/reports' && (
                        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-600" />
                    )}
                </Link>
                <Link
                    to="/citizen/community"
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${location.pathname === '/citizen/community' ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 font-medium shadow-sm' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                        }`}
                >
                    <Users size={20} className={location.pathname === '/citizen/community' ? 'text-purple-600' : 'text-gray-400'} />
                    <span>{t('sidebar.citizen_community')}</span>
                    {location.pathname === '/citizen/community' && (
                        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-600" />
                    )}
                </Link>
            </nav>

            <div className="p-4 border-t border-gray-100 dark:border-gray-800">
                <TimeSimulator />
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                    <LogOut size={20} />
                    <span>{t('common.logout')}</span>
                </button>
            </div>
        </div>
    );
};

export default CitizenSidebar;
