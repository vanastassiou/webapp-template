/**
 * Reference resolution utilities
 * Joins normalized references with source definitions at runtime
 */

/**
 * Resolve a reference by joining with sources data
 * @param {Object} reference - Reference object with sourceId
 * @param {Object} sources - Sources database
 * @returns {Object|null|undefined} Enriched reference with source details
 */
export function resolveReference(reference, sources) {
    // Handle null/undefined input
    if (reference === null) return null;
    if (reference === undefined) return undefined;

    const source = sources?.[reference.sourceId];
    if (!source) {
        // Return partial reference with original data
        return {
            ...reference,
            sourceId: reference.sourceId,
            section: reference.section,
            sourceName: undefined,
            sourceDescription: undefined
        };
    }
    return {
        sourceId: reference.sourceId,
        sourceName: source.name,
        sourceDescription: source.description,
        baseUrl: source.baseUrl,
        publisher: source.publisher,
        fundedBy: source.fundedBy,
        section: reference.section,
        url: reference.url,
        doi: reference.doi,
        published: reference.published,
        note: reference.note
    };
}

/**
 * Resolve all references in an array
 * @param {Array} references - Array of reference objects
 * @param {Object} sources - Sources database
 * @returns {Array} Enriched references
 */
export function resolveReferences(references, sources) {
    if (!references || !Array.isArray(references)) return [];
    return references.map(ref => resolveReference(ref, sources));
}

/**
 * Enrich an item with resolved references
 * @param {Object} item - Data item with references property
 * @param {Object} sources - Sources database
 * @returns {Object|null} Item with enriched references
 */
export function enrichWithReferences(item, sources) {
    // Handle null/undefined input
    if (item === null) return null;
    if (item === undefined) return undefined;

    return {
        ...item,
        resolvedReferences: resolveReferences(item.references, sources)
    };
}

/**
 * Format a resolved reference for display
 * @param {Object} ref - Resolved reference object
 * @returns {string} Formatted reference string
 */
export function formatReference(ref) {
    // Handle null/undefined/empty input
    if (!ref) return '';
    if (!ref.sourceName && !ref.section) return '';

    let text = ref.sourceName || 'Unknown Source';
    if (ref.section) {
        text += `: ${ref.section}`;
    }
    if (ref.published) {
        text += ` (${ref.published})`;
    }
    return text;
}

/**
 * Get a link for a reference (URL or DOI)
 * @param {Object} ref - Reference object
 * @returns {string|null} URL to the reference or null
 */
export function getReferenceLink(ref) {
    // Handle null/undefined/empty input
    if (!ref) return null;

    if (ref.url) return ref.url;
    if (ref.doi) return `https://doi.org/${ref.doi}`;
    if (ref.baseUrl) return ref.baseUrl;
    return null;
}
