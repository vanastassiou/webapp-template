/**
 * Main UI Controller
 * Coordinates UI updates and user interactions
 */

import { state } from '../state/state.js';
import domainRegistry from '../core/domainRegistry.js';
import { calculateProperties, evaluateProperties, getTotalPercentage } from '../core/calculator.js';
import { $, $required, populateSelect, delegate } from './helpers.js';
import { renderItemList } from './components/itemRow.js';
import { createPropertySummary } from './components/propertyBar.js';
import { showToast, toast } from './components/toast.js';
import { showInfoPanel } from './panelManager.js';

// ============================================
// Initialization
// ============================================

/**
 * Initialize the UI
 * @param {Object} options - { domainId }
 */
export function initUI(options = {}) {
    const { domainId } = options;

    if (!domainId || !domainRegistry.has(domainId)) {
        console.error('Domain not registered:', domainId);
        return;
    }

    domainRegistry.setActive(domainId);
    state.domainId = domainId;

    // Set up material selector
    setupMaterialSelector();

    // Set up state subscriptions
    setupSubscriptions();

    // Initial render
    renderRecipe();
    renderProperties();

    console.log(`UI initialized for domain: ${domainId}`);
}

/**
 * Set up the material selector dropdown
 */
function setupMaterialSelector() {
    const selector = $('material-selector');
    if (!selector) return;

    // Populate with available materials
    const currentIds = new Set(state.recipe.map(r => r.id));
    populateSelect(selector, state.materialsDatabase, currentIds);

    // Handle selection
    selector.addEventListener('change', (e) => {
        const id = e.target.value;
        if (!id) return;

        addMaterial(id);
        e.target.value = ''; // Reset selector
    });
}

/**
 * Set up state change subscriptions
 */
function setupSubscriptions() {
    // Re-render on recipe changes
    state.subscribe('recipe', () => {
        renderRecipe();
        renderProperties();
        updateMaterialSelector();
    });

    state.subscribe('recipeLocks', () => {
        renderRecipe();
    });

    // Re-render on database changes
    state.subscribe('materialsDatabase', () => {
        updateMaterialSelector();
        renderRecipe();
        renderProperties();
    });
}

// ============================================
// Recipe Management
// ============================================

/**
 * Add a material to the recipe
 * @param {string} id - Material ID
 * @param {number} percentage - Initial percentage
 */
export function addMaterial(id, percentage = 10) {
    if (state.recipe.some(r => r.id === id)) {
        toast.warning('Material already in recipe');
        return;
    }

    state.recipe = [...state.recipe, { id, percentage }];

    const material = state.materialsDatabase[id];
    toast.success(`Added ${material?.name || id}`);
}

/**
 * Remove a material from the recipe
 * @param {number} index - Index to remove
 */
export function removeMaterial(index) {
    const item = state.recipe[index];
    const material = state.materialsDatabase[item?.id];

    const newRecipe = [...state.recipe];
    newRecipe.splice(index, 1);
    state.recipe = newRecipe;

    // Adjust locks
    const newLocks = new Set();
    for (const lockedIdx of state.recipeLocks) {
        if (lockedIdx < index) newLocks.add(lockedIdx);
        else if (lockedIdx > index) newLocks.add(lockedIdx - 1);
    }
    state.recipeLocks = newLocks;

    toast.info(`Removed ${material?.name || item?.id}`);
}

/**
 * Update a material's percentage
 * @param {number} index - Material index
 * @param {number} percentage - New percentage
 */
export function updatePercentage(index, percentage) {
    const newRecipe = [...state.recipe];
    newRecipe[index] = { ...newRecipe[index], percentage: parseFloat(percentage) || 0 };
    state.recipe = newRecipe;
}

/**
 * Toggle lock on a material
 * @param {number} index - Material index
 */
export function toggleLock(index) {
    const newLocks = new Set(state.recipeLocks);
    if (newLocks.has(index)) {
        newLocks.delete(index);
    } else {
        newLocks.add(index);
    }
    state.recipeLocks = newLocks;
}

/**
 * Clear the entire recipe
 */
export function clearRecipe() {
    state.recipe = [];
    state.recipeLocks = new Set();
    toast.info('Recipe cleared');
}

// ============================================
// Rendering
// ============================================

/**
 * Render the recipe list
 */
export function renderRecipe() {
    const container = $('recipe-list');
    if (!container) return;

    renderItemList(
        container,
        state.recipe,
        state.materialsDatabase,
        state.recipeLocks,
        {
            onPercentageChange: updatePercentage,
            onRemove: removeMaterial,
            onLock: toggleLock,
            onInfo: showMaterialInfo
        },
        'percentage'
    );

    // Update total percentage display
    const totalEl = $('recipe-total');
    if (totalEl) {
        const total = state.recipe.reduce((sum, r) => sum + r.percentage, 0);
        totalEl.textContent = total.toFixed(1);
        totalEl.classList.toggle('warning', Math.abs(total - 100) > 0.1);
    }
}

/**
 * Render the properties panel
 */
export function renderProperties() {
    const container = $('properties-panel');
    if (!container) return;

    const domainId = state.domainId;
    if (!domainId || state.recipe.length === 0) {
        container.innerHTML = '<p class="empty-message">Add materials to see properties</p>';
        return;
    }

    try {
        const properties = calculateProperties(domainId, state.recipe, state.materialsDatabase);
        const evaluated = evaluateProperties(domainId, properties);

        container.innerHTML = '';
        const summary = createPropertySummary(evaluated, showPropertyInfo);
        container.appendChild(summary);
    } catch (e) {
        console.error('Error calculating properties:', e);
        container.innerHTML = '<p class="error-message">Error calculating properties</p>';
    }
}

/**
 * Update the material selector with current exclusions
 */
function updateMaterialSelector() {
    const selector = $('material-selector');
    if (!selector) return;

    const currentIds = new Set(state.recipe.map(r => r.id));
    populateSelect(selector, state.materialsDatabase, currentIds);
}

// ============================================
// Info Panels
// ============================================

/**
 * Show material info panel
 * @param {string} id - Material ID
 */
export function showMaterialInfo(id) {
    const material = state.materialsDatabase[id];
    if (!material) return;

    const details = [];

    if (material.type) {
        details.push(`<p><strong>Type:</strong> ${material.type}</p>`);
    }

    if (material.details?.usage) {
        const usage = material.details.usage;
        details.push(`<p><strong>Usage:</strong> ${usage.min}-${usage.max}% (${usage.basis})</p>`);
    }

    showInfoPanel({
        title: material.name,
        description: material.description,
        details: details.join(''),
        references: material.resolvedReferences || []
    });
}

/**
 * Show property info panel
 * @param {string} key - Property key
 */
export function showPropertyInfo(key) {
    const glossary = state.glossaryData[key];
    if (!glossary) return;

    const details = [];

    if (glossary.ranges) {
        details.push(`<p><strong>Range:</strong> ${glossary.ranges.min}-${glossary.ranges.max}</p>`);
        if (glossary.ranges.ideal) {
            details.push(`<p><strong>Ideal:</strong> ${glossary.ranges.ideal.min}-${glossary.ranges.ideal.max}</p>`);
        }
    }

    if (glossary.details) {
        details.push(`<p>${glossary.details}</p>`);
    }

    showInfoPanel({
        title: glossary.name,
        description: glossary.description,
        details: details.join(''),
        references: glossary.resolvedReferences || []
    });
}

// ============================================
// Export Functions
// ============================================

export {
    showToast,
    toast,
    showInfoPanel
};
