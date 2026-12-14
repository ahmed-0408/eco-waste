import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Users, TrendingUp, Globe2, CheckCircle2, ArrowRight, Mail, Phone, MapPin, Recycle } from 'lucide-react';
import { motion } from 'framer-motion';
import SettingsToggle from '../components/SettingsToggle';
import { useLanguage } from '../contexts/LanguageContext';

const LandingPage: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [formData, setFormData] = useState({ name: '', email: '', municipality: '', message: '' });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        alert('Thank you! We will contact you soon.');
        setFormData({ name: '', email: '', municipality: '', message: '' });
    };

    const fadeInUp = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
    };

    const staggerContainer = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.2
            }
        }
    };

    return (
        <div className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-white font-sans transition-colors duration-300">
            {/* Navigation */}
            <nav className="fixed top-0 w-full bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800 z-50 transition-all duration-300">
                <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3"
                    >
                        <div className="bg-green-600 p-2.5 rounded-xl shadow-lg shadow-green-600/20">
                            <Recycle className="w-6 h-6 text-white" strokeWidth={2.5} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">EcoWaste</h1>
                            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Smart City Solutions</p>
                        </div>
                    </motion.div>
                    <div className="hidden md:flex items-center gap-8 text-sm font-medium">
                        {[t('landing.nav.features'), t('landing.nav.about'), t('landing.nav.contact')].map((item, i) => (
                            <motion.a
                                key={item}
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1 }}
                                href={`#${item.toLowerCase()}`}
                                className="text-gray-600 dark:text-gray-300 hover:text-green-600 dark:hover:text-green-400 transition-colors relative group"
                            >
                                {item}
                                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-green-600 transition-all group-hover:w-full"></span>
                            </motion.a>
                        ))}
                    </div>
                    <div className="flex items-center gap-4">
                        <SettingsToggle />
                        <motion.button
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            onClick={() => navigate('/login')}
                            className="px-6 py-2.5 text-sm font-bold text-white bg-gray-900 hover:bg-gray-800 rounded-xl transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                        >
                            {t('landing.nav.login')} →
                        </motion.button>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="pt-40 pb-24 px-6 relative overflow-hidden dark:bg-gray-900 transition-colors">
                <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-green-50 via-white to-white -z-10"></div>
                <div className="max-w-7xl mx-auto">
                    <motion.div
                        initial="hidden"
                        animate="visible"
                        variants={staggerContainer}
                        className="text-center max-w-5xl mx-auto mb-16"
                    >
                        <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800 text-green-700 dark:text-green-400 text-sm font-bold mb-8 shadow-sm">
                            <Globe2 size={16} />
                            <span>{t('landing.hero.trusted')}</span>
                        </motion.div>
                        <motion.h2 variants={fadeInUp} className="text-6xl md:text-7xl font-extrabold text-gray-900 dark:text-white mb-8 leading-tight tracking-tight">
                            {t('landing.hero.title').split("'")[0]}' <br />
                            <span className="bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent">
                                {t('landing.hero.title').split("'")[1]}
                            </span>
                        </motion.h2>
                        <motion.p variants={fadeInUp} className="text-xl text-gray-600 dark:text-gray-400 mb-10 leading-relaxed max-w-3xl mx-auto">
                            {t('landing.hero.subtitle')}
                        </motion.p>
                        <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-5 justify-center">
                            <a
                                href="#contact"
                                className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition-all shadow-xl shadow-green-600/30 transform hover:-translate-y-1"
                            >
                                {t('landing.hero.cta_demo')}
                            </a>
                            <button
                                onClick={() => navigate('/login')}
                                className="px-8 py-4 bg-white dark:bg-gray-800 text-gray-900 dark:text-white font-bold rounded-xl border-2 border-gray-100 dark:border-gray-700 hover:border-gray-200 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-lg transform hover:-translate-y-1"
                            >
                                {t('landing.hero.cta_login')}
                            </button>
                        </motion.div>
                    </motion.div>

                    {/* Stats */}
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8 }}
                        className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-5xl mx-auto mt-24 bg-white dark:bg-gray-800 p-10 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 transition-colors"
                    >
                        {[
                            { value: '50+', label: t('landing.stats.cities') },
                            { value: '99.9%', label: t('landing.stats.uptime') },
                            { value: '30%', label: t('landing.stats.reduction') },
                            { value: '24/7', label: t('landing.stats.support') },
                        ].map((stat, i) => (
                            <div key={i} className="text-center group">
                                <div className="text-4xl font-extrabold text-gray-900 dark:text-white mb-2 group-hover:text-green-600 transition-colors">{stat.value}</div>
                                <div className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{stat.label}</div>
                            </div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="py-32 px-6 bg-gray-50 dark:bg-gray-800/50 relative transition-colors">
                <div className="max-w-7xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-center mb-20"
                    >
                        <h3 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6">
                            {t('landing.features.title')}
                        </h3>
                        <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                            {t('landing.features.subtitle')}
                        </p>
                    </motion.div>

                    <motion.div
                        variants={staggerContainer}
                        initial="hidden"
                        whileInView="visible"
                        viewport={{ once: true }}
                        className="grid md:grid-cols-3 gap-10"
                    >
                        {[
                            {
                                icon: <Building2 className="w-8 h-8" />,
                                title: t('landing.features.manager_title'),
                                desc: t('landing.features.manager_desc'),
                                color: 'blue',
                            },
                            {
                                icon: <Globe2 className="w-8 h-8" />,
                                title: t('landing.features.driver_title'),
                                desc: t('landing.features.driver_desc'),
                                color: 'green',
                            },
                            {
                                icon: <Users className="w-8 h-8" />,
                                title: t('landing.features.citizen_title'),
                                desc: t('landing.features.citizen_desc'),
                                color: 'purple',
                            },
                        ].map((feature, i) => (
                            <motion.div
                                key={i}
                                variants={fadeInUp}
                                className="bg-white dark:bg-gray-800 rounded-3xl p-10 shadow-lg border border-gray-100 dark:border-gray-700 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2"
                            >
                                <div className={`w-16 h-16 rounded-2xl bg-${feature.color}-50 flex items-center justify-center text-${feature.color}-600 mb-8`}>
                                    {feature.icon}
                                </div>
                                <h4 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{feature.title}</h4>
                                <p className="text-gray-600 dark:text-gray-400 leading-relaxed">{feature.desc}</p>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* How It Works */}
            <section className="py-32 px-6 bg-white dark:bg-gray-900 transition-colors">
                <div className="max-w-7xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-center mb-20"
                    >
                        <h3 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6">
                            {t('landing.howItWorks.title')}
                        </h3>
                        <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                            {t('landing.howItWorks.subtitle')}
                        </p>
                    </motion.div>

                    <div className="grid md:grid-cols-3 gap-12 relative">
                        {/* Connecting Line (Desktop) */}
                        <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-0.5 bg-gray-100 dark:bg-gray-700 -z-10"></div>

                        {[
                            { step: '01', title: 'Connect Infrastructure', desc: 'Integrate existing systems and map your city\'s waste collection points.' },
                            { step: '02', title: 'Configure Operations', desc: 'Set up vehicles, routes, and team schedules using our intuitive interface.' },
                            { step: '03', title: 'Monitor & Optimize', desc: 'Track real-time operations and leverage AI-powered recommendations.' },
                        ].map((item, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: i * 0.2 }}
                                className="text-center"
                            >
                                <div className="w-24 h-24 rounded-full bg-white dark:bg-gray-800 border-4 border-green-50 dark:border-green-900/30 flex items-center justify-center mx-auto mb-8 shadow-sm relative z-10">
                                    <span className="text-3xl font-extrabold text-green-600 dark:text-green-400">{item.step}</span>
                                </div>
                                <h4 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{item.title}</h4>
                                <p className="text-gray-600 dark:text-gray-400 leading-relaxed">{item.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* About Section */}
            <section id="about" className="py-32 px-6 bg-gradient-to-b from-gray-900 to-gray-800 text-white dark:from-gray-950 dark:to-gray-900 transition-colors overflow-hidden">
                <div className="max-w-7xl mx-auto">
                    <div className="grid md:grid-cols-2 gap-16 items-center">
                        <motion.div
                            initial={{ opacity: 0, x: -50 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8 }}
                        >
                            <h3 className="text-4xl md:text-5xl font-bold mb-8">
                                {t('landing.about.title')}
                            </h3>
                            <p className="text-lg text-gray-300 dark:text-gray-400 mb-8 leading-relaxed">
                                {t('landing.about.description')}
                            </p>
                            <div className="space-y-4">
                                {['Real-time digital twin technology', 'AI-powered route optimization', 'Citizen engagement at scale'].map((item, i) => (
                                    <motion.div
                                        key={i}
                                        initial={{ opacity: 0, x: -20 }}
                                        whileInView={{ opacity: 1, x: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: 0.5 + (i * 0.1) }}
                                        className="flex items-center gap-4"
                                    >
                                        <div className="bg-green-500/20 p-1 rounded-full">
                                            <CheckCircle2 className="w-5 h-5 text-green-400" />
                                        </div>
                                        <span className="text-gray-200 font-medium">{item}</span>
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8 }}
                            className="bg-gradient-to-br from-green-600 to-blue-600 rounded-3xl p-12 text-white shadow-2xl relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
                            <TrendingUp className="w-16 h-16 mb-8 relative z-10" />
                            <h4 className="text-3xl font-bold mb-6 relative z-10">{t('landing.about.why_title')}</h4>
                            <ul className="space-y-6 relative z-10">
                                {[
                                    '30% average cost reduction in first year',
                                    'Dedicated implementation support',
                                    'Scalable from small towns to major cities'
                                ].map((item, i) => (
                                    <li key={i} className="flex items-start gap-4">
                                        <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 mt-1">✓</div>
                                        <span className="text-lg font-medium">{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Testimonials */}
            <section className="py-32 px-6 bg-gray-50 dark:bg-gray-800/50 transition-colors">
                <div className="max-w-7xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-center mb-20"
                    >
                        <h3 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6">
                            Trusted by Leading Municipalities
                        </h3>
                    </motion.div>

                    <div className="grid md:grid-cols-2 gap-10">
                        {[
                            {
                                quote: "EcoWaste Manager transformed our operations. We've reduced fuel consumption by 25% and improved citizen satisfaction dramatically.",
                                author: "Maria Santos",
                                role: "Director of Public Works, Greenville",
                            },
                            {
                                quote: "The real-time monitoring and route optimization have been game-changers. Our teams are more efficient, and costs are down.",
                                author: "John Mitchell",
                                role: "City Manager, Riverside Municipality",
                            },
                        ].map((testimonial, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: i * 0.2 }}
                                className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-3xl p-10 shadow-lg hover:shadow-xl transition-all"
                            >
                                <p className="text-xl text-gray-700 dark:text-gray-300 mb-8 italic leading-relaxed">"{testimonial.quote}"</p>
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-300 font-bold text-xl">
                                        {testimonial.author.charAt(0)}
                                    </div>
                                    <div>
                                        <div className="font-bold text-gray-900 dark:text-white text-lg">{testimonial.author}</div>
                                        <div className="text-sm text-gray-500 dark:text-gray-400">{testimonial.role}</div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Contact Form */}
            <section id="contact" className="py-32 px-6 bg-white dark:bg-gray-900 transition-colors">
                <div className="max-w-5xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-center mb-20"
                    >
                        <h3 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6">
                            {t('landing.contact.title')}
                        </h3>
                        <p className="text-xl text-gray-600 dark:text-gray-400">
                            {t('landing.contact.subtitle')}
                        </p>
                    </motion.div>

                    <div className="grid md:grid-cols-2 gap-16">
                        <motion.div
                            initial={{ opacity: 0, x: -30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                        >
                            <h4 className="text-2xl font-bold text-gray-900 dark:text-white mb-8">{t('landing.contact.get_in_touch')}</h4>
                            <div className="space-y-8">
                                <div className="flex items-start gap-5">
                                    <div className="bg-green-100 p-3 rounded-xl">
                                        <Mail className="w-6 h-6 text-green-600" />
                                    </div>
                                    <div>
                                        <div className="font-bold text-gray-900 dark:text-white text-lg mb-1">{t('landing.contact.email')}</div>
                                        <div className="text-gray-600 dark:text-gray-400">contact@ecowaste-manager.com</div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-5">
                                    <div className="bg-green-100 p-3 rounded-xl">
                                        <Phone className="w-6 h-6 text-green-600" />
                                    </div>
                                    <div>
                                        <div className="font-bold text-gray-900 dark:text-white text-lg mb-1">{t('landing.contact.phone')}</div>
                                        <div className="text-gray-600 dark:text-gray-400">+1 (555) 123-4567</div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-5">
                                    <div className="bg-green-100 p-3 rounded-xl">
                                        <MapPin className="w-6 h-6 text-green-600" />
                                    </div>
                                    <div>
                                        <div className="font-bold text-gray-900 dark:text-white text-lg mb-1">{t('landing.contact.location')}</div>
                                        <div className="text-gray-600 dark:text-gray-400">Smart City Innovation Hub, Floor 12</div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>

                        <motion.form
                            initial={{ opacity: 0, x: 30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            onSubmit={handleSubmit}
                            className="space-y-5 bg-gray-50 dark:bg-gray-800 p-8 rounded-3xl border border-gray-100 dark:border-gray-700 transition-colors"
                        >
                            <input
                                type="text"
                                placeholder="Your Name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="w-full px-5 py-4 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-400 transition-all"
                                required
                            />
                            <input
                                type="email"
                                placeholder="Email Address"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                className="w-full px-5 py-4 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-400 transition-all"
                                required
                            />
                            <input
                                type="text"
                                placeholder="Municipality Name"
                                value={formData.municipality}
                                onChange={(e) => setFormData({ ...formData, municipality: e.target.value })}
                                className="w-full px-5 py-4 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-400 transition-all"
                                required
                            />
                            <textarea
                                placeholder="Tell us about your needs..."
                                value={formData.message}
                                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                rows={4}
                                className="w-full px-5 py-4 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-green-500 outline-none resize-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-400 transition-all"
                                required
                            />
                            <button
                                type="submit"
                                className="w-full px-8 py-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-green-600/20 flex items-center justify-center gap-2 transform hover:-translate-y-1"
                            >
                                Schedule Demo <ArrowRight size={20} />
                            </button>
                        </motion.form>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-gray-900 text-white py-16 px-6 border-t border-gray-800">
                <div className="max-w-7xl mx-auto text-center">
                    <div className="flex items-center justify-center gap-3 mb-6">
                        <div className="bg-green-600 p-2.5 rounded-xl">
                            <Recycle className="w-6 h-6 text-white" strokeWidth={2.5} />
                        </div>
                        <span className="text-2xl font-bold">EcoWaste Manager</span>
                    </div>
                    <p className="text-gray-400 mb-8 max-w-md mx-auto">Building smarter, cleaner cities through intelligent waste management</p>
                    <div className="text-sm text-gray-600 pt-8 border-t border-gray-800">
                        © 2024 EcoWaste Manager. All rights reserved. | Academic Research Project
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;
