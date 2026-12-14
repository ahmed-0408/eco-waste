import React, { useEffect, useState, useCallback } from 'react';
import { api, type WasteContainer, type Vehicle, type Route } from '../services/api';
import StatsCard from './StatsCard';
import ChartCard from './ChartCard';
import { Trash2, Truck, Leaf, Search, Filter, AlertTriangle, Factory } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { useLanguage } from '../contexts/LanguageContext';

const Dashboard: React.FC = () => {
    const { t } = useLanguage();
    const [containers, setContainers] = useState<WasteContainer[]>([]);
    const [stats, setStats] = useState({ totalCo2Saved: 0, totalCo2Emitted: 0, totalRoutes: 0, efficiency: 0 });
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);


    const fetchData = useCallback(async () => {
        try {
            const municipality = localStorage.getItem('currentMunicipality') || undefined;
            const [containersRes, vehiclesRes, routesRes] = await Promise.all([
                api.containers.getAll(municipality),
                api.vehicles.getAll(municipality),
                api.routes.getAll(municipality)
            ]);
            setContainers(containersRes.data);
            setVehicles(vehiclesRes.data);

            // Calculate stats from routes
            const routes = routesRes.data as Route[];
            const totalCo2Saved = routes.reduce((sum, route) => sum + (route.co2Saved || 0), 0);
            const totalCo2Emitted = routes.reduce((sum, route) => sum + (route.co2Emitted || 0), 0);

            // Calculate efficiency: how much CO2 was saved compared to baseline
            // Baseline = emitted + saved (what it would have been without optimization)
            const baseline = totalCo2Emitted + totalCo2Saved;
            const efficiency = baseline > 0 ? (totalCo2Saved / baseline) * 100 : 0;

            setStats({ totalCo2Saved, totalCo2Emitted, totalRoutes: routes.length, efficiency });
        } catch (error) {
            console.error("Error fetching data", error);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, [fetchData]);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, [fetchData]);



    // Calculate chart data
    const typeCounts = [
        { name: 'Organic', value: containers.filter(c => c.type === 'ORGANIC').length, color: '#10b981' },
        { name: 'Plastic', value: containers.filter(c => c.type === 'PLASTIC').length, color: '#f59e0b' },
        { name: 'Glass', value: containers.filter(c => c.type === 'GLASS').length, color: '#3b82f6' },
        { name: 'General', value: containers.filter(c => c.type === 'GENERAL').length, color: '#6b7280' }
    ];

    const fillLevelBuckets = [
        { name: '0-25%', count: containers.filter(c => c.fillLevel <= 25).length, fill: '#10b981' },
        { name: '25-50%', count: containers.filter(c => c.fillLevel > 25 && c.fillLevel <= 50).length, fill: '#3b82f6' },
        { name: '50-80%', count: containers.filter(c => c.fillLevel > 50 && c.fillLevel <= 80).length, fill: '#f59e0b' },
        { name: '80-100%', count: containers.filter(c => c.fillLevel > 80).length, fill: '#ef4444' }
    ];

    const criticalCount = containers.filter(c => c.fillLevel > 80).length;
    const availableVehicles = vehicles.filter(v => v.status === 'AVAILABLE').length;

    return (
        <div className="p-8 bg-gray-50 dark:bg-gray-900 min-h-screen transition-colors duration-300">
            {/* Header */}
            <header className="flex justify-between items-center mb-10">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('dashboard.title')}</h2>
                    <p className="text-gray-500 dark:text-gray-400">{t('common.welcome')}, Administrator</p>
                </div>
                <div className="flex items-center space-x-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder={`${t('common.search')}`}
                            className="pl-10 pr-4 py-2 rounded-full border border-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-eco-500 w-64 bg-white transition-colors"
                        />
                    </div>

                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-eco-400 to-teal-500 border-2 border-white shadow-md"></div>
                </div>
            </header>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-10">
                <StatsCard
                    title={t('dashboard.co2_emitted') || 'CO₂ Emitted'}
                    value={`${stats.totalCo2Emitted.toFixed(1)} kg`}
                    icon={<Factory size={24} />}
                    color="orange"
                />
                <StatsCard
                    title={t('dashboard.co2_saved')}
                    value={`${stats.totalCo2Saved.toFixed(1)} kg`}
                    icon={<Leaf size={24} />}
                    color="eco"
                    trend={stats.efficiency > 0 ? `${stats.efficiency.toFixed(0)}% efficiency` : undefined}
                />
                <StatsCard
                    title={t('dashboard.active_vehicles')}
                    value={stats.totalRoutes}
                    icon={<Truck size={24} />}
                    color="blue"
                />
                <StatsCard
                    title={t('dashboard.total_containers')}
                    value={containers.length}
                    icon={<Trash2 size={24} />}
                    color="blue"
                />
                <StatsCard
                    title={t('containers.overflowing')}
                    value={criticalCount}
                    icon={<AlertTriangle size={24} />}
                    color="red"
                    trend={criticalCount > 0 ? "Needs attention" : "All good"}
                />
            </div>



            {/* Charts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                {/* Container Type Distribution */}
                <ChartCard title={t('containers.type')} description={t('features.title')}>
                    <PieChart width={200} height={200}>
                        <Pie
                            data={typeCounts}
                            cx={100}
                            cy={100}
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                        >
                            {typeCounts.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip />
                    </PieChart>
                </ChartCard>

                {/* Fill Level Distribution */}
                <ChartCard title={t('containers.fill_level')} description="Distribution by range">
                    <BarChart width={200} height={200} data={fillLevelBuckets}>
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                            {fillLevelBuckets.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                        </Bar>
                    </BarChart>
                </ChartCard>

                {/* Fleet Status */}
                <ChartCard title={t('fleet.status')} description={`${availableVehicles}/${vehicles.length} ${t('fleet.available')}`}>
                    <div className="relative w-40 h-40">
                        <svg className="w-full h-full transform -rotate-90">
                            <circle
                                cx="80"
                                cy="80"
                                r="60"
                                stroke="#e5e7eb"
                                strokeWidth="12"
                                fill="none"
                            />
                            <circle
                                cx="80"
                                cy="80"
                                r="60"
                                stroke="#10b981"
                                strokeWidth="12"
                                fill="none"
                                strokeDasharray={`${(availableVehicles / vehicles.length) * 377} 377`}
                                strokeLinecap="round"
                            />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="text-center">
                                <div className="text-3xl font-bold text-gray-900 dark:text-white">{availableVehicles}</div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">{t('fleet.available')}</div>
                            </div>
                        </div>
                    </div>
                </ChartCard>

                {/* Average Fill Level */}
                <ChartCard title={t('dashboard.avg_fill')} description={t('dashboard.all_containers')}>
                    <div className="text-center">
                        <div className="text-5xl font-bold text-eco-600 mb-2">
                            {containers.length > 0 ? Math.round(containers.reduce((sum, c) => sum + c.fillLevel, 0) / containers.length) : 0}%
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-3 mt-4">
                            <div
                                className="h-3 rounded-full bg-gradient-to-r from-eco-400 to-eco-600 transition-all duration-500"
                                style={{ width: `${containers.length > 0 ? Math.round(containers.reduce((sum, c) => sum + c.fillLevel, 0) / containers.length) : 0}%` }}
                            ></div>
                        </div>
                    </div>
                </ChartCard>
            </div>

            {/* Container List - Full Width Below */}
            <div className="glass-card rounded-2xl p-6 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-md transition-colors">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-gray-900 dark:text-zinc-200 text-lg">{t('containers.all')}</h3>
                    <button className="p-2 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-lg text-gray-500 dark:text-zinc-500">
                        <Filter size={18} />
                    </button>
                </div>


                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {containers.map(container => (
                        <div key={container.id} className="group p-4 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-eco-200 hover:shadow-md transition-all duration-200 bg-white dark:bg-gray-800">
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 ${container.type === 'ORGANIC' ? 'bg-green-100 text-green-600' :
                                        container.type === 'PLASTIC' ? 'bg-yellow-100 text-yellow-600' :
                                            container.type === 'GLASS' ? 'bg-teal-100 text-teal-600' :
                                                'bg-gray-100 text-gray-600'
                                        }`}>
                                        <Trash2 size={18} />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-gray-900 dark:text-white text-sm">{container.type}</p>
                                        <p className="text-xs text-gray-500">ID: {container.id.substring(0, 8)}</p>
                                    </div>
                                </div>
                                <span className={`text-xs font-bold px-2 py-1 rounded-full ${container.fillLevel > 80 ? 'bg-red-100 text-red-600' :
                                    container.fillLevel > 50 ? 'bg-orange-100 text-orange-600' :
                                        'bg-eco-100 text-eco-700'
                                    }`}>
                                    {Math.round(container.fillLevel)}%
                                </span>
                            </div>

                            <div className="w-full bg-gray-100 rounded-full h-1.5 mb-3">
                                <div
                                    className={`h-1.5 rounded-full transition-all duration-500 ${container.fillLevel > 80 ? 'bg-red-500' : 'bg-eco-500'
                                        }`}
                                    style={{ width: `${container.fillLevel}%` }}
                                ></div>
                            </div>


                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
