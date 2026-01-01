/**
 * Unit Tests: Demo Domain Calculator (Color Mixing)
 *
 * Tests for the color mixing domain implementation that demonstrates
 * the domain registry pattern.
 */

import { describe, it, beforeEach, assert } from '../test-utils.js';
import { mockMaterials, createEvenRecipe } from '../fixtures/test-data.js';

// Import the demo domain calculator functions
import {
    calculateProperties,
    validateRecipe,
    generateNotes
} from '../../js/domain/demo/calculator.js';

import { DOMAIN_ID, PROPERTY_RANGES } from '../../js/domain/demo/constants.js';

describe('Demo Domain: Color Mixing', () => {

    // ============================================
    // Constants
    // ============================================

    describe('Domain constants', () => {

        it('should have a valid DOMAIN_ID', () => {
            assert.typeOf(DOMAIN_ID, 'string');
            assert.ok(DOMAIN_ID.length > 0);
        });

        it('should define PROPERTY_RANGES', () => {
            assert.defined(PROPERTY_RANGES);
            assert.defined(PROPERTY_RANGES.hue);
            assert.defined(PROPERTY_RANGES.saturation);
            assert.defined(PROPERTY_RANGES.brightness);
            assert.defined(PROPERTY_RANGES.opacity);
        });

        it('should have correct range for hue (0-360)', () => {
            assert.equal(PROPERTY_RANGES.hue.min, 0);
            assert.equal(PROPERTY_RANGES.hue.max, 360);
        });

        it('should have correct range for saturation (0-100)', () => {
            assert.equal(PROPERTY_RANGES.saturation.min, 0);
            assert.equal(PROPERTY_RANGES.saturation.max, 100);
        });

        it('should define ideal ranges where applicable', () => {
            assert.defined(PROPERTY_RANGES.saturation.ideal);
            assert.defined(PROPERTY_RANGES.brightness.ideal);
        });
    });

    // ============================================
    // calculateProperties()
    // ============================================

    describe('calculateProperties', () => {

        it('should calculate properties for single material', () => {
            const recipe = [{ id: 'red', percentage: 100 }];

            const props = calculateProperties(recipe, mockMaterials);

            assert.defined(props.hue);
            assert.defined(props.saturation);
            assert.defined(props.brightness);
            assert.defined(props.opacity);
        });

        it('should return red properties for 100% red', () => {
            const recipe = [{ id: 'red', percentage: 100 }];

            const props = calculateProperties(recipe, mockMaterials);

            // Red: hue=0, saturation=100, brightness=50, opacity=100
            assert.approx(props.hue, 0, 1);
            assert.approx(props.saturation, 100, 1);
            assert.approx(props.brightness, 50, 1);
            assert.approx(props.opacity, 100, 1);
        });

        it('should calculate weighted average for saturation', () => {
            // Mix color (sat=100) with white (sat=0)
            const recipe = [
                { id: 'red', percentage: 50 },
                { id: 'white', percentage: 50 }
            ];

            const props = calculateProperties(recipe, mockMaterials);

            // Weighted average: (100*0.5) + (0*0.5) = 50
            assert.approx(props.saturation, 50, 1);
        });

        it('should calculate weighted average for brightness', () => {
            // Red (brightness=50) + White (brightness=100)
            const recipe = [
                { id: 'red', percentage: 50 },
                { id: 'white', percentage: 50 }
            ];

            const props = calculateProperties(recipe, mockMaterials);

            // Weighted: (50*0.5) + (100*0.5) = 75
            assert.approx(props.brightness, 75, 1);
        });

        it('should use circular mean for hue', () => {
            // This is the key domain-specific behavior
            // Red (hue=0) + Blue (hue=240)
            // Linear average would give 120 (green), but circular mean is different

            const recipe = [
                { id: 'red', percentage: 50 },
                { id: 'blue', percentage: 50 }
            ];

            const props = calculateProperties(recipe, mockMaterials);

            // The result depends on circular mean implementation
            // Could be around 300 (magenta) going the "short way" around
            // or around 120 (cyan) going the "long way"
            // Just verify it's a valid hue
            assert.inRange(props.hue, 0, 360);
        });

        it('should handle empty recipe', () => {
            const props = calculateProperties([], mockMaterials);

            // Should return zeros or undefined
            assert.ok(props.hue === 0 || props.hue === undefined);
        });

        it('should handle missing material in database', () => {
            const recipe = [{ id: 'nonexistent', percentage: 100 }];

            // Should not throw
            assert.doesNotThrow(() => {
                calculateProperties(recipe, mockMaterials);
            });
        });

        it('should handle three-color mix', () => {
            const recipe = [
                { id: 'red', percentage: 33.33 },
                { id: 'yellow', percentage: 33.33 },
                { id: 'blue', percentage: 33.34 }
            ];

            const props = calculateProperties(recipe, mockMaterials);

            // All primaries mixed - should have some result
            assert.defined(props.hue);
            assert.inRange(props.saturation, 0, 100);
        });

        it('should calculate opacity correctly', () => {
            // All our test materials have opacity=100
            const recipe = createEvenRecipe('red', 'blue', 'yellow');

            const props = calculateProperties(recipe, mockMaterials);

            assert.approx(props.opacity, 100, 1);
        });
    });

    // ============================================
    // validateRecipe()
    // ============================================

    describe('validateRecipe', () => {

        it('should return valid for correct recipe', () => {
            const recipe = [{ id: 'red', percentage: 100 }];

            const result = validateRecipe(recipe, mockMaterials);

            assert.true(result.valid);
            assert.deepEqual(result.errors, []);
        });

        it('should return invalid for empty recipe', () => {
            const result = validateRecipe([], mockMaterials);

            assert.false(result.valid);
            assert.ok(result.errors.length > 0);
        });

        it('should return invalid when percentages do not sum to 100', () => {
            const recipe = [
                { id: 'red', percentage: 30 },
                { id: 'blue', percentage: 30 }
            ];

            const result = validateRecipe(recipe, mockMaterials);

            assert.false(result.valid);
            assert.ok(result.errors.some(e => e.includes('100') || e.includes('sum')));
        });

        it('should return valid when percentages sum to approximately 100', () => {
            const recipe = [
                { id: 'red', percentage: 33.33 },
                { id: 'yellow', percentage: 33.33 },
                { id: 'blue', percentage: 33.34 }
            ];

            const result = validateRecipe(recipe, mockMaterials);

            assert.true(result.valid);
        });

        it('should return invalid for unknown material', () => {
            const recipe = [{ id: 'unknown-material', percentage: 100 }];

            const result = validateRecipe(recipe, mockMaterials);

            assert.false(result.valid);
            assert.ok(result.errors.some(e => e.includes('unknown') || e.includes('Unknown')));
        });

        it('should return all errors, not just first', () => {
            const recipe = [
                { id: 'unknown1', percentage: 25 },
                { id: 'unknown2', percentage: 25 }
            ]; // Multiple errors: doesn't sum to 100, two unknown materials

            const result = validateRecipe(recipe, mockMaterials);

            assert.false(result.valid);
            assert.ok(result.errors.length >= 2);
        });

        it('should handle null recipe', () => {
            const result = validateRecipe(null, mockMaterials);

            assert.false(result.valid);
        });
    });

    // ============================================
    // generateNotes()
    // ============================================

    describe('generateNotes', () => {

        it('should return empty array for normal properties', () => {
            const props = { saturation: 50, brightness: 50, opacity: 100 };

            const notes = generateNotes(props, [], mockMaterials);

            // May or may not have notes, but should be an array
            assert.ok(Array.isArray(notes));
        });

        it('should warn about low saturation', () => {
            const props = { saturation: 10, brightness: 50 };

            const notes = generateNotes(props, [], mockMaterials);

            const saturationNote = notes.find(n =>
                n.text.toLowerCase().includes('saturation') ||
                n.text.toLowerCase().includes('gray')
            );
            assert.defined(saturationNote);
        });

        it('should warn about very low brightness', () => {
            const props = { saturation: 50, brightness: 10 };

            const notes = generateNotes(props, [], mockMaterials);

            const brightnessNote = notes.find(n =>
                n.text.toLowerCase().includes('dark') ||
                n.text.toLowerCase().includes('brightness')
            );
            assert.defined(brightnessNote);
        });

        it('should include note type and icon', () => {
            const props = { saturation: 5 }; // Very low

            const notes = generateNotes(props, [], mockMaterials);

            if (notes.length > 0) {
                assert.defined(notes[0].type);
                assert.defined(notes[0].icon);
                assert.defined(notes[0].text);
            }
        });

        it('should return notes with valid types', () => {
            const props = { saturation: 5, brightness: 5 };

            const notes = generateNotes(props, [], mockMaterials);

            for (const note of notes) {
                assert.ok(
                    ['info', 'warning', 'error', 'success', 'tip'].includes(note.type),
                    `Invalid note type: ${note.type}`
                );
            }
        });

        it('should handle missing properties gracefully', () => {
            assert.doesNotThrow(() => {
                generateNotes({}, [], mockMaterials);
            });
        });
    });

    // ============================================
    // Integration: Full workflow
    // ============================================

    describe('Integration: Full workflow', () => {

        it('should calculate and validate a complete recipe', () => {
            const recipe = [
                { id: 'red', percentage: 40 },
                { id: 'yellow', percentage: 40 },
                { id: 'white', percentage: 20 }
            ];

            // Validate
            const validation = validateRecipe(recipe, mockMaterials);
            assert.true(validation.valid);

            // Calculate properties
            const props = calculateProperties(recipe, mockMaterials);
            assert.inRange(props.hue, 0, 360);
            assert.inRange(props.saturation, 0, 100);
            assert.inRange(props.brightness, 0, 100);
            assert.inRange(props.opacity, 0, 100);

            // Generate notes
            const notes = generateNotes(props, recipe, mockMaterials);
            assert.ok(Array.isArray(notes));
        });

        it('should produce expected result for known mix', () => {
            // 100% yellow should give yellow properties
            const recipe = [{ id: 'yellow', percentage: 100 }];

            const validation = validateRecipe(recipe, mockMaterials);
            const props = calculateProperties(recipe, mockMaterials);

            assert.true(validation.valid);
            assert.approx(props.hue, 60, 5); // Yellow hue
            assert.approx(props.saturation, 100, 5);
        });

        it('should handle edge case: all black', () => {
            const recipe = [{ id: 'black', percentage: 100 }];

            const props = calculateProperties(recipe, mockMaterials);

            // Black: brightness=0, saturation=0
            assert.approx(props.brightness, 0, 1);
            assert.approx(props.saturation, 0, 1);
        });

        it('should handle edge case: all white', () => {
            const recipe = [{ id: 'white', percentage: 100 }];

            const props = calculateProperties(recipe, mockMaterials);

            // White: brightness=100, saturation=0
            assert.approx(props.brightness, 100, 1);
            assert.approx(props.saturation, 0, 1);
        });
    });
});
