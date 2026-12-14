import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from 'react-leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../services/api';
import type { MunicipalitySettings } from '../services/api';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix default Leaflet marker icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapPickerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLocationSelect: (lat: number, lng: number) => void;
    initialCenter?: { lat: number; lng: number };
}

function LocationMarker({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) {
    const [position, setPosition] = useState<L.LatLng | null>(null);

    useMapEvents({
        click(e) {
            setPosition(e.latlng);
            onLocationSelect(e.latlng.lat, e.latlng.lng);
        },
    });

    return position === null ? null : <Marker position={position} />;
}

const MapPickerModal: React.FC<MapPickerModalProps> = ({
    isOpen,
    onClose,
    onLocationSelect,
    initialCenter = { lat: 36.8065, lng: 10.1815 } // Tunis center
}) => {
    const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [municipality, setMunicipality] = useState<MunicipalitySettings | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            loadMunicipalitySettings();
        }
    }, [isOpen]);

    const loadMunicipalitySettings = async () => {
        try {
            const res = await api.settings.getMunicipality();
            setMunicipality(res.data);
        } catch (error) {
            console.error("Error loading municipality settings", error);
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

    const handleLocationSelect = (lat: number, lng: number) => {
        if (municipality) {
            const distance = calculateDistance(
                municipality.centerLatitude,
                municipality.centerLongitude,
                lat,
                lng
            );

            if (distance > municipality.radiusKm) {
                setError("Impossible de sélectionner : Hors de la zone municipale");
                setSelectedLocation(null);
                return;
            }
        }
        setError(null);
        setSelectedLocation({ lat, lng });
    };

    const handleConfirm = () => {
        if (selectedLocation) {
            onLocationSelect(selectedLocation.lat, selectedLocation.lng);
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={onClose}>
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl max-w-4xl w-full m-4 overflow-hidden"
                >
                    {/* Header */}
                    <div className="p-6 border-b border-gray-200 dark:border-zinc-800">
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Select Location</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            Click on the map to select the container location
                        </p>
                        {selectedLocation && !error && (
                            <div className="mt-3 p-3 bg-eco-50 dark:bg-eco-900/20 rounded-lg border border-eco-200 dark:border-eco-800">
                                <p className="text-sm font-mono text-eco-700 dark:text-eco-300">
                                    📍 Selected: {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                                </p>
                            </div>
                        )}
                        {error && (
                            <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                                <p className="text-sm font-medium text-red-700 dark:text-red-300">
                                    ⚠️ {error}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Map */}
                    <div className="h-[500px] relative">
                        <MapContainer
                            center={[initialCenter.lat, initialCenter.lng]}
                            zoom={13}
                            style={{ height: '100%', width: '100%' }}
                            className="z-0"
                        >
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            {municipality && (
                                <Circle
                                    center={[municipality.centerLatitude, municipality.centerLongitude]}
                                    radius={municipality.radiusKm * 1000}
                                    pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.1 }}
                                />
                            )}
                            <LocationMarker onLocationSelect={handleLocationSelect} />
                        </MapContainer>
                    </div>

                    {/* Footer */}
                    <div className="p-6 bg-white dark:bg-zinc-900 border-t border-gray-200 dark:border-zinc-800 flex justify-end gap-3">
                        <button
                            onClick={onClose}
                            className="px-6 py-2.5 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleConfirm}
                            disabled={!selectedLocation}
                            className="px-6 py-2.5 bg-eco-600 text-white font-bold rounded-lg hover:bg-eco-700 shadow-lg shadow-eco-200 dark:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Confirm Location
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default MapPickerModal;
