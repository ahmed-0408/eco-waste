import React, { useState, useEffect } from 'react';
import { FileText, Clock, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../contexts/LanguageContext';
import PageTransition from '../components/PageTransition';

interface Report {
    id: string;
    type: 'NEW_CONTAINER' | 'CONTAINER_ISSUE' | 'VEHICLE_ISSUE';
    status: 'PENDING' | 'RESOLVED' | 'REJECTED' | 'APPROVED';
    timestamp: string;
    description?: string;
    containerId?: string;
    containerType?: string;
    suggestedType?: string;
}

import { api } from '../services/api';

const MyReports: React.FC = () => {
    const { t } = useLanguage();
    const [reports, setReports] = useState<Report[]>([]);
    const [showFullHistory, setShowFullHistory] = useState(false);
    const recentItemsCount = 5; // Show only 5 most recent by default

    useEffect(() => {
        const syncReports = async () => {
            // 1. Load local reports
            const savedReportsStr = localStorage.getItem('citizenReports');
            if (!savedReportsStr) return;

            let localReports: Report[] = [];
            try {
                localReports = JSON.parse(savedReportsStr);
            } catch (e) {
                console.error("Error parsing local reports", e);
                return;
            }

            setReports(localReports); // Show local data immediately

            // 2. Fetch latest data from backend to sync status
            try {
                const response = await api.reports.getAll();
                const backendReports = response.data;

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
                    setReports(updatedReports);
                    localStorage.setItem('citizenReports', JSON.stringify(updatedReports));
                }
            } catch (error) {
                console.error("Error syncing reports with backend", error);
            }
        };

        syncReports();
    }, []);

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'RESOLVED':
            case 'APPROVED':
                return <CheckCircle className="text-green-500" size={24} />;
            case 'REJECTED':
                return <XCircle className="text-red-500" size={24} />;
            default:
                return <Clock className="text-yellow-500" size={24} />;
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'RESOLVED':
            case 'APPROVED':
                return 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50';
            case 'REJECTED':
                return 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/50';
            default:
                return 'bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-900/50';
        }
    };

    // Sort reports by timestamp (newest first) and apply pagination
    const sortedReports = [...reports].sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    const displayedReports = showFullHistory ? sortedReports : sortedReports.slice(0, recentItemsCount);
    const hasMoreReports = sortedReports.length > recentItemsCount;

    return (
        <PageTransition>
            <div className="p-8 max-w-4xl mx-auto h-full">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
                        <FileText className="text-purple-600 dark:text-purple-400" />
                        {t('my_reports.title')}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-2">{t('my_reports.subtitle')}</p>
                </div>

                {reports.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800 p-12 text-center"
                    >
                        <div className="w-20 h-20 bg-gray-50 dark:bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
                            <FileText size={40} className="text-gray-300 dark:text-gray-600" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">{t('my_reports.no_reports')}</h2>
                        <p className="text-gray-500 dark:text-gray-400">
                            {t('my_reports.no_reports_desc')}
                        </p>
                    </motion.div>
                ) : (
                    <>
                        <div className="space-y-4">
                            {displayedReports.map((report, idx) => (
                                <motion.div
                                    key={report.id || idx}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: idx * 0.1 }}
                                    className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800 p-6 hover:shadow-md transition-shadow"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex gap-4">
                                            <div className="mt-1">
                                                {getStatusIcon(report.status)}
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-gray-800 dark:text-white text-lg mb-1">
                                                    {report.type === 'NEW_CONTAINER'
                                                        ? `New ${report.suggestedType || 'Container'} Request`
                                                        : t('my_reports.bin_overflow', { type: report.containerType || 'Container' })
                                                    }
                                                </h3>
                                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                                    {report.description || (report.type === 'NEW_CONTAINER' ? 'New container request' : 'Issue reported')}
                                                </p>
                                                {report.containerId && (
                                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                                        {t('my_reports.container_id')} <span className="font-mono">{report.containerId.substring(0, 8)}</span>
                                                    </p>
                                                )}
                                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                                                    {t('my_reports.reported_on')} {new Date(report.timestamp).toLocaleString()}
                                                </p>
                                            </div>
                                        </div>
                                        <div className={`px-4 py-2 rounded-full text-sm font-bold border ${getStatusColor(report.status)}`}>
                                            {report.status}
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {/* Show/Hide Full History Button */}
                        {hasMoreReports && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.3 }}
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

                {/* Info Card */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="mt-8 bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-900/30 rounded-2xl p-6"
                >
                    <div className="flex gap-3">
                        <AlertTriangle className="text-purple-600 dark:text-purple-400 flex-shrink-0" size={24} />
                        <div>
                            <h3 className="font-bold text-purple-900 dark:text-purple-300 mb-1">{t('my_reports.how_works')}</h3>
                            <p className="text-sm text-purple-700 dark:text-purple-400">
                                {t('my_reports.how_works_desc')}
                            </p>
                        </div>
                    </div>
                </motion.div>
            </div>
        </PageTransition>
    );
};

export default MyReports;
