import React, { useState, useEffect, useCallback } from 'react';
import { Bell, X, CheckCircle, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, type Route, type WasteContainer } from '../services/api';

interface Notification {
    id: string;
    message: string;
    type: 'success' | 'info' | 'warning';
    timestamp: number;
}

const NotificationIcon: React.FC = () => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const prevRoutesRef = React.useRef<Route[]>([]);
    const notificationIdsRef = React.useRef<Set<string>>(new Set());

    const addNotification = useCallback((message: string, type: 'success' | 'info' | 'warning') => {
        const newNotification: Notification = {
            id: `notif-${Date.now()}`,
            message,
            type,
            timestamp: Date.now()
        };
        setNotifications(prev => [newNotification, ...prev].slice(0, 20));
        notificationIdsRef.current.add(newNotification.id);

        // Auto-remove after 30 seconds
        setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== newNotification.id));
            notificationIdsRef.current.delete(newNotification.id);
        }, 30000);
    }, []);

    const clearNotification = (id: string) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
        // Don't remove from notificationIdsRef - we don't want it to come back
    };

    const clearAll = () => {
        setNotifications([]);
        // Don't clear notificationIdsRef - we don't want them to come back
    };

    const fetchData = useCallback(async () => {
        try {
            const [routesRes, containersRes] = await Promise.all([
                api.routes.getAll(),
                api.containers.getAll()
            ]);

            const newRoutes = routesRes.data;
            const newContainers = containersRes.data;

            // Check for route status changes
            const prevRoutes = prevRoutesRef.current;
            newRoutes.forEach((route: Route) => {
                const prev = prevRoutes.find(p => p.id === route.id);

                if (route.status === 'ACTIVE') {
                    if (!prev || prev.status !== 'ACTIVE') {
                        addNotification(`Route R-${route.id.substring(0, 6)} Started! 🚀`, 'info');
                    } else if (route.currentStopIndex > prev.currentStopIndex) {
                        addNotification(`Stop Completed on R-${route.id.substring(0, 6)} ✅`, 'success');
                    }
                } else if (route.status === 'COMPLETED') {
                    if (prev && prev.status === 'ACTIVE') {
                        addNotification(`Route R-${route.id.substring(0, 6)} Completed! 🎉`, 'success');
                    }
                }
            });
            prevRoutesRef.current = newRoutes;

            // Check for container overflow alerts - only add if not already notified
            const highFillContainers = newContainers.filter((c: WasteContainer) => {
                const key = `container-${c.id.substring(0, 8)}`;
                return c.fillLevel > 80 && !notificationIdsRef.current.has(key);
            });

            highFillContainers.forEach((container: WasteContainer) => {
                const key = `container-${container.id.substring(0, 8)}`;
                const newNotif: Notification = {
                    id: key,
                    message: `Container ${container.id.substring(0, 8)} is ${Math.round(container.fillLevel)}% full - ${container.type}`,
                    type: 'warning',
                    timestamp: Date.now()
                };
                setNotifications(prev => [newNotif, ...prev].slice(0, 20));
                notificationIdsRef.current.add(key);
            });
        } catch (error) {
            console.error("Error fetching notification data:", error);
        }
    }, [addNotification, notificationIdsRef, setNotifications]);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000); // Poll every 5s
        return () => clearInterval(interval);
    }, [fetchData]);

    return (
        <div className="relative">
            <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowDropdown(!showDropdown)}
                className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
                <Bell size={22} className={notifications.length > 0 ? 'text-blue-600' : 'text-gray-400'} />
                {notifications.length > 0 && (
                    <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center"
                    >
                        {notifications.length}
                    </motion.span>
                )}
            </motion.button>

            {/* Notification Dropdown */}
            <AnimatePresence>
                {showDropdown && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute left-0 top-14 w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50"
                    >
                        <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <Bell size={20} />
                                <span className="font-bold">Notifications</span>
                            </div>
                            <button
                                onClick={() => clearAll()}
                                className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full transition-colors"
                            >
                                Clear All
                            </button>
                        </div>
                        {notifications.length === 0 ? (
                            <div className="p-8 text-center text-gray-400">
                                <Bell size={32} className="mx-auto mb-2 opacity-50" />
                                <p className="text-sm">No notifications</p>
                            </div>
                        ) : (
                            <div className="max-h-96 overflow-y-auto">
                                <AnimatePresence>
                                    {notifications.map(notif => (
                                        <motion.div
                                            key={notif.id}
                                            initial={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -100 }}
                                            transition={{ duration: 0.3 }}
                                            className="p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors"
                                        >
                                            <div className="flex items-start gap-3">
                                                <div className={`p-2 rounded-lg ${notif.type === 'success' ? 'bg-green-100' :
                                                    notif.type === 'warning' ? 'bg-yellow-100' : 'bg-blue-100'
                                                    }`}>
                                                    {notif.type === 'success' ? (
                                                        <CheckCircle size={16} className="text-green-600" />
                                                    ) : notif.type === 'warning' ? (
                                                        <AlertTriangle size={16} className="text-yellow-600" />
                                                    ) : (
                                                        <Bell size={16} className="text-blue-600" />
                                                    )}
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-sm font-medium text-gray-800">{notif.message}</p>
                                                    <p className="text-xs text-gray-400 mt-1">
                                                        {new Date(notif.timestamp).toLocaleTimeString()}
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => clearNotification(notif.id)}
                                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                                >
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default NotificationIcon;
