/**
 * Color Mixing Domain Registration
 */

import domainRegistry from '../../core/domainRegistry.js';
import {
    DOMAIN_ID,
    DOMAIN_NAME,
    PROPERTY_RANGES,
    OPTIMIZATION_CONSTRAINTS
} from './constants.js';
import {
    calculateProperties,
    validateRecipe,
    generateNotes,
    generateMarkdownSections
} from './calculator.js';

/**
 * Register the color mixing domain
 */
export function registerColorMixingDomain() {
    domainRegistry.register(DOMAIN_ID, {
        properties: PROPERTY_RANGES,
        calculateProperties,
        validateRecipe,
        generateNotes,
        generateMarkdownSections,
        optimizationConstraints: OPTIMIZATION_CONSTRAINTS,
        materialPropertyPath: 'details.properties',
        units: {
            metric: { weight: 'g', volume: 'mL' },
            imperial: { weight: 'oz', volume: 'fl oz' }
        }
    });
    
    console.log(`Registered domain: ${DOMAIN_NAME}`);
}

// Auto-register when imported
registerColorMixingDomain();

export { DOMAIN_ID, DOMAIN_NAME };
