import React from 'react';
import { Play, Square, Clock, Activity } from 'lucide-react';
import { api } from '../services/api';

interface SimulationControlPanelProps {
    status: {
        running: boolean;
        currentTime: string;
        speed: number;
    };
    onUpdate: () => void;
}

const SimulationControlPanel: React.FC<SimulationControlPanelProps> = ({ status, onUpdate }) => {
    const handleStart = async () => {
        try {
            await api.simulation.start();
            onUpdate();
        } catch (error) {
            console.error("Failed to start simulation", error);
        }
    };

    const handleStop = async () => {
        try {
            await api.simulation.stop();
            onUpdate();
        } catch (error) {
            console.error("Failed to stop simulation", error);
        }
    };

    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">

                {/* Status & Time */}
                <div className="flex items-center gap-6 w-full md:w-auto">
                    <div className="flex items-center gap-3">
                        <div className={`p-3 rounded-xl ${status.running ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
                            <Activity size={24} className={status.running ? 'animate-pulse' : ''} />
                        </div>
                        <div>
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">System Status</p>
                            <p className={`font-bold ${status.running ? 'text-green-600' : 'text-gray-700'}`}>
                                {status.running ? 'SIMULATION ACTIVE' : 'SYSTEM IDLE'}
                            </p>
                        </div>
                    </div>

                    <div className="h-10 w-px bg-gray-200 hidden md:block"></div>

                    <div className="flex items-center gap-3">
                        <div className="bg-blue-50 p-3 rounded-xl text-blue-600">
                            <Clock size={24} />
                        </div>
                        <div>
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Simulation Time</p>
                            <p className="font-mono font-bold text-gray-900 text-lg">
                                {status.currentTime
                                    ? new Date(status.currentTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                                    : '--:--:--'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                    {!status.running ? (
                        <button
                            onClick={handleStart}
                            className="flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-green-600/20"
                        >
                            <Play size={20} fill="currentColor" />
                            START SIMULATION
                        </button>
                    ) : (
                        <button
                            onClick={handleStop}
                            className="flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-red-500/20"
                        >
                            <Square size={20} fill="currentColor" />
                            STOP SIMULATION
                        </button>
                    )}

                    <div className="flex bg-gray-100 p-1 rounded-lg">
                        <button
                            onClick={() => api.simulation.setSpeed(1)}
                            className={`p-2 rounded-md font-bold text-xs transition-colors ${status.speed === 1 ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:text-gray-800'}`}
                        >
                            1x
                        </button>
                        <button
                            onClick={() => api.simulation.setSpeed(2)}
                            className={`p-2 rounded-md font-bold text-xs transition-colors ${status.speed === 2 ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:text-gray-800'}`}
                        >
                            2x
                        </button>
                        <button
                            onClick={() => api.simulation.setSpeed(5)}
                            className={`p-2 rounded-md font-bold text-xs transition-colors ${status.speed === 5 ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:text-gray-800'}`}
                        >
                            5x
                        </button>
                        <button
                            onClick={() => api.simulation.setSpeed(10)}
                            className={`p-2 rounded-md font-bold text-xs transition-colors ${status.speed === 10 ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:text-gray-800'}`}
                        >
                            10x
                        </button>
                    </div>
                </div>
            </div>

            {/* Progress Bar (Visual only for now) */}
            {status.running && (
                <div className="mt-6">
                    <div className="flex justify-between text-xs text-gray-500 mb-2">
                        <span>Route Progress</span>
                        <span>Processing real-time events...</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500 animate-progress-indeterminate"></div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SimulationControlPanel;
