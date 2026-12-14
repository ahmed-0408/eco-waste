import React, { useEffect, useState } from 'react';
import { Bell, Shield, User, Globe, Moon, MapPin, Save, Calculator, X, Settings as SettingsIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import PageTransition from '../components/PageTransition';
import { MapContainer, TileLayer, Circle, Marker, Popup, useMap } from 'react-leaflet';
import { api } from '../services/api';
import type { MunicipalitySettings } from '../services/api';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet marker icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Component to update map view when center changes
const MapUpdater: React.FC<{ center: [number, number] }> = ({ center }) => {
    const map = useMap();
    useEffect(() => {
        map.setView(center, map.getZoom());
    }, [center, map]);
    return null;
};

// Municipality Settings Modal Component
const MunicipalitySettingsModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    settings: MunicipalitySettings;
    onSave: (settings: MunicipalitySettings) => void;
    loading: boolean;
}> = ({ isOpen, onClose, settings, onSave, loading }) => {
    const [localSettings, setLocalSettings] = useState(settings);
    const [minRadius, setMinRadius] = useState(1);
    const [error, setError] = useState<string | null>(null);
    const { theme } = useTheme();
    const { t } = useLanguage();

    useEffect(() => {
        if (isOpen) {
            setLocalSettings(settings);
            fetchMinRadius();
        }
    }, [settings, isOpen]);

    const fetchMinRadius = async () => {
        try {
            const res = await api.settings.getMinimumRadius();
            // Ensure minRadius is at least 1
            const calculatedMin = Math.max(1, res.data);
            setMinRadius(calculatedMin);

            // If current radius is less than new min, update it
            if (localSettings.radiusKm < calculatedMin) {
                setLocalSettings(prev => ({ ...prev, radiusKm: calculatedMin }));
            }
        } catch (error) {
            console.error("Error fetching min radius", error);
        }
    };

    const handleRadiusChange = (value: number) => {
        // Double check to prevent going below min (though input min attribute should handle it)
        if (value < minRadius) return;

        setLocalSettings({ ...localSettings, radiusKm: value });
        setError(null);
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50" onClick={onClose}>
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl max-w-4xl w-full m-4 overflow-hidden flex flex-col max-h-[90vh]"
                >
                    <div className="p-6 border-b border-gray-200 dark:border-zinc-800 flex justify-between items-center">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                            <MapPin className="mr-2 text-emerald-600" /> {t('settings.configure_zone')}
                        </h2>
                        <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                            <X size={24} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
                            <div className="lg:col-span-1 space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        {t('settings.radius')} (km): {localSettings.radiusKm.toFixed(1)} km
                                    </label>
                                    <input
                                        type="range"
                                        min={minRadius}
                                        max="50"
                                        step="0.1"
                                        value={localSettings.radiusKm}
                                        onChange={(e) => handleRadiusChange(parseFloat(e.target.value))}
                                        className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-gray-200 dark:bg-zinc-700 accent-emerald-600"
                                    />
                                    <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                                        <p className="text-xs text-blue-700 dark:text-blue-300 flex items-center">
                                            <Calculator size={14} className="mr-1" />
                                            {t('settings.min_radius_required')}: {minRadius.toFixed(2)} km
                                        </p>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                        {t('settings.radius_desc')}
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('settings.latitude')}</label>
                                        <input
                                            type="number"
                                            step="0.0001"
                                            value={localSettings.centerLatitude}
                                            onChange={(e) => setLocalSettings({ ...localSettings, centerLatitude: parseFloat(e.target.value) })}
                                            className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-zinc-800"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('settings.longitude')}</label>
                                        <input
                                            type="number"
                                            step="0.0001"
                                            value={localSettings.centerLongitude}
                                            onChange={(e) => setLocalSettings({ ...localSettings, centerLongitude: parseFloat(e.target.value) })}
                                            className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-zinc-800"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="lg:col-span-2 h-[400px] lg:h-full rounded-xl overflow-hidden border border-gray-200 dark:border-zinc-800 relative">
                                <MapContainer
                                    center={[localSettings.centerLatitude, localSettings.centerLongitude]}
                                    zoom={13}
                                    style={{ height: '100%', width: '100%' }}
                                >
                                    <TileLayer
                                        url={theme === 'dark'
                                            ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
                                            : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
                                        }
                                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                    />
                                    <MapUpdater center={[localSettings.centerLatitude, localSettings.centerLongitude]} />
                                    <Marker position={[localSettings.centerLatitude, localSettings.centerLongitude]}>
                                        <Popup>{t('settings.municipality_center')}</Popup>
                                    </Marker>
                                    <Circle
                                        center={[localSettings.centerLatitude, localSettings.centerLongitude]}
                                        radius={localSettings.radiusKm * 1000}
                                        pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.2 }}
                                    />
                                </MapContainer>
                            </div>
                        </div>
                    </div>

                    <div className="p-6 border-t border-gray-200 dark:border-zinc-800 flex justify-end gap-3">
                        <button
                            onClick={onClose}
                            className="px-6 py-2 text-gray-600 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            onClick={() => onSave(localSettings)}
                            disabled={loading || !!error}
                            className="px-6 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 shadow-lg shadow-emerald-200 dark:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Save size={18} className="mr-2 inline" />
                            {t('settings.save_config')}
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

const ChangePasswordModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (current: string, newPass: string) => Promise<void>;
}> = ({ isOpen, onClose, onSave }) => {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { t } = useLanguage();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            alert(t('settings.passwords_do_not_match') || "Passwords do not match");
            return;
        }
        setLoading(true);
        try {
            await onSave(currentPassword, newPassword);
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 shadow-xl w-full max-w-md">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">{t('settings.change_password')}</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('settings.current_password') || "Current Password"}
                        </label>
                        <input
                            type="password"
                            required
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            className="w-full p-2 border border-gray-300 dark:border-zinc-700 rounded-lg dark:bg-zinc-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('settings.new_password') || "New Password"}
                        </label>
                        <input
                            type="password"
                            required
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="w-full p-2 border border-gray-300 dark:border-zinc-700 rounded-lg dark:bg-zinc-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {t('settings.confirm_password') || "Confirm Password"}
                        </label>
                        <input
                            type="password"
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full p-2 border border-gray-300 dark:border-zinc-700 rounded-lg dark:bg-zinc-800 dark:text-white"
                        />
                    </div>
                    <div className="flex justify-end gap-3 mt-6">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                        >
                            {loading ? "Updating..." : t('common.save')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const Settings: React.FC = () => {
    const { t } = useLanguage();
    const { theme, toggleTheme } = useTheme();
    const [municipality, setMunicipality] = useState<MunicipalitySettings>({
        centerLatitude: 36.8065,
        centerLongitude: 10.1815,
        radiusKm: 10
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const currentMuni = localStorage.getItem('currentMunicipality') || undefined;
            const res = await api.settings.getMunicipality(currentMuni);
            setMunicipality(res.data);
        } catch (error) {
            console.error("Error loading municipality settings", error);
        }
    };

    const handlePasswordChange = async (current: string, newPass: string) => {
        try {
            const userStr = localStorage.getItem('currentUser');
            if (!userStr) return;
            const user = JSON.parse(userStr);
            console.log("Updating password for user:", user.id);
            // Assuming current user is an admin
            await api.admins.changePassword(user.id, { currentPassword: current, newPassword: newPass });
            setMessage({ type: 'success', text: t('settings.password_updated_success') || "Password updated successfully" });
            setIsPasswordModalOpen(false);
            setTimeout(() => setMessage(null), 3000);
        } catch (error: any) {
            console.error("Error changing password", error);
            setMessage({ type: 'error', text: error.response?.data?.message || "Failed to update password" });
            setTimeout(() => setMessage(null), 5000);
        }
    };

    const handleSave = async (newSettings: MunicipalitySettings) => {
        setLoading(true);
        try {
            await api.settings.updateMunicipality(newSettings);
            setMunicipality(newSettings);
            setMessage({ type: 'success', text: t('settings.save_success') });
            setIsModalOpen(false);
            setTimeout(() => setMessage(null), 3000);
        } catch (error) {
            console.error("Error saving settings", error);
            setMessage({ type: 'error', text: t('settings.save_error') });
        } finally {
            setLoading(false);
        }
    };



    return (
        <PageTransition>
            <div className="p-8 max-w-4xl">
                <header className="mb-8">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('settings.title')}</h2>
                    <p className="text-gray-500 dark:text-gray-400">{t('settings.subtitle')}</p>
                </header>

                <div className="space-y-6">
                    {/* Profile Section */}
                    <section className="bg-white dark:bg-zinc-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-zinc-800">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                            <User className="mr-2 text-eco-600 dark:text-eco-400" size={20} /> {t('settings.profile')}
                        </h3>
                        <div className="flex items-center p-4 bg-gray-50 dark:bg-zinc-800/50 rounded-xl mb-4">
                            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-eco-400 to-teal-500 border-4 border-white dark:border-zinc-700 shadow-sm mr-4"></div>
                            <div>
                                <h4 className="font-bold text-gray-900 dark:text-white">{t('settings.admin_role')}</h4>
                                <p className="text-sm text-gray-500 dark:text-gray-400">admin@ecowaste.com</p>
                            </div>
                            <button className="ml-auto px-4 py-2 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-300 transition-colors">
                                {t('settings.edit_profile')}
                            </button>
                        </div>
                    </section>

                    {/* Preferences */}
                    <section className="bg-white dark:bg-zinc-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-zinc-800">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                            <Globe className="mr-2 text-blue-600 dark:text-blue-400" size={20} /> {t('settings.app_preferences')}
                        </h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center py-3 border-b border-gray-50 dark:border-zinc-800">
                                <div className="flex items-center">
                                    <div className="p-2 bg-gray-100 dark:bg-zinc-800 rounded-lg mr-3">
                                        <Moon size={18} className="text-gray-600 dark:text-gray-400" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900 dark:text-white">{t('settings.dark_mode')}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{t('settings.dark_mode_desc')}</p>
                                    </div>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="sr-only peer"
                                        checked={theme === 'dark'}
                                        onChange={toggleTheme}
                                    />
                                    <div className="w-11 h-6 bg-gray-200 dark:bg-zinc-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-eco-300 dark:peer-focus:ring-eco-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-eco-600"></div>
                                </label>
                            </div>

                            <div className="flex justify-between items-center py-3 border-b border-gray-50 dark:border-zinc-800">
                                <div className="flex items-center">
                                    <div className="p-2 bg-gray-100 dark:bg-zinc-800 rounded-lg mr-3">
                                        <Bell size={18} className="text-gray-600 dark:text-gray-400" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900 dark:text-white">{t('settings.notifications')}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{t('settings.notifications_desc')}</p>
                                    </div>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" className="sr-only peer" defaultChecked />
                                    <div className="w-11 h-6 bg-gray-200 dark:bg-zinc-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-eco-300 dark:peer-focus:ring-eco-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-eco-600"></div>
                                </label>
                            </div>
                        </div>
                    </section>

                    {/* Municipality Area Section */}
                    <section className="bg-white dark:bg-zinc-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-zinc-800">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                                    <MapPin className="mr-2 text-emerald-600 dark:text-emerald-400" size={20} /> {t('settings.municipality_area')}
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    {t('settings.municipality_desc')}
                                </p>
                            </div>
                            <button
                                onClick={() => setIsModalOpen(true)}
                                className="px-4 py-2 bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors flex items-center font-medium"
                            >
                                <SettingsIcon size={16} className="mr-2" />
                                {t('settings.configure_btn')}
                            </button>
                        </div>

                        {message && (
                            <div className={`mb-4 p-3 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                                {message.text}
                            </div>
                        )}

                        {/* Read-only Preview */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                            <div className="p-4 bg-gray-50 dark:bg-zinc-800/50 rounded-xl border border-gray-100 dark:border-zinc-800">
                                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">{t('settings.latitude')}</p>
                                <p className="text-lg font-mono text-gray-900 dark:text-white">{municipality.centerLatitude}</p>
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-zinc-800/50 rounded-xl border border-gray-100 dark:border-zinc-800">
                                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">{t('settings.longitude')}</p>
                                <p className="text-lg font-mono text-gray-900 dark:text-white">{municipality.centerLongitude}</p>
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-zinc-800/50 rounded-xl border border-gray-100 dark:border-zinc-800">
                                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">{t('settings.radius')}</p>
                                <p className="text-lg font-mono text-gray-900 dark:text-white">{municipality.radiusKm} km</p>
                            </div>
                        </div>

                        <div className="mt-6 h-[200px] rounded-xl overflow-hidden border border-gray-200 dark:border-zinc-700 relative z-0 opacity-80 pointer-events-none grayscale-[50%]">
                            <MapContainer
                                center={[municipality.centerLatitude, municipality.centerLongitude]}
                                zoom={10}
                                zoomControl={false}
                                dragging={false}
                                style={{ height: '100%', width: '100%' }}
                            >
                                <TileLayer
                                    url={theme === 'dark'
                                        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    }
                                />
                                <Circle
                                    center={[municipality.centerLatitude, municipality.centerLongitude]}
                                    radius={municipality.radiusKm * 1000}
                                    pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.2 }}
                                />
                            </MapContainer>
                        </div>
                    </section>

                    {/* Municipality Selection (New) */}
                    <section className="bg-white dark:bg-zinc-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-zinc-800">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                            <Globe className="mr-2 text-purple-600 dark:text-purple-400" size={20} /> {t('settings.select_municipality')}
                        </h3>
                        <div className="flex items-center gap-4">
                            <select
                                className="flex-1 p-3 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white font-medium"
                                onChange={(e) => {
                                    const val = e.target.value;
                                    localStorage.setItem('currentMunicipality', val);
                                    window.location.reload(); // Reload to apply changes
                                }}
                                defaultValue={localStorage.getItem('currentMunicipality') || 'Tunis'}
                            >
                                <option value="">{t('settings.all_super_admin')}</option>
                                <option value="Tunis">Tunis</option>
                                <option value="Sfax">Sfax</option>
                                <option value="Gabes">Gabes</option>
                            </select>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                                {t('settings.reload_hint')}
                            </div>
                        </div>
                    </section>

                    <MunicipalitySettingsModal
                        isOpen={isModalOpen}
                        onClose={() => setIsModalOpen(false)}
                        settings={municipality}
                        onSave={handleSave}
                        loading={loading}
                    />

                    {/* Security */}
                    <section className="bg-white dark:bg-zinc-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-zinc-800">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                            <Shield className="mr-2 text-red-600 dark:text-red-400" size={20} /> {t('settings.security')}
                        </h3>
                        <button
                            onClick={() => setIsPasswordModalOpen(true)}
                            className="text-red-600 dark:text-red-400 font-medium text-sm hover:underline"
                        >
                            {t('settings.change_password')}
                        </button>
                    </section>

                    <ChangePasswordModal
                        isOpen={isPasswordModalOpen}
                        onClose={() => setIsPasswordModalOpen(false)}
                        onSave={handlePasswordChange}
                    />
                </div>
            </div>
        </PageTransition>
    );
};

export default Settings;
