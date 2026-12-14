import React, { useEffect, useState, useCallback, useRef } from 'react';
import { api, type Route, type Vehicle, type WasteContainer, type Employee } from '../services/api';
import { Truck, Clock, MapPin, CheckCircle, Zap, Trash2, Play } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useLanguage } from '../contexts/LanguageContext';

const RouteOptimization: React.FC = () => {
    const { t } = useLanguage();
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [containers, setContainers] = useState<WasteContainer[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [routes, setRoutes] = useState<Route[]>([]);
    const [activeRoutes, setActiveRoutes] = useState<Route[]>([]);
    const [currentSimTime, setCurrentSimTime] = useState<string>('');

    // Selection State
    const [selectedContainerIds, setSelectedContainerIds] = useState<string[]>([]);
    const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);

    // Scheduling Modal State
    const [showScheduleModal, setShowScheduleModal] = useState(false);
    const [scheduleOption, setScheduleOption] = useState<'now' | '1h' | '2h' | 'custom'>('now');
    const [customScheduleTime, setCustomScheduleTime] = useState<string>('');

    const [isGenerating, setIsGenerating] = useState(false);
    const [showRecommendationModal, setShowRecommendationModal] = useState(false);
    const [recommendations, setRecommendations] = useState<any>(null);
    const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);
    const [showRouteDetailsModal, setShowRouteDetailsModal] = useState(false);
    const [selectedRouteForDetails, setSelectedRouteForDetails] = useState<Route | null>(null);


    const prevRoutesRef = useRef<Route[]>([]);

    useEffect(() => {
        prevRoutesRef.current = routes;
    }, [routes]);

    const fetchData = useCallback(async () => {
        try {
            const municipality = localStorage.getItem('currentMunicipality') || undefined;
            const [vehiclesRes, containersRes, employeesRes, routesRes, simStatusRes] = await Promise.all([
                api.vehicles.getAll(municipality),
                api.containers.getAll(municipality),
                api.employees.getAll(municipality),
                api.routes.getAll(municipality),
                api.simulation.getStatus()
            ]);
            setVehicles(vehiclesRes.data);
            setContainers(containersRes.data);
            setEmployees(employeesRes.data);
            setRoutes(routesRes.data);
            setActiveRoutes(routesRes.data.filter((r: Route) => r.status === 'ACTIVE' || r.status === 'SCHEDULED'));
            setCurrentSimTime(simStatusRes.data.currentTime);
        } catch (error) {
            console.error("Error fetching data", error);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000); // Poll for updates
        return () => clearInterval(interval);
    }, [fetchData]);

    const handleContainerToggle = (id: string) => {
        setSelectedContainerIds(prev =>
            prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
        );
    };

    const handleEmployeeToggle = (id: string) => {
        setSelectedEmployeeIds(prev =>
            prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]
        );
    };

    const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const handleCreateRoute = async () => {
        if (!selectedVehicleId || selectedContainerIds.length === 0 || selectedEmployeeIds.length === 0) return;

        // Validation
        const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);
        if (!selectedVehicle) return;

        const selectedContainers = containers.filter(c => selectedContainerIds.includes(c.id));
        // Fixed capacity 300kg per container as per user rule
        const totalVolume = selectedContainers.reduce((sum, c) => sum + (300 * (c.fillLevel / 100)), 0);

        if (totalVolume > selectedVehicle.capacity) {
            setToastMessage({
                type: 'error',
                text: t('routes.alert_capacity_exceeded', {
                    current: totalVolume.toFixed(1),
                    max: selectedVehicle.capacity
                }) || `Capacity exceeded: ${totalVolume.toFixed(1)} kg / ${selectedVehicle.capacity} kg`
            });
            setTimeout(() => setToastMessage(null), 5000);
            return;
        }

        if (selectedEmployeeIds.length !== 2) {
            setToastMessage({
                type: 'error',
                text: t('routes.alert_employees_count') || "Exactly 2 employees are required for a route."
            });
            setTimeout(() => setToastMessage(null), 5000);
            return;
        }

        // Open scheduling modal instead of creating directly
        setShowScheduleModal(true);
    };

    const confirmSchedule = async () => {
        setIsGenerating(true);
        try {
            // Calculate scheduled start time based on option
            let scheduledStartTime: string | undefined = undefined;
            if (scheduleOption !== 'now' && currentSimTime) {
                const simTime = new Date(currentSimTime);
                if (scheduleOption === '1h') {
                    simTime.setHours(simTime.getHours() + 1);
                } else if (scheduleOption === '2h') {
                    simTime.setHours(simTime.getHours() + 2);
                } else if (scheduleOption === 'custom' && customScheduleTime) {
                    // Parse custom time (HH:MM format) and apply to current sim date
                    const [hours, minutes] = customScheduleTime.split(':').map(Number);
                    simTime.setHours(hours, minutes, 0, 0);
                    // If the time is before current sim time, add a day
                    if (simTime <= new Date(currentSimTime)) {
                        simTime.setDate(simTime.getDate() + 1);
                    }
                }
                // Fix timezone offset for Backend LocalDateTime
                const tzOffset = simTime.getTimezoneOffset() * 60000;
                const localISOTime = new Date(simTime.getTime() - tzOffset).toISOString().slice(0, 19);
                scheduledStartTime = localISOTime;
            }

            const response = await api.routes.createManual({
                vehicleId: selectedVehicleId,
                containerIds: selectedContainerIds,
                employeeIds: selectedEmployeeIds,
                scheduledStartTime
            });

            if (response.data) {
                // Reset selection
                setSelectedContainerIds([]);
                setSelectedVehicleId('');
                setSelectedEmployeeIds([]);
                setScheduleOption('1h');
                setCustomScheduleTime('');
                setShowScheduleModal(false);
                fetchData();
                const successMsg = scheduledStartTime
                    ? (t('routes.route_scheduled_success') || 'Route scheduled successfully!')
                    : (t('routes.route_created_success') || 'Route created successfully!');
                setToastMessage({
                    type: 'success',
                    text: successMsg
                });
                setTimeout(() => setToastMessage(null), 3000);
            }
        } catch (error: any) {
            console.error("Error creating route", error);
            setToastMessage({
                type: 'error',
                text: error.response?.data?.error || "Error creating route"
            });
            setTimeout(() => setToastMessage(null), 5000);
        }
        setIsGenerating(false);
    };



    const availableVehicles = vehicles.filter(v => v.status === 'AVAILABLE');
    const availableEmployees = employees.filter(e => e.status === 'AVAILABLE');
    const highFillContainers = containers.filter(c => c.fillLevel > 50 && !routes.some(r => r.status !== 'COMPLETED' && r.containerIds.includes(c.id)));
    const urgentContainers = highFillContainers.filter(c => c.fillLevel > 80);

    const handleAutoGenerate = async () => {
        if (availableVehicles.length === 0 || availableEmployees.length === 0 || urgentContainers.length === 0) {
            alert(t('routes.alert_missing_resources'));
            return;
        }

        // Simple heuristic: Pick first available vehicle and employee, take all urgent containers
        const vehicle = availableVehicles[0];
        const employee = availableEmployees[0];

        setSelectedVehicleId(vehicle.id);
        setSelectedEmployeeIds([employee.id]);
        setSelectedContainerIds(urgentContainers.map(c => c.id));

        // We need to wait for state update or pass directly? 
        // State updates are async. We can't call handleCreateRoute immediately with state.
        // So we'll just set state and let user confirm, OR we refactor handleCreateRoute to accept args.
        // Let's just set selection and maybe auto-trigger if we can, but for safety let user confirm.
        // Actually, let's make it "Auto-Fill" for now to be safe, or "Auto-Plan".
    };

    const handleOptimisedStrategy = async () => {
        setIsLoadingRecommendations(true);
        try {
            const municipality = localStorage.getItem('currentMunicipality');
            const url = municipality
                ? `http://localhost:8080/api/routes/recommend?municipality=${encodeURIComponent(municipality)}`
                : 'http://localhost:8080/api/routes/recommend';

            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });

            if (!response.ok) {
                throw new Error(`API returned ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();

            // Validate data structure
            if (!data || !Array.isArray(data.routes) || data.routes.length === 0) {
                alert(t('routes.alert_no_recommendations'));
                setIsLoadingRecommendations(false);
                return;
            }

            setRecommendations(data);
            setShowRecommendationModal(true);
        } catch (error) {
            console.error('Error fetching recommendations:', error);
            alert(t('routes.alert_recommendation_failed'));
        } finally {
            setIsLoadingRecommendations(false);
        }
    };

    const handleConfirmRecommendations = async () => {
        if (!recommendations || !recommendations.routes) return;

        setIsLoadingRecommendations(true);
        try {
            const currentSimDate = currentSimTime ? new Date(currentSimTime) : new Date();

            // Auto schedule logic: Stagger routes by 30 mins
            let delayMinutes = 30;

            // Save all recommended routes to backend with schedule
            for (const route of recommendations.routes) {
                // Calculate schedule time
                // Calculate schedule time (Local Simulation Time)
                const scheduleTime = new Date(currentSimDate.getTime() + delayMinutes * 60000);

                // Fix: toISOString() uses UTC. We need to preserve the Local Time components for the backend.
                // Subtract timezone offset (which is negative for East) to "shift" UTC to match Local components.
                const tzOffset = scheduleTime.getTimezoneOffset() * 60000;
                const localISOTime = new Date(scheduleTime.getTime() - tzOffset).toISOString().slice(0, 19);

                const scheduleTimeString = localISOTime;

                // Add scheduling info
                const routeWithSchedule = {
                    ...route,
                    status: 'SCHEDULED',
                    scheduledStartTime: scheduleTimeString
                };

                await fetch('http://localhost:8080/api/routes', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(routeWithSchedule)
                });

                delayMinutes += 30; // Next route starts 30 mins later
            }

            // Note: No need to call /start endpoint as SimulationService handles scheduled routes

            setShowRecommendationModal(false);
            setRecommendations(null);
            fetchData(); // Refresh to show new scheduled routes
            alert(t('routes.alert_activation_success', { count: recommendations.routes.length }));
        } catch (error) {
            console.error('Error confirming routes:', error);
            alert(t('routes.alert_activation_failed'));
        } finally {
            setIsLoadingRecommendations(false);
        }
    };

    const [cancelRouteId, setCancelRouteId] = useState<string | null>(null);

    const handleDeleteRoute = (routeId: string) => {
        setCancelRouteId(routeId);
    };

    const confirmCancellation = async () => {
        if (!cancelRouteId) return;

        try {
            // Optimistic update: Remove immediately from UI
            setActiveRoutes(prev => prev.filter(r => r.id !== cancelRouteId));

            await api.routes.delete(cancelRouteId);

            // Background refresh to ensure consistency
            const municipality = localStorage.getItem('currentMunicipality') || undefined;
            const routesRes = await api.routes.getAll(municipality);
            setActiveRoutes(routesRes.data.filter(r => ['ACTIVE', 'SCHEDULED'].includes(r.status)));

            // Close modal
            setCancelRouteId(null);
        } catch (error) {
            console.error("Failed to delete route", error);
            alert("Failed to cancel route");
            // Revert/Reload if failed
            const municipality = localStorage.getItem('currentMunicipality') || undefined;
            if (municipality) {
                api.routes.getAll(municipality).then(res => {
                    setActiveRoutes(res.data.filter(r => ['ACTIVE', 'SCHEDULED'].includes(r.status)));
                });
            }
            setCancelRouteId(null);
        }
    };



    return (
        <div className="p-8 h-full overflow-y-auto">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-between items-center mb-8"
            >
                <div>
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">{t('routes.title')}</h2>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">{t('routes.subtitle')}</p>
                </div>

                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleOptimisedStrategy}
                    disabled={isLoadingRecommendations}
                    className="bg-gradient-to-r from-eco-500 to-teal-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:shadow-eco-500/30 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Zap size={20} className={isLoadingRecommendations ? 'animate-spin' : ''} />
                    {isLoadingRecommendations ? t('common.processing') : t('routes.optimised_strategy')}
                </motion.button>
            </motion.div>

            {/* Toast Notification */}
            <AnimatePresence>
                {toastMessage && (
                    <motion.div
                        initial={{ opacity: 0, y: -50, x: '-50%' }}
                        animate={{ opacity: 1, y: 0, x: '-50%' }}
                        exit={{ opacity: 0, y: -50, x: '-50%' }}
                        className={`fixed top-6 left-1/2 z-50 px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 font-bold border ${toastMessage.type === 'success'
                            ? 'bg-green-500 text-white border-green-600'
                            : 'bg-red-500 text-white border-red-600'
                            }`}
                    >
                        {toastMessage.type === 'success' ? <CheckCircle size={24} /> : <Zap size={24} className="rotate-180" />}
                        {toastMessage.text}
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Planning */}
                <div className="lg:col-span-2 space-y-8">

                    {/* Step 1: Select Containers */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                        className="glass-card p-6"
                    >
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold flex items-center gap-3 text-gray-900 dark:text-white">
                                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center text-sm font-bold shadow-sm">1</div>
                                {t('routes.select_containers')}
                            </h3>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={handleAutoGenerate}
                                className="text-xs bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-4 py-2 rounded-full hover:bg-red-100 dark:hover:bg-red-900/40 font-bold flex items-center gap-2 border border-red-100 dark:border-red-900/30 shadow-sm transition-colors"
                            >
                                <Zap size={14} />
                                {t('routes.auto_fill')} ({urgentContainers.length})
                            </motion.button>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-h-80 overflow-y-auto p-1">
                            <AnimatePresence>
                                {highFillContainers.map(c => (
                                    <motion.div
                                        key={c.id}
                                        layout
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        onClick={() => handleContainerToggle(c.id)}
                                        className={`relative overflow-hidden p-4 rounded-xl border cursor-pointer transition-all group ${selectedContainerIds.includes(c.id)
                                            ? 'border-blue-500 shadow-md ring-2 ring-blue-500/20'
                                            : 'border-gray-200 dark:border-zinc-700 hover:border-blue-300 dark:hover:border-blue-500'
                                            } bg-white dark:bg-zinc-800`}
                                    >
                                        {/* Liquid Fill Background */}
                                        <div
                                            className={`absolute bottom-0 left-0 w-full transition-all duration-1000 ease-in-out opacity-10 ${c.fillLevel > 80 ? 'bg-red-500' : 'bg-blue-500'
                                                }`}
                                            style={{ height: `${c.fillLevel}%` }}
                                        />

                                        <div className="relative z-10 flex justify-between items-start">
                                            <div>
                                                <span className="font-bold text-gray-700 dark:text-gray-200">C-{c.id.substring(0, 4)}</span>
                                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{c.type}</div>
                                            </div>
                                            <div className={`text-xs font-bold px-2 py-1 rounded-lg ${c.fillLevel > 80 ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400'
                                                }`}>
                                                {Math.round(c.fillLevel)}%
                                            </div>
                                        </div>

                                        {selectedContainerIds.includes(c.id) && (
                                            <motion.div
                                                initial={{ scale: 0 }}
                                                animate={{ scale: 1 }}
                                                className="absolute top-2 right-2 text-blue-500"
                                            >
                                                <CheckCircle size={16} className="fill-blue-500 text-white" />
                                            </motion.div>
                                        )}
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                            {highFillContainers.length === 0 && (
                                <p className="text-gray-400 dark:text-gray-500 text-sm col-span-full text-center py-8 italic">{t('routes.no_containers')}</p>
                            )}
                        </div>
                    </motion.div>

                    {/* Step 2: Select Resources */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                        className="glass-card p-6"
                    >
                        <h3 className="text-xl font-bold mb-6 flex items-center gap-3 text-gray-900 dark:text-white">
                            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center text-sm font-bold shadow-sm">2</div>
                            {t('routes.assign_resources')}
                        </h3>

                        <div className="mb-8">
                            <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 ml-1">{t('routes.select_vehicle')}</h4>
                            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                                {availableVehicles.map(v => (
                                    <motion.div
                                        key={v.id}
                                        whileHover={{ y: -2 }}
                                        onClick={() => {
                                            const selectedContainers = containers.filter(c => selectedContainerIds.includes(c.id));
                                            const totalVolume = selectedContainers.reduce((sum, c) => sum + (300 * (c.fillLevel / 100)), 0);
                                            if (totalVolume <= v.capacity) {
                                                setSelectedVehicleId(v.id);
                                            }
                                        }}
                                        className={`flex-shrink-0 p-4 rounded-xl border cursor-pointer min-w-[160px] transition-all bg-white dark:bg-zinc-800 ${selectedVehicleId === v.id
                                            ? 'border-green-500 shadow-lg ring-2 ring-green-500/20'
                                            : 'border-gray-200 dark:border-zinc-700'
                                            } ${(() => {
                                                const selectedContainers = containers.filter(c => selectedContainerIds.includes(c.id));
                                                const totalVolume = selectedContainers.reduce((sum, c) => sum + (300 * (c.fillLevel / 100)), 0);
                                                return totalVolume > v.capacity ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:border-green-300 dark:hover:border-green-500';
                                            })()}`}
                                    >
                                        <div className="flex justify-between items-start mb-3">
                                            <div className={`p-2 rounded-lg ${selectedVehicleId === v.id ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' : 'bg-gray-100 dark:bg-zinc-700 text-gray-500 dark:text-gray-400'}`}>
                                                <Truck size={20} />
                                            </div>
                                            {selectedVehicleId === v.id && (
                                                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                                                    <CheckCircle size={18} className="text-green-500 fill-green-100" />
                                                </motion.div>
                                            )}
                                        </div>
                                        <div className="font-bold text-gray-800 dark:text-white">{v.plateNumber}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-1">{t('fleet.capacity')}: {v.capacity}kg</div>

                                        {/* Always show capacity bar */}
                                        <div className="mt-2 w-full bg-gray-200 dark:bg-zinc-700 rounded-full h-1.5 overflow-hidden">
                                            {(() => {
                                                const selectedContainers = containers.filter(c => selectedContainerIds.includes(c.id));
                                                const totalVolume = selectedContainers.reduce((sum, c) => sum + (c.capacity * (c.fillLevel / 100)), 0);
                                                const usagePercent = Math.min(100, (totalVolume / v.capacity) * 100);
                                                return (
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-500 ${usagePercent > 100 ? 'bg-red-500' : 'bg-green-500'}`}
                                                        style={{ width: `${usagePercent}%` }}
                                                    />
                                                );
                                            })()}
                                        </div>

                                        {/* Show load numbers if selected or if bar is showing load */}
                                        <div className="text-[10px] text-right mt-1 font-mono text-gray-400">
                                            {(() => {
                                                const selectedContainers = containers.filter(c => selectedContainerIds.includes(c.id));
                                                const totalVolume = selectedContainers.reduce((sum, c) => sum + (c.capacity * (c.fillLevel / 100)), 0);
                                                return `${totalVolume.toFixed(1)} / ${v.capacity} kg`;
                                            })()}
                                        </div>
                                    </motion.div>
                                ))}
                                {availableVehicles.length === 0 && (
                                    <p className="text-gray-400 dark:text-gray-500 text-sm italic">{t('routes.no_vehicles')}</p>
                                )}
                            </div>
                        </div>

                        <div>
                            <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 ml-1 flex justify-between items-center">
                                {t('routes.select_employees')}
                                <span className={`text-xs px-2 py-0.5 rounded-full ${selectedEmployeeIds.length === 2
                                    ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                                    : 'bg-gray-100 dark:bg-zinc-700 text-gray-500 dark:text-gray-400'
                                    }`}>
                                    {selectedEmployeeIds.length}/2
                                </span>
                            </h4>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {availableEmployees.map(e => (
                                    <motion.div
                                        key={e.id}
                                        whileHover={selectedEmployeeIds.length < 2 || selectedEmployeeIds.includes(e.id) ? { scale: 1.02 } : {}}
                                        whileTap={selectedEmployeeIds.length < 2 || selectedEmployeeIds.includes(e.id) ? { scale: 0.98 } : {}}
                                        onClick={() => {
                                            if (selectedEmployeeIds.includes(e.id)) {
                                                handleEmployeeToggle(e.id);
                                            } else if (selectedEmployeeIds.length < 2) {
                                                handleEmployeeToggle(e.id);
                                            }
                                        }}
                                        className={`p-3 rounded-xl border cursor-pointer flex items-center gap-3 transition-all bg-white dark:bg-zinc-800 ${selectedEmployeeIds.includes(e.id)
                                            ? 'border-purple-500 shadow-md bg-purple-50/30 dark:bg-purple-900/20'
                                            : 'border-gray-200 dark:border-zinc-700'
                                            } ${selectedEmployeeIds.length >= 2 && !selectedEmployeeIds.includes(e.id) ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:border-purple-300 dark:hover:border-purple-500'}`}
                                    >
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${selectedEmployeeIds.includes(e.id) ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400' : 'bg-gray-100 dark:bg-zinc-700 text-gray-500 dark:text-gray-400'
                                            }`}>
                                            {e.name.charAt(0)}
                                        </div>
                                        <div>
                                            <div className="text-sm font-bold text-gray-800 dark:text-white">{e.name}</div>
                                            <div className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">{e.role}</div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </motion.div>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleCreateRoute}
                        disabled={!selectedVehicleId || selectedContainerIds.length === 0 || selectedEmployeeIds.length === 0 || isGenerating}
                        className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all text-lg ${!selectedVehicleId || selectedContainerIds.length === 0 || selectedEmployeeIds.length === 0 || isGenerating
                            ? 'bg-gray-300 dark:bg-zinc-700 cursor-not-allowed'
                            : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-blue-500/30'
                            }`}
                    >
                        {isGenerating ? t('common.processing') : t('routes.confirm_start')}
                    </motion.button>
                </div>

                {/* Right Column: Active & History */}
                <div className="space-y-8">
                    {/* Active Routes */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 }}
                        className="glass-card p-6 min-h-[500px]"
                    >
                        <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-green-700 dark:text-green-400">
                            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                                <Play size={20} className="text-green-600 dark:text-green-400" />
                            </div>
                            {t('routes.active_routes')}
                        </h3>
                        <div className="space-y-4">
                            <AnimatePresence mode='popLayout'>
                                {activeRoutes.map(route => {
                                    return (
                                        <motion.div
                                            key={route.id}
                                            layout
                                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.9, x: 50 }}
                                            onClick={() => {
                                                setSelectedRouteForDetails(route);
                                                setShowRouteDetailsModal(true);
                                            }}
                                            className="p-5 bg-white dark:bg-zinc-800 rounded-2xl border border-green-100 dark:border-green-900/30 shadow-sm hover:shadow-md transition-all cursor-pointer hover:border-green-300 dark:hover:border-green-700"
                                        >
                                            <div className="flex justify-between items-start mb-4">
                                                <span className="font-bold text-gray-800 dark:text-white text-lg flex items-center gap-2">
                                                    R-{route.id.substring(0, 6)}
                                                </span>
                                                <span className={`text-[10px] px-3 py-1 rounded-full font-bold flex items-center gap-1.5 uppercase tracking-wide ${route.status === 'ACTIVE' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 animate-pulse' : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'}`}>
                                                    <span className={`w-2 h-2 rounded-full ${route.status === 'ACTIVE' ? 'bg-green-500' : 'bg-blue-500'}`}></span>
                                                    {route.status}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
                                                <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-zinc-700 px-2 py-1 rounded-md">
                                                    <Truck size={14} className="text-gray-400 dark:text-gray-500" />
                                                    <span className="font-semibold">{vehicles.find(v => v.id === route.assignedVehicleId)?.plateNumber}</span>
                                                </div>
                                                <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-zinc-700 px-2 py-1 rounded-md">
                                                    <Clock size={14} className="text-gray-400 dark:text-gray-500" />
                                                    <span className="font-semibold">{route.estimatedDuration}m</span>
                                                </div>
                                            </div>

                                            {/* Load Info */}
                                            <div className="mb-3">
                                                <div className="flex justify-between text-xs mb-1">
                                                    <span className="text-gray-500 dark:text-gray-400">Charge:</span>
                                                    <span className="font-mono font-medium text-gray-700 dark:text-gray-300">
                                                        {(() => {
                                                            const routeContainers = containers.filter(c => route.containerIds.includes(c.id));
                                                            // Assuming full when collected or current fill? 
                                                            // For planning, we care about the load picked up. 
                                                            // If route is active, containers might be emptied. 
                                                            // But we want to show the "planned load".
                                                            // Since we don't store historical fill levels, we can approximate 
                                                            // or just show capacity sum if we assume full pickup?
                                                            // Better: Use the 300kg standard and assume they were full-ish or use current fill if > 0?
                                                            // The user wants to "track the algorithm", so let's show the load *at creation* ideally.
                                                            // But we don't have that. 
                                                            // Let's calculate based on container count * 300 * 0.8 (assuming >80% threshold) as a proxy?
                                                            // No, that's guessing.
                                                            // Let's just show "Capacity: X / Y kg" where X is current load.
                                                            // Use fixed 300kg capacity as per user rule
                                                            const currentLoad = routeContainers.reduce((sum, c) => sum + (300 * (c.fillLevel / 100)), 0);
                                                            const vehicle = vehicles.find(v => v.id === route.assignedVehicleId);
                                                            return `${currentLoad.toFixed(0)} / ${vehicle?.capacity || 2000} kg`;
                                                        })()}
                                                    </span>
                                                </div>
                                                <div className="w-full bg-gray-200 dark:bg-zinc-700 rounded-full h-1.5 overflow-hidden">
                                                    {(() => {
                                                        const routeContainers = containers.filter(c => route.containerIds.includes(c.id));
                                                        const currentLoad = routeContainers.reduce((sum, c) => sum + (300 * (c.fillLevel / 100)), 0);
                                                        const vehicle = vehicles.find(v => v.id === route.assignedVehicleId) || { capacity: 2000 };
                                                        const percent = Math.min(100, (currentLoad / vehicle.capacity) * 100);
                                                        return (
                                                            <div className="bg-blue-500 h-full rounded-full" style={{ width: `${percent}%` }} />
                                                        );
                                                    })()}
                                                </div>
                                            </div>

                                            {/* Live Countdown Timer */}
                                            {(() => {
                                                if (!currentSimTime) return null;
                                                const currentTime = new Date(currentSimTime);

                                                // Scheduled Route Countdown
                                                if (route.status === 'SCHEDULED' && route.scheduledStartTime) {
                                                    const targetTime = new Date(route.scheduledStartTime);
                                                    const remaining = targetTime.getTime() - currentTime.getTime();

                                                    // Don't show if way past due (should be active)
                                                    if (remaining < -60000) return null;

                                                    const remainingHours = Math.floor(remaining / (3600 * 1000));
                                                    const remainingMinutes = Math.floor((remaining % (3600 * 1000)) / 60000);
                                                    const remainingSeconds = Math.floor((remaining % 60000) / 1000);

                                                    return (
                                                        <div className="mb-4 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-900/30 rounded-lg px-3 py-2">
                                                            <div className="flex items-center justify-between text-sm">
                                                                <span className="text-indigo-600 dark:text-indigo-400 font-semibold">{t('routes.starts_in') || 'Starts in'}:</span>
                                                                <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                                                                    {remaining > 0
                                                                        ? `${remainingHours > 0 ? remainingHours + 'h ' : ''}${remainingMinutes}m ${remainingSeconds}s`
                                                                        : '0m 0s'}
                                                                </span>
                                                            </div>
                                                            <div className="mt-2 flex justify-end">
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDeleteRoute(route.id);
                                                                    }}
                                                                    disabled={remaining < 5 * 60 * 1000}
                                                                    className={`text-xs px-3 py-1.5 rounded-md font-bold transition-colors flex items-center gap-1.5 ${remaining < 5 * 60 * 1000
                                                                        ? 'bg-gray-100 dark:bg-zinc-700 text-gray-400 cursor-not-allowed'
                                                                        : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50'
                                                                        }`}
                                                                >
                                                                    <Trash2 size={12} />
                                                                    {t('common.cancel') || "Cancel"}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                }

                                                // Active Route Time Remaining
                                                if (route.startTime) {
                                                    const startTime = new Date(route.startTime);
                                                    const totalDuration = route.estimatedDuration * 60 * 1000; // ms
                                                    const elapsed = currentTime.getTime() - startTime.getTime();
                                                    const remaining = totalDuration - elapsed;
                                                    const remainingMinutes = Math.max(0, Math.floor(remaining / 60000));
                                                    const remainingSeconds = Math.max(0, Math.floor((remaining % 60000) / 1000));

                                                    return (
                                                        <div className="mb-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30 rounded-lg px-3 py-2">
                                                            <div className="flex items-center justify-between text-sm">
                                                                <span className="text-blue-600 dark:text-blue-400 font-semibold">{t('routes.time_remaining')}:</span>
                                                                <span className={`font-mono font-bold ${remaining > 0 ? 'text-blue-700 dark:text-blue-300' : 'text-green-600 dark:text-green-400'}`}>
                                                                    {remaining > 0
                                                                        ? `${remainingMinutes}:${remainingSeconds.toString().padStart(2, '0')}`
                                                                        : t('routes.completing')}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    );
                                                }
                                                return null;
                                            })()}

                                            {/* Time-Based Timeline Visualization */}
                                            {route.routeStops && route.routeStops.length > 0 ? (
                                                <div className="relative pt-2 pb-4 px-1">
                                                    {/* Calculate time-based progress */}
                                                    {(() => {
                                                        const startTime = new Date(route.startTime);
                                                        const currentTime = new Date(currentSimTime || new Date());
                                                        const totalDuration = route.estimatedDuration * 60 * 1000; // ms
                                                        const elapsed = currentTime.getTime() - startTime.getTime();
                                                        const timeProgress = route.status === 'SCHEDULED' ? 0 : Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));

                                                        const completedStops = route.routeStops.filter(s => s.completed).length;
                                                        const totalStops = route.routeStops.length;

                                                        return (
                                                            <>
                                                                {/* Background Line */}
                                                                <div className="absolute top-1/2 left-0 w-full h-2 bg-gray-200 dark:bg-zinc-700 -translate-y-1/2 rounded-full overflow-hidden">
                                                                    {/* Completed progress (green) */}
                                                                    <motion.div
                                                                        className="h-full bg-gradient-to-r from-green-400 to-emerald-500"
                                                                        animate={{ width: `${timeProgress}%` }}
                                                                        transition={{ duration: 0.5, ease: "easeOut" }}
                                                                    />
                                                                </div>

                                                                <div className="relative flex justify-between w-full items-center">
                                                                    {/* Start Point */}
                                                                    <div className="w-4 h-4 rounded-full bg-emerald-500 border-[3px] border-white shadow-md z-20"></div>

                                                                    {/* Stop Points - Removed to reduce visual clutter */}

                                                                    {/* End Point */}
                                                                    <div className={`w-4 h-4 rounded-full border-[3px] border-white dark:border-zinc-800 shadow-md z-20 transition-colors duration-500 ${timeProgress >= 100 ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-zinc-600'
                                                                        }`}></div>

                                                                    {/* Moving Progress Indicator */}
                                                                    <motion.div
                                                                        className="absolute z-30 -translate-x-1/2"
                                                                        animate={{ left: `${timeProgress}%` }}
                                                                        transition={{ duration: 0.5, ease: "easeOut" }}
                                                                    >
                                                                        <div className="w-5 h-5 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 border-[3px] border-white dark:border-zinc-800 shadow-xl animate-pulse"></div>
                                                                    </motion.div>
                                                                </div>

                                                                {/* Progress Stats */}
                                                                <div className="flex justify-between items-center mt-4">
                                                                    <span className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{t('routes.progress')}</span>
                                                                    <div className="flex items-center gap-3">
                                                                        <span className="text-xs text-gray-500 dark:text-gray-400">{completedStops}/{totalStops} {t('routes.stops')}</span>
                                                                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{Math.round(timeProgress)}%</span>
                                                                    </div>
                                                                </div>
                                                            </>
                                                        );
                                                    })()}
                                                </div>
                                            ) : (
                                                // Fallback for routes without route stops
                                                <div className="relative pt-2 pb-4 px-1">
                                                    {(() => {
                                                        const routeContainers = route.containerIds.map(id => containers.find(c => c.id === id)).filter(Boolean) as WasteContainer[];
                                                        const completedStops = routeContainers.filter(c => c.fillLevel === 0).length;
                                                        const totalStops = routeContainers.length;
                                                        const progressPercent = totalStops > 0 ? (completedStops / totalStops) * 100 : 0;

                                                        return (
                                                            <>
                                                                <div className="absolute top-1/2 left-0 w-full h-2 bg-gray-100 -translate-y-1/2 rounded-full overflow-hidden">
                                                                    <motion.div
                                                                        className="h-full bg-gradient-to-r from-green-400 to-emerald-500"
                                                                        initial={{ width: 0 }}
                                                                        animate={{ width: `${progressPercent}%` }}
                                                                        transition={{ duration: 1, ease: "easeInOut" }}
                                                                    />
                                                                </div>

                                                                <div className="relative flex justify-between w-full">
                                                                    <div className="w-4 h-4 rounded-full bg-emerald-500 border-[3px] border-white shadow-sm z-10"></div>
                                                                    {routeContainers.map((c) => (
                                                                        <motion.div
                                                                            key={c.id}
                                                                            initial={false}
                                                                            animate={{
                                                                                scale: c.fillLevel === 0 ? 1.2 : 1,
                                                                                backgroundColor: c.fillLevel === 0 ? '#10b981' : '#e2e8f0',
                                                                                borderColor: c.fillLevel === 0 ? '#ffffff' : '#ffffff'
                                                                            }}
                                                                            className="w-3 h-3 rounded-full border-[2px] shadow-sm z-10"
                                                                        />
                                                                    ))}
                                                                    <div className={`w-4 h-4 rounded-full border-[3px] border-white shadow-sm z-10 transition-colors duration-500 ${progressPercent === 100 ? 'bg-emerald-500' : 'bg-gray-300'
                                                                        }`}></div>
                                                                </div>

                                                                <div className="flex justify-between items-center mt-2">
                                                                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Progress</span>
                                                                    <span className="text-xs font-bold text-emerald-600">{Math.round(progressPercent)}%</span>
                                                                </div>
                                                            </>
                                                        );
                                                    })()}
                                                </div>
                                            )}
                                        </motion.div>
                                    )
                                })}
                            </AnimatePresence>
                            {activeRoutes.length === 0 && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="flex flex-col items-center justify-center py-12 text-gray-400"
                                >
                                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                                        <Play size={24} className="text-gray-300 ml-1" />
                                    </div>
                                    <p className="text-sm font-medium">{t('routes.no_active_routes')}</p>
                                    <p className="text-xs mt-1 opacity-70">{t('routes.start_route_hint')}</p>
                                </motion.div>
                            )}
                        </div>
                    </motion.div>
                    <AnimatePresence>
                        {cancelRouteId && (
                            <div className="fixed inset-0 bg-black/20 dark:bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center">
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-xl max-w-sm w-full mx-4"
                                >
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('routes.confirmCancelTitle') || "Confirmer l'Annulation"}</h3>
                                    <p className="text-gray-600 dark:text-gray-400 mb-6">{t('routes.confirmCancelBody') || "Êtes-vous sûr de vouloir annuler cet itinéraire ? Les ressources seront libérées."}</p>
                                    <div className="flex justify-end gap-3">
                                        <button
                                            onClick={() => setCancelRouteId(null)}
                                            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                        >
                                            {t('common.close') || "Retour"}
                                        </button>
                                        <button
                                            onClick={confirmCancellation}
                                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                                        >
                                            {t('common.confirm') || "Confirmer"}
                                        </button>
                                    </div>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Recommendation Modal */}
                <AnimatePresence>
                    {
                        showRecommendationModal && recommendations && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                    className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
                                >
                                    <div className="p-6 border-b border-gray-100 dark:border-zinc-800 flex justify-between items-center bg-gradient-to-r from-gray-50 to-white dark:from-zinc-800 dark:to-zinc-900">
                                        <div>
                                            <h3 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                                <Zap className="text-yellow-500 fill-yellow-500" />
                                                {t('routes.optimized_strategy')}
                                            </h3>
                                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('routes.ai_recommendation')}</p>
                                        </div>
                                        <div className="flex gap-4 text-sm">
                                            <div className="bg-green-50 dark:bg-green-900/20 px-4 py-2 rounded-lg border border-green-100 dark:border-green-900/30">
                                                <span className="block text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('routes.total_co2')}</span>
                                                <span className="font-bold text-green-600 dark:text-green-400 text-lg">{recommendations.totalCo2Saved?.toFixed(1) || '0.0'} kg</span>
                                            </div>
                                            <div className="bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-lg border border-blue-100 dark:border-blue-900/30">
                                                <span className="block text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('routes.est_duration')}</span>
                                                <span className="font-bold text-blue-600 dark:text-blue-400 text-lg">{recommendations.totalDuration || '0'} min</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-6 overflow-y-auto bg-gray-50/50 dark:bg-zinc-950/50">
                                        <div className="grid gap-4">
                                            {(recommendations?.routes && Array.isArray(recommendations.routes)) ? (
                                                recommendations.routes.map((route: any, idx: number) => (
                                                    <motion.div
                                                        key={idx}
                                                        initial={{ opacity: 0, x: -20 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        transition={{ delay: idx * 0.1 }}
                                                        className="bg-white dark:bg-zinc-800 p-5 rounded-xl border border-gray-200 dark:border-zinc-700 shadow-sm hover:shadow-md transition-all"
                                                    >
                                                        <div className="flex justify-between items-start mb-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold">
                                                                    {idx + 1}
                                                                </div>
                                                                <div>
                                                                    <h4 className="font-bold text-gray-800 dark:text-white">{t('routes.route')} #{idx + 1}</h4>
                                                                    <div className="text-xs text-gray-500 dark:text-gray-400">{route.containerIds?.length || 0} {t('routes.stops')} • {route.estimatedDuration} mins</div>
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <div className="text-xs font-bold text-gray-400 uppercase">{t('routes.vehicle')}</div>
                                                                <div className="font-bold text-gray-800 dark:text-white">{vehicles.find(v => v.id === route.assignedVehicleId)?.plateNumber || 'Auto-Assign'}</div>
                                                            </div>
                                                        </div>

                                                        <div className="flex flex-wrap gap-2 mt-3">
                                                            {route.containerIds?.map((cid: string) => (
                                                                <span key={cid} className="text-xs bg-gray-100 dark:bg-zinc-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded border border-gray-200 dark:border-zinc-600">
                                                                    C-{cid.substring(0, 4)}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </motion.div>
                                                ))
                                            ) : (
                                                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                                                    {t('routes.no_routes_available')}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    {/* Footer Actions */}
                                    <div className="p-6 bg-white dark:bg-zinc-900 border-t border-gray-100 dark:border-zinc-800 flex justify-end gap-3">
                                        <button
                                            onClick={() => setShowRecommendationModal(false)}
                                            className="px-6 py-2.5 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                                        >
                                            {t('common.cancel')}
                                        </button>
                                        <button
                                            onClick={handleConfirmRecommendations}
                                            className="px-6 py-2.5 bg-eco-600 text-white font-bold rounded-lg hover:bg-eco-700 shadow-lg shadow-eco-200 dark:shadow-none transition-all"
                                        >
                                            {t('routes.confirm_activate')}
                                        </button>
                                    </div>
                                </motion.div>
                            </div>
                        )
                    }
                </AnimatePresence >

                {/* Route Details Modal */}
                <AnimatePresence>
                    {
                        showRouteDetailsModal && selectedRouteForDetails && (
                            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowRouteDetailsModal(false)}>
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                    onClick={(e) => e.stopPropagation()}
                                    className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl max-w-4xl max-h-[90vh] overflow-y-auto p-8 m-4"
                                >
                                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">{t('routes.route_details')}: R-{selectedRouteForDetails.id.substring(0, 6)}</h2>

                                    {/* Vehicle Info */}
                                    <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4">
                                        <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
                                            <Truck size={20} className="text-blue-600 dark:text-blue-400" />
                                            {t('routes.vehicle')}
                                        </h3>
                                        {(() => {
                                            const veh = vehicles.find(v => v.id === selectedRouteForDetails.assignedVehicleId);
                                            return veh ? (
                                                <div className="grid grid-cols-2 gap-3 text-sm">
                                                    <div>
                                                        <span className="text-gray-500 dark:text-gray-400">{t('fleet.plate_number')}:</span>
                                                        <span className="ml-2 font-bold text-gray-800 dark:text-white">{veh.plateNumber}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-gray-500 dark:text-gray-400">{t('fleet.capacity')}:</span>
                                                        <span className="ml-2 font-bold text-gray-800 dark:text-white">{veh.capacity} kg</span>
                                                    </div>
                                                </div>
                                            ) : <p className="text-gray-500 dark:text-gray-400">{t('routes.no_vehicle')}</p>;
                                        })()}
                                    </div>

                                    {/* Employees Info */}
                                    <div className="mb-6 bg-green-50 dark:bg-green-900/20 rounded-xl p-4">
                                        <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-3">{t('routes.team_members')}</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {selectedRouteForDetails.assignedEmployeeIds?.map(empId => {
                                                const emp = employees.find(e => e.id === empId);
                                                return emp ? (
                                                    <div key={empId} className="bg-white dark:bg-zinc-800 px-3 py-1.5 rounded-lg border border-green-200 dark:border-green-900/30 text-sm font-medium text-gray-800 dark:text-white">
                                                        {emp.name}
                                                    </div>
                                                ) : null;
                                            })}
                                        </div>
                                    </div>

                                    {/* Containers Info */}
                                    <div className="mb-6">
                                        <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-3">{t('routes.containers')} ({selectedRouteForDetails.routeStops?.length || 0})</h3>
                                        <div className="space-y-2">
                                            {selectedRouteForDetails.routeStops?.map((stop, idx) => {
                                                const container = containers.find(c => c.id === stop.containerId);


                                                return container ? (
                                                    <div key={idx} className="bg-gray-50 dark:bg-zinc-800 rounded-lg p-3">
                                                        <div className="flex items-center justify-between mb-2">
                                                            <div>
                                                                <span className="font-bold text-gray-800 dark:text-white">{t('routes.stop')} {idx + 1}</span>
                                                                <span className="mx-2 text-gray-400">•</span>
                                                                <span className="text-sm text-gray-600 dark:text-gray-300">{container.type}</span>
                                                            </div>
                                                            {stop.completed ? (
                                                                <CheckCircle size={18} className="text-green-600 dark:text-green-400" />
                                                            ) : (
                                                                <Clock size={18} className="text-yellow-600 dark:text-yellow-400" />
                                                            )}
                                                        </div>

                                                        <div className="grid grid-cols-3 gap-2 text-xs">
                                                            <div className="bg-white dark:bg-zinc-700 p-2 rounded border border-gray-100 dark:border-zinc-600">
                                                                <div className="text-gray-400 dark:text-gray-500 uppercase text-[10px] font-bold mb-0.5">Time</div>
                                                                <div className="font-mono font-medium text-gray-700 dark:text-gray-200">
                                                                    {(() => {
                                                                        if (!stop.estimatedArrival) return '--:--';
                                                                        const arrival = new Date(stop.estimatedArrival);
                                                                        const now = currentSimTime ? new Date(currentSimTime) : new Date();
                                                                        const diffMs = arrival.getTime() - now.getTime();
                                                                        const diffMins = Math.round(diffMs / 60000);

                                                                        if (stop.completed) return <span className="text-green-600 dark:text-green-400">Completed</span>;
                                                                        if (diffMins <= 0) return <span className="text-orange-500">Arriving...</span>;
                                                                        return <span className="text-blue-600 dark:text-blue-400">in {diffMins} min</span>;
                                                                    })()}
                                                                </div>
                                                            </div>
                                                            <div className="bg-white dark:bg-zinc-700 p-2 rounded border border-gray-100 dark:border-zinc-600">
                                                                <div className="text-gray-400 dark:text-gray-500 uppercase text-[10px] font-bold mb-0.5">Capacity</div>
                                                                <div className="font-mono font-medium text-gray-700 dark:text-gray-200">
                                                                    {container.capacity} kg
                                                                </div>
                                                            </div>
                                                            <div className="bg-white dark:bg-zinc-700 p-2 rounded border border-gray-100 dark:border-zinc-600">
                                                                <div className="text-gray-400 dark:text-gray-500 uppercase text-[10px] font-bold mb-0.5">Load</div>
                                                                <div className="font-mono font-medium text-gray-700 dark:text-gray-200">
                                                                    {(() => {
                                                                        const load = container.capacity * (container.fillLevel / 100);
                                                                        return (
                                                                            <span>
                                                                                {load.toFixed(0)}kg <span className="text-gray-400">({container.fillLevel}%)</span>
                                                                            </span>
                                                                        );
                                                                    })()}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                                            <MapPin size={12} />
                                                            Lat: {container.latitude.toFixed(4)}, Lng: {container.longitude.toFixed(4)}
                                                        </div>
                                                    </div>
                                                ) : null;
                                            })}
                                        </div>
                                    </div>

                                    {/* Route Stats */}
                                    <div className="grid grid-cols-3 gap-4 mb-6">
                                        <div className="bg-gray-50 dark:bg-zinc-800 rounded-lg p-3 text-center">
                                            <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase mb-1">{t('routes.duration')}</p>
                                            <p className="text-lg font-bold text-gray-800 dark:text-white">{selectedRouteForDetails.estimatedDuration} min</p>
                                        </div>
                                        <div className="bg-gray-50 rounded-lg p-3 text-center">
                                            <p className="text-xs text-gray-500 font-bold uppercase mb-1">CO₂ Saved</p>
                                            <p className="text-lg font-bold text-green-600">{selectedRouteForDetails.co2Saved.toFixed(2)} kg</p>
                                        </div>
                                        <div className="bg-gray-50 rounded-lg p-3 text-center">
                                            <p className="text-xs text-gray-500 font-bold uppercase mb-1">Status</p>
                                            <p className="text-lg font-bold text-green-600">{selectedRouteForDetails.status}</p>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => setShowRouteDetailsModal(false)}
                                        className="w-full bg-gray-800 text-white py-3 rounded-lg font-bold hover:bg-gray-900 transition-colors"
                                    >
                                    </button>
                                </motion.div>
                            </div>
                        )
                    }

                    {/* Scheduling Modal */}
                    {
                        showScheduleModal && (
                            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
                                >
                                    <div className="p-6">
                                        <h3 className="text-2xl font-bold mb-2 flex items-center gap-3 text-gray-900 dark:text-white">
                                            <Clock className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                                            {t('routes.schedule_route') || 'Schedule Route'}
                                        </h3>
                                        <p className="text-gray-500 dark:text-gray-400 mb-6">
                                            When do you want this route to start?
                                        </p>

                                        <div className="space-y-4">
                                            <div className="flex flex-wrap gap-3">
                                                {(['1h', '2h', 'custom'] as const).map(option => (
                                                    <button
                                                        key={option}
                                                        onClick={() => setScheduleOption(option)}
                                                        className={`flex-1 min-w-[100px] px-4 py-3 rounded-xl font-bold transition-all border-2 ${scheduleOption === option
                                                            ? 'bg-blue-600 border-blue-600 text-white shadow-lg'
                                                            : 'bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-gray-300 hover:border-blue-400 dark:hover:border-blue-500'
                                                            }`}
                                                    >

                                                        {option === '1h' && (t('routes.plus_one_hour') || '+1 Hour')}
                                                        {option === '2h' && (t('routes.plus_two_hours') || '+2 Hours')}
                                                        {option === 'custom' && (t('routes.custom_time') || 'Custom')}
                                                    </button>
                                                ))}
                                            </div>

                                            <AnimatePresence>
                                                {scheduleOption === 'custom' && (
                                                    <motion.div
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: 'auto' }}
                                                        exit={{ opacity: 0, height: 0 }}
                                                        className="overflow-hidden"
                                                    >
                                                        <div className="bg-gray-50 dark:bg-zinc-800 p-4 rounded-xl border border-gray-200 dark:border-zinc-700">
                                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                                Select Simulation Time
                                                            </label>
                                                            <input
                                                                type="time"
                                                                value={customScheduleTime}
                                                                onChange={(e) => setCustomScheduleTime(e.target.value)}
                                                                className="w-full bg-white dark:bg-zinc-700 border border-gray-300 dark:border-zinc-600 rounded-lg px-4 py-2.5 text-gray-900 dark:text-white font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                                                            />
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>

                                            {/* Preview Calculation */}
                                            {scheduleOption !== 'now' && currentSimTime && (
                                                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl flex items-center gap-3 text-blue-800 dark:text-blue-200">
                                                    <div className="bg-blue-100 dark:bg-blue-800 p-2 rounded-lg">
                                                        <Clock size={20} />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs uppercase font-bold opacity-70 mb-0.5">Estimated Start Time</p>
                                                        <p className="font-mono font-bold text-lg">
                                                            {(() => {
                                                                const simTime = new Date(currentSimTime);
                                                                if (scheduleOption === '1h') {
                                                                    simTime.setHours(simTime.getHours() + 1);
                                                                } else if (scheduleOption === '2h') {
                                                                    simTime.setHours(simTime.getHours() + 2);
                                                                } else if (scheduleOption === 'custom' && customScheduleTime) {
                                                                    const [hours, minutes] = customScheduleTime.split(':').map(Number);
                                                                    if (!isNaN(hours)) {
                                                                        simTime.setHours(hours, minutes, 0, 0);
                                                                        if (simTime <= new Date(currentSimTime)) {
                                                                            simTime.setDate(simTime.getDate() + 1);
                                                                        }
                                                                    }
                                                                }
                                                                return simTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                                            })()}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="bg-gray-50 dark:bg-zinc-800/50 p-6 flex gap-3 justify-end border-t border-gray-100 dark:border-zinc-800">
                                        <button
                                            onClick={() => setShowScheduleModal(false)}
                                            className="px-6 py-2.5 rounded-xl font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors"
                                        >
                                            {t('common.cancel')}
                                        </button>
                                        <button
                                            onClick={confirmSchedule}
                                            disabled={isGenerating || (scheduleOption === 'custom' && !customScheduleTime)}
                                            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                        >
                                            {isGenerating ? (
                                                <>
                                                    <Zap size={18} className="animate-spin" />
                                                    Processing...
                                                </>
                                            ) : (
                                                <>
                                                    {t('routes.confirm_schedule')}
                                                    <CheckCircle size={18} />
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </motion.div>
                            </div>
                        )
                    }
                </AnimatePresence>

                {/* Cancel Confirmation Modal */}
                <AnimatePresence>
                    {cancelRouteId && (
                        <div className="fixed inset-0 bg-black/20 dark:bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-xl max-w-sm w-full mx-4"
                            >
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('routes.confirmCancelTitle') || "Confirmer l'Annulation"}</h3>
                                <p className="text-gray-600 dark:text-gray-400 mb-6">{t('routes.confirmCancelBody') || "Êtes-vous sûr de vouloir annuler cet itinéraire ? Les ressources seront libérées."}</p>
                                <div className="flex justify-end gap-3">
                                    <button
                                        onClick={() => setCancelRouteId(null)}
                                        className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                    >
                                        {t('common.close') || "Retour"}
                                    </button>
                                    <button
                                        onClick={confirmCancellation}
                                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                                    >
                                        {t('common.confirm') || "Confirmer"}
                                    </button>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default RouteOptimization;
