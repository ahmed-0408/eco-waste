import React, { useEffect, useState } from 'react';
import { api, type WasteContainer, type Report } from '../services/api';
import { Trash2, Plus, Edit2, Download, Upload, X, MapPin, AlertTriangle, XCircle, CheckCircle } from 'lucide-react';
import { downloadFile } from '../utils/download';
import PageTransition from '../components/PageTransition';
import { useLanguage } from '../contexts/LanguageContext';
import MapPickerModal from '../components/MapPickerModal';
import { motion } from 'framer-motion';

const Containers: React.FC = () => {
    const { t } = useLanguage();
    const [containers, setContainers] = useState<WasteContainer[]>([]);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [isCreating, setIsCreating] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [formData, setFormData] = useState<Partial<WasteContainer>>({});
    const [showMapPicker, setShowMapPicker] = useState(false);
    const [pendingReports, setPendingReports] = useState<Report[]>([]);

    const fetchContainers = async () => {
        try {
            const municipality = localStorage.getItem('currentMunicipality') || undefined;
            const res = await api.containers.getAll(municipality);
            setContainers(res.data);
        } catch (error) {
            console.error("Error fetching containers", error);
        }
    };

    const fetchReports = async () => {
        try {
            const res = await api.reports.getAll();
            setPendingReports(res.data.filter((r: Report) => r.status === 'PENDING' && r.type === 'NEW_CONTAINER'));
        } catch (error) {
            console.error("Error fetching reports", error);
        }
    };

    useEffect(() => {
        fetchContainers();
        fetchReports();
        const interval = setInterval(() => {
            fetchContainers();
            fetchReports();
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    const handleApproveReport = async (report: Report) => {
        try {
            await api.reports.updateStatus(report.id, 'APPROVED');
            await fetchReports();
            await fetchContainers(); // Refresh to see new container
        } catch (error: any) {
            console.error("Error approving report:", error);
            alert(`Failed to approve report: ${error.message}`);
        }
    };

    const handleRejectReport = async (report: Report) => {
        try {
            await api.reports.updateStatus(report.id, 'REJECTED');
            await fetchReports();
        } catch (error: any) {
            console.error("Error rejecting report:", error);
            alert(`Failed to reject report: ${error.message}`);
        }
    };

    const handleCreate = async () => {
        try {
            // Ensure capacity is set to 300 (standard)
            const containerData = {
                ...formData,
                municipality: localStorage.getItem('currentMunicipality') || 'Tunis',
                capacity: 300,
                fillLevel: 0  // New containers start empty
            };
            await api.containers.create(containerData as Omit<WasteContainer, 'id'>);
            setIsCreating(false);
            setFormData({});
            fetchContainers();
        } catch (error: any) {
            console.error("Error creating container", error);
            const errorMessage = error.response?.data || "Error creating container. Please check all required fields.";
            alert(errorMessage);
        }
    };

    const handleUpdate = async () => {
        if (!editingId) return;
        try {
            // Ensure capacity remains 300 for consistency
            const containerData = {
                ...formData,
                capacity: 300
            };
            await api.containers.update(editingId, containerData);
            setEditingId(null);
            setFormData({});
            setIsCreating(false);
            fetchContainers();
        } catch (error: any) {
            console.error("Error updating container", error);
            const errorMessage = error.response?.data || "Error updating container";
            alert(errorMessage);
        }
    };

    const handleDelete = async (id: string) => {
        setDeleteId(id);
    };

    const confirmDelete = async () => {
        if (!deleteId) return;
        try {
            console.log('Deleting container with ID:', deleteId);
            await api.containers.delete(deleteId);
            console.log('Delete successful, refreshing list...');

            // Refresh from server
            await fetchContainers();
            setDeleteId(null);
        } catch (error: any) {
            console.error('Error deleting container:', error);
            alert(`Failed to delete container: ${error.response?.data?.message || error.message || 'Unknown error'}`);
            setDeleteId(null);
        }
    };

    const handleEdit = (container: WasteContainer) => {
        setEditingId(container.id);
        setFormData(container);
        setIsCreating(true);
    };

    const handleExport = async () => {
        try {
            console.log('[Export] Requested. Selected IDs:', selectedIds.size);
            let response;
            if (selectedIds.size > 0) {
                console.log('[Export] Exporting selected containers...');
                response = await api.data.exportSelected('containers', Array.from(selectedIds));
            } else {
                console.log('[Export] Exporting all containers...');
                response = await api.data.export('containers');
            }

            console.log('[Export] Response received, size:', response.data?.size || 'unknown');

            const filename = selectedIds.size > 0
                ? `containers_${selectedIds.size}_selected.xml`
                : 'containers_all.xml';

            downloadFile(response.data, filename, 'application/xml');
            console.log('[Export] Download triggered for:', filename);
        } catch (error: any) {
            console.error('[Export] Error:', error);
            console.error('[Export] Error details:', error.response?.data);
            alert(`Export failed: ${error.message}\n\nCheck console for details.`);
        }
    };

    const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        console.log('Import requested for file:', file.name, 'size:', file.size);
        try {
            const res = await api.data.import('containers', file);
            console.log('Import response:', res.data);
            alert(`Imported: ${res.data.added} added, ${res.data.updated} updated, ${res.data.skipped} skipped`);
            await fetchContainers();
        } catch (error: any) {
            console.error("Error importing containers", error);
            console.error("Error details:", error.response?.data);
            alert(`Import failed: ${error.response?.data?.message || error.message}`);
        }
    };

    const toggleSelection = (id: string) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };

    return (
        <PageTransition>
            <div className="p-8 bg-gray-50 dark:bg-gray-900 min-h-screen transition-colors">
                {/* Delete Confirmation Modal */}
                {deleteId && (
                    <div className="fixed inset-0 bg-black/20 dark:bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-xl max-w-sm w-full mx-4"
                        >
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('common.confirm')}</h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">{t('common.confirm_delete') || 'Are you sure you want to delete this container?'}</p>
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => setDeleteId(null)}
                                    className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                >
                                    {t('common.cancel')}
                                </button>
                                <button
                                    onClick={confirmDelete}
                                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                                >
                                    {t('common.delete')}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}

                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">{t('containers.title')}</h1>
                        <p className="text-gray-500 dark:text-gray-400">{t('containers.subtitle')}</p>
                    </div>
                    <div className="flex gap-3">
                        {selectedIds.size > 0 && (
                            <button onClick={handleExport} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center shadow-lg transition-colors">
                                <Download size={18} className="mr-2" />
                                <span>{t('common.export_selected')} ({selectedIds.size})</span>
                            </button>
                        )}
                        {!selectedIds.size && (
                            <button onClick={handleExport} className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center transition-colors">
                                <Download size={18} className="mr-2" />
                                <span>{t('common.export_all')}</span>
                            </button>
                        )}
                        <label className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center shadow-lg cursor-pointer transition-colors">
                            <Upload size={18} className="mr-2" />
                            <span>{t('common.import_xml')}</span>
                            <input type="file" accept=".xml" className="hidden" onChange={handleImport} />
                        </label>
                        <button onClick={() => { setIsCreating(true); setEditingId(null); setFormData({}); }} className="px-4 py-2 bg-eco-600 text-white rounded-lg hover:bg-eco-700 flex items-center shadow-lg transition-colors">
                            <Plus size={18} className="mr-2" />
                            <span>{t('containers.add_container')}</span>
                        </button>
                    </div>
                </div>

                {/* Pending Reports Section */}
                {pendingReports.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-gradient-to-r from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-900/10 p-6 rounded-2xl border border-orange-200 dark:border-orange-900/30 mb-6"
                    >
                        <h3 className="text-lg font-bold text-orange-800 dark:text-orange-400 mb-4 flex items-center gap-2">
                            <AlertTriangle size={20} />
                            {t('containers.new_requests')}
                            <span className="bg-orange-200 dark:bg-orange-900/50 text-orange-800 dark:text-orange-300 px-2 py-0.5 rounded-full text-xs">
                                {pendingReports.length}
                            </span>
                        </h3>
                        <div className="grid gap-3">
                            {pendingReports.map(report => (
                                <div key={report.id} className="bg-white dark:bg-zinc-800 p-4 rounded-xl shadow-sm flex justify-between items-center">
                                    <div>
                                        <div className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                                            <MapPin size={16} className="text-gray-400" />
                                            {report.suggestedType || "General"} Container
                                        </div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                            {report.description} • {new Date(report.timestamp).toLocaleDateString()}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleRejectReport(report)}
                                            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 rounded-lg transition-colors"
                                            title={t('containers.reject')}
                                        >
                                            <XCircle size={20} />
                                        </button>
                                        <button
                                            onClick={() => handleApproveReport(report)}
                                            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm font-bold rounded-lg transition-colors flex items-center gap-1"
                                        >
                                            <CheckCircle size={16} />
                                            {t('containers.approve')}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}

                <div className="glass-card rounded-2xl overflow-hidden bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 transition-colors">
                    <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                            <tr>
                                <th className="p-4 w-10">
                                    <input
                                        type="checkbox"
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedIds(new Set(containers.map(c => c.id)));
                                            } else {
                                                setSelectedIds(new Set());
                                            }
                                        }}
                                        checked={containers.length > 0 && selectedIds.size === containers.length}
                                        className="rounded border-gray-300"
                                    />
                                </th>
                                <th className="p-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">ID</th>
                                <th className="p-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('containers.type')}</th>
                                <th className="p-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('containers.location')}</th>
                                <th className="p-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('containers.capacity')}</th>
                                <th className="p-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Fill Rate</th>
                                <th className="p-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('containers.fill_level')}</th>
                                <th className="p-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t('containers.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {containers.map((container) => (
                                <tr key={container.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                    <td className="p-4">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.has(container.id)}
                                            onChange={() => toggleSelection(container.id)}
                                            className="rounded border-gray-300"
                                        />
                                    </td>
                                    <td className="p-4 text-sm font-medium text-gray-900 dark:text-gray-200">{container.id}</td>
                                    <td className="p-4">
                                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${container.type === 'ORGANIC' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                                            container.type === 'PLASTIC' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' :
                                                container.type === 'GLASS' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' :
                                                    'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                            }`}>
                                            {container.type}
                                        </span>
                                    </td>
                                    <td className="p-4 text-sm text-gray-600 dark:text-gray-400">
                                        {container.latitude.toFixed(4)}, {container.longitude.toFixed(4)}
                                    </td>
                                    <td className="p-4 text-sm text-gray-600 dark:text-gray-400">{container.capacity} L</td>
                                    <td className="p-4 text-sm text-gray-600 dark:text-gray-400">{(container.fillRate || 5).toFixed(1)} L/h</td>
                                    <td className="p-4">
                                        <div className="w-full max-w-[140px]">
                                            <div className="flex justify-between text-xs mb-1">
                                                <span className={`font-bold ${container.fillLevel > 80 ? 'text-red-600' :
                                                    container.fillLevel > 50 ? 'text-amber-600' :
                                                        'text-emerald-600'
                                                    }`}>
                                                    {container.fillLevel.toFixed(0)}%
                                                </span>
                                                <span className="text-gray-400 dark:text-gray-500">{t('containers.full')}</span>
                                            </div>
                                            <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-500 ${container.fillLevel > 80 ? 'bg-red-500' :
                                                        container.fillLevel > 50 ? 'bg-amber-500' :
                                                            'bg-emerald-500'
                                                        }`}
                                                    style={{ width: `${Math.min(100, container.fillLevel)}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex gap-2">
                                            <button onClick={() => handleEdit(container)} className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded">
                                                <Edit2 size={18} />
                                            </button>
                                            <button onClick={() => handleDelete(container.id)} className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded">
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {isCreating && (
                    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50">
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">{editingId ? t('common.edit') : t('common.add')}</h2>
                                <button onClick={() => setIsCreating(false)} className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">
                                    <X size={24} />
                                </button>
                            </div>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('containers.type')}</label>
                                    <select
                                        value={formData.type || 'GENERAL'}
                                        onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                                        className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-eco-500 outline-none"
                                    >
                                        <option value="GENERAL">General</option>
                                        <option value="ORGANIC">Organic</option>
                                        <option value="PLASTIC">Plastic</option>
                                        <option value="GLASS">Glass</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{t('containers.location')}</label>
                                    {formData.latitude && formData.longitude ? (
                                        <div className="p-3 bg-eco-50 dark:bg-eco-900/20 rounded-lg border border-eco-200 dark:border-eco-800 mb-2">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2 text-sm font-mono text-eco-700 dark:text-eco-300">
                                                    <MapPin size={16} />
                                                    <span>{formData.latitude.toFixed(6)}, {formData.longitude.toFixed(6)}</span>
                                                </div>
                                                <button
                                                    onClick={() => setShowMapPicker(true)}
                                                    className="text-xs px-3 py-1 bg-eco-100 dark:bg-eco-800 text-eco-700 dark:text-eco-300 rounded hover:bg-eco-200 dark:hover:bg-eco-700"
                                                >
                                                    {t('common.edit')}
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setShowMapPicker(true)}
                                            className="w-full p-3 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-eco-500 dark:hover:border-eco-500 hover:bg-eco-50 dark:hover:bg-eco-900/20 transition-colors flex items-center justify-center gap-2 text-gray-600 dark:text-gray-400"
                                        >
                                            <MapPin size={20} />
                                            <span className="font-medium">{t('containers.choose_location')}</span>
                                        </button>
                                    )}
                                </div>
                                {/* Capacity is fixed at 300L - no need to display */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('containers.fill_rate')}</label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        value={formData.fillRate || 5}
                                        onChange={(e) => setFormData({ ...formData, fillRate: parseFloat(e.target.value) })}
                                        className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-eco-500 outline-none"
                                    />
                                </div>
                                <button
                                    onClick={editingId ? handleUpdate : handleCreate}
                                    className="w-full py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium"
                                >
                                    {editingId ? t('containers.update_btn') : t('containers.create_btn')}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <MapPickerModal
                    isOpen={showMapPicker}
                    onClose={() => setShowMapPicker(false)}
                    onLocationSelect={(lat, lng) => setFormData({ ...formData, latitude: lat, longitude: lng })}
                />
            </div>
        </PageTransition>
    );
};

export default Containers;
