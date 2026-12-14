import React from 'react';
import { Users, TrendingUp, Award, Leaf, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../contexts/LanguageContext';
import PageTransition from '../components/PageTransition';

const Community: React.FC = () => {
    const { t } = useLanguage();

    // Mock community data
    const stats = {
        totalCitizens: 1247,
        reportsThisMonth: 342,
        binsCollected: 1850,
        co2Saved: 245.6
    };

    const topContributors = [
        { name: 'Alex Johnson', reports: 28, avatar: 'A' },
        { name: 'Sofia Martinez', reports: 24, avatar: 'S' },
        { name: 'James Wilson', reports: 19, avatar: 'J' },
        { name: 'Emma Thompson', reports: 16, avatar: 'E' },
        { name: 'Lucas Anderson', reports: 14, avatar: 'L' }
    ];

    const achievements = [
        {
            icon: Star,
            title: t('community.ach_10_reports'),
            description: t('community.ach_10_reports_desc'),
            earned: true,
            color: 'yellow'
        },
        {
            icon: TrendingUp,
            title: t('community.ach_active'),
            description: t('community.ach_active_desc'),
            earned: false,
            color: 'blue'
        },
        {
            icon: Leaf,
            title: t('community.ach_eco'),
            description: t('community.ach_eco_desc'),
            earned: true,
            color: 'green'
        },
        {
            icon: Award,
            title: t('community.ach_top'),
            description: t('community.ach_top_desc'),
            earned: false,
            color: 'purple'
        }
    ];

    return (
        <PageTransition>
            <div className="p-8 max-w-6xl mx-auto h-full">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
                        <Users className="text-purple-600 dark:text-purple-400" />
                        {t('community.title')}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-2">{t('community.subtitle')}</p>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6"
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
                                <Users className="text-purple-600 dark:text-purple-400" size={24} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('community.active_citizens')}</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalCitizens.toLocaleString()}</p>
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6"
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl">
                                <TrendingUp className="text-yellow-600 dark:text-yellow-400" size={24} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('community.reports_month')}</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.reportsThisMonth}</p>
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6"
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-xl">
                                <Award className="text-green-600 dark:text-green-400" size={24} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('community.bins_collected')}</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.binsCollected.toLocaleString()}</p>
                            </div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6"
                    >
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                                <Leaf className="text-blue-600 dark:text-blue-400" size={24} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">{t('community.co2_saved')}</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.co2Saved} kg</p>
                            </div>
                        </div>
                    </motion.div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Top Contributors */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6"
                    >
                        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-2">
                            <Award className="text-yellow-500" />
                            {t('community.top_contributors')}
                        </h2>
                        <div className="space-y-4">
                            {topContributors.map((contributor, idx) => (
                                <div key={idx} className="flex items-center gap-4">
                                    <div className="flex items-center gap-3 flex-1">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${idx === 0 ? 'bg-yellow-500' : idx === 1 ? 'bg-gray-400' : idx === 2 ? 'bg-orange-600' : 'bg-purple-500'
                                            }`}>
                                            {idx < 3 ? idx + 1 : contributor.avatar}
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-800 dark:text-white">{contributor.name}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">{contributor.reports} reports</p>
                                        </div>
                                    </div>
                                    {idx < 3 && (
                                        <Star className={`${idx === 0 ? 'text-yellow-500 fill-yellow-500' : idx === 1 ? 'text-gray-400 fill-gray-400' : 'text-orange-600 fill-orange-600'}`} size={20} />
                                    )}
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    {/* Achievements */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6 }}
                        className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6"
                    >
                        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-2">
                            <Award className="text-purple-600 dark:text-purple-400" />
                            {t('community.achievements')}
                        </h2>
                        <div className="grid grid-cols-2 gap-4">
                            {achievements.map((achievement, idx) => {
                                const Icon = achievement.icon;
                                const colorClasses = {
                                    yellow: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400 border-yellow-200 dark:border-yellow-900/30',
                                    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900/30',
                                    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900/30',
                                    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-900/30'
                                };

                                return (
                                    <div
                                        key={idx}
                                        className={`p-4 rounded-xl border transition-all ${achievement.earned
                                            ? `${colorClasses[achievement.color as keyof typeof colorClasses]} ring-2 ring-offset-2 ring-${achievement.color}-400 dark:ring-${achievement.color}-900`
                                            : 'bg-gray-50 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-gray-200 dark:border-zinc-700 opacity-50'
                                            }`}
                                    >
                                        <Icon className="mb-2" size={28} />
                                        <h3 className="font-bold text-sm mb-1">{achievement.title}</h3>
                                        <p className="text-xs opacity-75">{achievement.description}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </motion.div>
                </div>

                {/* Impact Message */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                    className="mt-8 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl p-8 text-white text-center shadow-lg"
                >
                    <Leaf size={48} className="mx-auto mb-4" />
                    <h2 className="text-2xl font-bold mb-2">{t('community.impact_title')}</h2>
                    <p className="text-purple-100 max-w-2xl mx-auto">
                        {t('community.impact_desc')}
                    </p>
                </motion.div>
            </div>
        </PageTransition>
    );
};

export default Community;
