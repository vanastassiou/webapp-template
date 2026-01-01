/**
 * Toast Notification Component
 * Shows brief, auto-dismissing messages to the user
 */

let toastContainer = null;
let toastTimeout = null;

/**
 * Initialize the toast container
 */
function ensureContainer() {
    if (toastContainer) return;

    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'toast-container';
    toastContainer.setAttribute('role', 'status');
    toastContainer.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastContainer);
}

/**
 * Show a toast notification
 * @param {string} message - Message to display
 * @param {Object} options - { type, duration, action }
 */
export function showToast(message, options = {}) {
    const {
        type = 'info',  // 'info', 'success', 'warning', 'error'
        duration = 3000,
        action = null   // { label: string, callback: function }
    } = options;

    ensureContainer();

    // Clear existing toast
    if (toastTimeout) {
        clearTimeout(toastTimeout);
    }
    toastContainer.innerHTML = '';

    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');

    // Icon based on type
    const icon = getIconForType(type);
    if (icon) {
        const iconSpan = document.createElement('span');
        iconSpan.className = 'toast-icon';
        iconSpan.textContent = icon;
        toast.appendChild(iconSpan);
    }

    // Message
    const messageSpan = document.createElement('span');
    messageSpan.className = 'toast-message';
    messageSpan.textContent = message;
    toast.appendChild(messageSpan);

    // Action button (optional)
    if (action) {
        const actionBtn = document.createElement('button');
        actionBtn.className = 'toast-action';
        actionBtn.textContent = action.label;
        actionBtn.addEventListener('click', () => {
            hideToast();
            action.callback();
        });
        toast.appendChild(actionBtn);
    }

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'toast-close';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Close notification');
    closeBtn.addEventListener('click', hideToast);
    toast.appendChild(closeBtn);

    toastContainer.appendChild(toast);

    // Auto-dismiss
    if (duration > 0) {
        toastTimeout = setTimeout(hideToast, duration);
    }

    // Animate in
    requestAnimationFrame(() => {
        toast.classList.add('toast-visible');
    });
}

/**
 * Hide the current toast
 */
export function hideToast() {
    if (!toastContainer) return;

    const toast = toastContainer.querySelector('.toast');
    if (toast) {
        toast.classList.remove('toast-visible');
        toast.classList.add('toast-hiding');

        setTimeout(() => {
            toastContainer.innerHTML = '';
        }, 200);
    }

    if (toastTimeout) {
        clearTimeout(toastTimeout);
        toastTimeout = null;
    }
}

/**
 * Get icon for toast type
 */
function getIconForType(type) {
    switch (type) {
        case 'success': return '✓';
        case 'warning': return '⚠';
        case 'error': return '✗';
        case 'info': return 'ℹ';
        default: return null;
    }
}

// Convenience functions
export const toast = {
    info: (msg, opts = {}) => showToast(msg, { ...opts, type: 'info' }),
    success: (msg, opts = {}) => showToast(msg, { ...opts, type: 'success' }),
    warning: (msg, opts = {}) => showToast(msg, { ...opts, type: 'warning' }),
    error: (msg, opts = {}) => showToast(msg, { ...opts, type: 'error' })
};
