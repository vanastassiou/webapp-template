/**
 * Unit Tests: references.js
 *
 * Tests for reference resolution utilities that join normalized
 * reference data with source definitions at runtime.
 */

import { describe, it, beforeEach, assert } from '../test-utils.js';
import { mockSources, mockGlossary } from '../fixtures/test-data.js';
import {
    resolveReference,
    resolveReferences,
    enrichWithReferences,
    formatReference,
    getReferenceLink
} from '../../js/lib/references.js';

describe('references.js', () => {

    // ============================================
    // resolveReference()
    // ============================================

    describe('resolveReference', () => {

        it('should join reference with source definition', () => {
            const reference = {
                sourceId: 'color-theory',
                section: 'Primary Colors'
            };

            const resolved = resolveReference(reference, mockSources);

            assert.equal(resolved.sourceId, 'color-theory');
            assert.equal(resolved.section, 'Primary Colors');
            assert.equal(resolved.sourceName, 'Color Theory Basics');
            assert.equal(resolved.sourceDescription, 'Fundamental color theory reference');
            assert.equal(resolved.publisher, 'Art Academy');
        });

        it('should include optional reference fields', () => {
            const reference = {
                sourceId: 'wikipedia',
                section: 'Color Mixing',
                url: 'https://en.wikipedia.org/wiki/Color_mixing',
                doi: '10.1234/example',
                published: '2023',
                note: 'See the examples section'
            };

            const resolved = resolveReference(reference, mockSources);

            assert.equal(resolved.url, 'https://en.wikipedia.org/wiki/Color_mixing');
            assert.equal(resolved.doi, '10.1234/example');
            assert.equal(resolved.published, '2023');
            assert.equal(resolved.note, 'See the examples section');
        });

        it('should handle missing source gracefully', () => {
            const reference = {
                sourceId: 'nonexistent',
                section: 'Some Section'
            };

            const resolved = resolveReference(reference, mockSources);

            assert.equal(resolved.sourceId, 'nonexistent');
            assert.equal(resolved.section, 'Some Section');
            assert.equal(resolved.sourceName, undefined);
        });

        it('should handle null reference', () => {
            const resolved = resolveReference(null, mockSources);
            assert.null(resolved);
        });

        it('should handle undefined reference', () => {
            const resolved = resolveReference(undefined, mockSources);
            assert.undefined(resolved);
        });

        it('should handle empty sources object', () => {
            const reference = {
                sourceId: 'color-theory',
                section: 'Test'
            };

            const resolved = resolveReference(reference, {});

            assert.equal(resolved.sourceId, 'color-theory');
            assert.undefined(resolved.sourceName);
        });
    });

    // ============================================
    // resolveReferences()
    // ============================================

    describe('resolveReferences', () => {

        it('should resolve an array of references', () => {
            const references = [
                { sourceId: 'color-theory', section: 'Hue' },
                { sourceId: 'wikipedia', section: 'Color' }
            ];

            const resolved = resolveReferences(references, mockSources);

            assert.equal(resolved.length, 2);
            assert.equal(resolved[0].sourceName, 'Color Theory Basics');
            assert.equal(resolved[1].sourceName, 'Wikipedia');
        });

        it('should return empty array for null input', () => {
            const resolved = resolveReferences(null, mockSources);
            assert.deepEqual(resolved, []);
        });

        it('should return empty array for undefined input', () => {
            const resolved = resolveReferences(undefined, mockSources);
            assert.deepEqual(resolved, []);
        });

        it('should return empty array for non-array input', () => {
            const resolved = resolveReferences('not an array', mockSources);
            assert.deepEqual(resolved, []);
        });

        it('should handle empty array', () => {
            const resolved = resolveReferences([], mockSources);
            assert.deepEqual(resolved, []);
        });

        it('should handle mixed valid and invalid references', () => {
            const references = [
                { sourceId: 'color-theory', section: 'Valid' },
                { sourceId: 'nonexistent', section: 'Invalid' }
            ];

            const resolved = resolveReferences(references, mockSources);

            assert.equal(resolved.length, 2);
            assert.equal(resolved[0].sourceName, 'Color Theory Basics');
            assert.undefined(resolved[1].sourceName);
        });
    });

    // ============================================
    // enrichWithReferences()
    // ============================================

    describe('enrichWithReferences', () => {

        it('should add resolvedReferences property to item', () => {
            const item = {
                name: 'Test Item',
                references: [
                    { sourceId: 'color-theory', section: 'Test' }
                ]
            };

            const enriched = enrichWithReferences(item, mockSources);

            assert.defined(enriched.resolvedReferences);
            assert.equal(enriched.resolvedReferences.length, 1);
            assert.equal(enriched.resolvedReferences[0].sourceName, 'Color Theory Basics');
        });

        it('should preserve original item properties', () => {
            const item = {
                name: 'Test Item',
                type: 'test',
                customField: 'custom value',
                references: [
                    { sourceId: 'color-theory', section: 'Test' }
                ]
            };

            const enriched = enrichWithReferences(item, mockSources);

            assert.equal(enriched.name, 'Test Item');
            assert.equal(enriched.type, 'test');
            assert.equal(enriched.customField, 'custom value');
        });

        it('should handle item without references', () => {
            const item = {
                name: 'No References Item'
            };

            const enriched = enrichWithReferences(item, mockSources);

            assert.equal(enriched.name, 'No References Item');
            assert.deepEqual(enriched.resolvedReferences, []);
        });

        it('should handle null item', () => {
            const enriched = enrichWithReferences(null, mockSources);
            assert.null(enriched);
        });

        it('should not modify the original item', () => {
            const item = {
                name: 'Original',
                references: [{ sourceId: 'color-theory', section: 'Test' }]
            };

            const enriched = enrichWithReferences(item, mockSources);

            assert.undefined(item.resolvedReferences);
            assert.defined(enriched.resolvedReferences);
        });
    });

    // ============================================
    // formatReference()
    // ============================================

    describe('formatReference', () => {

        it('should format reference with source name and section', () => {
            const ref = {
                sourceName: 'Color Theory',
                section: 'Chapter 3'
            };

            const formatted = formatReference(ref);

            assert.equal(formatted, 'Color Theory: Chapter 3');
        });

        it('should include published year when present', () => {
            const ref = {
                sourceName: 'Color Theory',
                section: 'Chapter 3',
                published: '2020'
            };

            const formatted = formatReference(ref);

            assert.equal(formatted, 'Color Theory: Chapter 3 (2020)');
        });

        it('should handle missing section', () => {
            const ref = {
                sourceName: 'Color Theory'
            };

            const formatted = formatReference(ref);

            assert.equal(formatted, 'Color Theory');
        });

        it('should handle missing source name', () => {
            const ref = {
                section: 'Chapter 3'
            };

            const formatted = formatReference(ref);

            assert.ok(formatted.includes('Chapter 3') || formatted === 'Unknown Source');
        });

        it('should handle null reference', () => {
            const formatted = formatReference(null);
            assert.equal(formatted, '');
        });

        it('should handle empty reference object', () => {
            const formatted = formatReference({});
            // Should return empty string or some default
            assert.typeOf(formatted, 'string');
        });
    });

    // ============================================
    // getReferenceLink()
    // ============================================

    describe('getReferenceLink', () => {

        it('should return url if present', () => {
            const ref = {
                url: 'https://example.com/page',
                doi: '10.1234/test',
                baseUrl: 'https://example.com'
            };

            const link = getReferenceLink(ref);

            assert.equal(link, 'https://example.com/page');
        });

        it('should return DOI URL if no url but doi present', () => {
            const ref = {
                doi: '10.1234/test',
                baseUrl: 'https://example.com'
            };

            const link = getReferenceLink(ref);

            assert.equal(link, 'https://doi.org/10.1234/test');
        });

        it('should return baseUrl if no url or doi', () => {
            const ref = {
                baseUrl: 'https://example.com'
            };

            const link = getReferenceLink(ref);

            assert.equal(link, 'https://example.com');
        });

        it('should return null if no link available', () => {
            const ref = {
                sourceName: 'Book without URL'
            };

            const link = getReferenceLink(ref);

            assert.null(link);
        });

        it('should return null for null reference', () => {
            const link = getReferenceLink(null);
            assert.null(link);
        });

        it('should return null for empty reference', () => {
            const link = getReferenceLink({});
            assert.null(link);
        });
    });
});
