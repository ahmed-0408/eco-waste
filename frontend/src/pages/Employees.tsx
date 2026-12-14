import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Trash2, Edit2, CheckCircle, XCircle, Clock, Download, Upload } from 'lucide-react';
import axios from 'axios';
import { api } from '../services/api';
import { downloadFile } from '../utils/download';
import PageTransition from '../components/PageTransition';
import { useLanguage } from '../contexts/LanguageContext';

const API_BASE_URL = 'http://localhost:8080/api/employees';

interface Employee {
    id: string;
    name: string;
    role: string;
    status: string;
    password?: string;
    email?: string;
    phone?: string;
    degree?: string;
}

const Employees: React.FC = () => {
    const { t } = useLanguage();
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        role: 'Employee',
        password: 'driver',
        email: '',
        phone: '',
        degree: ''
    });
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        fetchEmployees();
    }, []);

    const handleSelectAll = () => {
        if (selectedIds.size === employees.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(employees.map(e => e.id)));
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

    const fetchEmployees = async () => {
        try {
            const municipality = localStorage.getItem('currentMunicipality') || undefined;
            const res = await api.employees.getAll(municipality);
            setEmployees(res.data);
        } catch (error) {
            console.error("Error fetching employees", error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (employee: Employee) => {
        setFormData({
            name: employee.name,
            role: employee.role,
            password: employee.password || '',
            email: employee.email || '',
            phone: employee.phone || '',
            degree: employee.degree || ''
        });
        setEditingId(employee.id);
        setShowForm(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingId) {
                // Edit mode
                await axios.put(`${API_BASE_URL}/${editingId}`, {
                    ...formData,
                    id: editingId, // Ensure ID is sent if required by backend update logic
                    status: employees.find(e => e.id === editingId)?.status || 'AVAILABLE'
                });
            } else {
                // Create mode
                await axios.post(API_BASE_URL, {
                    ...formData,
                    role: 'Employee', // Enforce default role
                    password: 'driver', // Enforce default password
                    status: 'AVAILABLE',
                    municipality: localStorage.getItem('currentMunicipality') || 'Tunis'
                });
            }

            setShowForm(false);
            setFormData({
                name: '',
                role: 'Employee',
                password: 'driver',
                email: '',
                phone: '',
                degree: ''
            });
            setEditingId(null);
            fetchEmployees();
        } catch (error) {
            console.error('Error saving employee:', error);
        }
    };

    const handleDelete = async (id: string) => {
        if (window.confirm(t('common.confirm'))) {
            try {
                await axios.delete(`${API_BASE_URL}/${id}`);
                fetchEmployees();
            } catch (error) {
                console.error('Error deleting employee:', error);
            }
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'AVAILABLE': return 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400';
            case 'BUSY': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400';
            case 'OFF_DUTY': return 'text-gray-600 bg-gray-100 dark:bg-gray-700 dark:text-gray-300';
            default: return 'text-gray-600 bg-gray-100 dark:bg-gray-700 dark:text-gray-300';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'AVAILABLE': return <CheckCircle size={16} />;
            case 'BUSY': return <Clock size={16} />;
            case 'OFF_DUTY': return <XCircle size={16} />;
            default: return <XCircle size={16} />;
        }
    };

    return (
        <PageTransition>
            <div className="p-8">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800 dark:text-white">{t('employees.title')}</h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-2">{t('employees.subtitle')}</p>
                    </div>
                    <div className="flex gap-3">
                        {selectedIds.size > 0 && (
                            <button
                                onClick={async () => {
                                    try {
                                        const response = await api.data.exportSelected('employees', Array.from(selectedIds));
                                        downloadFile(response.data, 'selected_employees.xml');
                                    } catch (error) {
                                        console.error("Error exporting selected employees", error);
                                    }
                                }}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center shadow-lg transition-colors"
                            >
                                <Download size={18} className="mr-2" />
                                <span>{t('common.export_selected')} ({selectedIds.size})</span>
                            </button>
                        )}
                        {!selectedIds.size && (
                            <button
                                onClick={async () => {
                                    try {
                                        const response = await api.data.export('employees');
                                        downloadFile(response.data, 'employees.xml');
                                    } catch (error) {
                                        console.error("Error exporting employees", error);
                                    }
                                }}
                                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center transition-colors"
                            >
                                <Download size={18} className="mr-2" />
                                <span>{t('common.export_all')}</span>
                            </button>
                        )}
                        <label className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center shadow-lg cursor-pointer transition-colors">
                            <Upload size={18} className="mr-2" />
                            <span>{t('common.import_xml')}</span>
                            <input
                                type="file"
                                accept=".xml"
                                className="hidden"
                                onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    try {
                                        const res = await api.data.import('employees', file);
                                        alert(`Imported: ${res.data.added} added, ${res.data.updated} updated, ${res.data.skipped} skipped`);
                                        fetchEmployees();
                                    } catch (error) {
                                        console.error("Error importing employees", error);
                                        alert("Error importing file");
                                    }
                                    e.target.value = '';
                                }}
                            />
                        </label>
                        <button
                            onClick={() => {
                                setShowForm(!showForm);
                                setEditingId(null);
                                setFormData({
                                    name: '',
                                    role: 'Employee',
                                    password: 'driver',
                                    email: '',
                                    phone: '',
                                    degree: ''
                                });
                            }}
                            className="px-4 py-2 bg-eco-600 text-white rounded-lg hover:bg-eco-700 flex items-center shadow-lg transition-colors"
                        >
                            <UserPlus size={18} className="mr-2" />
                            {t('employees.add_employee')}
                        </button>
                    </div>
                </div>

                {showForm && (
                    <div className="mb-8 bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700">
                        <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-white">{editingId ? t('common.edit') : t('common.add')}</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('employees.name')} <span className="text-red-500">*</span></label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full p-2 border border-gray-300 dark:border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-zinc-700 text-gray-900 dark:text-white"
                                        required
                                        placeholder="Full Name"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                                    <input
                                        type="email"
                                        value={formData.email}
                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                        className="w-full p-2 border border-gray-300 dark:border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-zinc-700 text-gray-900 dark:text-white"
                                        placeholder="email@example.com"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                        className="w-full p-2 border border-gray-300 dark:border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-zinc-700 text-gray-900 dark:text-white"
                                        placeholder="+1 234 567 890"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Degree</label>
                                    <input
                                        type="text"
                                        value={formData.degree}
                                        onChange={e => setFormData({ ...formData, degree: e.target.value })}
                                        className="w-full p-2 border border-gray-300 dark:border-zinc-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-zinc-700 text-gray-900 dark:text-white"
                                        placeholder="e.g. Bachelor's, Master's"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end pt-2">
                                <button
                                    type="submit"
                                    className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors font-medium shadow-md"
                                >
                                    {t('common.save')}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {loading ? (
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    </div>
                ) : (
                    <>
                        <div className="mb-4 flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={employees.length > 0 && selectedIds.size === employees.length}
                                onChange={handleSelectAll}
                                className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                                id="selectAll"
                            />
                            <label htmlFor="selectAll" className="text-gray-700 dark:text-gray-300 font-medium cursor-pointer">{t('common.select_all')}</label>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {employees.map(employee => (
                                <div key={employee.id} className={`bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border transition-shadow relative ${selectedIds.has(employee.id) ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-100 dark:border-zinc-800 hover:shadow-md'}`}>
                                    <div className="absolute top-4 right-4">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.has(employee.id)}
                                            onChange={() => handleSelectOne(employee.id)}
                                            className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div className="flex justify-between items-start mb-4 pr-8">
                                        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-full text-blue-600 dark:text-blue-400">
                                            <Users size={24} />
                                        </div>
                                        <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(employee.status)}`}>
                                            {getStatusIcon(employee.status)}
                                            {t(`employees.${employee.status.toLowerCase()}`) || employee.status}
                                        </div>
                                    </div>

                                    <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-1">{employee.name}</h3>
                                    <p className="text-gray-500 dark:text-gray-400 mb-4">{employee.role}</p>

                                    <div className="flex justify-end gap-2 pt-4 border-t border-gray-50 dark:border-zinc-800">
                                        <button
                                            onClick={() => handleEdit(employee)}
                                            className="p-2 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                                            title={t('common.edit')}
                                        >
                                            <Edit2 size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(employee.id)}
                                            className="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                                            title={t('common.delete')}
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </PageTransition>
    );
};

export default Employees;
