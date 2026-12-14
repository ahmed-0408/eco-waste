import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import PageTransition from '../components/PageTransition';
import { api, type WasteContainer } from '../services/api';
import type { MunicipalitySettings } from '../services/api';
import { Recycle, Search, CheckCircle, X, MapPin, AlertCircle, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../contexts/LanguageContext';

// Fix default Leaflet marker icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';

const DefaultIcon = L.icon({
    iconUrl: icon,
    iconRetinaUrl: iconRetina,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    tooltipAnchor: [16, -28],
    shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Custom bin icons
const binIcon = L.divIcon({
    html: '<div style="background: #10b981; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"><span style="color: white; font-size: 18px;">🗑️</span></div>',
    className: '',
    iconSize: [30, 30],
    iconAnchor: [15, 15]
});

const fullBinIcon = L.divIcon({
    html: '<div style="background: #ef4444; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3); animation: pulse 2s infinite;"><span style="color: white; font-size: 18px;">🗑️</span></div>',
    className: '',
    iconSize: [30, 30],
    iconAnchor: [15, 15]
});

const CitizenPortal: React.FC = () => {
    const { t } = useLanguage();
    const [containers, setContainers] = useState<WasteContainer[]>([]);
    const [selectedContainer, setSelectedContainer] = useState<WasteContainer | null>(null);
    const [loading, setLoading] = useState(false);
    const [reportSuccess, setReportSuccess] = useState(false);

    const [newContainerLocation, setNewContainerLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [suggestedType, setSuggestedType] = useState('GENERAL');
    const [reportDescription, setReportDescription] = useState('');

    const [municipality, setMunicipality] = useState<MunicipalitySettings | null>(null);
    const [locationError, setLocationError] = useState<string | null>(null);

    useEffect(() => {
        fetchContainers();
        loadMunicipalitySettings();
    }, []);

    const loadMunicipalitySettings = async () => {
        try {
            const res = await api.settings.getMunicipality();
            setMunicipality(res.data);
        } catch (error) {
            console.error("Error loading municipality settings", error);
        }
    };

    const fetchContainers = async () => {
        try {
            const res = await api.containers.getAll();
            setContainers(res.data);
        } catch (error) {
            console.error("Error fetching containers", error);
        }
    };

    // Calculate distance between two points in km using Haversine formula
    const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371; // Radius of the earth in km
        const dLat = deg2rad(lat2 - lat1);
        const dLon = deg2rad(lon2 - lon1);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c; // Distance in km
    };

    const deg2rad = (deg: number) => {
        return deg * (Math.PI / 180);
    };

    const MapEvents = () => {
        useMapEvents({
            click: (e) => {
                // Validate location is within municipality area
                if (municipality) {
                    const distance = calculateDistance(
                        municipality.centerLatitude,
                        municipality.centerLongitude,
                        e.latlng.lat,
                        e.latlng.lng
                    );

                    if (distance > municipality.radiusKm) {
                        setLocationError("Location must be within municipality area");
                        setTimeout(() => setLocationError(null), 3000);
                        return;
                    }
                }
                setLocationError(null);
                setNewContainerLocation(e.latlng);
                setSelectedContainer(null);
                setReportDescription('');
            },
        });
        return null;
    };

    const handleNewContainerReport = async () => {
        if (!newContainerLocation) return;
        setLoading(true);
        try {
            const response = await api.reports.create({
                type: 'NEW_CONTAINER',
                status: 'PENDING',
                latitude: newContainerLocation.lat,
                longitude: newContainerLocation.lng,
                suggestedType: suggestedType,
                description: reportDescription || 'Request for new container',
                timestamp: new Date().toISOString()
            });

            // Save report to localStorage for citizen to view
            const savedReports = localStorage.getItem('citizenReports');
            const reports = savedReports ? JSON.parse(savedReports) : [];
            reports.push(response.data);
            localStorage.setItem('citizenReports', JSON.stringify(reports));

            setReportSuccess(true);
            setTimeout(() => {
                setReportSuccess(false);
                setNewContainerLocation(null);
                setReportDescription('');
            }, 2000);
        } catch (error) {
            console.error("Error creating report:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleExistingContainerReport = async () => {
        if (!selectedContainer) return;
        setLoading(true);
        try {
            const response = await api.reports.create({
                type: 'CONTAINER_ISSUE',
                status: 'PENDING',
                targetId: selectedContainer.id,
                description: reportDescription || 'Container overflow or damage',
                timestamp: new Date().toISOString()
            });

            // Save report to localStorage for citizen to view
            const savedReports = localStorage.getItem('citizenReports');
            const reports = savedReports ? JSON.parse(savedReports) : [];
            reports.push({
                ...response.data,
                containerType: selectedContainer.type,
                containerId: selectedContainer.id
            });
            localStorage.setItem('citizenReports', JSON.stringify(reports));

            setReportSuccess(true);
            setTimeout(() => {
                setReportSuccess(false);
                setSelectedContainer(null);
                setReportDescription('');
            }, 2000);
        } catch (error) {
            console.error("Error reporting container:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <PageTransition>
            <div className="h-screen bg-white dark:bg-black flex flex-col">
                {/* Header */}
                <div className="bg-white dark:bg-zinc-900 p-4 shadow-md z-10 border-b border-gray-100 dark:border-zinc-800">
                    <div className="flex justify-between items-center max-w-4xl mx-auto w-full">
                        <div className="flex items-center gap-2">
                            <div className="bg-purple-600 p-2 rounded-lg">
                                <Recycle size={24} className="text-white" strokeWidth={2.5} />
                            </div>
                            <h1 className="text-xl font-bold text-gray-800 dark:text-white">{t('citizen.title')}</h1>
                        </div>
                        <div className="bg-gray-100 dark:bg-zinc-800 px-4 py-2 rounded-full flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm">
                            <Search size={16} />
                            <span>{t('citizen.find_bin')}</span>
                        </div>
                    </div>
                </div>

                {/* Map */}
                <div className="flex-1 relative">
                    <MapContainer
                        center={[36.8065, 10.1815]}
                        zoom={14}
                        style={{ height: '100%', width: '100%', zIndex: 0 }}
                        zoomControl={false}
                    >
                        <TileLayer
                            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                        />
                        <MapEvents />

                        {/* Municipality boundary */}
                        {municipality && (
                            <Circle
                                center={[municipality.centerLatitude, municipality.centerLongitude]}
                                radius={municipality.radiusKm * 1000}
                                pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.1 }}
                            />
                        )}

                        {containers.map(container => (
                            <Marker
                                key={container.id}
                                position={[container.latitude, container.longitude]}
                                icon={container.fillLevel > 80 ? fullBinIcon : binIcon}
                                eventHandlers={{
                                    click: () => {
                                        setSelectedContainer(container);
                                        setNewContainerLocation(null);
                                        setReportDescription('');
                                    },
                                }}
                            />
                        ))}

                        {newContainerLocation && (
                            <Marker position={newContainerLocation} icon={DefaultIcon} />
                        )}
                    </MapContainer>

                    {/* Location Error Toast */}
                    <AnimatePresence>
                        {locationError && (
                            <motion.div
                                initial={{ opacity: 0, y: -50 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -50 }}
                                className="absolute top-4 left-1/2 transform -translate-x-1/2 z-30 bg-red-500 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-2"
                            >
                                <AlertCircle size={20} />
                                <span className="font-bold">{locationError}</span>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Compact Bottom Sheet for Existing Container */}
                    <AnimatePresence>
                        {selectedContainer && (
                            <motion.div
                                initial={{ y: '100%' }}
                                animate={{ y: 0 }}
                                exit={{ y: '100%' }}
                                className="absolute bottom-4 left-4 right-4 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl z-20 p-4 border border-gray-100 dark:border-zinc-800 max-w-md mx-auto"
                            >
                                <button
                                    onClick={() => setSelectedContainer(null)}
                                    className="absolute top-2 right-2 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                                >
                                    <X size={20} className="text-gray-500" />
                                </button>

                                <div className="flex items-start gap-3 mb-3">
                                    <div className="text-3xl">🗑️</div>
                                    <div className="flex-1">
                                        <h3 className="font-bold text-lg text-gray-900 dark:text-white">{selectedContainer.type}</h3>
                                        <p className="text-xs text-gray-500">ID: {selectedContainer.id.substring(0, 8)}</p>
                                    </div>
                                    <div className={`px-2 py-1 rounded-full text-xs font-bold ${selectedContainer.fillLevel > 80
                                        ? 'bg-red-100 dark:bg-red-900/30 text-red-600'
                                        : 'bg-green-100 dark:bg-green-900/30 text-green-600'
                                        }`}>
                                        {selectedContainer.fillLevel > 80 ? t('citizen.full') : t('citizen.available')}
                                    </div>
                                </div>

                                {reportSuccess ? (
                                    <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-900/30 rounded-xl p-3 flex items-center justify-center gap-2 text-green-700 dark:text-green-400">
                                        <CheckCircle size={20} />
                                        <span className="font-bold text-sm">{t('citizen.report_sent')}</span>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <textarea
                                            className="w-full p-2 text-sm rounded-lg bg-gray-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-purple-500 dark:text-white"
                                            placeholder="Describe the issue (optional)..."
                                            value={reportDescription}
                                            onChange={(e) => setReportDescription(e.target.value)}
                                            rows={2}
                                        />
                                        <button
                                            onClick={handleExistingContainerReport}
                                            disabled={loading}
                                            className="w-full py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white shadow-lg transition-all"
                                        >
                                            {loading ? t('citizen.sending') : (
                                                <>
                                                    <AlertTriangle size={18} />
                                                    {t('citizen.report_overflow')}
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Compact Bottom Sheet for New Container Request */}
                    <AnimatePresence>
                        {newContainerLocation && (
                            <motion.div
                                initial={{ y: '100%' }}
                                animate={{ y: 0 }}
                                exit={{ y: '100%' }}
                                className="absolute bottom-4 left-4 right-4 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl z-20 p-4 border border-gray-100 dark:border-zinc-800 max-w-md mx-auto"
                            >
                                <button
                                    onClick={() => setNewContainerLocation(null)}
                                    className="absolute top-2 right-2 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                                >
                                    <X size={20} className="text-gray-500" />
                                </button>

                                <div className="flex items-center gap-2 mb-3">
                                    <MapPin size={24} className="text-purple-600" />
                                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Request New Container</h2>
                                </div>

                                {reportSuccess ? (
                                    <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-900/30 rounded-xl p-3 flex items-center justify-center gap-2 text-green-700 dark:text-green-400">
                                        <CheckCircle size={20} />
                                        <span className="font-bold text-sm">Request Sent!</span>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Container Type</label>
                                            <div className="flex gap-2 overflow-x-auto pb-1">
                                                {['GENERAL', 'PLASTIC', 'GLASS', 'PAPER', 'ORGANIC'].map(type => (
                                                    <button
                                                        key={type}
                                                        onClick={() => setSuggestedType(type)}
                                                        className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${suggestedType === type
                                                            ? 'bg-purple-600 text-white'
                                                            : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400'
                                                            }`}
                                                    >
                                                        {type}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <textarea
                                            className="w-full p-2 text-sm rounded-lg bg-gray-50 dark:bg-zinc-800 border-none focus:ring-2 focus:ring-purple-500 dark:text-white"
                                            placeholder="Why is a container needed here?"
                                            value={reportDescription}
                                            onChange={(e) => setReportDescription(e.target.value)}
                                            rows={2}
                                        />

                                        <button
                                            onClick={handleNewContainerReport}
                                            disabled={loading}
                                            className="w-full py-3 rounded-lg font-bold text-sm bg-purple-600 hover:bg-purple-700 text-white shadow-lg transition-all"
                                        >
                                            {loading ? 'Sending...' : 'Submit Request'}
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </PageTransition>
    );
};

export default CitizenPortal;
