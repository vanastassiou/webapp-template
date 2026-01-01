/**
 * Unit Tests: domainRegistry.js
 *
 * Tests for the domain registry pattern that allows multiple
 * calculation domains to be plugged into the system.
 */

import { describe, it, beforeEach, afterEach, assert } from '../test-utils.js';
import { mockDomainConfig, minimalDomainConfig, mockPropertyRanges } from '../fixtures/test-data.js';
import domainRegistry from '../../js/core/domainRegistry.js';

describe('domainRegistry.js', () => {

    // Store original state to restore after tests
    let originalDomains;

    beforeEach(() => {
        // Save current registry state
        originalDomains = { ...domainRegistry._getAll?.() || {} };
        // Clear registry for clean tests
        domainRegistry._clear?.();
    });

    afterEach(() => {
        // Restore original state
        domainRegistry._clear?.();
        if (originalDomains && Object.keys(originalDomains).length > 0) {
            Object.entries(originalDomains).forEach(([id, config]) => {
                try { domainRegistry.register(id, config); } catch (e) { /* ignore */ }
            });
        }
    });

    // ============================================
    // register()
    // ============================================

    describe('register', () => {

        it('should register a domain with valid config', () => {
            assert.doesNotThrow(() => {
                domainRegistry.register('test-domain', mockDomainConfig);
            });

            const domain = domainRegistry.get('test-domain');
            assert.notNull(domain);
            assert.equal(domain.properties, mockDomainConfig.properties);
        });

        it('should register a domain with minimal config', () => {
            assert.doesNotThrow(() => {
                domainRegistry.register('minimal-domain', minimalDomainConfig);
            });

            const domain = domainRegistry.get('minimal-domain');
            assert.notNull(domain);
        });

        it('should throw if properties is missing', () => {
            const invalidConfig = {
                calculateProperties: () => ({})
            };

            assert.throws(() => {
                domainRegistry.register('invalid', invalidConfig);
            }, 'properties');
        });

        it('should throw if calculateProperties is missing', () => {
            const invalidConfig = {
                properties: mockPropertyRanges
            };

            assert.throws(() => {
                domainRegistry.register('invalid', invalidConfig);
            }, 'calculateProperties');
        });

        it('should throw if domain ID is empty', () => {
            assert.throws(() => {
                domainRegistry.register('', mockDomainConfig);
            });
        });

        it('should throw if domain ID is not a string', () => {
            assert.throws(() => {
                domainRegistry.register(123, mockDomainConfig);
            });
        });

        it('should allow re-registering an existing domain (overwrite)', () => {
            domainRegistry.register('test', minimalDomainConfig);

            const updatedConfig = {
                ...minimalDomainConfig,
                properties: {
                    newProp: { min: 0, max: 50, name: 'New' }
                }
            };

            // Should not throw - overwrites existing
            assert.doesNotThrow(() => {
                domainRegistry.register('test', updatedConfig);
            });

            const domain = domainRegistry.get('test');
            assert.defined(domain.properties.newProp);
        });

        it('should store optional functions', () => {
            domainRegistry.register('full-domain', mockDomainConfig);

            const domain = domainRegistry.get('full-domain');

            assert.typeOf(domain.validateRecipe, 'function');
            assert.typeOf(domain.generateNotes, 'function');
        });
    });

    // ============================================
    // get()
    // ============================================

    describe('get', () => {

        it('should retrieve a registered domain', () => {
            domainRegistry.register('my-domain', mockDomainConfig);

            const domain = domainRegistry.get('my-domain');

            assert.notNull(domain);
            assert.equal(domain.properties, mockDomainConfig.properties);
        });

        it('should return null for unknown domain', () => {
            const domain = domainRegistry.get('nonexistent-domain');
            assert.null(domain);
        });

        it('should return null for empty string', () => {
            const domain = domainRegistry.get('');
            assert.null(domain);
        });

        it('should return null for null input', () => {
            const domain = domainRegistry.get(null);
            assert.null(domain);
        });

        it('should return null for undefined input', () => {
            const domain = domainRegistry.get(undefined);
            assert.null(domain);
        });
    });

    // ============================================
    // setActive() / getActive()
    // ============================================

    describe('setActive / getActive', () => {

        it('should set and get the active domain', () => {
            domainRegistry.register('domain-a', minimalDomainConfig);
            domainRegistry.register('domain-b', minimalDomainConfig);

            domainRegistry.setActive('domain-a');
            assert.equal(domainRegistry.getActive(), 'domain-a');

            domainRegistry.setActive('domain-b');
            assert.equal(domainRegistry.getActive(), 'domain-b');
        });

        it('should throw when setting unknown domain as active', () => {
            assert.throws(() => {
                domainRegistry.setActive('nonexistent');
            });
        });

        it('should return null when no active domain is set', () => {
            // After clear, no active domain
            const active = domainRegistry.getActive();
            assert.null(active);
        });

        it('should allow setting active to null to clear', () => {
            domainRegistry.register('test', minimalDomainConfig);
            domainRegistry.setActive('test');

            assert.doesNotThrow(() => {
                domainRegistry.setActive(null);
            });

            assert.null(domainRegistry.getActive());
        });
    });

    // ============================================
    // list()
    // ============================================

    describe('list', () => {

        it('should return empty array when no domains registered', () => {
            const list = domainRegistry.list();
            assert.deepEqual(list, []);
        });

        it('should return array of registered domain IDs', () => {
            domainRegistry.register('alpha', minimalDomainConfig);
            domainRegistry.register('beta', minimalDomainConfig);
            domainRegistry.register('gamma', minimalDomainConfig);

            const list = domainRegistry.list();

            assert.equal(list.length, 3);
            assert.contains(list, 'alpha');
            assert.contains(list, 'beta');
            assert.contains(list, 'gamma');
        });

        it('should return a new array each time', () => {
            domainRegistry.register('test', minimalDomainConfig);

            const list1 = domainRegistry.list();
            const list2 = domainRegistry.list();

            assert.notEqual(list1, list2); // Different array instances
            assert.deepEqual(list1, list2); // Same content
        });
    });

    // ============================================
    // has()
    // ============================================

    describe('has', () => {

        it('should return true for registered domain', () => {
            domainRegistry.register('exists', minimalDomainConfig);

            assert.true(domainRegistry.has('exists'));
        });

        it('should return false for unknown domain', () => {
            assert.false(domainRegistry.has('does-not-exist'));
        });

        it('should return false for empty string', () => {
            assert.false(domainRegistry.has(''));
        });

        it('should return false for null', () => {
            assert.false(domainRegistry.has(null));
        });

        it('should return false for undefined', () => {
            assert.false(domainRegistry.has(undefined));
        });
    });

    // ============================================
    // Integration: Using domain functions
    // ============================================

    describe('Domain function usage', () => {

        it('should calculate properties using registered function', () => {
            domainRegistry.register('calc-test', mockDomainConfig);

            const domain = domainRegistry.get('calc-test');
            const recipe = [
                { id: 'red', percentage: 50 },
                { id: 'blue', percentage: 50 }
            ];
            const materialsDB = {
                red: { details: { properties: { hue: 0, saturation: 100, brightness: 50, opacity: 100 } } },
                blue: { details: { properties: { hue: 240, saturation: 100, brightness: 50, opacity: 100 } } }
            };

            const props = domain.calculateProperties(recipe, materialsDB);

            assert.defined(props.hue);
            assert.defined(props.saturation);
            assert.defined(props.brightness);
            assert.defined(props.opacity);
        });

        it('should validate recipe using registered function', () => {
            domainRegistry.register('validate-test', mockDomainConfig);

            const domain = domainRegistry.get('validate-test');
            const validRecipe = [{ id: 'red', percentage: 100 }];
            const materialsDB = { red: {} };

            const result = domain.validateRecipe(validRecipe, materialsDB);

            assert.true(result.valid);
            assert.deepEqual(result.errors, []);
        });

        it('should generate notes using registered function', () => {
            domainRegistry.register('notes-test', mockDomainConfig);

            const domain = domainRegistry.get('notes-test');
            const lowSatProps = { saturation: 10, brightness: 50 };

            const notes = domain.generateNotes(lowSatProps, [], {});

            assert.ok(notes.length > 0);
            assert.equal(notes[0].type, 'info');
        });
    });
});
