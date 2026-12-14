import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type WasteContainer } from '../services/api';
import MapComponent from '../components/MapComponent';
import { BarChart3, Map as MapIcon, RefreshCw } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import PageTransition from '../components/PageTransition';

const LiveMap: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [containers, setContainers] = useState<WasteContainer[]>([]);

    const fetchData = async () => {
        try {
            const response = await api.containers.getAll();
            setContainers(response.data);
        } catch (error) {
            console.error("Error fetching containers", error);
        } finally {

        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <PageTransition>
            <div className="p-8 h-full">
                {/* Header */}
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
                            <MapIcon className="mr-3 text-eco-600 dark:text-eco-400" size={28} />
                            {t('map.title')}
                        </h2>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">{t('map.subtitle')}</p>
                    </div>
                    <div className="flex items-center space-x-4">
                        <button
                            onClick={() => navigate('/routes')}
                            className="px-6 py-3 rounded-lg text-white font-medium transition-all shadow-lg shadow-eco-200 dark:shadow-none flex items-center bg-eco-600 hover:bg-eco-700 hover:shadow-eco-300"
                        >
                            <BarChart3 size={20} className="mr-2" />
                            {t('map.plan_routes')}
                        </button>
                        <button
                            onClick={fetchData}
                            className="p-3 rounded-lg bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-700 transition-colors"
                        >
                            <RefreshCw size={20} />
                        </button>
                    </div>
                </header>

                {/* Map */}
                <div className="bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden h-[calc(100vh-14rem)] shadow-sm border border-gray-100 dark:border-zinc-800">
                    <MapComponent containers={containers} />
                </div>
            </div>
        </PageTransition>
    );
};

export default LiveMap;
