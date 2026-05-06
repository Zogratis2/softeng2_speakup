import { toast } from '../components/Toast/ToastManager';

// This is a global toast manager
let toastInstance = null;

export const initToast = (toastManager) => {
    toastInstance = toastManager;
};

export const useToast = () => {
    const showToast = {
        success: (message, options = {}) => {
            if (toastInstance) {
                toastInstance.success(message, options);
            } else {
                console.warn('Toast not initialized');
            }
        },
        error: (message, options = {}) => {
            if (toastInstance) {
                toastInstance.error(message, options);
            } else {
                console.warn('Toast not initialized');
            }
        },
        warning: (message, options = {}) => {
            if (toastInstance) {
                toastInstance.warning(message, options);
            } else {
                console.warn('Toast not initialized');
            }
        },
        info: (message, options = {}) => {
            if (toastInstance) {
                toastInstance.info(message, options);
            } else {
                console.warn('Toast not initialized');
            }
        },
        loading: (message, options = {}) => {
            if (toastInstance) {
                return toastInstance.loading(message, options);
            } else {
                console.warn('Toast not initialized');
                return null;
            }
        },
        dismiss: (id) => {
            if (toastInstance && id) {
                toastInstance.dismiss(id);
            }
        },
        dismissAll: () => {
            if (toastInstance) {
                toastInstance.dismissAll();
            }
        }
    };

    return showToast;
};