import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Navigation, CheckCircle, Clock, MapPin, Recycle, AlertTriangle } from 'lucide-react';
import L from 'leaflet';
import { api, type Vehicle, type Route, type WasteContainer } from '../services/api';
import 'leaflet/dist/leaflet.css';
import { useLanguage } from '../contexts/LanguageContext';
import PageTransition from '../components/PageTransition';

// Custom icons
const truckIcon = L.icon({
    iconUrl: 'data:image/svg+xml;base64,' + btoa(`
        <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="11" fill="#3b82f6" stroke="#2563eb" stroke-width="2"/>
            <path d="M17 8h-2V6H9v2H7c-1.1 0-2 .9-2 2v5h1c0 1.1.9 2 2 2s2-.9 2-2h4c0 1.1.9 2 2 2s2-.9 2-2h1v-5c0-1.1-.9-2-2-2zm-9 7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm8 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm1-3h-3v-3h3v3z" 
                  fill="white" stroke="white" stroke-width="0.5"/>
        </svg>
    `),
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
});

const binIcon = L.icon({
    iconUrl: 'data:image/svg+xml;base64,' + btoa(`
        <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="11" fill="#10b981" stroke="#059669" stroke-width="2"/>
            <path d="M8 10h8M9 6h6l1 4H8l1-4zM10 10v8M14 10v8M9 18h6c.5 0 1-.4 1-1v-7H8v7c0 .6.4 1 1 1z" 
                  fill="white" stroke="white" stroke-width="0.5"/>
        </svg>
    `),
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
});

// Component to update map center to follow truck
const MapUpdater: React.FC<{ center: [number, number] }> = ({ center }) => {
    const map = useMap();
    useEffect(() => {
        map.flyTo(center, 16, { duration: 1.5 });
    }, [center, map]);
    return null;
};

const DriverDashboard: React.FC = () => {
    const { t } = useLanguage();
    const [activeRoute, setActiveRoute] = useState<Route | null>(null);
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [nextStop, setNextStop] = useState<WasteContainer | null>(null);
    const [showCollected, setShowCollected] = useState(false);
    const [currentTime, setCurrentTime] = useState<string>('');
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [teamMembers, setTeamMembers] = useState<any[]>([]);
    const [currentSimTime, setCurrentSimTime] = useState<string | null>(null);

    useEffect(() => {
        const userStr = localStorage.getItem('currentUser');
        if (userStr) {
            setCurrentUser(JSON.parse(userStr));
        }
    }, []);

    // Simulation polling
    useEffect(() => {
        const interval = setInterval(async () => {
            try {
                // 0. Get Simulation Time
                const statusRes = await api.simulation.getStatus();
                setCurrentTime(statusRes.data.currentTime);
                setCurrentSimTime(statusRes.data.currentTime);

                // 1. Get Active Routes
                const routesRes = await api.routes.getAll();

                // Filter for route assigned to THIS driver
                let active = null;
                if (currentUser) {
                    active = routesRes.data.find(r =>
                        r.status === 'ACTIVE' &&
                        r.assignedEmployeeIds.includes(currentUser.id)
                    );
                } else {
                    // Fallback for demo/testing if no user logged in
                    active = routesRes.data.find(r => r.status === 'ACTIVE');
                }

                if (active) {
                    setActiveRoute(active);

                    // 2. Get Vehicle Info
                    const vehiclesRes = await api.vehicles.getAll();
                    const veh = vehiclesRes.data.find(v => v.id === active.assignedVehicleId);
                    if (veh) setVehicle(veh);

                    // 3. Get Team Info
                    if (active.assignedEmployeeIds.length > 0) {
                        const employeesRes = await api.employees.getAll();
                        const team = employeesRes.data.filter(e => active.assignedEmployeeIds.includes(e.id));
                        setTeamMembers(team);
                    }

                    // 4. Get Next Stop Info
                    if (active.routeStops && active.currentStopIndex < active.routeStops.length) {
                        const stop = active.routeStops[active.currentStopIndex];
                        // We need container details for the stop
                        const containersRes = await api.containers.getAll();
                        const container = containersRes.data.find(c => c.id === stop.containerId);
                        if (container) setNextStop(container);

                        // Check for collection event (if stop just completed)
                        if (stop.completed && !showCollected) {
                            setShowCollected(true);
                            setTimeout(() => setShowCollected(false), 3000);
                        }
                    } else {
                        setNextStop(null);
                    }
                } else {
                    setActiveRoute(null);
                    setVehicle(null);
                    setNextStop(null);
                    setTeamMembers([]);
                }

            } catch (error) {
                console.error("Error polling simulation:", error);
            }
        }, 1000); // Poll every second

        return () => clearInterval(interval);
    }, [showCollected, currentUser]);

    // Default center (Tunis)
    const center: [number, number] = vehicle
        ? [36.8065, 10.1815] // In a real app, this would be vehicle.latitude/longitude
        : [36.8065, 10.1815];

    const [showReportModal, setShowReportModal] = useState(false);
    const [reportDescription, setReportDescription] = useState('');
    const [reportLoading, setReportLoading] = useState(false);
    const [reportSuccess, setReportSuccess] = useState(false);
    const [reportableVehicle, setReportableVehicle] = useState<Vehicle | null>(null);
    const [canReport, setCanReport] = useState(false);
    const [reportMessage, setReportMessage] = useState('');
    const [reportTeamMembers, setReportTeamMembers] = useState<any[]>([]);

    // Check if driver can report (last used vehicle available)
    useEffect(() => {
        const checkReportability = async () => {
            if (!currentUser) return;

            try {
                // Get all routes, vehicles, reports, AND employees
                const [routesRes, vehiclesRes, reportsRes, employeesRes] = await Promise.all([
                    api.routes.getAll(),
                    api.vehicles.getAll(),
                    api.reports.getAll(),
                    api.employees.getAll()
                ]);

                // Check if driver is currently on an active route
                const currentActiveRoute = routesRes.data.find(r =>
                    r.status === 'ACTIVE' && r.assignedEmployeeIds.includes(currentUser.id)
                );

                if (currentActiveRoute) {
                    setCanReport(false);
                    setReportMessage('Cannot report while driving');
                    return;
                }

                // Find driver's last COMPLETED route
                const driverRoutes = routesRes.data
                    .filter(r => r.assignedEmployeeIds.includes(currentUser.id) && r.status === 'COMPLETED')
                    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

                if (driverRoutes.length === 0) {
                    setCanReport(false);
                    setReportMessage('No vehicle history found');
                    return;
                }

                const lastRoute = driverRoutes[0];
                const lastVehicle = vehiclesRes.data.find(v => v.id === lastRoute.assignedVehicleId);

                if (!lastVehicle) {
                    setCanReport(false);
                    setReportMessage('Last vehicle not found');
                    return;
                }

                // Check if anyone else has used this vehicle AFTER the driver
                const laterRoutes = routesRes.data.filter(r =>
                    r.assignedVehicleId === lastVehicle.id &&
                    r.id !== lastRoute.id &&
                    new Date(r.startTime).getTime() > new Date(lastRoute.startTime).getTime()
                );

                if (laterRoutes.length > 0) {
                    setCanReport(false);
                    setReportMessage(`Vehicle ${lastVehicle.plateNumber} was used by another driver recently`);
                    setReportableVehicle(null);
                    return;
                }

                // Check if ANY report exists for this vehicle after the route start time (by anyone)
                const recentReport = reportsRes.data.find(r =>
                    r.type === 'VEHICLE_ISSUE' &&
                    r.targetId === lastVehicle.id &&
                    new Date(r.timestamp).getTime() > new Date(lastRoute.startTime).getTime()
                );

                if (recentReport) {
                    setCanReport(false);
                    setReportMessage(`Issue already reported for this session (Status: ${recentReport.status})`);
                    setReportableVehicle(null);
                    setReportTeamMembers([]);
                } else {
                    setCanReport(true);
                    setReportMessage(`Report issues for ${lastVehicle.plateNumber}`);
                    setReportableVehicle(lastVehicle);

                    // Set team members for this specific route
                    const team = employeesRes.data.filter(e => lastRoute.assignedEmployeeIds.includes(e.id));
                    setReportTeamMembers(team);
                }
            } catch (error) {
                console.error("Error checking reportability:", error);
                setCanReport(false);
                setReportMessage('Error checking vehicle status');
            }
        };

        checkReportability();
        const interval = setInterval(checkReportability, 5000); // Check every 5s
        return () => clearInterval(interval);
    }, [currentUser]);

    const handleVehicleReport = async () => {
        if (!reportableVehicle || !currentUser) return;
        setReportLoading(true);
        try {
            // Fetch route and teammate info
            const routesRes = await api.routes.getAll();
            const employeesRes = await api.employees.getAll();

            const driverRoutes = routesRes.data
                .filter(r => r.assignedEmployeeIds.includes(currentUser.id) && r.status === 'COMPLETED')
                .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

            let detailedDescription = reportDescription || 'Vehicle maintenance required';

            if (driverRoutes.length > 0) {
                const lastRoute = driverRoutes[0];
                const teammateId = lastRoute.assignedEmployeeIds.find(id => id !== currentUser.id);
                const teammate = teammateId ? employeesRes.data.find(e => e.id === teammateId) : null;

                detailedDescription += `\n\n[Vehicle: ${reportableVehicle.plateNumber}]`;
                if (teammate) {
                    detailedDescription += `\n[Teammate: ${teammate.name}]`;
                }
            }

            const response = await api.reports.create({
                type: 'VEHICLE_ISSUE',
                status: 'PENDING',
                targetId: reportableVehicle.id,
                description: detailedDescription,
                timestamp: new Date().toISOString()
            });

            // Save report to localStorage for driver history
            const savedReports = localStorage.getItem('driverReports');
            const reports = savedReports ? JSON.parse(savedReports) : [];
            reports.push(response.data);
            localStorage.setItem('driverReports', JSON.stringify(reports));

            setReportSuccess(true);
            setTimeout(() => {
                setReportSuccess(false);
                setShowReportModal(false);
                setReportDescription('');
            }, 2000);
        } catch (error) {
            console.error("Error reporting vehicle:", error);
            alert("Failed to submit report. Check console for details.");
        } finally {
            setReportLoading(false);
        }
    };

    return (
        <PageTransition>
            <div className="h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white flex flex-col">
                {/* Header */}
                <motion.div
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="bg-white dark:bg-gray-800 p-4 shadow-md z-10 flex justify-between items-center border-b border-gray-200 dark:border-gray-700"
                >
                    <div className="flex items-center gap-3">
                        <div className="bg-green-600 p-2 rounded-lg shadow-sm">
                            <Recycle size={24} className="text-white" strokeWidth={2.5} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-800 dark:text-white">{t('driver.driver_nav')}</h1>
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                                {currentUser ? `${t('driver.hello')}, ${currentUser.name}` : t('driver.driver_portal')}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        {/* Report Vehicle Issue Button - Always Visible */}
                        <button
                            onClick={() => canReport ? setShowReportModal(true) : alert(reportMessage)}
                            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors shadow-sm flex items-center gap-2 ${canReport
                                ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed'
                                }`}
                            disabled={false}
                        >
                            <AlertTriangle size={16} />
                            Report Issue
                        </button>

                        {/* Vehicle & Team Info */}
                        {vehicle && (
                            <div className="hidden md:flex items-center gap-6 border-l border-gray-200 dark:border-gray-700 pl-4">
                                <div className="text-right">
                                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('routes.vehicle')}</p>
                                    <p className="font-bold text-gray-800 dark:text-white">{vehicle.plateNumber}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('routes.team_members')}</p>
                                    <p className="font-bold text-gray-800 dark:text-white text-xs">
                                        {teamMembers.map(m => m.name.split(' ')[0]).join(', ')}
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="text-right border-l border-gray-200 dark:border-gray-700 pl-4">
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('driver.simulated_time')}</p>
                            <p className="font-mono text-xl font-bold text-green-600 dark:text-green-400">
                                {currentTime ? new Date(currentTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                            </p>
                        </div>
                        <div className={`px-4 py-1.5 rounded-full text-xs font-bold shadow-sm ${activeRoute ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-900/50' : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-900/50'}`}>
                            {activeRoute ? t('driver.on_route') : t('driver.idle')}
                        </div>
                    </div>
                </motion.div>

                {/* Main Content */}
                <div className="flex-1 relative">
                    {/* Map Layer */}
                    <MapContainer
                        center={center}
                        zoom={15}
                        style={{ height: '100%', width: '100%', zIndex: 0 }}
                        zoomControl={false}
                    >
                        <TileLayer
                            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                        />

                        {/* Vehicle Marker */}
                        {vehicle && (
                            <>
                                <Marker position={center} icon={truckIcon}>
                                    <Popup>
                                        <div className="text-center">
                                            <strong>{vehicle.plateNumber}</strong><br />
                                            {currentUser?.name}
                                        </div>
                                    </Popup>
                                </Marker>
                                <MapUpdater center={center} />
                            </>
                        )}

                        {/* Next Stop Marker */}
                        {nextStop && (
                            <Marker position={[nextStop.latitude, nextStop.longitude]} icon={binIcon}>
                                <Popup>{t('driver.next_collection')}</Popup>
                            </Marker>
                        )}
                    </MapContainer>

                    {/* HUD Overlay */}
                    <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-white/90 dark:from-black/90 via-white/80 dark:via-black/80 to-transparent z-10 pointer-events-none">
                        <div className="max-w-4xl mx-auto pointer-events-auto">
                            {activeRoute ? (
                                <motion.div
                                    initial={{ y: 50, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    className="flex flex-col md:flex-row items-center md:items-end justify-between gap-4"
                                >
                                    {/* Next Stop Info */}
                                    <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl w-full max-w-md">
                                        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-2 uppercase text-xs font-bold tracking-wider">
                                            <Navigation size={14} />
                                            {t('driver.next_stop')}
                                        </div>
                                        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                                            {nextStop ? `${nextStop.type} ${t('containers.container')}` : t('driver.returning_depot')}
                                        </h2>
                                        <p className="text-gray-500 dark:text-gray-400 flex items-center gap-2 font-medium">
                                            <MapPin size={16} />
                                            {nextStop ? `Lat: ${nextStop.latitude.toFixed(4)}, Lng: ${nextStop.longitude.toFixed(4)}` : t('driver.route_complete')}
                                        </p>

                                        <div className="mt-6 flex gap-4">
                                            <div className="flex-1 bg-gray-50 dark:bg-zinc-800 rounded-xl p-3 border border-gray-100 dark:border-gray-700">
                                                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase mb-1">{t('driver.eta')}</p>
                                                <p className="text-xl font-bold text-gray-900 dark:text-white">5 min</p>
                                            </div>
                                            <div className="flex-1 bg-gray-50 dark:bg-zinc-800 rounded-xl p-3 border border-gray-100 dark:border-gray-700">
                                                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase mb-1">{t('driver.max_capacity')}</p>
                                                <p className="text-xl font-bold text-gray-900 dark:text-white">{vehicle ? vehicle.capacity : 0} kg</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Progress */}
                                    <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md p-4 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl w-full md:w-auto flex justify-center">
                                        {(() => {
                                            const startTime = new Date(activeRoute.startTime);
                                            const currentTime = new Date(currentSimTime || new Date());
                                            const totalDuration = activeRoute.estimatedDuration * 60 * 1000; // ms
                                            const elapsed = currentTime.getTime() - startTime.getTime();
                                            const timeProgress = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
                                            const progressRatio = timeProgress / 100;
                                            const isComplete = timeProgress >= 100;

                                            return (
                                                <div className="text-center">
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase mb-2">{t('driver.progress')}</p>
                                                    {isComplete ? (
                                                        <div className="w-16 h-16 flex items-center justify-center bg-green-100 dark:bg-green-900/30 rounded-full border-2 border-green-500">
                                                            <CheckCircle size={32} className="text-green-600 dark:text-green-400" />
                                                        </div>
                                                    ) : (
                                                        <div className="relative w-16 h-16 flex items-center justify-center">
                                                            <svg className="w-full h-full transform -rotate-90">
                                                                <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-gray-100 dark:text-zinc-700" />
                                                                <circle
                                                                    cx="32" cy="32" r="28"
                                                                    stroke="currentColor" strokeWidth="4" fill="transparent"
                                                                    className="text-green-500 transition-all duration-1000"
                                                                    strokeDasharray={175}
                                                                    strokeDashoffset={Math.max(0, 175 - (175 * Math.min(1, progressRatio)))}
                                                                />
                                                            </svg>
                                                            <span className="absolute text-sm font-bold text-gray-900 dark:text-white">
                                                                {Math.round(timeProgress)}%
                                                            </span>
                                                        </div>
                                                    )}
                                                    {isComplete && <p className="text-[10px] font-bold text-green-600 mt-1 uppercase">Terminé</p>}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    initial={{ scale: 0.9, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md p-8 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl text-center max-w-md mx-auto"
                                >
                                    <div className="w-16 h-16 bg-gray-50 dark:bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-100 dark:border-gray-700">
                                        <Clock size={32} className="text-gray-400 dark:text-gray-500" />
                                    </div>
                                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{t('driver.waiting_assignment_title')}</h2>
                                    <p className="text-gray-500 dark:text-gray-400">
                                        {currentUser
                                            ? t('driver.waiting_assignment_msg', { name: currentUser.name })
                                            : t('driver.waiting_assignment_demo')}
                                    </p>
                                </motion.div>
                            )}
                        </div>
                    </div>

                    {/* Collection Flash Animation */}
                    <AnimatePresence>
                        {showCollected && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.5 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 1.5 }}
                                className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none bg-green-500/20 backdrop-blur-sm"
                            >
                                <div className="bg-green-600 text-white p-8 rounded-3xl shadow-2xl flex flex-col items-center transform scale-150 border-4 border-white dark:border-zinc-900">
                                    <CheckCircle size={64} className="mb-4" />
                                    <h1 className="text-4xl font-bold">{t('driver.collected_success')}</h1>
                                    <p className="text-green-100 mt-2 font-medium">{t('driver.container_emptied')}</p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Report Modal */}
                    <AnimatePresence>
                        {showReportModal && (
                            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                                <motion.div
                                    initial={{ scale: 0.9, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.9, opacity: 0 }}
                                    className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl p-6 w-full max-w-md border border-gray-100 dark:border-zinc-800"
                                >
                                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Report Vehicle Issue</h2>

                                    {reportSuccess ? (
                                        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-900/30 rounded-xl p-4 flex items-center justify-center gap-3 text-green-700 dark:text-green-400">
                                            <CheckCircle size={24} />
                                            <span className="font-bold">Report Sent!</span>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {reportableVehicle && (
                                                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30 rounded-xl p-4">
                                                    <div className="flex items-center gap-2 mb-3 text-blue-800 dark:text-blue-300 font-semibold">
                                                        <AlertTriangle size={18} />
                                                        <span>Report Details</span>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                                        <div className="bg-white dark:bg-zinc-800 p-2 rounded-lg border border-blue-100 dark:border-blue-900/10">
                                                            <span className="text-gray-500 dark:text-gray-400 text-xs uppercase font-bold block mb-1">Vehicle</span>
                                                            <span className="font-mono font-bold text-gray-800 dark:text-white">{reportableVehicle.plateNumber}</span>
                                                        </div>
                                                        <div className="bg-white dark:bg-zinc-800 p-2 rounded-lg border border-blue-100 dark:border-blue-900/10">
                                                            <span className="text-gray-500 dark:text-gray-400 text-xs uppercase font-bold block mb-1">Teammate</span>
                                                            <span className="font-medium text-gray-800 dark:text-white">
                                                                {reportTeamMembers.find(m => m.id !== currentUser?.id)?.name || 'None'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                    Issue Description
                                                </label>
                                                <textarea
                                                    className="w-full p-3 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-blue-500 dark:text-white transition-all"
                                                    placeholder="Describe the issue in detail..."
                                                    value={reportDescription}
                                                    onChange={(e) => setReportDescription(e.target.value)}
                                                    rows={4}
                                                />
                                            </div>

                                            <div className="flex gap-3 pt-2">
                                                <button
                                                    onClick={() => setShowReportModal(false)}
                                                    className="flex-1 py-3 rounded-xl font-bold text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    onClick={handleVehicleReport}
                                                    disabled={reportLoading}
                                                    className="flex-1 py-3 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 transition-colors shadow-lg shadow-red-200 dark:shadow-none flex items-center justify-center gap-2"
                                                >
                                                    {reportLoading ? (
                                                        <>
                                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                            Sending...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <AlertTriangle size={18} />
                                                            Submit Report
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </PageTransition>
    );
};

export default DriverDashboard;
