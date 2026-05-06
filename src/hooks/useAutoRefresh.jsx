// hooks/useAutoRefresh.js
import { useEffect, useRef } from 'react';

// Auto-refresh hook: if isLoading stays true for too long, reload the page.
// Intentionally does NOT use useToast to avoid hook-ordering issues when
// rendered inside the SplashScreen (which mounts before the Toast provider
// has initialised its singleton).
export const useAutoRefresh = (isLoading, timeout = 10000) => {
    const timeoutRef = useRef(null);
    const refreshAttempts = useRef(0);

    useEffect(() => {
        if (isLoading) {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);

            timeoutRef.current = setTimeout(() => {
                refreshAttempts.current++;

                if (refreshAttempts.current >= 3) {
                    refreshAttempts.current = 0;
                    console.error('Unable to load page after 3 attempts. Please check your connection.');
                } else {
                    console.warn('Loading is taking too long. Refreshing...');
                    window.location.reload();
                }
            }, timeout);
        } else {
            refreshAttempts.current = 0;
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        }

        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [isLoading, timeout]);
};
