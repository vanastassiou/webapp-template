/**
 * Test Fixtures - Shared Mock Data for Unit Tests
 *
 * This file provides consistent test data across all test files.
 * Data is designed to be simple but cover edge cases.
 */

// ============================================
// Mock Materials Database
// ============================================

/**
 * Simple materials database for testing
 * Contains 5 colors with varying properties
 */
export const mockMaterials = {
    'red': {
        name: 'Red',
        type: 'primary',
        description: 'A primary red color',
        details: {
            properties: {
                hue: 0,
                saturation: 100,
                brightness: 50,
                opacity: 100
            },
            usage: { min: 5, max: 80 }
        },
        dietary: { animalBased: false },
        references: [
            { sourceId: 'color-theory', section: 'Primary Colors' }
        ]
    },
    'blue': {
        name: 'Blue',
        type: 'primary',
        description: 'A primary blue color',
        details: {
            properties: {
                hue: 240,
                saturation: 100,
                brightness: 50,
                opacity: 100
            },
            usage: { min: 5, max: 80 }
        },
        dietary: { animalBased: false }
    },
    'yellow': {
        name: 'Yellow',
        type: 'primary',
        description: 'A primary yellow color',
        details: {
            properties: {
                hue: 60,
                saturation: 100,
                brightness: 50,
                opacity: 100
            },
            usage: { min: 5, max: 80 }
        },
        dietary: { animalBased: false }
    },
    'white': {
        name: 'White',
        type: 'neutral',
        description: 'Pure white',
        details: {
            properties: {
                hue: 0,
                saturation: 0,
                brightness: 100,
                opacity: 100
            },
            usage: { min: 0, max: 50 }
        },
        dietary: { animalBased: false }
    },
    'black': {
        name: 'Black',
        type: 'neutral',
        description: 'Pure black',
        details: {
            properties: {
                hue: 0,
                saturation: 0,
                brightness: 0,
                opacity: 100
            },
            usage: { min: 0, max: 30 }
        },
        dietary: { animalBased: true } // For testing dietary filtering
    }
};

// ============================================
// Mock Recipes
// ============================================

/**
 * Empty recipe for edge case testing
 */
export const emptyRecipe = [];

/**
 * Single material recipe
 */
export const singleMaterialRecipe = [
    { id: 'red', percentage: 100 }
];

/**
 * Two-material recipe (50/50 mix)
 */
export const twoMaterialRecipe = [
    { id: 'red', percentage: 50 },
    { id: 'blue', percentage: 50 }
];

/**
 * Three-material recipe (uneven percentages)
 */
export const threeMaterialRecipe = [
    { id: 'red', percentage: 30 },
    { id: 'yellow', percentage: 50 },
    { id: 'white', percentage: 20 }
];

/**
 * Recipe that doesn't sum to 100 (for normalization tests)
 */
export const unnormalizedRecipe = [
    { id: 'red', percentage: 25 },
    { id: 'blue', percentage: 25 }
];

/**
 * Recipe with weights instead of percentages
 */
export const recipeWithWeights = [
    { id: 'red', weight: 150 },
    { id: 'blue', weight: 100 },
    { id: 'yellow', weight: 50 }
];

// ============================================
// Mock Domain Configuration
// ============================================

/**
 * Property ranges for the demo color-mixing domain
 */
export const mockPropertyRanges = {
    hue: {
        min: 0,
        max: 360,
        name: 'Hue',
        description: 'Color position on the color wheel'
    },
    saturation: {
        min: 0,
        max: 100,
        name: 'Saturation',
        ideal: { min: 40, max: 80 },
        description: 'Color intensity'
    },
    brightness: {
        min: 0,
        max: 100,
        name: 'Brightness',
        ideal: { min: 30, max: 70 },
        description: 'Light/dark value'
    },
    opacity: {
        min: 0,
        max: 100,
        name: 'Opacity',
        ideal: { min: 80, max: 100 },
        description: 'Transparency level'
    }
};

/**
 * Mock domain configuration for domainRegistry tests
 */
export const mockDomainConfig = {
    properties: mockPropertyRanges,
    calculateProperties: (recipe, materialsDB) => {
        // Simple weighted average (not circular for hue - that's domain-specific)
        const totals = { hue: 0, saturation: 0, brightness: 0, opacity: 0 };
        let totalWeight = 0;

        for (const item of recipe) {
            const material = materialsDB[item.id];
            if (!material?.details?.properties) continue;

            const props = material.details.properties;
            const weight = item.percentage / 100;

            totals.hue += (props.hue || 0) * weight;
            totals.saturation += (props.saturation || 0) * weight;
            totals.brightness += (props.brightness || 0) * weight;
            totals.opacity += (props.opacity || 0) * weight;
            totalWeight += weight;
        }

        if (totalWeight === 0) {
            return { hue: 0, saturation: 0, brightness: 0, opacity: 0 };
        }

        return {
            hue: totals.hue / totalWeight,
            saturation: totals.saturation / totalWeight,
            brightness: totals.brightness / totalWeight,
            opacity: totals.opacity / totalWeight
        };
    },
    validateRecipe: (recipe, materialsDB) => {
        const errors = [];

        if (!recipe || recipe.length === 0) {
            errors.push('Recipe must contain at least one material');
        }

        const total = recipe.reduce((sum, item) => sum + (item.percentage || 0), 0);
        if (Math.abs(total - 100) > 0.1) {
            errors.push(`Recipe percentages must sum to 100% (currently ${total.toFixed(1)}%)`);
        }

        for (const item of recipe) {
            if (!materialsDB[item.id]) {
                errors.push(`Unknown material: ${item.id}`);
            }
        }

        return { valid: errors.length === 0, errors };
    },
    generateNotes: (properties, recipe, materialsDB) => {
        const notes = [];

        if (properties.saturation < 20) {
            notes.push({
                type: 'info',
                icon: '🎨',
                text: 'Low saturation - color may appear grayish'
            });
        }

        if (properties.brightness < 20) {
            notes.push({
                type: 'warning',
                icon: '⚠️',
                text: 'Very dark color - may be hard to see'
            });
        }

        return notes;
    }
};

/**
 * Minimal domain config (only required fields)
 */
export const minimalDomainConfig = {
    properties: {
        value: { min: 0, max: 100, name: 'Value' }
    },
    calculateProperties: () => ({ value: 50 })
};

// ============================================
// Mock Sources Database
// ============================================

export const mockSources = {
    'color-theory': {
        name: 'Color Theory Basics',
        description: 'Fundamental color theory reference',
        baseUrl: 'https://example.com/color-theory',
        publisher: 'Art Academy',
        fundedBy: 'Education Foundation'
    },
    'wikipedia': {
        name: 'Wikipedia',
        description: 'Free online encyclopedia',
        baseUrl: 'https://en.wikipedia.org/wiki',
        publisher: 'Wikimedia Foundation'
    }
};

// ============================================
// Mock Glossary
// ============================================

export const mockGlossary = {
    'hue': {
        name: 'Hue',
        type: 'property',
        description: 'The pure color position on the color wheel',
        details: 'Measured in degrees from 0-360',
        ranges: { min: 0, max: 360 },
        references: [
            { sourceId: 'color-theory', section: 'Hue' }
        ],
        related: ['saturation', 'brightness']
    },
    'saturation': {
        name: 'Saturation',
        type: 'property',
        description: 'The intensity of a color',
        details: 'From gray (0%) to vivid (100%)',
        ranges: { min: 0, max: 100, ideal: { min: 40, max: 80 } },
        references: [
            { sourceId: 'color-theory', section: 'Saturation' }
        ],
        related: ['hue', 'brightness']
    }
};

// ============================================
// Mock Procedures
// ============================================

export const mockProcedures = {
    'basic-mixing': {
        name: 'Basic Color Mixing',
        category: 'processing',
        summary: 'How to mix colors smoothly',
        equipment: ['Palette', 'Brush'],
        steps: [
            {
                step: 1,
                action: 'Start with lighter color',
                details: 'Place the lighter color on your palette first'
            },
            {
                step: 2,
                action: 'Add darker color gradually',
                details: 'Add small amounts of darker color and mix'
            }
        ]
    }
};

// ============================================
// Mock State
// ============================================

/**
 * Creates a fresh mock state object
 * Use this in beforeEach() to avoid test pollution
 */
export function createMockState() {
    return {
        recipe: [],
        recipeLocks: new Set(),
        materialsDatabase: { ...mockMaterials },
        glossaryData: { ...mockGlossary },
        sourcesData: { ...mockSources },
        proceduresData: { ...mockProcedures },
        excludedMaterials: [],
        currentUnit: 'metric',
        currentMode: 'manual',
        domainId: 'test-domain'
    };
}

// ============================================
// Test Helpers
// ============================================

/**
 * Creates a recipe item
 * @param {string} id - Material ID
 * @param {number} percentage - Percentage (default: 50)
 * @returns {Object} Recipe item
 */
export function createRecipeItem(id, percentage = 50) {
    return { id, percentage };
}

/**
 * Creates a simple recipe from material IDs
 * Distributes percentages evenly
 * @param {...string} ids - Material IDs
 * @returns {Array} Recipe array
 */
export function createEvenRecipe(...ids) {
    const percentage = 100 / ids.length;
    return ids.map(id => ({ id, percentage }));
}

/**
 * Deep clones an object (for test isolation)
 * @param {*} obj - Object to clone
 * @returns {*} Cloned object
 */
export function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

/**
 * Creates a localStorage mock for persistence tests
 * @returns {Object} Mock localStorage with getItem, setItem, removeItem, clear, and a data property
 */
export function createLocalStorageMock() {
    const store = {};
    return {
        getItem: (key) => store[key] || null,
        setItem: (key, value) => { store[key] = String(value); },
        removeItem: (key) => { delete store[key]; },
        clear: () => { Object.keys(store).forEach(k => delete store[k]); },
        get data() { return { ...store }; },
        get length() { return Object.keys(store).length; },
        key: (index) => Object.keys(store)[index] || null
    };
}
