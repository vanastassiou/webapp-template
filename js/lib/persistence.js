/**
 * localStorage persistence with versioned migrations
 */

import { STORAGE } from './constants.js';

/**
 * Save state to localStorage
 * @param {string} domainId - Domain identifier for namespacing
 * @param {Object} stateData - State data to save
 * @returns {boolean} True if saved successfully
 */
export function saveState(domainId, stateData) {
    try {
        const key = `${STORAGE.KEY_PREFIX}${domainId}`;
        const dataToSave = {
            version: STORAGE.VERSION,
            saved: new Date().toISOString(),
            ...serializeState(stateData)
        };
        localStorage.setItem(key, JSON.stringify(dataToSave));
        return true;
    } catch (e) {
        console.warn('Failed to save state:', e);
        return false;
    }
}

/**
 * Restore state from localStorage
 * @param {string} domainId - Domain identifier for namespacing
 * @returns {Object|null} Restored state or null if not found
 */
export function restoreState(domainId) {
    try {
        const key = `${STORAGE.KEY_PREFIX}${domainId}`;
        const saved = localStorage.getItem(key);
        if (!saved) return null;

        const data = JSON.parse(saved);
        // Handle version migrations here if needed
        return deserializeState(data);
    } catch (e) {
        console.warn('Failed to restore state:', e);
        return null;
    }
}

/**
 * Clear saved state for a domain
 * @param {string} domainId - Domain identifier
 * @returns {boolean} True if cleared successfully
 */
export function clearSavedState(domainId) {
    try {
        const key = `${STORAGE.KEY_PREFIX}${domainId}`;
        localStorage.removeItem(key);
        return true;
    } catch (e) {
        console.warn('Failed to clear state:', e);
        return false;
    }
}

/**
 * List all saved domain states
 * @returns {Array} Array of domain IDs with saved state
 */
export function listSavedStates() {
    const domains = [];
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith(STORAGE.KEY_PREFIX)) {
                domains.push(key.substring(STORAGE.KEY_PREFIX.length));
            }
        }
    } catch (e) {
        console.warn('Failed to list saved states:', e);
    }
    return domains;
}

/**
 * Serialize state for storage
 * Converts Sets to arrays and handles special types
 * @param {Object} state - State object
 * @returns {Object} Serializable state
 */
export function serializeState(state) {
    const serialized = {};
    for (const [key, value] of Object.entries(state)) {
        if (value instanceof Set) {
            serialized[key] = Array.from(value);
            serialized[`_${key}_isSet`] = true;
        } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            // Skip complex objects that shouldn't be persisted (like databases)
            if (key.endsWith('Database') || key.endsWith('Data')) {
                continue;
            }
            serialized[key] = value;
        } else {
            serialized[key] = value;
        }
    }
    return serialized;
}

/**
 * Deserialize state from storage
 * Converts arrays back to Sets where marked
 * @param {Object} data - Stored data
 * @returns {Object} Deserialized state
 */
export function deserializeState(data) {
    const deserialized = {};
    for (const [key, value] of Object.entries(data)) {
        // Skip version and metadata
        if (key === 'version' || key === 'saved') continue;
        // Skip Set markers
        if (key.startsWith('_') && key.endsWith('_isSet')) continue;

        // Check if this was a Set
        if (data[`_${key}_isSet`] && Array.isArray(value)) {
            deserialized[key] = new Set(value);
        } else {
            deserialized[key] = value;
        }
    }
    return deserialized;
}

/**
 * Auto-save on state changes
 * @param {Object} state - Reactive state object
 * @param {string} domainId - Domain identifier
 * @param {Object} options - { debounceMs, include, exclude }
 * @returns {Function} Unsubscribe function
 */
export function enableAutoSave(state, domainId, options = {}) {
    const {
        debounceMs = 1000,
        include = null,  // Array of keys to save, null = use default filtering
        exclude = []     // Additional keys to skip
    } = typeof options === 'number' ? { debounceMs: options } : options;

    let timeoutId = null;

    const unsubscribe = state.subscribeAll(() => {
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
            // Filter state before saving
            const stateToSave = filterStateForSave(state._state, include, exclude);
            saveState(domainId, stateToSave);
        }, debounceMs);
    });

    return () => {
        if (timeoutId) clearTimeout(timeoutId);
        unsubscribe();
    };
}

/**
 * Filter state properties for saving
 * Excludes database/loaded data by default
 * @param {Object} stateData - Full state object
 * @param {Array|null} include - Keys to include (null = all except excluded)
 * @param {Array} exclude - Additional keys to exclude
 * @returns {Object} Filtered state
 */
function filterStateForSave(stateData, include, exclude) {
    const excludeSet = new Set(exclude);

    // Default patterns to exclude (loaded data, not user data)
    const defaultExcludePatterns = ['Database', 'Data', 'Schemas'];

    const result = {};
    for (const [key, value] of Object.entries(stateData)) {
        // Skip if explicitly excluded
        if (excludeSet.has(key)) continue;

        // If include list provided, only include those keys
        if (include !== null && !include.includes(key)) continue;

        // Skip keys matching default exclude patterns
        if (include === null) {
            const matchesPattern = defaultExcludePatterns.some(pattern =>
                key.endsWith(pattern)
            );
            if (matchesPattern) continue;
        }

        result[key] = value;
    }

    return result;
}
