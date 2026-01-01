/**
 * JSON Export/Import
 * Machine-readable recipe format for sharing and persistence
 */

/**
 * Export recipe as JSON string
 * @param {Object} recipeOutput - Output from createRecipeOutput
 * @param {Object} options - { includeCalculated, pretty, settings }
 * @returns {string} JSON string
 */
export function exportRecipeJSON(recipeOutput, options = {}) {
    const exportData = {
        // Version for future format migrations
        version: '1.0',
        exported: new Date().toISOString(),

        // Domain identification
        domain: recipeOutput.meta.domain,

        // Core recipe (importable)
        recipe: {
            materials: recipeOutput.recipe.materials.map(m => ({
                id: m.id,
                percentage: m.percentage
            })),
            settings: options.settings || {}
        }
    };

    // Optionally include calculated data (informational, not imported)
    if (options.includeCalculated !== false) {
        exportData.calculated = {
            properties: Object.fromEntries(
                Object.entries(recipeOutput.properties).map(([key, prop]) => [
                    key,
                    { value: prop.value, status: prop.status }
                ])
            ),
            summary: recipeOutput.summary.qualitative,
            domainData: recipeOutput.domainData
        };
    }

    return options.pretty
        ? JSON.stringify(exportData, null, 2)
        : JSON.stringify(exportData);
}

/**
 * Import recipe from JSON string
 * @param {string} jsonString - JSON string to import
 * @returns {Object} { valid, data, domain, error }
 */
export function importRecipeJSON(jsonString) {
    try {
        const data = JSON.parse(jsonString);

        // Validate structure
        if (!data.version) {
            return { valid: false, error: 'Missing version field' };
        }
        if (!data.domain) {
            return { valid: false, error: 'Missing domain field' };
        }
        if (!data.recipe?.materials || !Array.isArray(data.recipe.materials)) {
            return { valid: false, error: 'Missing or invalid recipe.materials' };
        }

        // Validate each material
        for (const m of data.recipe.materials) {
            if (!m.id) {
                return { valid: false, error: 'Material missing id field' };
            }
            if (typeof m.percentage !== 'number') {
                return { valid: false, error: `Material ${m.id} missing percentage` };
            }
        }

        return {
            valid: true,
            data: data.recipe,
            domain: data.domain,
            settings: data.recipe.settings || {}
        };
    } catch (e) {
        return { valid: false, error: `Parse error: ${e.message}` };
    }
}

/**
 * Export recipe as URL-safe string (for sharing links)
 * Uses base64 encoding
 * @param {Object} recipeOutput - Recipe output
 * @returns {string} Base64 encoded string
 */
export function exportRecipeBase64(recipeOutput) {
    const minimalData = {
        v: 1,
        d: recipeOutput.meta.domain,
        r: recipeOutput.recipe.materials.map(m => [m.id, m.percentage])
    };

    const json = JSON.stringify(minimalData);
    return btoa(encodeURIComponent(json));
}

/**
 * Import recipe from base64 string
 * @param {string} base64String - Base64 encoded recipe
 * @returns {Object} { valid, data, domain, error }
 */
export function importRecipeBase64(base64String) {
    try {
        const json = decodeURIComponent(atob(base64String));
        const data = JSON.parse(json);

        if (!data.v || !data.d || !data.r) {
            return { valid: false, error: 'Invalid format' };
        }

        const materials = data.r.map(([id, percentage]) => ({ id, percentage }));

        return {
            valid: true,
            data: { materials },
            domain: data.d
        };
    } catch (e) {
        return { valid: false, error: `Decode error: ${e.message}` };
    }
}

/**
 * Download a file with the given content
 * @param {string} content - File content
 * @param {string} filename - Filename to save as
 * @param {string} mimeType - MIME type of the file
 */
export function downloadFile(content, filename, mimeType = 'application/json') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
}

/**
 * Download recipe as JSON file
 * @param {Object} recipeOutput - Recipe output
 * @param {string} filename - Filename (without extension)
 */
export function downloadRecipeJSON(recipeOutput, filename = 'recipe') {
    const json = exportRecipeJSON(recipeOutput, { pretty: true });
    downloadFile(json, `${filename}.json`, 'application/json');
}

/**
 * Download recipe as Markdown file
 * @param {string} markdown - Markdown content
 * @param {string} filename - Filename (without extension)
 */
export function downloadRecipeMarkdown(markdown, filename = 'recipe') {
    downloadFile(markdown, `${filename}.md`, 'text/markdown');
}

/**
 * Copy text to clipboard
 * @param {string} text - Text to copy
 * @returns {Promise<boolean>} True if successful
 */
export async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (e) {
        // Fallback for older browsers
        try {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            return true;
        } catch (e2) {
            console.error('Failed to copy to clipboard:', e2);
            return false;
        }
    }
}

/**
 * Read file as text (for import)
 * @param {File} file - File object from input
 * @returns {Promise<string>} File contents
 */
export function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
    });
}
