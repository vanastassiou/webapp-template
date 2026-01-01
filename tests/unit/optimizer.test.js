/**
 * Unit Tests: optimizer.js
 *
 * Tests for recipe optimization algorithms including
 * material filtering, error calculation, and weight optimization.
 */

import { describe, it, beforeEach, afterEach, assert } from '../test-utils.js';
import { mockMaterials, mockDomainConfig } from '../fixtures/test-data.js';
import {
    getDietaryExclusions,
    calculateProfileError,
    calculateMatchQuality,
    optimizeWeights,
    findMaterialsForProfile,
    generateRandomRecipe
} from '../../js/core/optimizer.js';
import domainRegistry from '../../js/core/domainRegistry.js';

describe('optimizer.js', () => {

    beforeEach(() => {
        domainRegistry._clear?.();
        domainRegistry.register('test-domain', mockDomainConfig);
    });

    afterEach(() => {
        domainRegistry._clear?.();
    });

    // ============================================
    // getDietaryExclusions()
    // ============================================

    describe('getDietaryExclusions', () => {

        it('should return empty set when no filters applied', () => {
            const exclusions = getDietaryExclusions(mockMaterials, {});

            assert.equal(exclusions.size, 0);
        });

        it('should exclude animal-based materials', () => {
            const exclusions = getDietaryExclusions(mockMaterials, {
                animalBased: true
            });

            // 'black' is marked as animalBased in our test data
            assert.true(exclusions.has('black'));
        });

        it('should return Set type', () => {
            const exclusions = getDietaryExclusions(mockMaterials, {});

            assert.instanceOf(exclusions, Set);
        });

        it('should handle empty database', () => {
            const exclusions = getDietaryExclusions({}, { animalBased: true });

            assert.equal(exclusions.size, 0);
        });

        it('should handle null filters', () => {
            assert.doesNotThrow(() => {
                getDietaryExclusions(mockMaterials, null);
            });
        });
    });

    // ============================================
    // calculateProfileError()
    // ============================================

    describe('calculateProfileError', () => {

        it('should return 0 when properties match target exactly', () => {
            const current = { hue: 180, saturation: 50 };
            const target = { hue: 180, saturation: 50 };

            const error = calculateProfileError(current, target);

            assert.equal(error, 0);
        });

        it('should calculate squared error sum', () => {
            const current = { hue: 100, saturation: 40 };
            const target = { hue: 120, saturation: 60 };

            // Error = (120-100)² + (60-40)² = 400 + 400 = 800
            const error = calculateProfileError(current, target);

            assert.equal(error, 800);
        });

        it('should ignore undefined target properties', () => {
            const current = { hue: 100, saturation: 50, brightness: 50 };
            const target = { hue: 120 }; // Only hue specified

            // Error = (120-100)² = 400
            const error = calculateProfileError(current, target);

            assert.equal(error, 400);
        });

        it('should handle empty target', () => {
            const current = { hue: 100, saturation: 50 };
            const target = {};

            const error = calculateProfileError(current, target);

            assert.equal(error, 0);
        });

        it('should handle empty current', () => {
            const current = {};
            const target = { hue: 180 };

            // Missing current values treated as 0
            // Error = (180-0)² = 32400
            const error = calculateProfileError(current, target);

            assert.ok(error > 0);
        });

        it('should use isValidTarget filter when provided', () => {
            const current = { hue: 100, saturation: 50 };
            const target = { hue: 120, saturation: '' }; // Empty string for saturation

            // Only consider non-empty string values as valid
            const error = calculateProfileError(current, target, (v) => v !== undefined && v !== '');

            // Only hue error: (120-100)² = 400 (saturation is empty string so ignored)
            assert.equal(error, 400);
        });
    });

    // ============================================
    // calculateMatchQuality()
    // ============================================

    describe('calculateMatchQuality', () => {

        it('should return 100 for perfect match', () => {
            const achieved = { hue: 180, saturation: 50 };
            const target = { hue: 180, saturation: 50 };

            const quality = calculateMatchQuality(achieved, target);

            assert.equal(quality, 100);
        });

        it('should return lower score for worse match', () => {
            const achieved = { hue: 100, saturation: 30 };
            const target = { hue: 180, saturation: 80 };

            const quality = calculateMatchQuality(achieved, target);

            assert.ok(quality < 100);
            assert.ok(quality >= 0);
        });

        it('should never return below 0', () => {
            const achieved = { hue: 0, saturation: 0 };
            const target = { hue: 360, saturation: 100 };

            const quality = calculateMatchQuality(achieved, target);

            assert.ok(quality >= 0);
        });

        it('should never return above 100', () => {
            const achieved = { hue: 180, saturation: 50 };
            const target = { hue: 180, saturation: 50 };

            const quality = calculateMatchQuality(achieved, target);

            assert.ok(quality <= 100);
        });

        it('should handle empty objects', () => {
            const quality = calculateMatchQuality({}, {});

            assert.equal(quality, 100);
        });

        it('should accept custom scaling factor', () => {
            const achieved = { hue: 100 };
            const target = { hue: 120 };

            const quality1 = calculateMatchQuality(achieved, target, 1);
            const quality2 = calculateMatchQuality(achieved, target, 10);

            // Higher scaling = lower quality for same deviation
            assert.ok(quality1 > quality2);
        });
    });

    // ============================================
    // optimizeWeights()
    // ============================================

    describe('optimizeWeights', () => {

        it('should return recipe with percentages summing to 100', () => {
            const selectedIds = ['red', 'blue'];
            const targetProfile = { saturation: 100, brightness: 50 };

            const result = optimizeWeights(
                'test-domain',
                selectedIds,
                targetProfile,
                mockMaterials
            );

            const total = result.reduce((sum, item) => sum + item.percentage, 0);
            assert.approx(total, 100, 0.5);
        });

        it('should include all selected materials', () => {
            const selectedIds = ['red', 'yellow', 'white'];
            const targetProfile = { brightness: 75 };

            const result = optimizeWeights(
                'test-domain',
                selectedIds,
                targetProfile,
                mockMaterials
            );

            const resultIds = result.map(r => r.id);
            assert.contains(resultIds, 'red');
            assert.contains(resultIds, 'yellow');
            assert.contains(resultIds, 'white');
        });

        it('should handle single material', () => {
            const result = optimizeWeights(
                'test-domain',
                ['red'],
                { hue: 0 },
                mockMaterials
            );

            assert.equal(result.length, 1);
            assert.equal(result[0].percentage, 100);
        });

        it('should handle empty selection', () => {
            const result = optimizeWeights(
                'test-domain',
                [],
                { hue: 180 },
                mockMaterials
            );

            assert.deepEqual(result, []);
        });

        it('should respect constraints', () => {
            const constraints = {
                minPercent: 10,
                maxPercent: 90
            };

            const result = optimizeWeights(
                'test-domain',
                ['red', 'blue', 'yellow'],
                { saturation: 100 },
                mockMaterials,
                constraints
            );

            for (const item of result) {
                assert.ok(item.percentage >= constraints.minPercent - 0.5,
                    `${item.id} percentage ${item.percentage} below min`);
                assert.ok(item.percentage <= constraints.maxPercent + 0.5,
                    `${item.id} percentage ${item.percentage} above max`);
            }
        });
    });

    // ============================================
    // findMaterialsForProfile()
    // ============================================

    describe('findMaterialsForProfile', () => {

        it('should return recipe matching target profile', () => {
            const targetProfile = { saturation: 50, brightness: 50 };

            const result = findMaterialsForProfile(
                'test-domain',
                targetProfile,
                mockMaterials,
                { maxMaterials: 3 }
            );

            assert.defined(result.recipe);
            assert.defined(result.achieved);
            assert.defined(result.error);
            assert.defined(result.matchQuality);
        });

        it('should respect maxMaterials option', () => {
            const result = findMaterialsForProfile(
                'test-domain',
                { saturation: 50 },
                mockMaterials,
                { maxMaterials: 2 }
            );

            assert.ok(result.recipe.length <= 2);
        });

        it('should exclude specified materials', () => {
            const result = findMaterialsForProfile(
                'test-domain',
                { saturation: 50 },
                mockMaterials,
                {
                    maxMaterials: 5,
                    excludeMaterials: ['red', 'blue']
                }
            );

            const ids = result.recipe.map(r => r.id);
            assert.false(ids.includes('red'));
            assert.false(ids.includes('blue'));
        });

        it('should include required materials', () => {
            const result = findMaterialsForProfile(
                'test-domain',
                { brightness: 75 },
                mockMaterials,
                {
                    maxMaterials: 3,
                    requireMaterials: ['white']
                }
            );

            const ids = result.recipe.map(r => r.id);
            assert.contains(ids, 'white');
        });

        it('should handle locked materials with fixed percentages', () => {
            const result = findMaterialsForProfile(
                'test-domain',
                { saturation: 50 },
                mockMaterials,
                {
                    maxMaterials: 3,
                    lockedMaterials: [{ id: 'red', percentage: 30 }]
                }
            );

            const redItem = result.recipe.find(r => r.id === 'red');
            assert.defined(redItem);
            assert.equal(redItem.percentage, 30);
        });

        it('should return matchQuality between 0 and 100', () => {
            const result = findMaterialsForProfile(
                'test-domain',
                { hue: 180, saturation: 50, brightness: 50 },
                mockMaterials,
                { maxMaterials: 3 }
            );

            assert.inRange(result.matchQuality, 0, 100);
        });
    });

    // ============================================
    // generateRandomRecipe()
    // ============================================

    describe('generateRandomRecipe', () => {

        it('should generate recipe with random materials', () => {
            const result = generateRandomRecipe(
                'test-domain',
                mockMaterials,
                { minMaterials: 2, maxMaterials: 4 }
            );

            assert.defined(result);
            assert.defined(result.recipe);
            assert.ok(result.recipe.length >= 2);
            assert.ok(result.recipe.length <= 4);
        });

        it('should sum percentages to 100', () => {
            const result = generateRandomRecipe(
                'test-domain',
                mockMaterials,
                { minMaterials: 3, maxMaterials: 3 }
            );

            const total = result.recipe.reduce((sum, item) => sum + item.percentage, 0);
            assert.approx(total, 100, 0.5);
        });

        it('should exclude specified materials', () => {
            // Run multiple times to increase confidence
            for (let i = 0; i < 5; i++) {
                const result = generateRandomRecipe(
                    'test-domain',
                    mockMaterials,
                    {
                        minMaterials: 2,
                        maxMaterials: 3,
                        excludeMaterials: ['black', 'white']
                    }
                );

                const ids = result.recipe.map(r => r.id);
                assert.false(ids.includes('black'), 'Should not include black');
                assert.false(ids.includes('white'), 'Should not include white');
            }
        });

        it('should include locked materials', () => {
            const result = generateRandomRecipe(
                'test-domain',
                mockMaterials,
                {
                    minMaterials: 2,
                    maxMaterials: 3,
                    lockedMaterials: [{ id: 'red', percentage: 40 }]
                }
            );

            const redItem = result.recipe.find(r => r.id === 'red');
            assert.defined(redItem);
            assert.equal(redItem.percentage, 40);
        });

        it('should return properties of generated recipe', () => {
            const result = generateRandomRecipe(
                'test-domain',
                mockMaterials,
                { minMaterials: 2, maxMaterials: 3 }
            );

            assert.defined(result.properties);
            assert.defined(result.properties.hue);
            assert.defined(result.properties.saturation);
        });

        it('should return null for impossible constraints', () => {
            const result = generateRandomRecipe(
                'test-domain',
                mockMaterials,
                {
                    minMaterials: 10, // More than available materials
                    maxMaterials: 15
                }
            );

            // Should handle gracefully - either null or best effort
            assert.ok(result === null || result.recipe.length < 10);
        });
    });
});
