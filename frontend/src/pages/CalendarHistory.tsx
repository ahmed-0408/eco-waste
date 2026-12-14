import React, { useEffect, useState } from 'react';
import { api, type Route, type Report } from '../services/api';
import { Calendar, CheckCircle, Clock, Truck, Download, FileText, MapPin, AlertTriangle } from 'lucide-react';
import { downloadFile } from '../utils/download';
import PageTransition from '../components/PageTransition';
import { useLanguage } from '../contexts/LanguageContext';
import { motion } from 'framer-motion';

const CalendarHistory: React.FC = () => {
    const { t } = useLanguage();
    const [routes, setRoutes] = useState<Route[]>([]);
    const [reports, setReports] = useState<Report[]>([]);
    const [activeTab, setActiveTab] = useState<'routes' | 'reports'>('routes');
    const [showFullHistory, setShowFullHistory] = useState(false);
    const recentItemsCount = 10;

    useEffect(() => {
        const fetchData = async () => {
            try {
                const municipality = localStorage.getItem('currentMunicipality') || undefined;
                const [routesRes, reportsRes] = await Promise.all([
                    api.routes.getAll(municipality),
                    api.reports.getAll(municipality)
                ]);
                setRoutes(routesRes.data);
                setReports(reportsRes.data);
            } catch (error) {
                console.error("Error fetching history data", error);
            }
        };
        fetchData();
    }, []);

    const completedRoutes = routes.filter(r => r.status === 'COMPLETED');

    // Group routes by date
    const routesByDate = completedRoutes.reduce((acc, route) => {
        const date = route.startTime ? new Date(route.startTime).toLocaleDateString() : 'Unknown Date';
        if (!acc[date]) {
            acc[date] = [];
        }
        acc[date].push(route);
        return acc;
    }, {} as Record<string, Route[]>);

    // Sort dates newest first
    const sortedDates = Object.keys(routesByDate).sort((a, b) => {
        const dateA = new Date(a);
        const dateB = new Date(b);
        return dateB.getTime() - dateA.getTime();
    });

    const displayedDates = showFullHistory ? sortedDates : sortedDates.slice(0, recentItemsCount);
    const hasMoreDates = sortedDates.length > recentItemsCount;

    // Sort reports newest first
    const sortedReports = [...reports].sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    const displayedReports = showFullHistory ? sortedReports : sortedReports.slice(0, recentItemsCount);
    const hasMoreReports = sortedReports.length > recentItemsCount;

    return (
        <PageTransition>
            <div className="p-8 h-full overflow-y-auto">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('history.title')}</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {t('history.subtitle')}
                        </p>
                    </div>
                    <div className="flex gap-3">
                        <div className="bg-gray-100 dark:bg-zinc-800 p-1 rounded-lg flex">
                            <button
                                onClick={() => setActiveTab('routes')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'routes'
                                    ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-white shadow-sm'
                                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                    }`}
                            >
                                {t('history.routes')}
                            </button>
                            <button
                                onClick={() => setActiveTab('reports')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'reports'
                                    ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-white shadow-sm'
                                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                    }`}
                            >
                                {t('history.reports')}
                            </button>
                        </div>

                        <button
                            onClick={async () => {
                                try {
                                    const type = activeTab === 'routes' ? 'routes' : 'reports';
                                    const response = await api.data.export(type);
                                    downloadFile(response.data, `history_${type}.xml`);
                                } catch (error) {
                                    console.error(`Error exporting ${activeTab}`, error);
                                }
                            }}
                            className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center transition-colors"
                        >
                            <Download size={18} className="mr-2" />
                            <span>{t('common.export_xml')}</span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-gray-800 dark:text-white">
                                {activeTab === 'routes' ? (
                                    <>
                                        <Calendar size={20} className="text-eco-600 dark:text-eco-400" />
                                        {t('history.by_date')}
                                    </>
                                ) : (
                                    <>
                                        <FileText size={20} className="text-blue-600 dark:text-blue-400" />
                                        Report History
                                    </>
                                )}
                            </h3>

                            {activeTab === 'routes' ? (
                                Object.keys(routesByDate).length === 0 ? (
                                    <p className="text-gray-500 dark:text-gray-400 text-center py-8">{t('history.no_history')}</p>
                                ) : (
                                    <>
                                        <div className="space-y-8">
                                            {displayedDates.map((date) => (
                                                <div key={date}>
                                                    <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 border-b border-gray-200 dark:border-zinc-700 pb-2">
                                                        {date}
                                                    </h4>
                                                    <div className="space-y-3">
                                                        {routesByDate[date].map(route => (
                                                            <div key={route.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-zinc-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors border border-gray-200 dark:border-zinc-700">
                                                                <div className="flex items-center gap-4">
                                                                    <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center">
                                                                        <CheckCircle size={20} />
                                                                    </div>
                                                                    <div>
                                                                        <div className="font-semibold text-gray-900 dark:text-white">{t('routes.route')} R-{route.id.substring(0, 6)}</div>
                                                                        <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                                                                            <Clock size={14} />
                                                                            {route.startTime ? new Date(route.startTime).toLocaleTimeString() : 'N/A'}
                                                                            <span>•</span>
                                                                            <Truck size={14} />
                                                                            {t('routes.vehicle')} {route.assignedVehicleId ? t('history.assigned') : 'N/A'}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="text-right">
                                                                    <div className="font-bold text-eco-600 dark:text-eco-400">{route.co2Saved.toFixed(1)} kg CO₂</div>
                                                                    <div className="text-sm text-gray-500 dark:text-gray-400">{route.containerIds.length} {t('routes.containers_collected')}</div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Pagination Button for Routes */}
                                        {hasMoreDates && (
                                            <motion.div
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className="mt-6 flex justify-center"
                                            >
                                                <button
                                                    onClick={() => setShowFullHistory(!showFullHistory)}
                                                    className="px-6 py-3 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-xl font-bold hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors flex items-center gap-2"
                                                >
                                                    <Calendar size={18} />
                                                    {showFullHistory
                                                        ? `Hide old history (${sortedDates.length - recentItemsCount} hidden)`
                                                        : `See full history (${sortedDates.length - recentItemsCount} more)`
                                                    }
                                                </button>
                                            </motion.div>
                                        )}
                                    </>
                                )
                            ) : (
                                // Reports List
                                <div className="space-y-3">
                                    {reports.length === 0 ? (
                                        <p className="text-gray-500 dark:text-gray-400 text-center py-8">No reports found.</p>
                                    ) : (
                                        <>
                                            {displayedReports.map(report => (
                                                <div key={report.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-zinc-800/50 rounded-lg border border-gray-200 dark:border-zinc-700">
                                                    <div className="flex items-center gap-4">
                                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${report.type === 'VEHICLE_ISSUE' ? 'bg-blue-100 text-blue-600' :
                                                            report.type === 'CONTAINER_ISSUE' ? 'bg-red-100 text-red-600' :
                                                                'bg-purple-100 text-purple-600'
                                                            }`}>
                                                            {report.type === 'VEHICLE_ISSUE' ? <Truck size={20} /> :
                                                                report.type === 'CONTAINER_ISSUE' ? <AlertTriangle size={20} /> :
                                                                    <MapPin size={20} />}
                                                        </div>
                                                        <div>
                                                            <div className="font-semibold text-gray-900 dark:text-white">{report.description}</div>
                                                            <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                                                                <span>{new Date(report.timestamp).toLocaleString()}</span>
                                                                <span>•</span>
                                                                <span className="font-mono text-xs">{report.type}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${report.status === 'RESOLVED' || report.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                                                        report.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                                                            'bg-yellow-100 text-yellow-700'
                                                        }`}>
                                                        {report.status}
                                                    </span>
                                                </div>
                                            ))}

                                            {/* Pagination Button for Reports */}
                                            {hasMoreReports && (
                                                <motion.div
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    className="mt-6 flex justify-center"
                                                >
                                                    <button
                                                        onClick={() => setShowFullHistory(!showFullHistory)}
                                                        className="px-6 py-3 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded-xl font-bold hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors flex items-center gap-2"
                                                    >
                                                        <FileText size={18} />
                                                        {showFullHistory
                                                            ? `Hide old history (${sortedReports.length - recentItemsCount} hidden)`
                                                            : `See full history (${sortedReports.length - recentItemsCount} more)`
                                                        }
                                                    </button>
                                                </motion.div>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Summary Stats */}
                    <div className="space-y-6">
                        <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800">
                            <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">Summary</h3>
                            <div className="space-y-4">
                                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                                    <div className="text-sm text-blue-600 dark:text-blue-400 mb-1">{t('history.total_routes')}</div>
                                    <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{completedRoutes.length}</div>
                                </div>
                                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-100 dark:border-green-800">
                                    <div className="text-sm text-green-600 dark:text-green-400 mb-1">{t('dashboard.co2_saved')}</div>
                                    <div className="text-2xl font-bold text-green-900 dark:text-green-100">
                                        {completedRoutes.reduce((sum, r) => sum + r.co2Saved, 0).toFixed(1)} kg
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </PageTransition>
    );
};

export default CalendarHistory;
