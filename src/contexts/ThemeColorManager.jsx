// ThemeColorManager.jsx
import { useEffect } from 'react';
import { useTheme } from './ThemeContext';

const ThemeColorManager = () => {
    const { theme } = useTheme();

    useEffect(() => {
        // Get the meta tag or create it if it doesn't exist
        let metaThemeColor = document.querySelector('meta[name="theme-color"]');

        if (!metaThemeColor) {
            metaThemeColor = document.createElement('meta');
            metaThemeColor.setAttribute('name', 'theme-color');
            document.head.appendChild(metaThemeColor);
        }

        // Set colors based on theme
        const colors = {
            light: {
                // Safari top bar color (can match your navbar)
                default: '#ffffff',
                // Or match your primary color
                primary: '#3071B3',
                // Or use a custom color
                accent: '#9eceff'
            },
            dark: {
                default: '#000000',
                primary: '#275C91',
                accent: '#1C1C1C'
            }
        };

        // Choose which color to use
        // Option 1: Match your navbar
        const navbarColor = getComputedStyle(document.documentElement)
            .getPropertyValue('--sticky-bars')
            .trim();

        metaThemeColor.setAttribute('content', navbarColor || colors[theme].default);

        // Option 2: Use a specific color for each theme
        // metaThemeColor.setAttribute('content', colors[theme].accent);

    }, [theme]);

    return null; // This component doesn't render anything
};

export default ThemeColorManager;