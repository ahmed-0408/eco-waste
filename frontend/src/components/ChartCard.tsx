import React from 'react';

interface ChartCardProps {
    title: string;
    description?: string;
    children: React.ReactNode;
    className?: string;
}

const ChartCard: React.FC<ChartCardProps> = ({ title, description, children, className = '' }) => {
    return (
        <div className={`glass-card rounded-2xl p-6 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-md transition-colors ${className}`}>
            <div className="mb-4">
                <h3 className="font-bold text-gray-900 dark:text-zinc-200 text-lg">{title}</h3>
                {description && <p className="text-sm text-gray-500 dark:text-zinc-500 mt-1">{description}</p>}
            </div>
            <div className="flex items-center justify-center">
                {children}
            </div>
        </div>
    );
};

export default ChartCard;
