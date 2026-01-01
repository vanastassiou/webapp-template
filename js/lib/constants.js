/**
 * Base constants for recipe template
 * Domain implementations should extend these with domain-specific values
 */

// Default values for recipe operations
export const DEFAULTS = {
    MATERIAL_PERCENTAGE: 10,   // Default percentage when adding a material
    MATERIAL_WEIGHT: 100,      // Default weight in grams
    MIN_PERCENTAGE: 0.1,       // Minimum meaningful percentage
    MAX_PERCENTAGE: 100        // Maximum percentage (shouldn't exceed for single material)
};

// Calculation precision
export const PRECISION = {
    PERCENTAGE: 1,     // Decimal places for percentages
    WEIGHT: 2,         // Decimal places for weights
    PROPERTY: 1        // Decimal places for calculated properties
};

// Unit configurations
export const UNITS = {
    METRIC: {
        weight: 'g',
        volume: 'mL',
        temperature: '°C'
    },
    IMPERIAL: {
        weight: 'oz',
        volume: 'fl oz',
        temperature: '°F'
    }
};

// Unit conversion factors
export const CONVERSIONS = {
    G_PER_OZ: 28.3495,
    ML_PER_FLOZ: 29.5735,
    C_TO_F: (c) => c * 9/5 + 32,
    F_TO_C: (f) => (f - 32) * 5/9
};

// Optimizer settings
export const OPTIMIZER = {
    MAX_ITERATIONS: 100,
    CONVERGENCE_THRESHOLD: 0.01,
    MIN_MATERIAL_PERCENT: 1,
    MAX_MATERIAL_PERCENT: 100,
    DEFAULT_SCALING_FACTOR: 3  // For match quality calculation
};

// Storage settings
export const STORAGE = {
    KEY_PREFIX: 'recipe_',
    VERSION: 1
};

// ============================================
// Label Maps Pattern
// ============================================
// Use these patterns for mapping enum values to display labels in UI.
// Domain-specific apps should create their own label maps.

/**
 * Example label map (domains should define their own):
 * export const MATERIAL_TYPE_LABELS = {
 *     liquid: 'Liquid',
 *     solid: 'Solid',
 *     powder: 'Powder'
 * };
 */

/**
 * Get display label for an enum value
 * @param {Object} map - Label map object (e.g., MATERIAL_TYPE_LABELS)
 * @param {string} key - Enum value to look up
 * @param {string} fallback - Fallback if key not found (defaults to key)
 * @returns {string} Display label
 *
 * @example
 * getLabel(MATERIAL_TYPE_LABELS, 'liquid'); // 'Liquid'
 * getLabel(MATERIAL_TYPE_LABELS, 'unknown', 'N/A'); // 'N/A'
 */
export function getLabel(map, key, fallback = key) {
    return map[key] ?? fallback;
}
