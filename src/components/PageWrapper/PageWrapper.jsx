// PageWrapper.jsx
import React, { useEffect } from 'react';
import { useTheme } from "../../contexts/ThemeContext";

const PageWrapper = ({ page, customColors, children }) => {
    const { setPage, theme } = useTheme();

    useEffect(() => {
        // Set the page when component mounts
        setPage(page, customColors);

        // Optional: Add page-specific class to body
        document.body.classList.add(`page-${page}`);

        return () => {
            // Cleanup when page unmounts
            document.body.classList.remove(`page-${page}`);
            // Reset to default page
            setPage('default');
        };
    }, [page, customColors, setPage]);

    return (
        <div className={`page-container page-${page}`}>
            {children}
        </div>
    );
};

export default PageWrapper;