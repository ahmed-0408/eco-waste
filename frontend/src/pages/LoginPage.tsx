import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Recycle } from 'lucide-react';
import SettingsToggle from '../components/SettingsToggle';
import { useLanguage } from '../contexts/LanguageContext';

const LoginPage: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        try {
            const { api } = await import('../services/api');

            // 1. Try Admin Login
            try {
                const adminResponse = await api.admins.login({ username, password });
                const admin = adminResponse.data;

                if (admin) {
                    console.log('Admin login successful:', admin);
                    localStorage.setItem('userRole', 'MANAGER');
                    localStorage.setItem('currentUser', JSON.stringify(admin));
                    localStorage.setItem('currentMunicipality', admin.municipality || 'Tunis');
                    navigate('/manager/dashboard');
                    return;
                }
            } catch (adminErr) {
                console.log('Not an admin, valid for employee check.');
            }

            // Legacy hardcoded check for fallback if backend is offline or specific demo case
            if (username === 'manager' && password === 'admin') {
                localStorage.setItem('userRole', 'MANAGER');
                localStorage.setItem('currentUser', JSON.stringify({ username: 'manager', municipality: 'Tunis' }));
                localStorage.setItem('currentMunicipality', 'Tunis');
                navigate('/manager/dashboard');
                return;
            }

            if (username === 'citizen' && password === 'citizen') {
                localStorage.setItem('userRole', 'CITIZEN');
                navigate('/citizen');
                return;
            }

            // Check for Employee Login
            // Fetch employees from backend
            const response = await api.employees.getAll();
            const employees = response.data;

            console.log('Fetched employees:', employees); // Debug log

            // Employee login - match by name or ID
            const employee = employees.find((e: any) =>
                (e.name.toLowerCase() === username.toLowerCase() || e.id === username) &&
                (e.password === password || (!e.password && password === 'driver')) // Fallback for legacy data
            );

            console.log(`Looking for employee with name/id: ${username}, found:`, employee); // Debug log

            if (employee) {
                // Allow any employee to access driver portal
                localStorage.setItem('currentUser', JSON.stringify(employee));
                localStorage.setItem('userRole', 'DRIVER');
                // Drivers see their assigned municipality
                localStorage.setItem('currentMunicipality', employee.municipality || 'Tunis');
                navigate('/driver');
            } else {
                setError('Invalid credentials. Please check your username and password.');
            }
        } catch (err) {
            console.error("Login error:", err);
            setError('Login failed. Is the backend running? Check console for details.');
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-[#0A0A0A] flex items-center justify-center p-6">
            <div className="fixed inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

            <div className="relative max-w-md w-full">
                {/* Logo */}
                <div className="flex items-center justify-center gap-3 mb-8">
                    <div className="bg-green-600 p-3 rounded-xl shadow-lg">
                        <Recycle className="w-8 h-8 text-white" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">EcoWaste Manager</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Version 3.0</p>
                    </div>
                </div>

                {/* Settings Toggle */}
                <div className="flex justify-end mb-4">
                    <SettingsToggle />
                </div>

                {/* Login Card */}
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-8 shadow-xl">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{t('login.title')}</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-8">{t('login.subtitle')}</p>

                    <form onSubmit={handleLogin} className="space-y-6">
                        {error && (
                            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
                                {error}
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t('login.email')}
                            </label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-green-500 dark:focus:ring-green-600 focus:border-transparent outline-none transition-all text-gray-900 dark:text-white"
                                placeholder="Enter your username"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                {t('login.password')}
                            </label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-green-500 dark:focus:ring-green-600 focus:border-transparent outline-none transition-all text-gray-900 dark:text-white"
                                placeholder="Enter your password"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors shadow-lg shadow-green-600/20"
                        >
                            {t('login.button')}
                        </button>
                    </form>

                    <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-800">
                        <button
                            onClick={() => navigate('/')}
                            className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                        >
                            ← Back to Home
                        </button>
                    </div>

                    {/* Demo Credentials Info */}
                    <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                        <p className="text-xs font-semibold text-blue-900 dark:text-blue-300 mb-2">Demo Credentials:</p>
                        <div className="text-xs text-blue-700 dark:text-blue-400 space-y-1">
                            <p>• {t('login.manager')}: <span className="font-mono">manager / admin</span></p>
                            <p>• {t('login.driver')}: <span className="font-mono">driver / driver</span></p>
                            <p>• {t('login.citizen')}: <span className="font-mono">citizen / citizen</span></p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
