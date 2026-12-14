import React, { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { api } from '../services/api';

interface Notification {
    id: string;
    title: string;
    message: string;
    type: 'warning' | 'success' | 'info';
    timestamp: Date;
}

const Notifications: React.FC = () => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // Polling for updates
    useEffect(() => {
        const checkStatus = async () => {
            try {
                const [containersRes] = await Promise.all([
                    api.containers.getAll(),
                    api.routes.getAll()
                ]);

                const newNotifications: Notification[] = [];

                // Check high fill levels
                containersRes.data.forEach(c => {
                    if (c.fillLevel >= 80) {
                        newNotifications.push({
                            id: `fill-${c.id}-${Date.now()}`, // Simple unique ID generation
                            title: 'High Fill Level Alert',
                            message: `Container ${c.id.substring(0, 8)} is at ${Math.round(c.fillLevel)}% capacity!`,
                            type: 'warning',
                            timestamp: new Date()
                        });
                    }
                });

                // Check completed routes (this logic is simplified; ideally backend pushes events)
                // For now, we just show recent completions if we tracked state, but stateless polling is tricky for "new" completions without a timestamp check.
                // Let's filter routes completed in the last minute?
                // But we don't have completion time stored easily accessible as a timestamp in the Route object (it has startTime and duration).
                // Let's stick to Fill Level alerts for now as they are state-based.

                // To avoid spamming, we should probably only add if not already present or limit frequency.
                // For this demo, let's just show current high fill containers as "Active Alerts".

                setNotifications(newNotifications);
                setUnreadCount(newNotifications.length);

            } catch (error) {
                console.error("Error checking status for notifications", error);
            }
        };

        checkStatus();
        const interval = setInterval(checkStatus, 10000); // Check every 10 seconds

        return () => clearInterval(interval);
    }, []);

    const toggleOpen = () => setIsOpen(!isOpen);

    return (
        <div className="relative">
            <button
                onClick={toggleOpen}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg relative"
            >
                <Bell size={20} />
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                        {unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="fixed top-16 left-64 ml-4 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-[100] origin-top-left">
                    <div className="p-3 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                        <h3 className="font-semibold text-gray-900">Notifications</h3>
                        <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">
                            <X size={16} />
                        </button>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="p-4 text-center text-gray-500 text-sm">
                                No active alerts
                            </div>
                        ) : (
                            notifications.map((notif, index) => (
                                <div key={index} className={`p-4 border-b border-gray-50 ${notif.type === 'warning' ? 'bg-red-50' : 'bg-white'}`}>
                                    <h4 className={`text-sm font-semibold ${notif.type === 'warning' ? 'text-red-700' : 'text-gray-900'}`}>
                                        {notif.title}
                                    </h4>
                                    <p className="text-xs text-gray-600 mt-1">{notif.message}</p>
                                    <span className="text-[10px] text-gray-400 mt-2 block">
                                        {notif.timestamp.toLocaleTimeString()}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Notifications;
