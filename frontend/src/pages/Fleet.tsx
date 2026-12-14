import React, { useState, useEffect } from 'react';
import { api, type Vehicle } from '../services/api';
import { downloadFile } from '../utils/download';
import { Truck, AlertCircle, CheckCircle, Clock, Plus, Edit2, Trash2, Save, Download, Upload } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import { useLanguage } from '../contexts/LanguageContext';

const Fleet: React.FC = () => {
    const { t } = useLanguage();
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [isCreating, setIsCreating] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [formData, setFormData] = useState<Partial<Vehicle>>({});

    const fetchVehicles = async () => {
        try {
            const municipality = localStorage.getItem('currentMunicipality') || undefined;
            const res = await api.vehicles.getAll(municipality);
            setVehicles(res.data);
        } catch (error) {
            console.error("Error fetching vehicles", error);
        }
    };

    useEffect(() => {
        fetchVehicles();
    }, []);

    const handleSelectAll = () => {
        if (selectedIds.size === vehicles.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(vehicles.map(v => v.id)));
        }
    };

    const handleSelectOne = (id: string) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };

    const handleExportSelected = async () => {
        try {
            let response;
            if (selectedIds.size === 0) {
                // Export All
                response = await api.data.export('vehicles');
            } else {
                // Export Selected
                const selectedVehicleIds = Array.from(selectedIds);
                console.log("Exporting IDs:", selectedVehicleIds);
                response = await api.data.exportSelected('vehicles', selectedVehicleIds);
            }

            if (!response.data) {
                throw new Error("Empty response received from server");
            }

            // Check for JSON error response
            try {
                const json = JSON.parse(response.data);
                if (json.error || json.status) {
                    console.error("Server returned error:", json);
                    alert("Export failed: " + (json.message || json.error));
                    return;
                }
            } catch (e) {
                // Not JSON, so it's likely our XML
            }

            const filename = selectedIds.size === 0
                ? 'vehicles_all.xml'
                : `vehicles_${selectedIds.size}_items.xml`;

            downloadFile(
                response.data,
                filename,
                'application/xml'
            );

        } catch (error) {
            console.error("Error exporting vehicles", error);
            alert('Export failed! Please check console.');
        }
    };

    const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        try {
            const response = await api.data.import('vehicles', file);
            const result = response.data;

            let message = 'Import Complete!\n\n';
            message += `✅ Added: ${result.added} new vehicle(s)\n`;
            message += `🔄 Updated: ${result.updated} existing vehicle(s)\n`;
            message += `⏭️  Skipped: ${result.skipped} (already up-to-date)\n`;
            message += `\nTotal processed: ${result.total}`;

            alert(message);
            fetchVehicles();
        } catch (error: any) {
            console.error("Error importing vehicles", error);
            alert('Import failed: ' + (error.response?.data?.message || error.message || 'Unknown error'));
        } finally {
            event.target.value = ''; // Reset input
        }
    };

    const handleCreate = () => {
        setIsCreating(true);
        const municipality = localStorage.getItem('currentMunicipality') || 'Tunis';
        setFormData({
            plateNumber: '',
            status: 'AVAILABLE',
            municipality: municipality
        });
    };

    const handleEdit = (vehicle: Vehicle) => {
        setEditingId(vehicle.id);
        setFormData(vehicle);
    };

    const handleSave = async () => {
        try {
            if (isCreating) {
                await api.vehicles.create(formData as Omit<Vehicle, 'id'>);
            } else if (editingId) {
                await api.vehicles.update(editingId, formData as Vehicle);
            }
            setIsCreating(false);
            setEditingId(null);
            setFormData({});
            fetchVehicles();
        } catch (error) {
            console.error("Error saving vehicle", error);
        }
    };

    const handleDelete = async () => {
        if (deleteId) {
            try {
                await api.vehicles.delete(deleteId);
                setDeleteId(null);
                fetchVehicles();
            } catch (error) {
                console.error("Error deleting vehicle", error);
            }
        }
    };

    const handleCancel = () => {
        setIsCreating(false);
        setEditingId(null);
        setFormData({});
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'AVAILABLE': return <CheckCircle className="text-green-600" size={20} />;
            case 'ON_ROUTE': return <Clock className="text-blue-600" size={20} />;
            case 'MAINTENANCE': return <AlertCircle className="text-orange-600" size={20} />;
            default: return null;
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'AVAILABLE': return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400';
            case 'ON_ROUTE': return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400';
            case 'MAINTENANCE': return 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400';
            default: return 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300';
        }
    };

    return (
        <PageTransition>
            <div className="p-8 bg-gray-50 dark:bg-gray-900 min-h-screen transition-colors relative">
                {/* Delete Confirmation Modal */}
                {deleteId && (
                    <div className="fixed inset-0 bg-black/20 dark:bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center">
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-xl max-w-sm w-full mx-4">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('common.confirm')}</h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">Are you sure you want to delete this vehicle?</p>
                            <div className="flex justify-end gap-3">
                                <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">{t('common.cancel')}</button>
                                <button onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">{t('common.delete')}</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Create/Edit Modal */}
                {(isCreating || editingId) && (
                    <div className="fixed inset-0 bg-black/20 dark:bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center">
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-xl max-w-md w-full mx-4">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">{isCreating ? t('fleet.add_vehicle') : t('common.edit')}</h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('fleet.plate_number')}</label>
                                    <input type="text" className="w-full p-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-eco-500 outline-none" value={formData.plateNumber || ''} onChange={e => setFormData({ ...formData, plateNumber: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('fleet.capacity_kg')}</label>
                                    <input type="number" className="w-full p-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-eco-500 outline-none" value={formData.capacity || 1000} onChange={e => setFormData({ ...formData, capacity: parseInt(e.target.value) })} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('fleet.status')}</label>
                                    <select className="w-full p-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-eco-500 outline-none" value={formData.status || 'AVAILABLE'} onChange={e => setFormData({ ...formData, status: e.target.value as any })}>
                                        <option value="AVAILABLE">AVAILABLE</option>
                                        <option value="ON_ROUTE">ON_ROUTE</option>
                                        <option value="MAINTENANCE">MAINTENANCE</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button onClick={handleCancel} className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">{t('common.cancel')}</button>
                                <button onClick={handleSave} className="px-4 py-2 bg-eco-600 text-white rounded-lg hover:bg-eco-700 flex items-center"><Save size={18} className="mr-2" />{t('common.save')}</button>
                            </div>
                        </div>
                    </div>
                )}

                <header className="mb-8 flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('fleet.title')}</h2>
                        <p className="text-gray-500 dark:text-gray-400">{t('fleet.subtitle')}</p>
                    </div>
                    <div className="flex gap-3">
                        {selectedIds.size > 0 ? (
                            <button
                                onClick={handleExportSelected}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center shadow-lg transition-all"
                            >
                                <Download size={18} className="mr-2" />
                                {`${t('common.export_selected')} (${selectedIds.size})`}
                            </button>
                        ) : (
                            <button
                                onClick={handleExportSelected}
                                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center transition-colors"
                            >
                                <Download size={18} className="mr-2" />
                                {t('common.export_all')}
                            </button>
                        )}
                        <label className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center shadow-lg cursor-pointer transition-all">
                            <Upload size={18} className="mr-2" />
                            {t('common.import_xml')}
                            <input type="file" accept=".xml" className="hidden" onChange={handleImport} />
                        </label>
                        <button onClick={handleCreate} className="px-4 py-2 bg-eco-600 text-white rounded-lg hover:bg-eco-700 flex items-center shadow-lg transition-all">
                            <Plus size={18} className="mr-2" />
                            {t('fleet.add_vehicle')}
                        </button>
                    </div>
                </header>

                <div className="glass-card rounded-2xl overflow-hidden bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 transition-colors">
                    <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                            <tr>
                                <th className="p-4 text-left">
                                    <input type="checkbox" checked={selectedIds.size === vehicles.length && vehicles.length > 0} onChange={handleSelectAll} className="w-4 h-4 text-eco-600 rounded" />
                                </th>
                                <th className="p-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">ID</th>
                                <th className="p-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">{t('fleet.plate_number')}</th>
                                <th className="p-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">{t('fleet.capacity')}</th>
                                <th className="p-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">{t('fleet.status')}</th>
                                <th className="p-4 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">{t('containers.actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {vehicles.map(vehicle => (
                                <tr key={vehicle.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                    <td className="p-4">
                                        <input type="checkbox" checked={selectedIds.has(vehicle.id)} onChange={() => handleSelectOne(vehicle.id)} className="w-4 h-4 text-eco-600 rounded" />
                                    </td>
                                    <td className="p-4 text-sm text-gray-600 dark:text-gray-400 font-mono">{vehicle.id.substring(0, 8)}...</td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-2">
                                            <Truck size={18} className="text-gray-400" />
                                            <span className="font-semibold text-gray-900 dark:text-gray-200">{vehicle.plateNumber}</span>
                                        </div>
                                    </td>
                                    <td className="p-4 text-sm text-gray-600 dark:text-gray-400 font-mono">
                                        {vehicle.capacity} kg
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-2">
                                            {getStatusIcon(vehicle.status)}
                                            <span className={`px - 3 py - 1 rounded - full text - xs font - semibold ${getStatusColor(vehicle.status)} `}>{vehicle.status}</span>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex gap-2">
                                            <button onClick={() => handleEdit(vehicle)} className="p-2 text-blue-600 dark:text-blue- 400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded"><Edit2 size={18} /></button>
                                            <button onClick={() => setDeleteId(vehicle.id)} className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"><Trash2 size={18} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </PageTransition>
    );
};

export default Fleet;
