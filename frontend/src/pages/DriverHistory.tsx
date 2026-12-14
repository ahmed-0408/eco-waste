import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Clock, CheckCircle, TrendingUp, Award, Download, FileText, Truck, AlertTriangle } from 'lucide-react';
import { api, type Route, type Report } from '../services/api';
import { downloadFile } from '../utils/download';
import { useLanguage } from '../contexts/LanguageContext';
import PageTransition from '../components/PageTransition';
import { motion } from 'framer-motion';

const DriverHistory: React.FC = () => {
    const { t } = useLanguage();
    const [history, setHistory] = useState<Route[]>([]);
    const [reports, setReports] = useState<Report[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [showFullHistory, setShowFullHistory] = useState(false);
    const [activeTab, setActiveTab] = useState<'routes' | 'reports'>('routes');
    const recentItemsCount = 10;

    useEffect(() => {
        const userStr = localStorage.getItem('currentUser');
        if (userStr) {
            setCurrentUser(JSON.parse(userStr));
        }
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            if (!currentUser) return;
            try {
                // 1. Fetch Routes
                const routesRes = await api.routes.getAll();
                const driverRoutes = routesRes.data.filter(r =>
                    r.assignedEmployeeIds.includes(currentUser.id) &&
                    (r.status === 'COMPLETED' || r.status === 'CANCELLED')
                );
                driverRoutes.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
                setHistory(driverRoutes);

                // 2. Load and Sync Reports
                const savedReportsStr = localStorage.getItem('driverReports');
                if (savedReportsStr) {
                    let localReports: Report[] = JSON.parse(savedReportsStr);

                    // Sync with backend status
                    const reportsRes = await api.reports.getAll();
                    const backendReports = reportsRes.data;

                    let hasUpdates = false;
                    const updatedReports = localReports.map(localReport => {
                        const backendMatch = backendReports.find(br => br.id === localReport.id);
                        if (backendMatch && backendMatch.status !== localReport.status) {
                            hasUpdates = true;
                            return { ...localReport, status: backendMatch.status };
                        }
                        return localReport;
                    });

                    if (hasUpdates) {
                        localStorage.setItem('driverReports', JSON.stringify(updatedReports));
                    }

                    // Sort by timestamp
                    updatedReports.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
                    setReports(updatedReports);
                }
            } catch (error) {
                console.error("Error fetching history:", error);
            } finally {
                setLoading(false);
            }
        };

        if (currentUser) {
            fetchData();
        }
    }, [currentUser]);

    // Calculate Analytics
    const totalRoutes = history.length;
    const completedRoutes = history.filter(r => r.status === 'COMPLETED').length;
    const completionRate = totalRoutes > 0 ? Math.round((completedRoutes / totalRoutes) * 100) : 0;
    const totalStops = history.reduce((acc, r) => acc + (r.routeStops?.length || 0), 0);

    const displayedHistory = showFullHistory ? history : history.slice(0, recentItemsCount);
    const hasMoreHistory = history.length > recentItemsCount;

    const displayedReports = showFullHistory ? reports : reports.slice(0, recentItemsCount);
    const hasMoreReports = reports.length > recentItemsCount;

    if (!currentUser) {
        return <div className="p-8 text-center text-gray-500 dark:text-gray-400">{t('driver.login_required')}</div>;
    }

    return (
        <PageTransition>
            <div className="p-8 max-w-7xl mx-auto h-full">
                <div className="mb-8">
                    <div className="flex justify-between items-center mb-2">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800 dark:text-white">{t('driver.history_title')}</h1>
                            <p className="text-gray-500 dark:text-gray-400 mt-1">{t('driver.history_subtitle')}</p>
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
                                        const res = await api.data.export(type);
                                        downloadFile(res.data, `my_history_${type}.xml`);
                                    } catch (error) {
                                        console.error("Error exporting history:", error);
                                    }
                                }}
                                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center transition-colors"
                            >
                                <Download size={18} className="mr-2" />
                                <span>{t('common.export_xml')}</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Analytics Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl">
                                <TrendingUp size={24} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('history.total_routes')}</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalRoutes}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="p-3 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-xl">
                                <CheckCircle size={24} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('history.completed')}</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{completedRoutes}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="p-3 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-xl">
                                <MapPin size={24} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('history.total_stops')}</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalStops}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400 rounded-xl">
                                <Award size={24} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('history.success_rate')}</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{completionRate}%</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* History List */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                        <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                            {activeTab === 'routes' ? (
                                <>
                                    <Calendar size={20} className="text-eco-600 dark:text-eco-400" />
                                    {t('history.title')}
                                </>
                            ) : (
                                <>
                                    <FileText size={20} className="text-blue-600 dark:text-blue-400" />
                                    My Reports
                                </>
                            )}
                        </h2>
                    </div>

                    {loading ? (
                        <div className="p-8 text-center text-gray-500 dark:text-gray-400">{t('common.loading')}</div>
                    ) : (
                        activeTab === 'routes' ? (
                            // Routes List
                            history.length === 0 ? (
                                <div className="p-12 text-center">
                                    <div className="w-16 h-16 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Calendar size={32} className="text-gray-300 dark:text-gray-600" />
                                    </div>
                                    <p className="text-gray-500 dark:text-gray-400">{t('history.no_history')}</p>
                                </div>
                            ) : (
                                <>
                                    <div className="overflow-x-auto">
                                        <table className="w-full">
                                            <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs uppercase text-gray-500 dark:text-gray-400 font-medium">
                                                <tr>
                                                    <th className="px-6 py-4 text-left">{t('routes.id')}</th>
                                                    <th className="px-6 py-4 text-left">{t('common.date')}</th>
                                                    <th className="px-6 py-4 text-left">{t('routes.stops')}</th>
                                                    <th className="px-6 py-4 text-left">{t('routes.status')}</th>
                                                    <th className="px-6 py-4 text-left">{t('routes.vehicle')}</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                                                {displayedHistory.map((route) => (
                                                    <tr key={route.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors">
                                                        <td className="px-6 py-4 font-mono text-sm text-gray-600 dark:text-gray-300">#{route.id.substring(0, 8)}</td>
                                                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                                                            <div className="flex items-center gap-2">
                                                                <Clock size={16} className="text-gray-400" />
                                                                {new Date(route.startTime).toLocaleDateString()}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">{route.routeStops?.length || 0} {t('routes.stops').toLowerCase()}</td>
                                                        <td className="px-6 py-4">
                                                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${route.status === 'COMPLETED'
                                                                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                                                : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                                                                }`}>
                                                                {route.status}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">{route.assignedVehicleId}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Pagination Button */}
                                    {hasMoreHistory && (
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="p-6 flex justify-center border-t border-gray-100 dark:border-gray-700"
                                        >
                                            <button
                                                onClick={() => setShowFullHistory(!showFullHistory)}
                                                className="px-6 py-3 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-xl font-bold hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors flex items-center gap-2"
                                            >
                                                <Calendar size={18} />
                                                {showFullHistory
                                                    ? `Hide old history (${history.length - recentItemsCount} hidden)`
                                                    : `See full history (${history.length - recentItemsCount} more)`
                                                }
                                            </button>
                                        </motion.div>
                                    )}
                                </>
                            )
                        ) : (
                            // Reports List
                            reports.length === 0 ? (
                                <div className="p-12 text-center">
                                    <div className="w-16 h-16 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <FileText size={32} className="text-gray-300 dark:text-gray-600" />
                                    </div>
                                    <p className="text-gray-500 dark:text-gray-400">No reports found.</p>
                                </div>
                            ) : (
                                <div className="p-6 space-y-3">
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
                                                    ? `Hide old history (${reports.length - recentItemsCount} hidden)`
                                                    : `See full history (${reports.length - recentItemsCount} more)`
                                                }
                                            </button>
                                        </motion.div>
                                    )}
                                </div>
                            )
                        )
                    )}
                </div>
            </div>
        </PageTransition>
    );
};

export default DriverHistory;
