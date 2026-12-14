import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Truck, MapPin, Clock, CheckCircle, AlertTriangle, Navigation, LogOut, User, Calendar } from 'lucide-react';
import { api, type Route, type Vehicle } from '../services/api';
import { useLanguage } from '../contexts/LanguageContext';
import PageTransition from '../components/PageTransition';

const DriverDashboardMain: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [activeRoute, setActiveRoute] = useState<Route | null>(null);
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [todayStats, setTodayStats] = useState({ collected: 0, distance: 0, time: '0h 0m' });
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [teamMembers, setTeamMembers] = useState<any[]>([]);
    const [currentSimTime, setCurrentSimTime] = useState<string | null>(null);
    const [scheduledRoutes, setScheduledRoutes] = useState<Route[]>([]);

    useEffect(() => {
        const userStr = localStorage.getItem('currentUser');
        if (userStr) {
            setCurrentUser(JSON.parse(userStr));
        } else {
            navigate('/login');
        }
    }, [navigate]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Get Simulation Time
                const simStatusRes = await api.simulation.getStatus();
                setCurrentSimTime(simStatusRes.data.currentTime);

                // Get Active Route
                const routesRes = await api.routes.getAll();
                let active = null;

                if (currentUser) {
                    active = routesRes.data.find(r =>
                        r.status === 'ACTIVE' &&
                        r.assignedEmployeeIds.includes(currentUser.id)
                    );
                    const scheduled = routesRes.data.filter(r =>
                        r.status === 'SCHEDULED' &&
                        r.assignedEmployeeIds.includes(currentUser.id)
                    ).sort((a, b) => new Date(a.scheduledStartTime || 0).getTime() - new Date(b.scheduledStartTime || 0).getTime());
                    setScheduledRoutes(scheduled);
                }

                if (active) {
                    setActiveRoute(active);

                    // Get Vehicle
                    const vehiclesRes = await api.vehicles.getAll();
                    const veh = vehiclesRes.data.find(v => v.id === active.assignedVehicleId);
                    if (veh) setVehicle(veh);

                    // Get Team
                    const employeesRes = await api.employees.getAll();
                    const team = employeesRes.data.filter(e => active.assignedEmployeeIds.includes(e.id));
                    setTeamMembers(team);

                    // Calculate Stats (Mock data for now, would come from backend in real app)
                    setTodayStats({
                        collected: active.currentStopIndex,
                        distance: 12.5,
                        time: '2h 15m'
                    });
                }
            } catch (error) {
                console.error("Error fetching driver data:", error);
            }
        };

        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, [currentUser]);

    const handleLogout = () => {
        localStorage.removeItem('currentUser');
        navigate('/login');
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
    };

    return (
        <PageTransition>
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white p-6">
                <motion.div
                    initial="hidden"
                    animate="visible"
                    variants={containerVariants}
                    className="max-w-6xl mx-auto"
                >
                    {/* Header */}
                    <motion.header variants={itemVariants} className="flex justify-between items-center mb-8 bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-600 dark:text-green-400 font-bold text-xl">
                                {currentUser?.name?.charAt(0) || 'D'}
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                                    {t('driver.hello')}, {currentUser?.name?.split(' ')[0] || 'Driver'}
                                </h1>
                                <p className="text-gray-500 dark:text-gray-400 flex items-center gap-2 text-sm">
                                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                    {t('driver.on_duty')} • {new Date().toLocaleDateString()}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors font-medium"
                        >
                            <LogOut size={18} />
                            {t('common.logout')}
                        </button>
                    </motion.header>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Main Status Card */}
                        <motion.div variants={itemVariants} className="lg:col-span-2 space-y-8">
                            {/* Active Route Card */}
                            <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-lg border border-gray-100 dark:border-gray-700 overflow-hidden relative">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-green-50 dark:bg-green-900/10 rounded-full -mr-16 -mt-16 opacity-50"></div>

                                <div className="relative z-10">
                                    <div className="flex justify-between items-start mb-8">
                                        <div>
                                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t('driver.current_assignment')}</h2>
                                            <div className="flex items-center gap-3">
                                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${activeRoute ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'}`}>
                                                    {activeRoute ? t('driver.active_route') : t('driver.waiting_assignment')}
                                                </span>
                                                {activeRoute && (
                                                    <span className="text-gray-500 dark:text-gray-400 text-sm font-medium">
                                                        {t('routes.route')} #{activeRoute.id.substring(0, 8)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        {activeRoute && (
                                            <button
                                                onClick={() => navigate('/driver/route')}
                                                className="bg-gray-900 dark:bg-gray-700 hover:bg-gray-800 dark:hover:bg-gray-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg transform hover:-translate-y-0.5 transition-all"
                                            >
                                                <Navigation size={18} />
                                                {t('driver.open_navigation')}
                                            </button>
                                        )}
                                    </div>

                                    {activeRoute ? (
                                        <div className="grid md:grid-cols-2 gap-8">
                                            <div className="space-y-6">
                                                <div className="flex items-start gap-4">
                                                    <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-xl text-blue-600 dark:text-blue-400">
                                                        <Truck size={24} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400 font-bold uppercase mb-1">{t('routes.vehicle')}</p>
                                                        <p className="text-lg font-bold text-gray-900 dark:text-white">{vehicle?.plateNumber || t('common.loading')}</p>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400">{vehicle?.capacity}kg {t('containers.capacity')}</p>
                                                    </div>
                                                </div>

                                                <div className="flex items-start gap-4">
                                                    <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-xl text-purple-600 dark:text-purple-400">
                                                        <User size={24} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400 font-bold uppercase mb-1">{t('routes.team_members')}</p>
                                                        <div className="flex -space-x-2">
                                                            {teamMembers.map((m, i) => (
                                                                <div key={i} className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 border-2 border-white dark:border-gray-700 flex items-center justify-center text-xs font-bold text-gray-600 dark:text-gray-300" title={m.name}>
                                                                    {m.name.charAt(0)}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-2xl p-6 border border-gray-100 dark:border-zinc-700">
                                                <p className="text-sm text-gray-500 dark:text-gray-400 font-bold uppercase mb-4">{t('driver.route_progress')}</p>
                                                {(() => {
                                                    const startTime = new Date(activeRoute.startTime);
                                                    const currentTime = new Date(currentSimTime || new Date());
                                                    const totalDuration = activeRoute.estimatedDuration * 60 * 1000; // ms
                                                    const elapsed = currentTime.getTime() - startTime.getTime();
                                                    const timeProgress = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
                                                    const completedStops = activeRoute.routeStops?.filter(s => s.completed).length || 0;
                                                    const totalStops = activeRoute.routeStops?.length || 0;

                                                    return (
                                                        <>
                                                            <div className="flex items-end gap-2 mb-2">
                                                                <span className="text-4xl font-bold text-gray-900 dark:text-white">
                                                                    {Math.round(timeProgress)}%
                                                                </span>
                                                                <span className="text-gray-500 dark:text-gray-400 mb-1 font-medium">{t('driver.complete')}</span>
                                                            </div>
                                                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-4">
                                                                <div
                                                                    className="bg-green-500 h-2 rounded-full transition-all duration-1000"
                                                                    style={{ width: `${timeProgress}%` }}
                                                                ></div>
                                                            </div>
                                                            <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 font-medium">
                                                                <span>{completedStops}/{totalStops} {t('routes.stops')}</span>
                                                                <span>{Math.round(elapsed / 60000)} / {activeRoute.estimatedDuration} min</span>
                                                            </div>
                                                        </>
                                                    );
                                                })()}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-200 dark:border-zinc-700">
                                            <div className="w-16 h-16 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                                                <Clock size={32} className="text-gray-400 dark:text-gray-500" />
                                            </div>
                                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{t('driver.no_assignment')}</h3>
                                            <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                                                {t('driver.no_assignment_desc')}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Recent Activity / Stats */}
                            <div className="grid md:grid-cols-3 gap-6">
                                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                                    <div className="flex items-center gap-3 mb-2 text-green-600 dark:text-green-400">
                                        <CheckCircle size={20} />
                                        <span className="font-bold text-sm uppercase">{t('driver.collected')}</span>
                                    </div>
                                    <p className="text-3xl font-bold text-gray-900 dark:text-white">{todayStats.collected}</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">{t('driver.bins_today')}</p>
                                </div>
                                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                                    <div className="flex items-center gap-3 mb-2 text-blue-600 dark:text-blue-400">
                                        <MapPin size={20} />
                                        <span className="font-bold text-sm uppercase">{t('driver.distance')}</span>
                                    </div>
                                    <p className="text-3xl font-bold text-gray-900 dark:text-white">{todayStats.distance} <span className="text-lg text-gray-500 dark:text-gray-400">km</span></p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">{t('driver.traveled_today')}</p>
                                </div>
                                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                                    <div className="flex items-center gap-3 mb-2 text-purple-600 dark:text-purple-400">
                                        <Clock size={20} />
                                        <span className="font-bold text-sm uppercase">{t('driver.time')}</span>
                                    </div>
                                    <p className="text-3xl font-bold text-gray-900 dark:text-white">{todayStats.time}</p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">{t('driver.active_duty')}</p>
                                </div>
                            </div>
                        </motion.div>

                        {/* Sidebar */}
                        <motion.div variants={itemVariants} className="space-y-8">
                            {/* Schedule */}
                            <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                                    <Calendar size={20} className="text-gray-400" />
                                    {t('driver.upcoming_schedule')}
                                </h3>
                                <div className="space-y-6">
                                    {scheduledRoutes.length > 0 ? (
                                        scheduledRoutes.map((route, i) => (
                                            <div key={i} className="flex items-start gap-4">
                                                <div className="w-2 h-2 mt-2 rounded-full bg-blue-500"></div>
                                                <div>
                                                    <p className="font-bold text-gray-900 dark:text-white">Route #{route.id.substring(0, 6)}</p>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                                        {route.scheduledStartTime
                                                            ? new Date(route.scheduledStartTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                                            : 'Pending'}
                                                    </p>
                                                    <p className="text-xs font-medium text-gray-400 dark:text-gray-500 mt-1">
                                                        {route.routeStops?.length || 0} stops • {route.estimatedDuration} mins
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-gray-500 dark:text-gray-400 text-sm italic">
                                            {t('driver.no_upcoming_shifts') || "No upcoming routes scheduled."}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Notifications */}
                            <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                                    <AlertTriangle size={20} className="text-gray-400" />
                                    {t('driver.alerts')}
                                </h3>
                                <div className="space-y-4">
                                    <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-xl border border-yellow-100 dark:border-yellow-900/30">
                                        <div className="flex items-start gap-3">
                                            <AlertTriangle size={16} className="text-yellow-600 dark:text-yellow-400 mt-0.5" />
                                            <div>
                                                <p className="text-sm font-bold text-gray-900 dark:text-white">{t('driver.vehicle_maintenance')}</p>
                                                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{t('driver.scheduled_maintenance')}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-900/30">
                                        <div className="flex items-start gap-3">
                                            <Navigation size={16} className="text-blue-600 dark:text-blue-400 mt-0.5" />
                                            <div>
                                                <p className="text-sm font-bold text-gray-900 dark:text-white">{t('driver.new_optimization')}</p>
                                                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{t('driver.traffic_updates')}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </motion.div>
            </div>
        </PageTransition>
    );
};

export default DriverDashboardMain;
