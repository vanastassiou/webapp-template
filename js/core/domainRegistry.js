/**
 * Domain Registration Interface
 * Allows domains to register their calculation functions and property definitions
 */

const domainRegistry = {
    domains: {},
    activeDomain: null,

    /**
     * Register a domain calculator
     * @param {string} domainId - Unique domain identifier (e.g., "soapmaking", "fragrance")
     * @param {Object} config - Domain configuration
     */
    register(domainId, config) {
        // Validate domainId
        if (typeof domainId !== 'string' || domainId === '') {
            throw new Error('Domain ID must be a non-empty string');
        }

        // Validate required fields
        if (!config.properties) {
            throw new Error(`Domain ${domainId} must define properties`);
        }
        if (!config.calculateProperties) {
            throw new Error(`Domain ${domainId} must define calculateProperties function`);
        }

        this.domains[domainId] = {
            id: domainId,

            // Required: Property definitions with ranges
            // { hardness: { min: 29, max: 54, name: "Hardness", ideal: { min: 35, max: 45 } }, ... }
            properties: config.properties,

            // Required: Property calculation function
            // Signature: (recipe, materialsDB) => { propertyKey: value, ... }
            calculateProperties: config.calculateProperties,

            // Optional: Material contribution calculation for a specific property
            // Signature: (recipe, materialsDB, propertyKey) => { materialId: contribution, ... }
            calculateContribution: config.calculateContribution || null,

            // Optional: Recipe validation
            // Signature: (recipe, materialsDB) => { valid: boolean, errors: [] }
            validateRecipe: config.validateRecipe || (() => ({ valid: true, errors: [] })),

            // Optional: Recipe notes/warnings generator
            // Signature: (properties, recipe, materialsDB) => [{ type, icon, text }, ...]
            generateNotes: config.generateNotes || (() => []),

            // Optional: Custom markdown sections for export
            // Signature: (recipeOutput) => [string, ...]
            generateMarkdownSections: config.generateMarkdownSections || null,

            // Optional: Property-to-target conversion for optimizer
            // Signature: (propertyTargets) => { targetKey: value, ... }
            propertiesToTargets: config.propertiesToTargets || null,

            // Optional: Optimization constraints
            optimizationConstraints: config.optimizationConstraints || {
                minMaterialPercent: 1,
                maxMaterialPercent: 100,
                maxMaterials: 8
            },

            // Optional: Unit configurations
            units: config.units || {
                metric: { weight: 'g', volume: 'mL' },
                imperial: { weight: 'oz', volume: 'fl oz' }
            },

            // Optional: Material property path for weighted averages
            // Path to the property object within material.details (e.g., 'fattyAcids')
            materialPropertyPath: config.materialPropertyPath || null
        };

        console.log(`Registered domain: ${domainId}`);
    },

    /**
     * Get a registered domain
     * @param {string} domainId - Domain identifier
     * @returns {Object|null} Domain configuration or null
     */
    get(domainId) {
        return this.domains[domainId] || null;
    },

    /**
     * Set the active domain
     * @param {string|null} domainId - Domain identifier or null to clear
     */
    setActive(domainId) {
        if (domainId === null) {
            this.activeDomain = null;
            return;
        }
        if (!this.domains[domainId]) {
            throw new Error(`Unknown domain: ${domainId}`);
        }
        this.activeDomain = domainId;
    },

    /**
     * Get the active domain ID
     * @returns {string|null} Active domain ID or null
     */
    getActive() {
        return this.activeDomain;
    },

    /**
     * Get the active domain configuration
     * @returns {Object|null} Active domain configuration
     */
    getActiveConfig() {
        return this.activeDomain ? this.domains[this.activeDomain] : null;
    },

    /**
     * List all registered domains
     * @returns {Array} Array of domain IDs
     */
    list() {
        return Object.keys(this.domains);
    },

    /**
     * Check if a domain is registered
     * @param {string} domainId - Domain identifier
     * @returns {boolean}
     */
    has(domainId) {
        return domainId in this.domains;
    },

    // ============================================
    // Test Helper Methods (prefixed with _)
    // ============================================

    /**
     * Clear all registered domains (for testing)
     */
    _clear() {
        this.domains = {};
        this.activeDomain = null;
    },

    /**
     * Get all registered domains (for testing)
     * @returns {Object} All domain configurations
     */
    _getAll() {
        return { ...this.domains };
    }
};

export default domainRegistry;
