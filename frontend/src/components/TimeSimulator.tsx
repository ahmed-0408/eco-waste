import React, { useState, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw, Clock, RefreshCw } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api/simulation';

interface SimulationStatus {
    currentTime: string;
    running: boolean;
}

const TimeSimulator: React.FC = () => {
    const [status, setStatus] = useState<SimulationStatus | null>(null);
    const [speed, setSpeed] = useState(1.0);
    const [resetClicks, setResetClicks] = useState(0);
    const [isResetting, setIsResetting] = useState(false);

    const fetchStatus = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE_URL}/status`);
            setStatus(response.data);
            // Sync speed from backend
            if (response.data.speed !== undefined && response.data.speed !== speed) {
                setSpeed(response.data.speed);
            }
        } catch (error) {
            console.error('Error fetching simulation status:', error);
        }
    }, [speed]);

    const tick = useCallback(async () => {
        try {
            const response = await axios.post(`${API_BASE_URL}/tick`);
            setStatus(response.data);
            // Sync speed from backend response
            if (response.data.speed !== undefined && response.data.speed !== speed) {
                setSpeed(response.data.speed);
            }
        } catch (error) {
            console.error('Error ticking simulation:', error);
        }
    }, [speed]);

    useEffect(() => {
        fetchStatus();

        // Calculate interval: at higher speeds, tick more frequently
        // For 1x-5x: tick every 1000ms
        // For 10x+: tick every 500ms
        // For 30x+: tick every 200ms
        const tickInterval = speed >= 30 ? 200 : speed >= 10 ? 500 : 1000;

        const interval = setInterval(() => {
            tick();
            fetchStatus(); // Also fetch status to sync speed across all modes
        }, tickInterval);

        return () => clearInterval(interval);
    }, [speed, tick, fetchStatus]); // Re-run when speed changes or tick/fetchStatus change (due to useCallback dependencies)

    const toggleSimulation = async () => {
        try {
            if (status?.running) {
                await axios.post(`${API_BASE_URL}/stop`);
            } else {
                await axios.post(`${API_BASE_URL}/start`);
            }
            fetchStatus();
        } catch (error) {
            console.error('Error toggling simulation:', error);
        }
    };

    const resetSimulation = async () => {
        try {
            await axios.post(`${API_BASE_URL}/reset`);
            fetchStatus();
        } catch (error) {
            console.error('Error resetting simulation:', error);
        }
    };

    const changeSpeed = async (newSpeed: number) => {
        try {
            await axios.post(`${API_BASE_URL}/speed/${newSpeed}`);
            setSpeed(newSpeed);
        } catch (error) {
            console.error('Error changing speed:', error);
        }
    };

    if (!status) {
        return (
            <div className="bg-gray-50 dark:bg-slate-800 p-2 rounded-xl border border-gray-200 dark:border-slate-700 mb-2 opacity-50 transition-colors">
                <div className="flex items-center gap-2 text-gray-400 dark:text-slate-500 mb-2">
                    <Clock size={14} />
                    <span className="font-bold text-[10px]">SIMULATOR</span>
                </div>
                <div className="text-center text-[10px] text-gray-500 dark:text-slate-400 py-2">
                    Connecting...
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gray-50 dark:bg-slate-800 p-2 rounded-xl border border-gray-200 dark:border-slate-700 mb-2 transition-colors">
            <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                    <Clock size={14} />
                    <span className="font-bold text-[10px]">SIMULATOR</span>
                </div>
                <div className={`w-1.5 h-1.5 rounded-full ${status.running ? 'bg-green-500 animate-pulse' : 'bg-gray-300 dark:bg-slate-600'}`} />
            </div>

            <div className="text-center mb-2">
                <div className="text-base font-mono font-bold text-gray-800 dark:text-slate-100 leading-tight">
                    {new Date(status.currentTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="text-[10px] text-gray-500 dark:text-slate-400">
                    {new Date(status.currentTime).toLocaleDateString()}
                </div>
            </div>

            <div className="flex justify-center gap-2 mb-3">
                <button
                    onClick={toggleSimulation}
                    className={`p-1.5 rounded-full ${status.running ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-200 dark:hover:bg-yellow-900/50' : 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50'}`}
                    title={status.running ? "Pause" : "Play"}
                >
                    {status.running ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <button
                    onClick={resetSimulation}
                    className="p-1.5 rounded-full bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600"
                    title="Reset Time"
                >
                    <RotateCcw size={14} />
                </button>
                <button
                    onClick={async () => {
                        if (isResetting) return;

                        if (resetClicks === 0) {
                            setResetClicks(1);
                            setTimeout(() => setResetClicks(0), 3000);
                        } else {
                            setIsResetting(true);
                            try {
                                await axios.post(`${API_BASE_URL}/reset-data`);
                                fetchStatus();
                                setTimeout(() => {
                                    window.location.reload();
                                }, 500);
                            } catch (error) {
                                console.error('Error resetting data:', error);
                                setIsResetting(false);
                                setResetClicks(0);
                            }
                        }
                    }}
                    className={`p-1.5 rounded-full ${isResetting
                        ? 'bg-gray-300 dark:bg-slate-700 text-gray-500 dark:text-slate-400 cursor-wait'
                        : resetClicks > 0
                            ? 'bg-orange-200 dark:bg-orange-900/40 text-orange-700 dark:text-orange-400 hover:bg-orange-300 dark:hover:bg-orange-900/60 animate-pulse'
                            : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50'
                        }`}
                    title={resetClicks > 0 ? "Click again to confirm reset" : "Reset All Data"}
                    disabled={isResetting}
                >
                    {isResetting ? (
                        <svg className="animate-spin h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    ) : (
                        <RefreshCw size={14} />
                    )}
                </button>
            </div>

            <div className="flex justify-between items-center bg-white dark:bg-slate-700 p-1.5 rounded border border-gray-100 dark:border-slate-600 transition-colors">
                <span className="text-[10px] font-medium text-gray-400 dark:text-slate-400">SPEED</span>
                <select
                    value={speed}
                    onChange={(e) => changeSpeed(Number(e.target.value))}
                    className="bg-gray-50 dark:bg-slate-600 border border-gray-200 dark:border-slate-500 text-gray-700 dark:text-slate-200 text-[10px] rounded px-1 py-0.5 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
                >
                    <option value={1}>1x</option>
                    <option value={2}>2x</option>
                    <option value={5}>5x</option>
                    <option value={10}>10x</option>
                    <option value={30}>30x</option>
                    <option value={60}>60x</option>
                </select>
            </div>
        </div>
    );
};

export default TimeSimulator;
