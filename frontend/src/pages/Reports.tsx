import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, CheckCircle, XCircle, AlertTriangle, MapPin, Truck, Trash2 } from 'lucide-react';
import { api, type Report } from '../services/api';
import PageTransition from '../components/PageTransition';

const Reports: React.FC = () => {
    const [reports, setReports] = useState<Report[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'NEW_CONTAINER' | 'CONTAINER_ISSUE' | 'VEHICLE_ISSUE'>('NEW_CONTAINER');

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        try {
            const municipality = localStorage.getItem('currentMunicipality') || undefined;
            const response = await api.reports.getAll(municipality);
            // Sort by timestamp desc
            const sorted = response.data.sort((a, b) =>
                new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
            );
            setReports(sorted);
        } catch (error) {
            console.error("Error fetching reports:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (id: string, status: 'APPROVED' | 'REJECTED' | 'RESOLVED') => {
        // Optimistic update: Remove from list immediately
        setReports(prev => prev.map(r => r.id === id ? { ...r, status } : r));

        try {
            await api.reports.updateStatus(id, status);
            // No need to fetch immediately if optimistic update worked, but good for sync
            // await fetchReports(); 
        } catch (error) {
            console.error("Error updating report status:", error);
            // Revert on error
            await fetchReports();
            alert("Failed to update status. Please try again.");
        }
    };

    const handleConfirmMaintenance = async (report: Report) => {
        if (!report.targetId) {
            alert("No vehicle ID found for this report.");
            return;
        }

        try {
            // Update report to RESOLVED
            await api.reports.updateStatus(report.id, 'RESOLVED');

            // Get current vehicle data and update status to MAINTENANCE
            const vehicleRes = await api.vehicles.getById(report.targetId);
            if (vehicleRes.data) {
                await api.vehicles.update(report.targetId, {
                    ...vehicleRes.data,
                    status: 'MAINTENANCE'
                });
                alert('Vehicle marked for maintenance successfully!');
            }

            await fetchReports();
        } catch (error) {
            console.error("Error confirming maintenance:", error);
            alert("Failed to confirm maintenance. Check console for details.");
        }
    };

    const filteredReports = reports.filter(r => r.type === activeTab && r.status === 'PENDING');

    const getCount = (type: string) => reports.filter(r => r.type === type && r.status === 'PENDING').length;

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'PENDING': return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400';
            case 'APPROVED': return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400';
            case 'RESOLVED': return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400';
            case 'REJECTED': return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400';
            default: return 'bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-400';
        }
    };

    return (
        <PageTransition>
            <div className="p-8">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Reports Management</h1>
                        <p className="text-gray-500 dark:text-gray-400">Manage citizen requests and operational issues</p>
                    </div>
                    <div className="bg-white dark:bg-zinc-900 p-1 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800 flex gap-1">
                        {[
                            { id: 'NEW_CONTAINER', label: 'New Containers', icon: MapPin },
                            { id: 'CONTAINER_ISSUE', label: 'Container Issues', icon: Trash2 },
                            { id: 'VEHICLE_ISSUE', label: 'Vehicle Issues', icon: Truck },
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${activeTab === tab.id
                                    ? 'bg-gray-900 dark:bg-white text-white dark:text-black shadow-md'
                                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-zinc-800'
                                    }`}
                            >
                                <tab.icon size={16} />
                                {tab.label}
                                {getCount(tab.id) > 0 && (
                                    <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === tab.id
                                        ? 'bg-white text-black'
                                        : 'bg-gray-200 dark:bg-zinc-700 text-gray-700 dark:text-gray-300'
                                        }`}>
                                        {getCount(tab.id)}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 dark:border-white"></div>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        <AnimatePresence mode="popLayout">
                            {filteredReports.length === 0 ? (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="text-center py-12 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800"
                                >
                                    <FileText size={48} className="mx-auto text-gray-300 dark:text-zinc-700 mb-4" />
                                    <p className="text-gray-500 dark:text-gray-400 font-medium">No reports found in this category</p>
                                </motion.div>
                            ) : (
                                filteredReports.map(report => (
                                    <motion.div
                                        key={report.id}
                                        layout
                                        initial={{ opacity: 0, y: -20, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, x: 100, scale: 0.9 }}
                                        transition={{ duration: 0.3, ease: 'easeOut' }}
                                        className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-gray-100 dark:border-zinc-800 shadow-sm hover:shadow-md transition-shadow"
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="flex gap-4">
                                                <div className={`p-3 rounded-xl ${report.type === 'VEHICLE_ISSUE' ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600' :
                                                    report.type === 'CONTAINER_ISSUE' ? 'bg-red-50 dark:bg-red-900/20 text-red-600' :
                                                        'bg-purple-50 dark:bg-purple-900/20 text-purple-600'
                                                    }`}>
                                                    {report.type === 'VEHICLE_ISSUE' ? <Truck size={24} /> :
                                                        report.type === 'CONTAINER_ISSUE' ? <AlertTriangle size={24} /> :
                                                            <MapPin size={24} />}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-3 mb-1">
                                                        <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${getStatusColor(report.status)}`}>
                                                            {report.status}
                                                        </span>
                                                        <span className="text-xs text-gray-400">
                                                            {new Date(report.timestamp).toLocaleString()}
                                                        </span>
                                                    </div>
                                                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                                                        {report.description}
                                                    </h3>
                                                    <div className="text-sm text-gray-500 dark:text-gray-400 space-y-1">
                                                        {report.targetId && <p>Target ID: <span className="font-mono">{report.targetId}</span></p>}
                                                        {report.suggestedType && <p>Suggested Type: <span className="font-bold">{report.suggestedType}</span></p>}
                                                        {report.latitude && (
                                                            <p className="flex items-center gap-1">
                                                                <MapPin size={12} />
                                                                {report.latitude.toFixed(6)}, {report.longitude?.toFixed(6)}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {report.status === 'PENDING' && (
                                                <div className="flex gap-2">
                                                    {activeTab === 'NEW_CONTAINER' ? (
                                                        <>
                                                            <button
                                                                onClick={() => handleStatusUpdate(report.id, 'REJECTED')}
                                                                className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                                                title="Reject"
                                                            >
                                                                <XCircle size={24} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleStatusUpdate(report.id, 'APPROVED')}
                                                                className="p-2 rounded-lg text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                                                                title="Approve & Create Container"
                                                            >
                                                                <CheckCircle size={24} />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        activeTab === 'VEHICLE_ISSUE' ? (
                                                            <button
                                                                onClick={() => handleConfirmMaintenance(report)}
                                                                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors shadow-sm"
                                                            >
                                                                Confirm Maintenance
                                                            </button>
                                                        ) : (
                                                            <button
                                                                onClick={() => handleStatusUpdate(report.id, 'RESOLVED')}
                                                                className="px-4 py-2 rounded-lg bg-gray-900 dark:bg-white text-white dark:text-black font-bold text-sm hover:opacity-90 transition-opacity"
                                                            >
                                                                Mark Resolved
                                                            </button>
                                                        )
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                ))
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </PageTransition>
    );
};

export default Reports;
