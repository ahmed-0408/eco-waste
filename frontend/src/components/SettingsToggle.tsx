import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { Moon, Sun, Languages } from 'lucide-react';

interface SettingsToggleProps {
    className?: string;
    showLabels?: boolean;
}

const SettingsToggle: React.FC<SettingsToggleProps> = ({ className = '', showLabels = false }) => {
    const { language, setLanguage, t } = useLanguage();
    const { theme, toggleTheme } = useTheme();

    return (
        <div className={`flex items-center gap-2 ${className}`}>
            {/* Language Switcher */}
            <button
                onClick={() => setLanguage(language === 'fr' ? 'en' : 'fr')}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 text-gray-700 dark:text-gray-200"
                title={t('common.language')}
            >
                <Languages size={20} />
                <span className="font-medium">{language.toUpperCase()}</span>
            </button>

            {/* Theme Switcher */}
            <button
                onClick={toggleTheme}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-200"
                title={t('common.theme')}
            >
                {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                {showLabels && <span className="ml-2">{theme === 'light' ? t('common.dark') : t('common.light')}</span>}
            </button>
        </div>
    );
};

export default SettingsToggle;
