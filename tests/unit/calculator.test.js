/**
 * Unit Tests: calculator.js
 *
 * Tests for generic calculation functions that delegate
 * domain-specific logic to registered domains.
 */

import { describe, it, beforeEach, afterEach, assert } from '../test-utils.js';
import {
    mockMaterials,
    mockPropertyRanges,
    mockDomainConfig,
    twoMaterialRecipe,
    threeMaterialRecipe,
    emptyRecipe,
    unnormalizedRecipe
} from '../fixtures/test-data.js';
import {
    getNestedProperty,
    calculateWeightedAverage,
    normalizeRecipe,
    weightsToPercentages,
    percentagesToWeights,
    getPropertyStatus,
    evaluateProperties,
    allPropertiesInRange
} from '../../js/core/calculator.js';
import domainRegistry from '../../js/core/domainRegistry.js';

describe('calculator.js', () => {

    // Register test domain before tests
    beforeEach(() => {
        domainRegistry._clear?.();
        domainRegistry.register('test-domain', mockDomainConfig);
    });

    afterEach(() => {
        domainRegistry._clear?.();
    });

    // ============================================
    // getNestedProperty()
    // ============================================

    describe('getNestedProperty', () => {

        it('should get top-level property', () => {
            const obj = { name: 'Test' };
            assert.equal(getNestedProperty(obj, 'name'), 'Test');
        });

        it('should get nested property with dot notation', () => {
            const obj = {
                details: {
                    properties: {
                        hue: 180
                    }
                }
            };

            assert.equal(getNestedProperty(obj, 'details.properties.hue'), 180);
        });

        it('should return undefined for missing property', () => {
            const obj = { a: 1 };
            assert.undefined(getNestedProperty(obj, 'b'));
        });

        it('should return undefined for missing nested property', () => {
            const obj = { a: { b: 1 } };
            assert.undefined(getNestedProperty(obj, 'a.b.c'));
        });

        it('should handle null object', () => {
            assert.undefined(getNestedProperty(null, 'a'));
        });

        it('should handle undefined object', () => {
            assert.undefined(getNestedProperty(undefined, 'a'));
        });

        it('should handle empty path', () => {
            const obj = { a: 1 };
            const result = getNestedProperty(obj, '');
            // Returns the object itself or undefined depending on implementation
            assert.ok(result === obj || result === undefined);
        });

        it('should get array values', () => {
            const obj = { items: [10, 20, 30] };
            assert.equal(getNestedProperty(obj, 'items.1'), 20);
        });
    });

    // ============================================
    // calculateWeightedAverage()
    // ============================================

    describe('calculateWeightedAverage', () => {

        it('should calculate weighted average of property', () => {
            const recipe = [
                { id: 'red', percentage: 50 },
                { id: 'blue', percentage: 50 }
            ];

            // Red hue = 0, Blue hue = 240
            // Expected: (0 * 0.5) + (240 * 0.5) = 120
            const avg = calculateWeightedAverage(
                recipe,
                mockMaterials,
                'details.properties.saturation',
                'percentage'
            );

            // Both red and blue have saturation 100
            assert.equal(avg, 100);
        });

        it('should handle uneven weights', () => {
            const recipe = [
                { id: 'red', percentage: 75 },
                { id: 'white', percentage: 25 }
            ];

            // Red brightness = 50, White brightness = 100
            // Expected: (50 * 0.75) + (100 * 0.25) = 37.5 + 25 = 62.5
            const avg = calculateWeightedAverage(
                recipe,
                mockMaterials,
                'details.properties.brightness',
                'percentage'
            );

            assert.approx(avg, 62.5, 0.1);
        });

        it('should return 0 for empty recipe', () => {
            const avg = calculateWeightedAverage(
                [],
                mockMaterials,
                'details.properties.hue',
                'percentage'
            );

            assert.equal(avg, 0);
        });

        it('should handle missing properties', () => {
            const materialsWithMissing = {
                red: { details: { properties: { hue: 0 } } },
                incomplete: { details: {} } // Missing properties
            };

            const recipe = [
                { id: 'red', percentage: 50 },
                { id: 'incomplete', percentage: 50 }
            ];

            // Should not throw, missing values treated as 0
            assert.doesNotThrow(() => {
                calculateWeightedAverage(
                    recipe,
                    materialsWithMissing,
                    'details.properties.hue',
                    'percentage'
                );
            });
        });

        it('should handle single material', () => {
            const recipe = [{ id: 'yellow', percentage: 100 }];

            const avg = calculateWeightedAverage(
                recipe,
                mockMaterials,
                'details.properties.hue',
                'percentage'
            );

            assert.equal(avg, 60); // Yellow hue
        });
    });

    // ============================================
    // normalizeRecipe()
    // ============================================

    describe('normalizeRecipe', () => {

        it('should normalize percentages to sum to 100', () => {
            const recipe = [
                { id: 'red', percentage: 25 },
                { id: 'blue', percentage: 25 }
            ];

            const normalized = normalizeRecipe(recipe);
            const total = normalized.reduce((sum, item) => sum + item.percentage, 0);

            assert.approx(total, 100, 0.1);
        });

        it('should maintain proportions', () => {
            const recipe = [
                { id: 'red', percentage: 10 },
                { id: 'blue', percentage: 30 }
            ];

            const normalized = normalizeRecipe(recipe);

            // Ratio should be 1:3
            assert.approx(normalized[1].percentage / normalized[0].percentage, 3, 0.1);
        });

        it('should handle already normalized recipe', () => {
            const recipe = [
                { id: 'red', percentage: 60 },
                { id: 'blue', percentage: 40 }
            ];

            const normalized = normalizeRecipe(recipe);

            assert.approx(normalized[0].percentage, 60, 0.1);
            assert.approx(normalized[1].percentage, 40, 0.1);
        });

        it('should return empty array for empty recipe', () => {
            const normalized = normalizeRecipe([]);
            assert.deepEqual(normalized, []);
        });

        it('should handle single item', () => {
            const recipe = [{ id: 'red', percentage: 50 }];

            const normalized = normalizeRecipe(recipe);

            assert.equal(normalized[0].percentage, 100);
        });

        it('should not modify original recipe', () => {
            const recipe = [
                { id: 'red', percentage: 25 },
                { id: 'blue', percentage: 25 }
            ];

            normalizeRecipe(recipe);

            assert.equal(recipe[0].percentage, 25);
        });
    });

    // ============================================
    // weightsToPercentages()
    // ============================================

    describe('weightsToPercentages', () => {

        it('should convert weights to percentages', () => {
            const recipe = [
                { id: 'red', weight: 150 },
                { id: 'blue', weight: 50 }
            ];

            const converted = weightsToPercentages(recipe);

            assert.approx(converted[0].percentage, 75, 0.1);
            assert.approx(converted[1].percentage, 25, 0.1);
        });

        it('should handle equal weights', () => {
            const recipe = [
                { id: 'red', weight: 100 },
                { id: 'blue', weight: 100 }
            ];

            const converted = weightsToPercentages(recipe);

            assert.approx(converted[0].percentage, 50, 0.1);
            assert.approx(converted[1].percentage, 50, 0.1);
        });

        it('should return empty array for empty recipe', () => {
            const converted = weightsToPercentages([]);
            assert.deepEqual(converted, []);
        });

        it('should preserve material IDs', () => {
            const recipe = [{ id: 'special-material', weight: 100 }];

            const converted = weightsToPercentages(recipe);

            assert.equal(converted[0].id, 'special-material');
        });
    });

    // ============================================
    // percentagesToWeights()
    // ============================================

    describe('percentagesToWeights', () => {

        it('should convert percentages to weights', () => {
            const recipe = [
                { id: 'red', percentage: 50 },
                { id: 'blue', percentage: 50 }
            ];

            const converted = percentagesToWeights(recipe, 200);

            assert.equal(converted[0].weight, 100);
            assert.equal(converted[1].weight, 100);
        });

        it('should scale to total weight', () => {
            const recipe = [
                { id: 'red', percentage: 25 },
                { id: 'blue', percentage: 75 }
            ];

            const converted = percentagesToWeights(recipe, 1000);

            assert.equal(converted[0].weight, 250);
            assert.equal(converted[1].weight, 750);
        });

        it('should handle decimal percentages', () => {
            const recipe = [{ id: 'red', percentage: 33.33 }];

            const converted = percentagesToWeights(recipe, 300);

            assert.approx(converted[0].weight, 99.99, 0.1);
        });

        it('should default to 100 total weight', () => {
            const recipe = [{ id: 'red', percentage: 50 }];

            const converted = percentagesToWeights(recipe);

            assert.equal(converted[0].weight, 50);
        });
    });

    // ============================================
    // getPropertyStatus()
    // ============================================

    describe('getPropertyStatus', () => {

        it('should return "low" when below min', () => {
            const range = { min: 20, max: 80 };
            assert.equal(getPropertyStatus(10, range), 'low');
        });

        it('should return "high" when above max', () => {
            const range = { min: 20, max: 80 };
            assert.equal(getPropertyStatus(90, range), 'high');
        });

        it('should return "ok" when within range', () => {
            const range = { min: 20, max: 80 };
            assert.equal(getPropertyStatus(50, range), 'ok');
        });

        it('should return "ideal" when within ideal range', () => {
            const range = { min: 0, max: 100, ideal: { min: 40, max: 60 } };
            assert.equal(getPropertyStatus(50, range), 'ideal');
        });

        it('should return "ok" when in range but outside ideal', () => {
            const range = { min: 0, max: 100, ideal: { min: 40, max: 60 } };
            assert.equal(getPropertyStatus(70, range), 'ok');
        });

        it('should handle edge values (at min)', () => {
            const range = { min: 20, max: 80 };
            assert.equal(getPropertyStatus(20, range), 'ok');
        });

        it('should handle edge values (at max)', () => {
            const range = { min: 20, max: 80 };
            assert.equal(getPropertyStatus(80, range), 'ok');
        });
    });

    // ============================================
    // evaluateProperties()
    // ============================================

    describe('evaluateProperties', () => {

        it('should evaluate properties with status', () => {
            const properties = { saturation: 50, brightness: 45 };

            const evaluated = evaluateProperties('test-domain', properties);

            assert.defined(evaluated.saturation);
            assert.defined(evaluated.saturation.value);
            assert.defined(evaluated.saturation.status);
            assert.defined(evaluated.saturation.name);
        });

        it('should include min/max from domain ranges', () => {
            const properties = { hue: 180 };

            const evaluated = evaluateProperties('test-domain', properties);

            assert.equal(evaluated.hue.min, 0);
            assert.equal(evaluated.hue.max, 360);
        });

        it('should include ideal range when present', () => {
            const properties = { saturation: 50 };

            const evaluated = evaluateProperties('test-domain', properties);

            assert.defined(evaluated.saturation.ideal);
            assert.equal(evaluated.saturation.ideal.min, 40);
            assert.equal(evaluated.saturation.ideal.max, 80);
        });

        it('should handle missing domain', () => {
            assert.throws(() => {
                evaluateProperties('nonexistent', { value: 50 });
            });
        });
    });

    // ============================================
    // allPropertiesInRange()
    // ============================================

    describe('allPropertiesInRange', () => {

        it('should return true when all properties in range', () => {
            const properties = {
                hue: 180,
                saturation: 50,
                brightness: 50,
                opacity: 100
            };

            const result = allPropertiesInRange('test-domain', properties);

            assert.true(result);
        });

        it('should return false when any property out of range', () => {
            const properties = {
                hue: 180,
                saturation: 150, // Out of range (max 100)
                brightness: 50,
                opacity: 100
            };

            const result = allPropertiesInRange('test-domain', properties);

            assert.false(result);
        });

        it('should return true for empty properties', () => {
            const result = allPropertiesInRange('test-domain', {});
            assert.true(result);
        });
    });
});
