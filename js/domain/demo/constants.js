/**
 * Color Mixing Domain Constants
 */

export const DOMAIN_ID = 'color-mixing';
export const DOMAIN_NAME = 'Color Mixing';

/**
 * Property definitions with ranges and ideal values
 */
export const PROPERTY_RANGES = {
    hue: {
        min: 0,
        max: 360,
        name: 'Hue',
        description: 'Color position on the color wheel (degrees)'
    },
    saturation: {
        min: 0,
        max: 100,
        name: 'Saturation',
        description: 'Color intensity from gray to vivid',
        ideal: { min: 40, max: 80 }
    },
    brightness: {
        min: 0,
        max: 100,
        name: 'Brightness',
        description: 'Lightness from dark to light',
        ideal: { min: 30, max: 70 }
    },
    opacity: {
        min: 0,
        max: 100,
        name: 'Opacity',
        description: 'Transparency level',
        ideal: { min: 80, max: 100 }
    }
};

/**
 * Optimization constraints
 */
export const OPTIMIZATION_CONSTRAINTS = {
    minMaterialPercent: 5,
    maxMaterialPercent: 80,
    maxMaterials: 6
};

/**
 * Default values
 */
export const DEFAULTS = {
    defaultPercentage: 10,
    targetWeight: 100
};
