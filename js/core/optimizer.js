/**
 * Generic recipe optimization algorithms
 * Finds optimal material combinations to match target profiles
 *
 * Algorithm notes:
 * - Uses iterative gradient descent with O(n²) pair comparisons per iteration
 * - Convergence: stops at max iterations or error < threshold
 * - Not globally optimal, but produces good practical results
 */

import domainRegistry from './domainRegistry.js';
import { calculateProperties, getPropertyRanges, allPropertiesInRange, evaluateProperties } from './calculator.js';
import { OPTIMIZER } from '../lib/constants.js';

// ============================================
// Dietary Filtering
// ============================================

/**
 * Check if a material has significant ethical concerns
 * @param {Object} item - Material data object
 * @returns {boolean} True if significant concerns exist
 */
function hasSignificantEthicalConcerns(item) {
    const concerns = item.ethicalConcerns;
    if (!concerns) return false;

    const environmental = concerns.environmental || [];
    const social = concerns.social || [];
    const political = concerns.political || [];

    // Any social or political concerns are significant
    if (social.length > 0 || political.length > 0) return true;
    // Multiple environmental concerns are significant
    if (environmental.length >= 2) return true;

    return false;
}

/**
 * Filter materials based on dietary requirements
 * @param {Object} database - Materials database
 * @param {Object} filters - { animalBased, sourcingConcerns, commonAllergens }
 * @returns {Set} Set of material IDs to exclude
 */
export function getDietaryExclusions(database, filters = {}) {
    const exclusions = new Set();

    // Handle null/undefined filters
    if (!filters) return exclusions;

    if (!filters.animalBased && !filters.sourcingConcerns && !filters.commonAllergens) {
        return exclusions;
    }

    for (const [id, item] of Object.entries(database)) {
        const dietary = item.dietary || {};

        if (filters.animalBased && dietary.animalBased === true) {
            exclusions.add(id);
        } else if (filters.sourcingConcerns && hasSignificantEthicalConcerns(item)) {
            exclusions.add(id);
        } else if (filters.commonAllergens && dietary.commonAllergen === true) {
            exclusions.add(id);
        }
    }

    return exclusions;
}

// ============================================
// Error & Scoring Functions
// ============================================

/**
 * Calculate error between current and target profiles
 * Uses sum of squared differences
 * @param {Object} current - Current profile values
 * @param {Object} target - Target values (only specified keys are compared)
 * @param {Function} isValidTarget - Function to check if a target value is valid
 * @returns {number} Sum of squared differences
 */
export function calculateProfileError(current, target, isValidTarget = (v) => v !== undefined && v !== '') {
    let error = 0;
    for (const key of Object.keys(target)) {
        if (isValidTarget(target[key])) {
            const targetVal = parseFloat(target[key]);
            const currentVal = current[key] || 0;
            error += Math.pow(targetVal - currentVal, 2);
        }
    }
    return error;
}

/**
 * Calculate match quality as percentage
 * @param {Object} achieved - Achieved profile
 * @param {Object} target - Target profile
 * @param {number} scalingFactor - How much deviation affects quality
 * @returns {number} Match quality 0-100
 */
export function calculateMatchQuality(achieved, target, scalingFactor = OPTIMIZER.DEFAULT_SCALING_FACTOR) {
    const keys = Object.keys(target).filter(k => target[k] !== undefined && target[k] !== '');
    if (keys.length === 0) return 100;

    const totalDeviation = keys.reduce((sum, key) => {
        const targetVal = parseFloat(target[key]);
        const achievedVal = achieved[key] || 0;
        return sum + Math.abs(targetVal - achievedVal);
    }, 0);

    const avgDeviation = totalDeviation / keys.length;
    return Math.max(0, Math.min(100, Math.round(100 - avgDeviation * scalingFactor)));
}

// ============================================
// Weight Optimization
// ============================================

/**
 * Optimize weights for selected materials to minimize profile error
 * @param {string} domainId - Domain identifier
 * @param {Array} selectedIds - Array of material IDs
 * @param {Object} targetProfile - Target property values
 * @param {Object} materialsDB - Materials database
 * @param {Object} constraints - { minPercent, maxPercent }
 * @returns {Array} Array of {id, percentage} with optimized percentages
 */
export function optimizeWeights(domainId, selectedIds, targetProfile, materialsDB, constraints = {}) {
    const domain = domainRegistry.get(domainId);
    if (!domain) throw new Error(`Unknown domain: ${domainId}`);

    const minPercent = constraints.minPercent || domain.optimizationConstraints?.minMaterialPercent || OPTIMIZER.MIN_MATERIAL_PERCENT;
    const maxPercent = constraints.maxPercent || domain.optimizationConstraints?.maxMaterialPercent || OPTIMIZER.MAX_MATERIAL_PERCENT;
    const numMaterials = selectedIds.length;

    if (numMaterials === 0) return [];
    if (numMaterials === 1) return [{ id: selectedIds[0], percentage: 100 }];

    // Start with equal distribution
    let recipe = selectedIds.map(id => ({
        id,
        percentage: 100 / numMaterials
    }));

    // Iterative optimization (gradient descent)
    const stepSize = 2;
    const iterations = OPTIMIZER.MAX_ITERATIONS;

    for (let iter = 0; iter < iterations; iter++) {
        const currentProperties = domain.calculateProperties(recipe, materialsDB);
        const currentError = calculateProfileError(currentProperties, targetProfile);

        if (currentError < OPTIMIZER.CONVERGENCE_THRESHOLD) break;

        // Try adjusting each pair of materials
        let bestRecipe = recipe;
        let bestError = currentError;

        for (let i = 0; i < numMaterials; i++) {
            for (let j = i + 1; j < numMaterials; j++) {
                // Try both directions
                const candidates = [
                    createTestRecipe(recipe, i, j, stepSize, minPercent, maxPercent),
                    createTestRecipe(recipe, j, i, stepSize, minPercent, maxPercent)
                ];

                for (const testRecipe of candidates) {
                    const testProperties = domain.calculateProperties(testRecipe, materialsDB);
                    const error = calculateProfileError(testProperties, targetProfile);

                    if (error < bestError) {
                        bestError = error;
                        bestRecipe = testRecipe;
                    }
                }
            }
        }

        if (bestError >= currentError) break; // No improvement possible
        recipe = bestRecipe;
    }

    // Enforce constraints and normalize
    return normalizeRecipe(recipe, minPercent, maxPercent);
}

/**
 * Create a test recipe with one material increased and another decreased
 */
function createTestRecipe(recipe, increaseIdx, decreaseIdx, stepSize, minPercent, maxPercent) {
    const testRecipe = recipe.map((r, idx) => {
        if (idx === increaseIdx) {
            return { ...r, percentage: Math.min(maxPercent, r.percentage + stepSize) };
        }
        if (idx === decreaseIdx) {
            return { ...r, percentage: Math.max(minPercent, r.percentage - stepSize) };
        }
        return { ...r };
    });

    // Normalize to 100%
    const total = testRecipe.reduce((s, r) => s + r.percentage, 0);
    testRecipe.forEach(r => r.percentage = r.percentage / total * 100);

    return testRecipe;
}

/**
 * Normalize recipe percentages
 */
function normalizeRecipe(recipe, minPercent, maxPercent) {
    // Enforce constraints
    let result = recipe.map(r => ({
        ...r,
        percentage: Math.max(minPercent, Math.min(maxPercent, r.percentage))
    }));

    // Normalize to 100%
    const total = result.reduce((s, r) => s + r.percentage, 0);
    result.forEach(r => r.percentage = Math.round(r.percentage / total * 100));

    // Fix rounding errors
    const roundedTotal = result.reduce((s, r) => s + r.percentage, 0);
    if (roundedTotal !== 100) {
        const maxIdx = result.reduce((maxI, r, i, arr) =>
            r.percentage > arr[maxI].percentage ? i : maxI, 0);
        result[maxIdx].percentage += (100 - roundedTotal);
    }

    return result;
}

// ============================================
// Material Selection
// ============================================

/**
 * Find materials that best match target profile
 * @param {string} domainId - Domain identifier
 * @param {Object} targetProfile - Target property values
 * @param {Object} materialsDB - Materials database
 * @param {Object} options - { maxMaterials, excludeMaterials, requireMaterials, lockedMaterials }
 * @returns {Object} { recipe, achieved, error, matchQuality }
 */
export function findMaterialsForProfile(domainId, targetProfile, materialsDB, options = {}) {
    const domain = domainRegistry.get(domainId);
    if (!domain) throw new Error(`Unknown domain: ${domainId}`);

    const maxMaterials = options.maxMaterials || domain.optimizationConstraints?.maxMaterials || 8;
    const excludeMaterials = new Set(options.excludeMaterials || []);
    const requireMaterials = options.requireMaterials || [];
    const lockedMaterials = options.lockedMaterials || [];

    const lockedIds = new Set(lockedMaterials.map(m => m.id));

    // Get available materials
    const availableMaterials = Object.entries(materialsDB)
        .filter(([id]) => !excludeMaterials.has(id) && !lockedIds.has(id))
        .map(([id, data]) => ({ id, ...data }));

    // Start with required materials (excluding locked ones)
    const selectedIds = [...requireMaterials].filter(id => !lockedIds.has(id));

    // Score and rank available materials
    const scoredMaterials = scoreMaterialsForTarget(domain, availableMaterials, targetProfile, materialsDB);

    // Greedy selection
    const availableSlots = maxMaterials - lockedMaterials.length;
    greedySelectMaterials(domain, scoredMaterials, selectedIds, availableSlots, targetProfile, materialsDB);

    // Build final result
    const allIds = [...lockedMaterials.map(m => m.id), ...selectedIds];
    const finalRecipe = optimizeWeights(domainId, allIds, targetProfile, materialsDB);

    // Reorder so locked materials come first
    const lockedRecipe = lockedMaterials.map(lm =>
        finalRecipe.find(r => r.id === lm.id) || lm
    );
    const unlockedRecipe = finalRecipe.filter(r => !lockedIds.has(r.id));
    const orderedRecipe = [...lockedRecipe, ...unlockedRecipe];

    const achieved = domain.calculateProperties(orderedRecipe, materialsDB);
    const error = calculateProfileError(achieved, targetProfile);
    const matchQuality = calculateMatchQuality(achieved, targetProfile);

    return {
        recipe: orderedRecipe,
        achieved,
        error,
        matchQuality
    };
}

/**
 * Score materials by how well they can help achieve target profile
 */
function scoreMaterialsForTarget(domain, availableMaterials, targetProfile, materialsDB) {
    return availableMaterials
        .map(material => {
            // Use domain's calculateProperties to score
            const singleRecipe = [{ id: material.id, percentage: 100 }];
            const properties = domain.calculateProperties(singleRecipe, materialsDB);

            let score = 0;
            for (const [key, target] of Object.entries(targetProfile)) {
                if (target === undefined || target === '') continue;
                const targetVal = parseFloat(target);
                const materialVal = properties[key] || 0;

                // Score based on how close this material gets to target
                const diff = Math.abs(targetVal - materialVal);
                score += Math.max(0, 100 - diff);
            }

            return { ...material, score };
        })
        .sort((a, b) => b.score - a.score);
}

/**
 * Greedy material selection
 */
function greedySelectMaterials(domain, scoredMaterials, selectedIds, maxSlots, targetProfile, materialsDB) {
    while (selectedIds.length < maxSlots && scoredMaterials.length > 0) {
        let bestMaterial = null;
        let bestImprovement = -Infinity;

        for (const material of scoredMaterials) {
            if (selectedIds.includes(material.id)) continue;

            const testIds = [...selectedIds, material.id];
            const testRecipe = testIds.map(id => ({
                id,
                percentage: 100 / testIds.length
            }));
            const testProperties = domain.calculateProperties(testRecipe, materialsDB);
            const testError = calculateProfileError(testProperties, targetProfile);

            const currentRecipe = selectedIds.map(id => ({
                id,
                percentage: 100 / (selectedIds.length || 1)
            }));
            const currentProperties = selectedIds.length > 0
                ? domain.calculateProperties(currentRecipe, materialsDB)
                : {};
            const currentError = selectedIds.length > 0
                ? calculateProfileError(currentProperties, targetProfile)
                : Infinity;

            const improvement = currentError - testError;

            if (improvement > bestImprovement) {
                bestImprovement = improvement;
                bestMaterial = material;
            }
        }

        if (bestMaterial && bestImprovement > 0) {
            selectedIds.push(bestMaterial.id);
            const idx = scoredMaterials.findIndex(m => m.id === bestMaterial.id);
            if (idx !== -1) scoredMaterials.splice(idx, 1);
        } else {
            break;
        }
    }
}

// ============================================
// Random Recipe Generation
// ============================================

/**
 * Generate a random recipe with properties in acceptable ranges
 * @param {string} domainId - Domain identifier
 * @param {Object} materialsDB - Materials database
 * @param {Object} options - { excludeMaterials, minMaterials, maxMaterials, lockedMaterials, maxAttempts }
 * @returns {Object|null} { recipe, properties } or null
 */
export function generateRandomRecipe(domainId, materialsDB, options = {}) {
    const domain = domainRegistry.get(domainId);
    if (!domain) throw new Error(`Unknown domain: ${domainId}`);

    const excludeMaterials = new Set(options.excludeMaterials || []);
    const lockedMaterials = options.lockedMaterials || [];
    const minMaterials = options.minMaterials || 3;
    const maxMaterials = options.maxMaterials || 5;
    const maxAttempts = options.maxAttempts || 50;

    const lockedTotal = lockedMaterials.reduce((sum, m) => sum + m.percentage, 0);
    const remainingPercent = 100 - lockedTotal;

    if (remainingPercent <= 0 && lockedMaterials.length > 0) {
        const recipe = [...lockedMaterials];
        const properties = domain.calculateProperties(recipe, materialsDB);
        return { recipe, properties };
    }

    const lockedIds = new Set(lockedMaterials.map(m => m.id));
    const availableMaterials = Object.keys(materialsDB).filter(id =>
        !excludeMaterials.has(id) && !lockedIds.has(id)
    );

    const neededMaterials = Math.max(0, minMaterials - lockedMaterials.length);
    if (availableMaterials.length < neededMaterials) return null;

    let bestResult = null;
    let bestScore = -Infinity;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const numNew = Math.max(neededMaterials,
            Math.floor(Math.random() * (maxMaterials - lockedMaterials.length + 1)));

        const shuffled = [...availableMaterials].sort(() => Math.random() - 0.5);
        const selectedMaterials = shuffled.slice(0, Math.min(numNew, shuffled.length));

        const newRecipe = generateRandomPercentages(selectedMaterials, remainingPercent);
        const recipe = [...lockedMaterials, ...newRecipe];
        const properties = domain.calculateProperties(recipe, materialsDB);

        if (allPropertiesInRange(domainId, properties)) {
            return { recipe, properties };
        }

        const score = scorePropertiesInRange(domainId, properties);
        if (score > bestScore) {
            bestScore = score;
            bestResult = { recipe, properties };
        }
    }

    return bestResult;
}

/**
 * Generate random percentages for materials
 */
function generateRandomPercentages(materialIds, targetTotal) {
    if (materialIds.length === 0) return [];

    const minPercent = OPTIMIZER.MIN_MATERIAL_PERCENT;
    const maxPercent = Math.min(OPTIMIZER.MAX_MATERIAL_PERCENT, targetTotal);

    let weights = materialIds.map(() => minPercent + Math.random() * (maxPercent - minPercent));
    const total = weights.reduce((sum, w) => sum + w, 0);
    let percentages = weights.map(w => Math.round(w / total * targetTotal));

    // Fix rounding
    const roundedTotal = percentages.reduce((sum, p) => sum + p, 0);
    if (roundedTotal !== targetTotal) {
        const maxIdx = percentages.indexOf(Math.max(...percentages));
        percentages[maxIdx] += (targetTotal - roundedTotal);
    }

    return materialIds.map((id, i) => ({ id, percentage: percentages[i] }));
}

/**
 * Score how well properties are within ranges
 */
function scorePropertiesInRange(domainId, properties) {
    const ranges = getPropertyRanges(domainId);
    let score = 0;

    for (const [key, range] of Object.entries(ranges)) {
        const val = properties[key] || 0;
        if (val >= range.min && val <= range.max) {
            score += 100;
        } else {
            const dist = val < range.min ? range.min - val : val - range.max;
            score += Math.max(0, 50 - dist * 2);
        }
    }

    return score;
}
