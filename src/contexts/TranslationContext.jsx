// contexts/TranslationContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';

// Translation files - you can import these or fetch them
import enTranslations from '../locales/en/en.json';
import esTranslations from '../locales/es/es.json';
import frTranslations from '../locales/fr/fr.json';
import deTranslations from '../locales/de/de.json';
import itTranslations from '../locales/it/it.json';
import iaTranslations from "../locales/ia/ia.json";
import krTranslations from "../locales/kr/kr.json";
import cnTranslations from "../locales/cn/cn.json";
import jpTranslations from "../locales/jp/jp.json";
import tlTranslations from "../locales/tl/tl.json";
import arTranslations from '../locales/ar/ar.json';
import heTranslations from "../locales/he/he.json";
import ptTranslations from "../locales/pt/pt.json";
import ruTranslations from "../locales/ru/ru.json";
import ukTranslations from "../locales/uk/uk.json";

// Define all available languages
const translations = {
    en: enTranslations,
    es: esTranslations,
    fr: frTranslations,
    de: deTranslations,
    it: itTranslations,
    ia: iaTranslations,
    kr: krTranslations,
    cn: cnTranslations,
    jp: jpTranslations,
    tl: tlTranslations,
    ar: arTranslations,
    he: heTranslations,
    pt: ptTranslations,
    ru: ruTranslations,
    uk: ukTranslations,
};

// Language metadata
const languageMetadata = {
    en: {
        code: 'en',
        name: 'English',
        nativeName: 'English',
        flag: '🇺🇸',
        direction: 'ltr',
        dateFormat: 'en-US'
    },
    es: {
        code: 'es',
        name: 'Spanish',
        nativeName: 'Español',
        flag: '🇲🇽',
        direction: 'ltr',
        dateFormat: 'es-ES'
    },
    pt: {
        code: 'pt',
        name: 'Portuguese',
        nativeName: 'Português',
        flag: '🇧🇷',
        direction: 'ltr',
        dateFormat: 'pt-BR'
    },
    fr: {
        code: 'fr',
        name: 'French',
        nativeName: 'Français',
        flag: '🇫🇷',
        direction: 'ltr',
        dateFormat: 'fr-FR'
    },
    de: {
        code: 'de',
        name: 'German',
        nativeName: 'Deutsch',
        flag: '🇩🇪',
        direction: 'ltr',
        dateFormat: 'de-DE'
    },
    it: {
        code: 'it',
        name: 'Italian',
        nativeName: 'Italiano',
        flag: '🇮🇹',
        direction: 'ltr',
        dateFormat: 'it-IT'
    },
    tl: {
        code: 'tl',
        name: 'Filipino',
        nativeName: 'Wikang Filipino',
        flag: '🇵🇭',
        direction: 'ltr',
        dateFormat: 'tl-PH'
    },
    kr: {
        code: 'kr',
        name: 'Korean',
        nativeName: '한국인',
        flag: '🇰🇷',
        direction: 'ltr',
        dateFormat: 'kr-SK'
    },
    cn: {
        code: 'cn',
        name: 'Chinese',
        nativeName: '한국인',
        flag: '🇨🇳',
        direction: 'ltr',
        dateFormat: 'cn-CN'
    },
    jp: {
        code: 'jp',
        name: 'Japanese',
        nativeName: '日本語',
        flag: '🇯🇵',
        direction: 'ltr',
        dateFormat: 'jp-JP'
    },
    ru: {
        code: 'ru',
        name: 'Russian',
        nativeName: 'Русский',
        flag: '🇷🇺',
        direction: 'ltr',
        dateFormat: 'ru-RU'
    },
    uk: {
        code: 'uk',
        name: 'Ukrainian',
        nativeName: 'українська',
        flag: '🇺🇦',
        direction: 'ltr',
        dateFormat: 'uk-UK'
    },
    ar: {
        code: 'ar',
        name: 'Arabic',
        nativeName: 'العربية',
        flag: '🇸🇦',
        direction: 'rtl',
        dateFormat: 'ar-SA'
    },
    he: {
        code: 'he',
        name: 'Hebrew',
        nativeName: 'עִברִית',
        flag: '✡️',
        direction: 'rtl',
        dateFormat: 'he-IS'
    },
};

// Helper function to get nested object values by dot notation
const getNestedValue = (obj, path) => {
    if (!path) return obj;

    const keys = path.split('.');
    let current = obj;

    for (const key of keys) {
        if (current && typeof current === 'object' && key in current) {
            current = current[key];
        } else {
            return null; // Key not found
        }
    }

    return current;
};

// Create the context
export const TranslationContext = createContext();

// Provider component
export function TranslationProvider({ children }) {
    // Get saved language from localStorage or default to English
    const getInitialLanguage = () => {
        const savedLanguage = localStorage.getItem('app-language');
        if (savedLanguage && translations[savedLanguage]) {
            return savedLanguage;
        }

        // Detect browser language
        const browserLang = navigator.language.split('-')[0];
        if (translations[browserLang]) {
            return browserLang;
        }

        return 'en'; // Default fallback
    };

    const [language, setLanguage] = useState(getInitialLanguage());
    const [translationsData, setTranslationsData] = useState(translations[language]);

    // Update HTML direction when language changes
    useEffect(() => {
        const metadata = languageMetadata[language];
        if (metadata) {
            document.documentElement.dir = metadata.direction;
            document.documentElement.lang = language;
            document.body.classList.remove('ltr', 'rtl');
            document.body.classList.add(metadata.direction);
        }

        // Save to localStorage
        localStorage.setItem('app-language', language);

        // Update translations data
        setTranslationsData(translations[language]);
    }, [language]);

    // Translation function
    const t = (key, params = {}) => {
        // Get the translation string
        let translation = getNestedValue(translationsData, key);

        // If translation not found, return the key itself
        if (translation === null || translation === undefined) {
            console.warn(`Translation missing for key: ${key}`);
            return key;
        }

        // Handle pluralization if count is provided
        if (params.count !== undefined && typeof translation === 'object') {
            const count = params.count;
            const pluralForm = getPluralForm(count, language);
            translation = translation[pluralForm] || translation.other || translation;
        }

        // Handle string translations
        if (typeof translation === 'string') {
            // Replace parameters like {{name}}
            return translation.replace(/{{\s*([^}\s]+)\s*}}/g, (match, paramName) => {
                return params[paramName] !== undefined ? params[paramName] : match;
            });
        }

        // If we got an object and no count, return as is or stringify
        if (typeof translation === 'object') {
            return JSON.stringify(translation);
        }

        return translation;
    };

    // Helper function to check if a translation exists
    const exists = (key) => {
        const translation = getNestedValue(translationsData, key);
        return translation !== null && translation !== undefined;
    };

    // Change language function
    const changeLanguage = (newLanguage) => {
        if (translations[newLanguage]) {
            setLanguage(newLanguage);
            location.reload();
            return true;
        }
        return false;
    };

    // Get current language metadata
    const getCurrentLanguageMetadata = () => {
        return languageMetadata[language];
    };

    // Get all available languages
    const getAvailableLanguages = () => {
        return Object.keys(translations).map(code => ({
            code,
            ...languageMetadata[code]
        }));
    };

    const value = {
        language,
        t,
        exists,
        changeLanguage,
        getCurrentLanguageMetadata,
        getAvailableLanguages,
        direction: languageMetadata[language]?.direction || 'ltr',
        isRTL: languageMetadata[language]?.direction === 'rtl'
    };

    return (
        <TranslationContext.Provider value={value}>
            {children}
        </TranslationContext.Provider>
    );
}

// Custom hook to use translations
export function useTranslation() {
    const context = useContext(TranslationContext);
    if (!context) {
        throw new Error('useTranslation must be used within a TranslationProvider');
    }
    return context;
}

// Pluralization helper
function getPluralForm(count, language) {
    // Simple pluralization rules
    // You can expand this based on language rules
    switch (language) {
        case 'ar':
            // Arabic has 6 forms
            if (count === 0) return 'zero';
            if (count === 1) return 'one';
            if (count === 2) return 'two';
            if (count >= 3 && count <= 10) return 'few';
            return 'many';

        case 'ru':
        case 'uk':
            // Russian/Ukrainian have 4 forms
            const lastDigit = count % 10;
            const lastTwo = count % 100;
            if (lastDigit === 1 && lastTwo !== 11) return 'one';
            if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return 'few';
            return 'many';

        case 'fr':
            // French treats 0 as plural
            if (count === 0 || count > 1) return 'plural';
            return 'one';

        default:
            // Default English-like rules
            if (count === 1) return 'one';
            return 'other';
    }
}