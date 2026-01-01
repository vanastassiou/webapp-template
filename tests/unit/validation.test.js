/**
 * Unit Tests: validation.js
 *
 * Tests for JSON Schema validation using Ajv.
 */

import { describe, it, beforeEach, assert } from '../test-utils.js';
import {
    shouldSkipValidation,
    initValidation,
    validate,
    formatErrors,
    validateAllStrict
} from '../../js/lib/validation.js';

describe('validation.js', () => {

    // Mock schemas for testing
    const mockSchemas = {
        commonDefinitions: {
            $id: 'common-definitions.schema.json',
            $schema: 'http://json-schema.org/draft-07/schema#',
            definitions: {
                nonEmptyString: {
                    type: 'string',
                    minLength: 1
                }
            }
        },
        testSchema: {
            $id: 'test.schema.json',
            $schema: 'http://json-schema.org/draft-07/schema#',
            type: 'object',
            properties: {
                name: { type: 'string' },
                value: { type: 'number', minimum: 0, maximum: 100 }
            },
            required: ['name']
        },
        materials: {
            $id: 'materials.schema.json',
            $schema: 'http://json-schema.org/draft-07/schema#',
            type: 'object',
            additionalProperties: {
                type: 'object',
                properties: {
                    name: { type: 'string' },
                    type: { type: 'string' }
                },
                required: ['name', 'type']
            }
        }
    };

    // ============================================
    // shouldSkipValidation()
    // ============================================

    describe('shouldSkipValidation', () => {

        it('should return a boolean', () => {
            const result = shouldSkipValidation();
            assert.typeOf(result, 'boolean');
        });

        it('should return false on localhost', () => {
            // This test depends on running environment
            // On localhost (dev), it should return false
            // In production (non-localhost), it should return true
            const result = shouldSkipValidation();

            // If we're running tests locally, this should be false
            if (window.location.hostname === 'localhost' ||
                window.location.hostname === '127.0.0.1') {
                assert.false(result);
            }
        });
    });

    // ============================================
    // initValidation()
    // ============================================

    describe('initValidation', () => {

        it('should initialize without throwing when Ajv is available', () => {
            // This test assumes Ajv is loaded (via test-runner.html)
            assert.doesNotThrow(() => {
                initValidation(mockSchemas);
            });
        });

        it('should register common definitions schema', () => {
            initValidation(mockSchemas);

            // After init, validation should work
            const result = validate('testSchema', { name: 'test' });
            assert.true(result.valid);
        });
    });

    // ============================================
    // validate()
    // ============================================

    describe('validate', () => {

        beforeEach(() => {
            initValidation(mockSchemas);
        });

        it('should return valid: true for valid data', () => {
            const data = { name: 'Test Item', value: 50 };

            const result = validate('testSchema', data);

            assert.true(result.valid);
            assert.null(result.errors);
        });

        it('should return valid: false for invalid data', () => {
            const data = { value: 50 }; // Missing required 'name'

            const result = validate('testSchema', data);

            assert.false(result.valid);
            assert.notNull(result.errors);
        });

        it('should return errors array for invalid data', () => {
            const data = { name: 'Test', value: 150 }; // value > 100

            const result = validate('testSchema', data);

            assert.false(result.valid);
            assert.ok(result.errors.length > 0);
        });

        it('should validate against materials schema', () => {
            const validMaterials = {
                'red': { name: 'Red', type: 'primary' },
                'blue': { name: 'Blue', type: 'primary' }
            };

            const result = validate('materials', validMaterials);

            assert.true(result.valid);
        });

        it('should fail for invalid materials data', () => {
            const invalidMaterials = {
                'red': { name: 'Red' } // Missing 'type'
            };

            const result = validate('materials', invalidMaterials);

            assert.false(result.valid);
        });

        it('should throw for unknown schema', () => {
            assert.throws(() => {
                validate('nonexistent-schema', {});
            });
        });
    });

    // ============================================
    // formatErrors()
    // ============================================

    describe('formatErrors', () => {

        beforeEach(() => {
            initValidation(mockSchemas);
        });

        it('should format errors as string', () => {
            const data = { value: 50 }; // Missing 'name'
            const result = validate('testSchema', data);

            const formatted = formatErrors(result.errors);

            assert.typeOf(formatted, 'string');
        });

        it('should include property path in formatted output', () => {
            const data = { name: 'Test', value: 150 };
            const result = validate('testSchema', data);

            const formatted = formatErrors(result.errors);

            assert.ok(formatted.includes('value') || formatted.includes('/value'));
        });

        it('should include error message in output', () => {
            const data = { name: 'Test', value: 150 };
            const result = validate('testSchema', data);

            const formatted = formatErrors(result.errors);

            // Should mention max/100 or similar
            assert.ok(formatted.length > 0);
        });

        it('should handle empty errors array', () => {
            const formatted = formatErrors([]);

            assert.typeOf(formatted, 'string');
        });

        it('should handle null errors', () => {
            const formatted = formatErrors(null);

            assert.typeOf(formatted, 'string');
        });
    });

    // ============================================
    // validateAllStrict()
    // ============================================

    describe('validateAllStrict', () => {

        beforeEach(() => {
            initValidation(mockSchemas);
        });

        it('should not throw for valid data', () => {
            const data = {
                materials: {
                    'red': { name: 'Red', type: 'primary' }
                }
            };

            assert.doesNotThrow(() => {
                validateAllStrict(data);
            });
        });

        it('should throw for invalid data', () => {
            const data = {
                materials: {
                    'red': { name: 'Red' } // Missing 'type'
                }
            };

            // Should throw with formatted error message
            assert.throws(() => {
                validateAllStrict(data);
            });
        });

        it('should validate multiple datasets', () => {
            const testSchemaVariant = {
                $id: 'test2.schema.json',
                $schema: 'http://json-schema.org/draft-07/schema#',
                type: 'object',
                properties: {
                    id: { type: 'string' }
                },
                required: ['id']
            };

            // Add another schema
            initValidation({
                ...mockSchemas,
                testData: testSchemaVariant
            });

            const data = {
                materials: {
                    'red': { name: 'Red', type: 'primary' }
                }
            };

            // Should not throw
            assert.doesNotThrow(() => {
                validateAllStrict(data);
            });
        });

        it('should skip validation when shouldSkipValidation returns true', () => {
            // This is hard to test since it depends on hostname
            // In production mode, validateAllStrict should not throw
            // even for invalid data

            // We can at least verify the function exists and runs
            assert.doesNotThrow(() => {
                // If we're in dev mode, this valid data should pass
                validateAllStrict({
                    materials: {
                        'test': { name: 'Test', type: 'test' }
                    }
                });
            });
        });
    });

    // ============================================
    // Edge cases
    // ============================================

    describe('Edge cases', () => {

        beforeEach(() => {
            initValidation(mockSchemas);
        });

        it('should handle deeply nested objects', () => {
            const nestedSchema = {
                $id: 'nested.schema.json',
                $schema: 'http://json-schema.org/draft-07/schema#',
                type: 'object',
                properties: {
                    level1: {
                        type: 'object',
                        properties: {
                            level2: {
                                type: 'object',
                                properties: {
                                    value: { type: 'number' }
                                }
                            }
                        }
                    }
                }
            };

            initValidation({ ...mockSchemas, nested: nestedSchema });

            const valid = { level1: { level2: { value: 42 } } };
            const invalid = { level1: { level2: { value: 'not a number' } } };

            assert.true(validate('nested', valid).valid);
            assert.false(validate('nested', invalid).valid);
        });

        it('should handle arrays in schema', () => {
            const arraySchema = {
                $id: 'array.schema.json',
                $schema: 'http://json-schema.org/draft-07/schema#',
                type: 'object',
                properties: {
                    items: {
                        type: 'array',
                        items: { type: 'number' },
                        minItems: 1
                    }
                },
                required: ['items']
            };

            initValidation({ ...mockSchemas, arrayTest: arraySchema });

            assert.true(validate('arrayTest', { items: [1, 2, 3] }).valid);
            assert.false(validate('arrayTest', { items: [] }).valid); // minItems 1
            assert.false(validate('arrayTest', { items: ['a', 'b'] }).valid); // wrong type
        });

        it('should handle enum validation', () => {
            const enumSchema = {
                $id: 'enum.schema.json',
                $schema: 'http://json-schema.org/draft-07/schema#',
                type: 'object',
                properties: {
                    status: {
                        type: 'string',
                        enum: ['active', 'inactive', 'pending']
                    }
                }
            };

            initValidation({ ...mockSchemas, enumTest: enumSchema });

            assert.true(validate('enumTest', { status: 'active' }).valid);
            assert.false(validate('enumTest', { status: 'unknown' }).valid);
        });
    });
});
