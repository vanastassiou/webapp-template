/**
 * Markdown Export Generator
 * Generate human-readable markdown from recipe output
 */

import domainRegistry from '../core/domainRegistry.js';

/**
 * Generate markdown from recipe output
 * @param {Object} recipeOutput - Output from createRecipeOutput
 * @param {Object} options - { includeReferences, includeNotes, title }
 * @returns {string} Markdown formatted string
 */
export function generateMarkdown(recipeOutput, options = {}) {
    const domain = domainRegistry.get(recipeOutput.meta.domain);
    const sections = [];

    // Title
    const title = options.title || `${recipeOutput.meta.domainName || 'Recipe'} Formula`;
    sections.push(`# ${title}\n`);

    // Summary
    if (recipeOutput.summary.qualitative) {
        sections.push(`${recipeOutput.summary.qualitative}\n`);
    }

    // Warnings
    if (recipeOutput.summary.warnings?.length > 0 && options.includeNotes !== false) {
        sections.push(`## Notes\n`);
        recipeOutput.summary.warnings.forEach(w => {
            sections.push(`- ${w}`);
        });
        sections.push('');
    }

    // Materials list
    sections.push(`## Ingredients\n`);
    const unit = recipeOutput.recipe.unit === 'imperial' ? 'oz' : 'g';

    recipeOutput.recipe.materials.forEach(m => {
        const amount = m.weight
            ? `${m.weight.toFixed(2)} ${unit}`
            : `${m.percentage.toFixed(1)}%`;
        sections.push(`- **${m.name}**: ${amount}`);
    });
    sections.push('');

    // Total weight if available
    if (recipeOutput.recipe.totalWeight) {
        sections.push(`**Total weight**: ${recipeOutput.recipe.totalWeight.toFixed(2)} ${unit}\n`);
    }

    // Domain-specific sections
    if (domain?.generateMarkdownSections) {
        const customSections = domain.generateMarkdownSections(recipeOutput);
        if (customSections?.length > 0) {
            sections.push(...customSections);
            sections.push('');
        }
    }

    // Properties table
    sections.push(`## Properties\n`);
    sections.push(`| Property | Value | Range | Status |`);
    sections.push(`|----------|-------|-------|--------|`);

    Object.entries(recipeOutput.properties).forEach(([key, prop]) => {
        const statusEmoji = getStatusEmoji(prop.status);
        sections.push(`| ${prop.name} | ${prop.value.toFixed(1)} | ${prop.min}-${prop.max} | ${statusEmoji} ${prop.status} |`);
    });
    sections.push('');

    // Notes
    if (recipeOutput.notes?.length > 0 && options.includeNotes !== false) {
        const infoNotes = recipeOutput.notes.filter(n => n.type !== 'warning');
        if (infoNotes.length > 0) {
            sections.push(`## Tips\n`);
            infoNotes.forEach(note => {
                const icon = note.icon || getTypeIcon(note.type);
                sections.push(`- ${icon} ${note.text}`);
            });
            sections.push('');
        }
    }

    // References
    if (recipeOutput.references?.length > 0 && options.includeReferences !== false) {
        sections.push(`## References\n`);
        recipeOutput.references.forEach((ref, i) => {
            let refText = `${i + 1}. **${ref.source}**`;
            if (ref.section) {
                refText += `: ${ref.section}`;
            }
            if (ref.published) {
                refText += ` (${ref.published})`;
            }
            sections.push(refText);

            if (ref.url) {
                sections.push(`   - [Link](${ref.url})`);
            } else if (ref.doi) {
                sections.push(`   - [DOI](https://doi.org/${ref.doi})`);
            }
        });
        sections.push('');
    }

    // Footer
    sections.push(`---`);
    sections.push(`*Generated ${new Date(recipeOutput.meta.created).toLocaleDateString()}*`);

    return sections.join('\n');
}

/**
 * Get emoji for property status
 */
function getStatusEmoji(status) {
    switch (status) {
        case 'ideal': return '✅';
        case 'ok': return '👍';
        case 'low': return '⬇️';
        case 'high': return '⬆️';
        default: return '';
    }
}

/**
 * Get icon for note type
 */
function getTypeIcon(type) {
    switch (type) {
        case 'warning': return '⚠️';
        case 'info': return 'ℹ️';
        case 'tip': return '💡';
        case 'success': return '✅';
        default: return '•';
    }
}

/**
 * Generate a simple text summary (no markdown formatting)
 * @param {Object} recipeOutput - Recipe output
 * @returns {string} Plain text summary
 */
export function generateTextSummary(recipeOutput) {
    const lines = [];
    const unit = recipeOutput.recipe.unit === 'imperial' ? 'oz' : 'g';

    lines.push('INGREDIENTS:');
    recipeOutput.recipe.materials.forEach(m => {
        const amount = m.weight
            ? `${m.weight.toFixed(2)} ${unit}`
            : `${m.percentage.toFixed(1)}%`;
        lines.push(`  ${m.name}: ${amount}`);
    });

    lines.push('');
    lines.push('PROPERTIES:');
    Object.entries(recipeOutput.properties).forEach(([key, prop]) => {
        lines.push(`  ${prop.name}: ${prop.value.toFixed(1)} (${prop.min}-${prop.max})`);
    });

    if (recipeOutput.summary.qualitative) {
        lines.push('');
        lines.push('SUMMARY:');
        lines.push(`  ${recipeOutput.summary.qualitative}`);
    }

    return lines.join('\n');
}

/**
 * Generate markdown for a procedure
 * @param {Object} procedure - Procedure data object
 * @returns {string} Markdown formatted procedure
 */
export function generateProcedureMarkdown(procedure) {
    const sections = [];

    sections.push(`# ${procedure.name}\n`);

    if (procedure.summary) {
        sections.push(`${procedure.summary}\n`);
    }

    // Metadata
    if (procedure.difficulty || procedure.timeEstimate) {
        const meta = [];
        if (procedure.difficulty) meta.push(`**Difficulty**: ${procedure.difficulty}`);
        if (procedure.timeEstimate) meta.push(`**Time**: ${procedure.timeEstimate}`);
        sections.push(meta.join(' | ') + '\n');
    }

    // Equipment
    if (procedure.equipment?.length > 0) {
        sections.push(`## Equipment\n`);
        procedure.equipment.forEach(item => {
            sections.push(`- ${item}`);
        });
        sections.push('');
    }

    // Safety notes
    if (procedure.safetyNotes?.length > 0) {
        sections.push(`## Safety\n`);
        procedure.safetyNotes.forEach(note => {
            sections.push(`- ⚠️ ${note}`);
        });
        sections.push('');
    }

    // Steps
    sections.push(`## Steps\n`);
    procedure.steps.forEach(step => {
        sections.push(`### Step ${step.step}: ${step.action}\n`);

        if (step.details) {
            sections.push(`${step.details}\n`);
        }

        if (step.timing) {
            const timing = [];
            if (step.timing.duration) timing.push(`Duration: ${step.timing.duration}`);
            if (step.timing.temperature) timing.push(`Temperature: ${step.timing.temperature}`);
            if (step.timing.waitUntil) timing.push(`Wait until: ${step.timing.waitUntil}`);
            if (timing.length > 0) {
                sections.push(`*${timing.join(' | ')}*\n`);
            }
        }

        if (step.checkpoints?.length > 0) {
            sections.push(`**Checkpoints**:`);
            step.checkpoints.forEach(cp => {
                sections.push(`- ${cp}`);
            });
            sections.push('');
        }

        if (step.tips?.length > 0) {
            sections.push(`**Tips**:`);
            step.tips.forEach(tip => {
                sections.push(`- 💡 ${tip}`);
            });
            sections.push('');
        }

        if (step.warnings?.length > 0) {
            step.warnings.forEach(warning => {
                sections.push(`> ⚠️ ${warning}\n`);
            });
        }
    });

    // Troubleshooting
    if (procedure.troubleshooting?.length > 0) {
        sections.push(`## Troubleshooting\n`);
        procedure.troubleshooting.forEach(item => {
            sections.push(`### ${item.problem}\n`);
            sections.push(`**Cause**: ${item.cause}\n`);
            sections.push(`**Solution**: ${item.solution}\n`);
        });
    }

    return sections.join('\n');
}
