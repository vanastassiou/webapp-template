/**
 * DOM utility functions for the recipe template UI
 * Provides safe element access, batch updates, and event delegation
 */

// ============================================
// Element Access
// ============================================

/**
 * Get element by ID with optional warning
 * @param {string} id - Element ID
 * @param {boolean} warn - Whether to warn if not found
 * @returns {HTMLElement|null} Element or null
 */
export function $(id, warn = false) {
    const cleanId = id.startsWith('#') ? id.slice(1) : id;
    const el = document.getElementById(cleanId);
    if (!el && warn) {
        console.warn(`Element not found: ${cleanId}`);
    }
    return el;
}

/**
 * Get element by ID, throw if not found
 * @param {string} id - Element ID
 * @returns {HTMLElement} Element
 * @throws {Error} If element not found
 */
export function $required(id) {
    const cleanId = id.startsWith('#') ? id.slice(1) : id;
    const el = document.getElementById(cleanId);
    if (!el) {
        throw new Error(`Required element not found: ${cleanId}`);
    }
    return el;
}

/**
 * Query selector shorthand
 * @param {string} selector - CSS selector
 * @param {HTMLElement} parent - Parent element (default: document)
 * @returns {HTMLElement|null}
 */
export function $q(selector, parent = document) {
    return parent.querySelector(selector);
}

/**
 * Query selector all shorthand
 * @param {string} selector - CSS selector
 * @param {HTMLElement} parent - Parent element (default: document)
 * @returns {NodeList}
 */
export function $qa(selector, parent = document) {
    return parent.querySelectorAll(selector);
}

// ============================================
// Batch Updates
// ============================================

/**
 * Batch update text content with formatting
 * @param {Array<[string, number, number]>} updates - Array of [elementId, value, decimals]
 */
export function batchUpdateNumbers(updates) {
    updates.forEach(([id, value, decimals = 2]) => {
        const el = $(id);
        if (el) {
            el.textContent = value.toFixed(decimals);
        }
    });
}

/**
 * Toggle a class on an element
 * @param {string} id - Element ID
 * @param {string} className - Class to toggle
 * @param {boolean} force - Force add (true) or remove (false)
 */
export function toggleClass(id, className, force) {
    const el = $(id);
    if (el) {
        el.classList.toggle(className, force);
    }
}

/**
 * Add/remove 'hidden' class and HTML hidden attribute
 * @param {string} id - Element ID
 * @param {boolean} hidden - Whether to hide
 */
export function setHidden(id, hidden) {
    const el = $(id);
    if (!el) return;
    el.classList.toggle('hidden', hidden);
    if (hidden) {
        el.setAttribute('hidden', '');
    } else {
        el.removeAttribute('hidden');
    }
}

/**
 * Add/remove 'open' class (for panels)
 * @param {string} id - Element ID
 * @param {boolean} open - Whether to open
 */
export function setOpen(id, open) {
    toggleClass(id, 'open', open);
}

// ============================================
// Event Delegation
// ============================================

/**
 * Set up an AbortController for a container element
 * @param {HTMLElement} container - Container element
 * @returns {AbortSignal} Signal for the new AbortController
 */
export function setupAbortSignal(container) {
    container._abortController?.abort();
    container._abortController = new AbortController();
    return container._abortController.signal;
}

/**
 * Set up event delegation on a container
 * @param {HTMLElement} container - Container element
 * @param {string} selector - CSS selector for target elements
 * @param {string} eventType - Event type
 * @param {Function} handler - Event handler
 */
export function delegate(container, selector, eventType, handler) {
    container.addEventListener(eventType, (e) => {
        const target = e.target.closest(selector);
        if (target && container.contains(target)) {
            handler(e, target);
        }
    });
}

/**
 * Create keyboard activation handler for Enter/Space
 * @param {Function} callback - Function to call on activation
 * @returns {Function} Event handler
 */
export function onActivate(callback) {
    return (e) => {
        if (e.type === 'click' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            callback(e);
        }
    };
}

// ============================================
// DOM Creation
// ============================================

/**
 * Create element with attributes and children
 * @param {string} tag - Tag name
 * @param {Object} attrs - Attributes
 * @param {Array|string} children - Child elements or text
 * @returns {HTMLElement}
 */
export function createElement(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);

    for (const [key, value] of Object.entries(attrs)) {
        if (key === 'className') {
            el.className = value;
        } else if (key === 'textContent') {
            el.textContent = value;
        } else if (key === 'style' && typeof value === 'object') {
            Object.assign(el.style, value);
        } else if (key.startsWith('on') && typeof value === 'function') {
            el.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (key.startsWith('data-')) {
            // Use setAttribute for data-* attributes to handle hyphenated names correctly
            el.setAttribute(key, value);
        } else {
            el.setAttribute(key, value);
        }
    }

    if (typeof children === 'string') {
        el.textContent = children;
    } else if (Array.isArray(children)) {
        children.forEach(child => {
            if (typeof child === 'string') {
                el.appendChild(document.createTextNode(child));
            } else if (child instanceof Node) {
                el.appendChild(child);
            }
        });
    }

    return el;
}

// ============================================
// Select Helpers
// ============================================

/**
 * Populate a select element with sorted options
 * @param {HTMLSelectElement} selectElement - Select element
 * @param {Object} entries - Object of {id: {name: string, ...}}
 * @param {Set|Array} excludeIds - IDs to exclude
 * @param {Function} filterFn - Optional filter function
 */
export function populateSelect(selectElement, entries, excludeIds = new Set(), filterFn = null) {
    // Clear existing options (keep placeholder)
    while (selectElement.options.length > 1) {
        selectElement.remove(1);
    }

    const excluded = excludeIds instanceof Set ? excludeIds : new Set(excludeIds);

    const sorted = Object.entries(entries)
        .filter(([id, data]) => !excluded.has(id) && (!filterFn || filterFn(id, data)))
        .sort((a, b) => a[1].name.localeCompare(b[1].name));

    sorted.forEach(([id, data]) => {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = data.name;
        selectElement.appendChild(option);
    });
}

// ============================================
// Formatting
// ============================================

/**
 * Format items into a prose list with Oxford comma
 * @param {Array} items - Items to format
 * @param {Function} formatter - Function to format each item
 * @returns {string} Formatted prose list
 */
export function formatProseList(items, formatter) {
    if (items.length === 0) return '';
    const parts = items.map(formatter);
    if (parts.length === 1) return parts[0];
    if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
    const last = parts.pop();
    return `${parts.join(', ')}, and ${last}`;
}

/**
 * Parse float with fallback
 * @param {string} value - Value to parse
 * @param {number} fallback - Fallback value
 * @returns {number}
 */
export function parseFloatOr(value, fallback = 0) {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? fallback : parsed;
}

/**
 * Parse int with fallback
 * @param {string} value - Value to parse
 * @param {number} fallback - Fallback value
 * @returns {number}
 */
export function parseIntOr(value, fallback = 0) {
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? fallback : parsed;
}

// ============================================
// Positioning
// ============================================

/**
 * Position an element relative to an anchor, keeping it within viewport
 * @param {HTMLElement} element - Element to position
 * @param {HTMLElement} anchor - Anchor element
 * @param {Object} options - {offsetY, preferBelow}
 */
export function positionNearAnchor(element, anchor, options = {}) {
    const { offsetY = 8, preferBelow = true } = options;

    const anchorRect = anchor.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;

    const originalDisplay = element.style.display;
    element.style.visibility = 'hidden';
    element.style.display = 'block';
    const elementRect = element.getBoundingClientRect();
    element.style.visibility = '';
    element.style.display = originalDisplay;

    let top = preferBelow
        ? anchorRect.bottom + scrollTop + offsetY
        : anchorRect.top + scrollTop - elementRect.height - offsetY;

    let left = anchorRect.left + scrollLeft;

    if (left + elementRect.width > window.innerWidth - 20) {
        left = window.innerWidth - elementRect.width - 20;
    }
    if (left < 10) left = 10;

    if (preferBelow && top + elementRect.height > window.innerHeight + scrollTop - 20) {
        top = anchorRect.top + scrollTop - elementRect.height - offsetY;
    } else if (!preferBelow && top < scrollTop + 20) {
        top = anchorRect.bottom + scrollTop + offsetY;
    }

    element.style.top = `${top}px`;
    element.style.left = `${left}px`;
}

// ============================================
// Accessibility
// ============================================

/**
 * Enable arrow key navigation for a tab list
 * @param {HTMLElement} tablist - Container with role="tablist"
 * @param {Function} onTabChange - Callback when tab changes
 */
export function enableTabArrowNavigation(tablist, onTabChange) {
    tablist.addEventListener('keydown', (e) => {
        const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
        const currentIndex = tabs.findIndex(tab => tab === document.activeElement);

        if (currentIndex === -1) return;

        let newIndex = currentIndex;

        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            newIndex = (currentIndex + 1) % tabs.length;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            newIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        } else if (e.key === 'Home') {
            newIndex = 0;
        } else if (e.key === 'End') {
            newIndex = tabs.length - 1;
        } else {
            return;
        }

        e.preventDefault();
        tabs[newIndex].focus();

        if (onTabChange && newIndex !== currentIndex) {
            onTabChange(tabs[newIndex]);
        }
    });
}

/**
 * Trap focus within a container (for modals/dialogs)
 * @param {HTMLElement} container - Container element
 * @returns {Function} Cleanup function
 */
export function trapFocus(container) {
    const focusableSelectors = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

    const handler = (e) => {
        if (e.key !== 'Tab') return;

        const focusable = Array.from(container.querySelectorAll(focusableSelectors))
            .filter(el => !el.disabled && el.offsetParent !== null);

        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    };

    container.addEventListener('keydown', handler);
    return () => container.removeEventListener('keydown', handler);
}
