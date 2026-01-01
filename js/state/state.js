/**
 * Proxy-based reactive state management
 * Provides centralized state with automatic change notifications
 */

/**
 * Create a reactive state object that notifies subscribers on changes
 * @param {Object} initialState - Initial state values
 * @returns {Object} Reactive state proxy with subscribe/unsubscribe methods
 */
function createReactiveState(initialState) {
    const subscribers = new Map(); // key -> Set of callbacks
    const state = { ...initialState };

    /**
     * Subscribe to changes on a specific key
     * @param {string} key - State key to watch
     * @param {Function} callback - Called with (newValue, oldValue, key)
     * @returns {Function} Unsubscribe function
     */
    function subscribe(key, callback) {
        if (!subscribers.has(key)) {
            subscribers.set(key, new Set());
        }
        subscribers.get(key).add(callback);

        // Return unsubscribe function
        return () => subscribers.get(key)?.delete(callback);
    }

    /**
     * Subscribe to all state changes
     * @param {Function} callback - Called with (newValue, oldValue, key)
     * @returns {Function} Unsubscribe function
     */
    function subscribeAll(callback) {
        return subscribe('*', callback);
    }

    /**
     * Notify subscribers of a change
     * @param {string} key - Changed key
     * @param {*} newValue - New value
     * @param {*} oldValue - Previous value
     */
    function notify(key, newValue, oldValue) {
        // Notify key-specific subscribers
        subscribers.get(key)?.forEach(cb => cb(newValue, oldValue, key));
        // Notify wildcard subscribers
        subscribers.get('*')?.forEach(cb => cb(newValue, oldValue, key));
    }

    // Create proxy for reactive access
    const proxy = new Proxy(state, {
        get(target, prop) {
            // Expose subscribe methods
            if (prop === 'subscribe') return subscribe;
            if (prop === 'subscribeAll') return subscribeAll;
            if (prop === '_state') return { ...target }; // Snapshot for debugging

            return target[prop];
        },

        set(target, prop, value) {
            const oldValue = target[prop];

            // Only notify if value actually changed
            // Handle Sets specially since JSON.stringify(Set) returns "{}"
            let hasChanged;
            if (value instanceof Set && oldValue instanceof Set) {
                hasChanged = value.size !== oldValue.size ||
                    [...value].some(v => !oldValue.has(v));
            } else {
                const oldJson = JSON.stringify(oldValue);
                const newJson = JSON.stringify(value);
                hasChanged = oldJson !== newJson;
            }

            if (hasChanged) {
                target[prop] = value;
                notify(prop, value, oldValue);
            }

            return true;
        }
    });

    return proxy;
}

// ============================================
// State Helpers
// ============================================

/**
 * Create a toggle lock function for a given state key
 * @param {Object} stateObj - The state object
 * @param {string} stateKey - The state property holding the Set of locks
 * @returns {Function} Toggle function that takes an index
 */
export function createToggleLock(stateObj, stateKey) {
    return (index) => {
        const newLocks = new Set(stateObj[stateKey]);
        if (newLocks.has(index)) {
            newLocks.delete(index);
        } else {
            newLocks.add(index);
        }
        stateObj[stateKey] = newLocks;
    };
}

/**
 * Adjust lock indices after removing an item at a given index
 * @param {Set} locksSet - Current set of locked indices
 * @param {number} removedIndex - Index that was removed
 * @returns {Set} New set with adjusted indices
 */
export function adjustIndicesAfterRemoval(locksSet, removedIndex) {
    const newLocks = new Set();
    for (const lockedIndex of locksSet) {
        if (lockedIndex < removedIndex) {
            newLocks.add(lockedIndex);
        } else if (lockedIndex > removedIndex) {
            newLocks.add(lockedIndex - 1);
        }
        // If lockedIndex === removedIndex, it's removed (not added to new set)
    }
    return newLocks;
}

// ============================================
// Application State
// ============================================

export const state = createReactiveState({
    // Recipe state
    recipe: [],              // Array of {id, percentage}
    recipeLocks: new Set(),  // Set of indices with locked percentages

    // Data (loaded from JSON)
    materialsDatabase: {},      // Materials with properties
    glossaryData: {},           // Educational definitions
    tooltipsData: {},           // UI help text
    sourcesData: {},            // Reference sources
    formulasData: {},           // Calculation formulas documentation
    proceduresData: {},         // Step-by-step procedures

    // UI state
    excludedMaterials: [],   // Materials excluded from optimizer
    currentUnit: 'metric',   // 'metric' or 'imperial'
    currentMode: 'manual',   // 'manual', 'optimizer', 'profile'

    // Domain ID (set by domain registration)
    domainId: null
});

// ============================================
// Convenience Methods
// ============================================

import { DEFAULTS } from '../lib/constants.js';

/**
 * Add a material to the recipe
 * @param {string} id - Material id (kebab-case key)
 * @param {number} percentage - Initial percentage
 * @returns {boolean} True if added, false if already exists
 */
export function addMaterialToRecipe(id, percentage = DEFAULTS.MATERIAL_PERCENTAGE) {
    if (state.recipe.some(item => item.id === id)) {
        return false;
    }
    state.recipe = [...state.recipe, { id, percentage }];
    return true;
}

/**
 * Remove a material from the recipe by index
 * @param {number} index - Index to remove
 */
export function removeMaterialFromRecipe(index) {
    const newRecipe = [...state.recipe];
    newRecipe.splice(index, 1);
    state.recipe = newRecipe;

    // Adjust lock indices
    state.recipeLocks = adjustIndicesAfterRemoval(state.recipeLocks, index);
}

/**
 * Update a material's percentage in the recipe
 * @param {number} index - Material index
 * @param {number} percentage - New percentage
 */
export function updateMaterialPercentage(index, percentage) {
    const newRecipe = [...state.recipe];
    newRecipe[index] = { ...newRecipe[index], percentage: parseFloat(percentage) || 0 };
    state.recipe = newRecipe;
}

/**
 * Toggle lock on a recipe item
 */
export function toggleRecipeLock(index) {
    createToggleLock(state, 'recipeLocks')(index);
}

/**
 * Clear the entire recipe
 */
export function clearRecipe() {
    state.recipe = [];
    state.recipeLocks = new Set();
}

/**
 * Get total percentage of recipe
 * @returns {number} Total percentage
 */
export function getTotalPercentage() {
    return state.recipe.reduce((sum, item) => sum + item.percentage, 0);
}

/**
 * Add a material to the exclusion list
 * @param {string} id - Material id
 */
export function addExclusion(id) {
    if (!id || state.excludedMaterials.includes(id)) return;
    state.excludedMaterials = [...state.excludedMaterials, id];
}

/**
 * Remove a material from the exclusion list
 * @param {string} id - Material id
 */
export function removeExclusion(id) {
    state.excludedMaterials = state.excludedMaterials.filter(m => m !== id);
}

/**
 * Get locked materials from recipe
 * @returns {Array} Array of {id, percentage} for locked items
 */
export function getLockedMaterials() {
    return [...state.recipeLocks]
        .filter(i => i < state.recipe.length)
        .map(i => state.recipe[i]);
}

export { createReactiveState };
