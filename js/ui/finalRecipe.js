/**
 * Final Recipe Display
 * Renders the completed recipe with export options
 */

import { $, createElement } from './helpers.js';
import { createRecipeOutput, formatForDisplay } from '../lib/recipeOutput.js';
import { generateMarkdown } from '../lib/markdownGenerator.js';
import { exportRecipeJSON, downloadRecipeJSON, downloadRecipeMarkdown, copyToClipboard } from '../lib/jsonExport.js';
import { createCompactPropertyList } from './components/propertyBar.js';
import { toast } from './components/toast.js';
import { state } from '../state/state.js';
import domainRegistry from '../core/domainRegistry.js';
import { calculateProperties, evaluateProperties, percentagesToWeights } from '../core/calculator.js';

/**
 * Render the final recipe view
 * @param {Object} options - { containerId, totalWeight, unit }
 */
export function renderFinalRecipe(options = {}) {
    const {
        containerId = 'final-recipe',
        totalWeight = 500,
        unit = 'metric'
    } = options;

    const container = $(containerId);
    if (!container) return;

    const domainId = state.domainId;
    if (!domainId || state.recipe.length === 0) {
        container.innerHTML = '<p class="empty-message">No recipe to display</p>';
        return;
    }

    try {
        // Calculate properties
        const properties = calculateProperties(domainId, state.recipe, state.materialsDatabase);

        // Convert to weights
        const recipeWithWeights = percentagesToWeights(state.recipe, totalWeight);

        // Create recipe output
        const recipeOutput = createRecipeOutput({
            domainId,
            recipe: recipeWithWeights,
            properties,
            materialsDB: state.materialsDatabase,
            sourcesData: state.sourcesData
        }, { unit });

        // Render
        container.innerHTML = '';
        container.appendChild(createFinalRecipeElement(recipeOutput, totalWeight, unit));

    } catch (e) {
        console.error('Error rendering final recipe:', e);
        container.innerHTML = '<p class="error-message">Error generating recipe</p>';
    }
}

/**
 * Create the final recipe display element
 * @param {Object} recipeOutput - Recipe output object
 * @param {number} totalWeight - Total weight
 * @param {string} unit - Unit system
 * @returns {HTMLElement}
 */
function createFinalRecipeElement(recipeOutput, totalWeight, unit) {
    const wrapper = createElement('div', { className: 'final-recipe' });

    // Header
    const header = createElement('header', { className: 'final-recipe-header' });
    header.appendChild(createElement('h2', {}, 'Final Recipe'));
    header.appendChild(createElement('p', { className: 'recipe-summary' }, recipeOutput.summary.qualitative));
    wrapper.appendChild(header);

    // Warnings
    if (recipeOutput.summary.warnings?.length > 0) {
        const warningsSection = createElement('div', { className: 'recipe-warnings' });
        recipeOutput.summary.warnings.forEach(warning => {
            warningsSection.appendChild(createElement('p', { className: 'warning' }, `⚠️ ${warning}`));
        });
        wrapper.appendChild(warningsSection);
    }

    // Materials table
    const materialsSection = createElement('section', { className: 'recipe-materials' });
    materialsSection.appendChild(createElement('h3', {}, 'Ingredients'));

    const table = createElement('table', { className: 'materials-table' });
    const thead = createElement('thead', {});
    const headerRow = createElement('tr', {});
    headerRow.appendChild(createElement('th', {}, 'Material'));
    headerRow.appendChild(createElement('th', {}, 'Amount'));
    headerRow.appendChild(createElement('th', {}, '%'));
    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = createElement('tbody', {});
    const unitLabel = unit === 'imperial' ? 'oz' : 'g';

    recipeOutput.recipe.materials.forEach(material => {
        const row = createElement('tr', {});
        row.appendChild(createElement('td', { className: 'material-name' }, material.name));
        row.appendChild(createElement('td', { className: 'material-amount' },
            `${material.weight.toFixed(2)} ${unitLabel}`));
        row.appendChild(createElement('td', { className: 'material-percent' },
            `${material.percentage.toFixed(1)}%`));
        tbody.appendChild(row);
    });

    // Total row
    const totalRow = createElement('tr', { className: 'total-row' });
    totalRow.appendChild(createElement('td', {}, 'Total'));
    totalRow.appendChild(createElement('td', {}, `${totalWeight.toFixed(2)} ${unitLabel}`));
    totalRow.appendChild(createElement('td', {}, '100%'));
    tbody.appendChild(totalRow);

    table.appendChild(tbody);
    materialsSection.appendChild(table);
    wrapper.appendChild(materialsSection);

    // Properties
    const propertiesSection = createElement('section', { className: 'recipe-properties' });
    propertiesSection.appendChild(createElement('h3', {}, 'Properties'));
    propertiesSection.appendChild(createCompactPropertyList(recipeOutput.properties));
    wrapper.appendChild(propertiesSection);

    // Notes
    if (recipeOutput.notes?.length > 0) {
        const notesSection = createElement('section', { className: 'recipe-notes' });
        notesSection.appendChild(createElement('h3', {}, 'Notes'));
        const notesList = createElement('ul', {});
        recipeOutput.notes.forEach(note => {
            const icon = note.icon || (note.type === 'warning' ? '⚠️' : 'ℹ️');
            notesList.appendChild(createElement('li', { className: `note-${note.type}` }, `${icon} ${note.text}`));
        });
        notesSection.appendChild(notesList);
        wrapper.appendChild(notesSection);
    }

    // Export buttons
    const exportSection = createElement('section', { className: 'recipe-export' });
    exportSection.appendChild(createElement('h3', {}, 'Export'));

    const buttonGroup = createElement('div', { className: 'export-buttons' });

    // Copy Markdown button
    const copyMdBtn = createElement('button', {
        type: 'button',
        className: 'btn btn-secondary'
    }, 'Copy Markdown');
    copyMdBtn.addEventListener('click', async () => {
        const md = generateMarkdown(recipeOutput);
        const success = await copyToClipboard(md);
        if (success) {
            toast.success('Markdown copied to clipboard');
        } else {
            toast.error('Failed to copy');
        }
    });
    buttonGroup.appendChild(copyMdBtn);

    // Download Markdown button
    const downloadMdBtn = createElement('button', {
        type: 'button',
        className: 'btn btn-secondary'
    }, 'Download .md');
    downloadMdBtn.addEventListener('click', () => {
        const md = generateMarkdown(recipeOutput);
        downloadRecipeMarkdown(md, 'recipe');
        toast.success('Markdown file downloaded');
    });
    buttonGroup.appendChild(downloadMdBtn);

    // Download JSON button
    const downloadJsonBtn = createElement('button', {
        type: 'button',
        className: 'btn btn-secondary'
    }, 'Download .json');
    downloadJsonBtn.addEventListener('click', () => {
        downloadRecipeJSON(recipeOutput, 'recipe');
        toast.success('JSON file downloaded');
    });
    buttonGroup.appendChild(downloadJsonBtn);

    // Copy JSON button
    const copyJsonBtn = createElement('button', {
        type: 'button',
        className: 'btn btn-secondary'
    }, 'Copy JSON');
    copyJsonBtn.addEventListener('click', async () => {
        const json = exportRecipeJSON(recipeOutput, { pretty: true });
        const success = await copyToClipboard(json);
        if (success) {
            toast.success('JSON copied to clipboard');
        } else {
            toast.error('Failed to copy');
        }
    });
    buttonGroup.appendChild(copyJsonBtn);

    exportSection.appendChild(buttonGroup);
    wrapper.appendChild(exportSection);

    // References
    if (recipeOutput.references?.length > 0) {
        const refsSection = createElement('section', { className: 'recipe-references' });
        refsSection.appendChild(createElement('h3', {}, 'References'));

        const refsList = createElement('ol', { className: 'references-list' });
        recipeOutput.references.forEach(ref => {
            const li = createElement('li', {});
            let text = `${ref.source}`;
            if (ref.section) text += `: ${ref.section}`;
            if (ref.published) text += ` (${ref.published})`;

            li.appendChild(createElement('span', {}, text));

            if (ref.url) {
                li.appendChild(document.createTextNode(' '));
                li.appendChild(createElement('a', { href: ref.url, target: '_blank', rel: 'noopener' }, '[Link]'));
            } else if (ref.doi) {
                li.appendChild(document.createTextNode(' '));
                li.appendChild(createElement('a', { href: `https://doi.org/${ref.doi}`, target: '_blank', rel: 'noopener' }, '[DOI]'));
            }

            refsList.appendChild(li);
        });
        refsSection.appendChild(refsList);
        wrapper.appendChild(refsSection);
    }

    return wrapper;
}

/**
 * Get recipe output for current state
 * @param {number} totalWeight - Total weight
 * @param {string} unit - Unit system
 * @returns {Object} Recipe output
 */
export function getCurrentRecipeOutput(totalWeight = 500, unit = 'metric') {
    const domainId = state.domainId;
    if (!domainId || state.recipe.length === 0) return null;

    const properties = calculateProperties(domainId, state.recipe, state.materialsDatabase);
    const recipeWithWeights = percentagesToWeights(state.recipe, totalWeight);

    return createRecipeOutput({
        domainId,
        recipe: recipeWithWeights,
        properties,
        materialsDB: state.materialsDatabase,
        sourcesData: state.sourcesData
    }, { unit });
}
