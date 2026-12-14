import React, { useState, useEffect } from 'react';
import { APIProvider, Map, AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import { type WasteContainer } from '../services/api';
import LeafletMap from './LeafletMap';
import { getContainerColor } from '../utils/containerHelpers';
import ContainerPin from './ContainerPin';
import { Settings, Map as MapIcon, Globe, X, Info, Clock, AlertTriangle, Trash2 } from 'lucide-react';

declare const google: any;

// Component to handle Google Map bounds
const GoogleMapBounds: React.FC<{ containers: WasteContainer[] }> = ({ containers }) => {
    const map = useMap();

    useEffect(() => {
        if (!map || containers.length === 0) return;

        const bounds = new google.maps.LatLngBounds();
        containers.forEach(container => {
            bounds.extend({
                lat: Number(container.latitude),
                lng: Number(container.longitude)
            });
        });

        map.fitBounds(bounds);

        // Optional: Adjust zoom if only one marker or too zoomed in
        const listener = google.maps.event.addListenerOnce(map, "idle", () => {
            if (map.getZoom()! > 16) map.setZoom(16);
        });

        return () => google.maps.event.removeListener(listener);
    }, [map, containers]);

    return null;
};

interface MapComponentProps {
    containers: WasteContainer[];
    routes?: unknown[];
    onContainerClick?: (container: WasteContainer) => void;
    hideSidebar?: boolean;
}

type MapProvider = 'google' | 'leaflet';

const MapComponent: React.FC<MapComponentProps> = ({ containers, hideSidebar = false }) => {
    const [provider, setProvider] = useState<MapProvider>('leaflet');
    const [googleApiKey, setGoogleApiKey] = useState<string>(() => localStorage.getItem('google_maps_key') || '');
    const [showSettings, setShowSettings] = useState(false);
    const [selectedContainer, setSelectedContainer] = useState<WasteContainer | null>(null);
    const [tempKey, setTempKey] = useState('');

    const openSettings = () => {
        setTempKey(googleApiKey);
        setShowSettings(true);
    };

    // Filter out containers with invalid coordinates (0, 0)
    const validContainers = containers.filter(c =>
        c.latitude !== 0 && c.longitude !== 0 &&
        c.latitude != null && c.longitude != null
    );

    // Persist API key
    const handleSaveKey = () => {
        localStorage.setItem('google_maps_key', tempKey);
        setGoogleApiKey(tempKey);
        setShowSettings(false);
    };

    const handleRemoveKey = () => {
        localStorage.removeItem('google_maps_key');
        setGoogleApiKey('');
        setTempKey('');
        setProvider('leaflet'); // Switch back to Leaflet if key is removed
        setShowSettings(false);
    };

    // Calculate simulated predicted time
    const getPredictedTime = (container: WasteContainer) => {
        if (container.fillLevel >= 100) return "Full now";

        // Remaining volume in Liters
        const remainingVolume = container.capacity * (1 - container.fillLevel / 100);

        // Time in hours = Remaining Volume / Fill Rate (L/hr)
        // Avoid division by zero
        const rate = container.fillRate || 1;
        const hoursRemaining = remainingVolume / rate;

        const date = new Date();
        date.setMinutes(date.getMinutes() + Math.round(hoursRemaining * 60));

        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 h-[calc(100vh-8rem)] overflow-hidden flex relative">
            {/* Sidebar List for Map (Visualized Cards) */}
            {!hideSidebar && (
                <div className="w-80 border-r border-gray-200 overflow-y-auto hidden md:block flex-shrink-0">
                    <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center sticky top-0 z-10">
                        <div>
                            <h3 className="font-semibold text-gray-700">Container Locations</h3>
                            <p className="text-xs text-gray-500">{validContainers.length} active units</p>
                        </div>
                        <button
                            onClick={openSettings}
                            className="p-1.5 rounded hover:bg-gray-200 text-gray-600 transition-colors"
                            title="Map Settings"
                        >
                            <Settings size={16} />
                        </button>
                    </div>
                    <ul className="pb-20"> {/* Add padding bottom to avoid crop */}
                        {validContainers.map(c => {
                            const color = getContainerColor(c.fillLevel);
                            return (
                                <li
                                    key={c.id}
                                    onClick={() => setSelectedContainer(c)}
                                    className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-blue-50 transition-colors ${selectedContainer?.id === c.id ? 'bg-blue-50 border-l-4 border-blue-500' : ''}`}
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="font-medium text-sm text-gray-900">Container {c.id.substring(0, 8)}</div>
                                            <div className="text-xs text-gray-500 mt-1">{c.type}</div>
                                        </div>
                                        <div className={`px-2 py-1 rounded text-xs font-bold text-white ${color.bg}`}>
                                            {Math.round(c.fillLevel)}%
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

            {/* Real Map Area */}
            <div className="flex-1 relative bg-slate-100 h-full">
                {/* Map Provider Switcher Logic */}
                {provider === 'google' ? (
                    googleApiKey ? (
                        <APIProvider apiKey={googleApiKey}>
                            <Map
                                defaultCenter={{ lat: 36.8305, lng: 10.2300 }}
                                defaultZoom={15}
                                mapId="DEMO_MAP_ID"
                                disableDefaultUI={false}
                                className="w-full h-full"
                            >
                                {validContainers.map(container => (
                                    <AdvancedMarker
                                        key={container.id}
                                        position={{ lat: Number(container.latitude), lng: Number(container.longitude) }}
                                        onClick={() => setSelectedContainer(container)}
                                    >
                                        <div style={{ width: '32px', height: '40px' }}>
                                            <ContainerPin container={container} />
                                        </div>
                                    </AdvancedMarker>
                                ))}
                                <GoogleMapBounds containers={validContainers} />
                            </Map>
                        </APIProvider>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full bg-gray-100 text-gray-500">
                            <AlertTriangle size={48} className="mb-4 text-yellow-500" />
                            <p className="text-lg font-semibold">Google Maps API Key Missing</p>
                            <button
                                onClick={openSettings}
                                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                                Configure API Key
                            </button>
                            <button
                                onClick={() => setProvider('leaflet')}
                                className="mt-2 text-sm text-blue-600 hover:underline"
                            >
                                Use OpenStreetMap (Leaflet) instead
                            </button>
                        </div>
                    )
                ) : (
                    <LeafletMap
                        containers={validContainers}
                        onContainerClick={setSelectedContainer}
                    />
                )}

                {/* Map Controls Overlay */}
                <div className="absolute top-4 right-4 flex flex-col gap-2 z-[400]">
                    {/* Map Provider Switcher */}
                    <button
                        onClick={() => setProvider(provider === 'google' ? 'leaflet' : 'google')}
                        className="bg-white p-2 rounded shadow-md text-gray-600 hover:text-blue-600 hover:bg-gray-50 transition-all"
                        title={`Switch to ${provider === 'google' ? 'Leaflet' : 'Google Maps'}`}
                    >
                        {provider === 'google' ? <Globe size={20} /> : <MapIcon size={20} />}
                    </button>

                    {/* Legend */}
                    <div className="bg-white p-3 rounded shadow-md opacity-90 hover:opacity-100 transition-opacity">
                        <p className="text-xs font-bold uppercase text-gray-500 mb-2">Fill Levels</p>
                        <div className="space-y-2 text-xs">
                            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div> Normal (&lt;50%)</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-amber-500"></div> Warning (50-80%)</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500"></div> Critical (&gt;80%)</div>
                        </div>
                    </div>
                </div>

                {/* Selected Container Detail Overlay (Visualized Card) */}
                {selectedContainer && (
                    <div className="absolute bottom-6 left-6 right-6 md:right-auto md:w-80 bg-white p-5 rounded-lg shadow-xl border-l-4 border-blue-500 animate-in slide-in-from-bottom-4 z-[500]">
                        <div className="flex justify-between items-start mb-2">
                            <div>
                                <h4 className="font-bold text-gray-800">Container {selectedContainer.id.substring(0, 8)}</h4>
                                <p className="text-xs text-gray-400 uppercase font-semibold">{selectedContainer.type}</p>
                            </div>
                            <button onClick={() => setSelectedContainer(null)} className="text-gray-400 hover:text-gray-600">&times;</button>
                        </div>
                        <p className="text-sm text-gray-600 mb-3 flex items-center gap-1">
                            <MapIcon size={14} />
                            Lat: {Number(selectedContainer.latitude).toFixed(4)}, Lng: {Number(selectedContainer.longitude).toFixed(4)}
                        </p>

                        <div className="space-y-3">
                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-500">Fill Level</span>
                                    <span className={`font-bold ${selectedContainer.fillLevel > 80 ? 'text-red-600' : selectedContainer.fillLevel > 50 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                        {Math.round(selectedContainer.fillLevel)}%
                                    </span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                    <div
                                        className={`h-2 rounded-full ${selectedContainer.fillLevel > 80 ? 'bg-red-500' : selectedContainer.fillLevel > 50 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                        style={{ width: `${selectedContainer.fillLevel}%` }}
                                    ></div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 bg-gray-50 p-2 rounded">
                                <div>
                                    <span className="block text-gray-400">Capacity</span>
                                    <span className="font-semibold">{Math.round(selectedContainer.capacity)} L</span>
                                </div>
                                <div>
                                    <span className="block text-gray-400">Fill Rate</span>
                                    <span className="font-semibold">{(selectedContainer.fillRate || 0).toFixed(1)} L/hr</span>
                                </div>
                            </div>

                            {selectedContainer.fillLevel > 80 ? (
                                <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded text-xs font-medium border border-red-100">
                                    <AlertTriangle size={16} className="shrink-0" />
                                    <span>Critical level! Collection required immediately.</span>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 p-3 rounded text-xs font-medium border border-emerald-100">
                                    <Info size={16} className="shrink-0" />
                                    <span>Status optimal. No action needed.</span>
                                </div>
                            )}

                            <div className="pt-2 border-t border-gray-100 flex justify-between text-xs text-gray-500">
                                <span className="flex items-center gap-1"><Clock size={12} /> Predicted Full: {getPredictedTime(selectedContainer)}</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Settings Modal */}
            {showSettings && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-[1000] backdrop-blur-sm">
                    <div className="bg-white p-6 rounded-xl shadow-2xl w-96 transform transition-all scale-100">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <Settings size={20} /> Map Settings
                            </h3>
                            <button onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-gray-600">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Google Maps API Key</label>
                            <div className="relative">
                                <input
                                    type="password"
                                    value={tempKey}
                                    onChange={(e) => setTempKey(e.target.value)}
                                    placeholder="Enter your API key"
                                    className="w-full p-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                                Key is stored locally in your browser.
                            </p>
                        </div>
                        <div className="flex justify-between gap-2">
                            {googleApiKey && (
                                <button
                                    onClick={handleRemoveKey}
                                    className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors flex items-center gap-2"
                                >
                                    <Trash2 size={16} /> Remove Key
                                </button>
                            )}
                            <div className="flex gap-2 ml-auto">
                                <button
                                    onClick={() => setShowSettings(false)}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSaveKey}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
                                >
                                    Save
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MapComponent;
