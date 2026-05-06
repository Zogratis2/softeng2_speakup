import { TOAST_TYPES } from './Toast';

let toastId = 0;
let listeners = [];
let container = null;

export const toast = {
    success: (message, options = {}) => {
        return addToast(TOAST_TYPES.SUCCESS, message, options);
    },
    error: (message, options = {}) => {
        return addToast(TOAST_TYPES.ERROR, message, options);
    },
    warning: (message, options = {}) => {
        return addToast(TOAST_TYPES.WARNING, message, options);
    },
    info: (message, options = {}) => {
        return addToast(TOAST_TYPES.INFO, message, options);
    },
    loading: (message, options = {}) => {
        return addToast(TOAST_TYPES.LOADING, message, { ...options, duration: Infinity });
    },
    dismiss: (id) => {
        listeners.forEach(listener => listener.dismiss(id));
    },
    dismissAll: () => {
        listeners.forEach(listener => listener.dismissAll());
    }
};

const addToast = (type, message, options = {}) => {
    const id = toastId++;
    const toastData = {
        id,
        type,
        message,
        duration: options.duration || 4000,
        onClose: options.onClose
    };

    listeners.forEach(listener => listener.add(toastData));
    return id;
};

export const ToastManager = {
    subscribe: (listener) => {
        listeners.push(listener);
        return () => {
            listeners = listeners.filter(l => l !== listener);
        };
    },
    getContainer: () => container,
    setContainer: (ref) => { container = ref; }
};