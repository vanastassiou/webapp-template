/**
 * Recipe Template - Main Entry Point
 * Initializes the application and loads data
 */

import { state } from './state/state.js';
import { initValidation, validateAllStrict, shouldSkipValidation } from './lib/validation.js';
import { restoreState, enableAutoSave } from './lib/persistence.js';
import { enrichWithReferences } from './lib/references.js';
import { initUI } from './ui/ui.js';
import { toast } from './ui/components/toast.js';

// Import domain registration (auto-registers)
import { DOMAIN_ID } from './domain/demo/register.js';

// ============================================
// Data Loading
// ============================================

/**
 * Load a JSON file
 * @param {string} path - Path to JSON file
 * @returns {Promise<Object>} Parsed JSON
 */
async function loadJSON(path) {
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error(`Failed to load ${path}: ${response.status}`);
    }
    return response.json();
}

/**
 * Load all data files
 * @returns {Promise<Object>} All loaded data
 */
async function loadData() {
    const basePath = './data';
    const demoPath = './data/demo';

    try {
        // Load in parallel
        const [
            sources,
            materials,
            glossary,
            procedures,
            schemas
        ] = await Promise.all([
            loadJSON(`${basePath}/sources.json`),
            loadJSON(`${demoPath}/materials.json`),
            loadJSON(`${demoPath}/glossary.json`),
            loadJSON(`${demoPath}/procedures.json`),
            loadSchemas(basePath)
        ]);

        return {
            sources,
            materials,
            glossary,
            procedures,
            schemas
        };
    } catch (e) {
        console.error('Error loading data:', e);
        throw e;
    }
}

/**
 * Load schema files
 * @param {string} basePath - Base path for data
 * @returns {Promise<Object>} Schema objects
 */
async function loadSchemas(basePath) {
    const schemaPath = `${basePath}/schemas`;

    const [
        commonDefinitions,
        sources,
        materials,
        glossary,
        procedures
    ] = await Promise.all([
        loadJSON(`${schemaPath}/common-definitions.schema.json`),
        loadJSON(`${schemaPath}/sources.schema.json`),
        loadJSON(`${schemaPath}/materials.schema.json`),
        loadJSON(`${schemaPath}/glossary.schema.json`),
        loadJSON(`${schemaPath}/procedures.schema.json`)
    ]);

    return {
        commonDefinitions,
        sources,
        materials,
        glossary,
        procedures
    };
}

// ============================================
// Initialization
// ============================================

/**
 * Enrich data with resolved references
 * @param {Object} data - Raw data
 * @returns {Object} Enriched data
 */
function enrichData(data) {
    const { sources, materials, glossary, procedures } = data;

    // Enrich materials with resolved references
    const enrichedMaterials = {};
    for (const [id, material] of Object.entries(materials)) {
        enrichedMaterials[id] = enrichWithReferences(material, sources);
    }

    // Enrich glossary with resolved references
    const enrichedGlossary = {};
    for (const [id, term] of Object.entries(glossary)) {
        enrichedGlossary[id] = enrichWithReferences(term, sources);
    }

    return {
        materials: enrichedMaterials,
        glossary: enrichedGlossary,
        procedures,
        sources
    };
}

/**
 * Initialize the application
 */
async function init() {
    console.log('Recipe Template initializing...');

    try {
        // Show loading state
        const appContainer = document.getElementById('app');
        if (appContainer) {
            appContainer.classList.add('loading');
        }

        // Load data
        const rawData = await loadData();

        // Validate data (only in development)
        if (!shouldSkipValidation()) {
            try {
                initValidation(rawData.schemas);
                validateAllStrict({
                    sources: rawData.sources,
                    materials: rawData.materials,
                    glossary: rawData.glossary,
                    procedures: rawData.procedures
                });
            } catch (e) {
                console.error('Validation failed:', e);
                toast.error('Data validation failed - check console');
            }
        }

        // Enrich data with references
        const enrichedData = enrichData(rawData);

        // Update state with loaded data
        state.materialsDatabase = enrichedData.materials;
        state.glossaryData = enrichedData.glossary;
        state.proceduresData = enrichedData.procedures;
        state.sourcesData = enrichedData.sources;

        // Restore saved state
        const restored = restoreState(DOMAIN_ID);
        if (restored) {
            if (restored.recipe) state.recipe = restored.recipe;
            if (restored.recipeLocks) state.recipeLocks = restored.recipeLocks;
            if (restored.excludedMaterials) state.excludedMaterials = restored.excludedMaterials;
            console.log('Restored saved state');
        }

        // Enable auto-save
        enableAutoSave(state, DOMAIN_ID);

        // Initialize UI
        initUI({ domainId: DOMAIN_ID });

        // Remove loading state
        if (appContainer) {
            appContainer.classList.remove('loading');
        }

        console.log('Recipe Template initialized successfully');
        toast.success('Application loaded');

    } catch (e) {
        console.error('Initialization failed:', e);
        toast.error('Failed to initialize application');

        const appContainer = document.getElementById('app');
        if (appContainer) {
            appContainer.classList.remove('loading');
            appContainer.innerHTML = `
                <div class="error-container">
                    <h2>Failed to Load</h2>
                    <p>There was an error loading the application.</p>
                    <pre>${e.message}</pre>
                    <button onclick="location.reload()">Retry</button>
                </div>
            `;
        }
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
