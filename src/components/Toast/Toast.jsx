import { useState, useEffect, createContext, useContext, useRef } from 'react';
import './Toast.css';

// Toast types
export const TOAST_TYPES = {
    SUCCESS: 'success',
    ERROR: 'error',
    WARNING: 'warning',
    INFO: 'info',
    LOADING: 'loading'
};

// Toast icons
const icons = {
    [TOAST_TYPES.SUCCESS]: '✅',
    [TOAST_TYPES.ERROR]: '❌',
    [TOAST_TYPES.WARNING]: '⚠️',
    [TOAST_TYPES.INFO]: 'ℹ️',
    [TOAST_TYPES.LOADING]: '⏳'
};

// Individual Toast Item
const ToastItem = ({ id, type, message, duration, onClose }) => {
    const [isExiting, setIsExiting] = useState(false);
    const autoCloseTimerRef = useRef(null);
    // This handles the exit sequence
    const triggerExit = () => {
        if (isExiting) return; // Prevent double triggers
        setIsExiting(true);

        // Wait for CSS animation (300ms) before telling Provider to delete it
        setTimeout(() => {
            onClose(id);
        }, 300);
    };

    useEffect(() => {
        if (type === TOAST_TYPES.LOADING || duration === Infinity) return;

        autoCloseTimerRef.current = setTimeout(() => {
            triggerExit();
        }, duration);

        return () => {
            if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
        };
    }, [duration, type]);

    const handleManualClose = () => {
        if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
        triggerExit();
    };

    return (
        <div className={`toast-item toast-${type} ${isExiting ? 'toast-exit' : 'toast-enter'}`}>
            <div className="toast-icon">{icons[type]}</div>
            <div className="toast-content">
                <div className="toast-message">{message}</div>
                {type === TOAST_TYPES.LOADING && <div className="toast-loading-spinner"></div>}
            </div>
            <button className="toast-close-btn" onClick={handleManualClose}>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" class="bi bi-x" viewBox="0 0 16 16">
                    <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708" />
                </svg>
            </button>
        </div>
    );
};

// Toast Context
const ToastContext = createContext(null);

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within ToastProvider');
    }
    return context;
};

// Toast Provider
export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const addToast = (type, message, options = {}) => {
        const id = Date.now() + Math.random();
        const newToast = {
            id,
            type,
            message,
            duration: options.duration || 4000,
        };

        setToasts(prev => [...prev, newToast]);

        // Auto remove for non-loading toasts
        if (type !== TOAST_TYPES.LOADING) {
            setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== id));
            }, options.duration || 4000);
        }

        return id;
    };

    const removeToast = (id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    const clearAll = () => {
        setToasts([]);
    };

    const updateToast = (id, newMessage) => {
        setToasts(prev => prev.map(t =>
            t.id === id ? { ...t, message: newMessage } : t
        ));
    };

    const toastMethods = {
        success: (message, options) => addToast(TOAST_TYPES.SUCCESS, message, options),
        error: (message, options) => addToast(TOAST_TYPES.ERROR, message, options),
        warning: (message, options) => addToast(TOAST_TYPES.WARNING, message, options),
        info: (message, options) => addToast(TOAST_TYPES.INFO, message, options),
        loading: (message, options) => addToast(TOAST_TYPES.LOADING, message, { ...options, duration: Infinity }),
        dismiss: removeToast,
        dismissAll: clearAll,
        update: updateToast
    };

    return (
        <ToastContext.Provider value={toastMethods}>
            {children}
            <div className="toast-container">
                {toasts.map(toast => (
                    <ToastItem
                        key={toast.id}
                        id={toast.id}
                        type={toast.type}
                        message={toast.message}
                        duration={toast.duration}
                        onClose={removeToast}
                    />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

// Create a global toast object for non-React usage
let globalToast = null;

export const setGlobalToast = (toast) => {
    globalToast = toast;
};

export const toast = {
    success: (message, options) => globalToast?.success(message, options),
    error: (message, options) => globalToast?.error(message, options),
    warning: (message, options) => globalToast?.warning(message, options),
    info: (message, options) => globalToast?.info(message, options),
    loading: (message, options) => globalToast?.loading(message, options),
    dismiss: (id) => globalToast?.dismiss(id),
    dismissAll: () => globalToast?.dismissAll(),
    update: (id, message) => globalToast?.update(id, message)
};