import React from 'react';

interface StatsCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: string;
    color: 'eco' | 'blue' | 'orange' | 'red';
}

const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon, trend, color }) => {
    const colorStyles = {
        eco: 'bg-eco-50 text-eco-600',
        blue: 'bg-blue-50 text-blue-600',
        orange: 'bg-orange-50 text-orange-600',
        red: 'bg-red-50 text-red-600',
    };

    return (
        <div className="glass-card p-6 rounded-2xl relative overflow-hidden group bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-md transition-colors">
            <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-xl ${colorStyles[color]} transition-transform group-hover:scale-110 duration-300`}>
                    {icon}
                </div>
                {trend && (
                    <span className="text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded-full">
                        {trend}
                    </span>
                )}
            </div>
            <div>
                <p className="text-sm font-medium text-gray-500 dark:text-zinc-500 mb-1">{title}</p>
                <h3 className="text-3xl font-bold text-gray-900 dark:text-zinc-200 tracking-tight">{value}</h3>
            </div>
            <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full opacity-5 ${colorStyles[color].replace('text-', 'bg-')}`}></div>
        </div>
    );
};

export default StatsCard;
