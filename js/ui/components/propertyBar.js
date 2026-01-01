/**
 * Property Bar Component
 * Visual display of a property value with range indicators
 */

import { createElement } from '../helpers.js';

/**
 * Create a property bar element
 * @param {Object} options - Configuration
 * @param {string} options.name - Property display name
 * @param {number} options.value - Current value
 * @param {number} options.min - Minimum range value
 * @param {number} options.max - Maximum range value
 * @param {Object} options.ideal - Optional { min, max } ideal range
 * @param {string} options.status - 'low', 'ok', 'ideal', 'high'
 * @param {boolean} options.showValue - Whether to show the value number
 * @param {Function} options.onClick - Click handler for the property name
 * @returns {HTMLElement}
 */
export function createPropertyBar(options) {
    const {
        name,
        value,
        min,
        max,
        ideal,
        status = 'ok',
        showValue = true,
        onClick = null
    } = options;

    const container = createElement('div', {
        className: `property-bar property-${status}`
    });

    // Label row
    const labelRow = createElement('div', { className: 'property-label-row' });

    // Name (optionally clickable)
    if (onClick) {
        const nameBtn = createElement('button', {
            type: 'button',
            className: 'property-name-btn'
        }, name);
        nameBtn.addEventListener('click', onClick);
        labelRow.appendChild(nameBtn);
    } else {
        const nameSpan = createElement('span', { className: 'property-name' }, name);
        labelRow.appendChild(nameSpan);
    }

    // Value display
    if (showValue) {
        const valueSpan = createElement('span', { className: 'property-value' }, value.toFixed(1));
        labelRow.appendChild(valueSpan);
    }

    container.appendChild(labelRow);

    // Bar visualization
    const barContainer = createElement('div', { className: 'property-bar-container' });

    // Background track
    const track = createElement('div', { className: 'property-track' });

    // Range indicator (the acceptable range)
    const rangeWidth = max - min;
    const rangeIndicator = createElement('div', {
        className: 'property-range',
        style: {
            left: `${(min / 100) * 100}%`,
            width: `${(rangeWidth / 100) * 100}%`
        }
    });
    track.appendChild(rangeIndicator);

    // Ideal range indicator (if provided)
    if (ideal) {
        const idealWidth = ideal.max - ideal.min;
        const idealIndicator = createElement('div', {
            className: 'property-ideal',
            style: {
                left: `${(ideal.min / 100) * 100}%`,
                width: `${(idealWidth / 100) * 100}%`
            }
        });
        track.appendChild(idealIndicator);
    }

    // Current value marker
    const markerPosition = Math.min(100, Math.max(0, value));
    const marker = createElement('div', {
        className: `property-marker marker-${status}`,
        style: {
            left: `${markerPosition}%`
        }
    });
    track.appendChild(marker);

    barContainer.appendChild(track);
    container.appendChild(barContainer);

    // Range labels
    const rangeLabels = createElement('div', { className: 'property-range-labels' });
    rangeLabels.appendChild(createElement('span', { className: 'range-min' }, min.toString()));
    rangeLabels.appendChild(createElement('span', { className: 'range-max' }, max.toString()));
    container.appendChild(rangeLabels);

    return container;
}

/**
 * Create a property summary card
 * @param {Object} evaluatedProperties - { key: { value, min, max, status, name }, ... }
 * @param {Function} onPropertyClick - Click handler for property names
 * @returns {HTMLElement}
 */
export function createPropertySummary(evaluatedProperties, onPropertyClick = null) {
    const container = createElement('div', { className: 'property-summary' });

    for (const [key, prop] of Object.entries(evaluatedProperties)) {
        const bar = createPropertyBar({
            name: prop.name,
            value: prop.value,
            min: prop.min,
            max: prop.max,
            ideal: prop.ideal,
            status: prop.status,
            onClick: onPropertyClick ? () => onPropertyClick(key) : null
        });
        container.appendChild(bar);
    }

    return container;
}

/**
 * Create a compact property list (text-based)
 * @param {Object} evaluatedProperties - Property data
 * @returns {HTMLElement}
 */
export function createCompactPropertyList(evaluatedProperties) {
    const list = createElement('ul', { className: 'property-list-compact' });

    for (const [key, prop] of Object.entries(evaluatedProperties)) {
        const li = createElement('li', { className: `property-item property-${prop.status}` });

        const statusIcon = getStatusIcon(prop.status);
        li.appendChild(createElement('span', { className: 'property-status-icon' }, statusIcon));
        li.appendChild(createElement('span', { className: 'property-item-name' }, prop.name + ':'));
        li.appendChild(createElement('span', { className: 'property-item-value' }, prop.value.toFixed(1)));
        li.appendChild(createElement('span', { className: 'property-item-range' }, `(${prop.min}-${prop.max})`));

        list.appendChild(li);
    }

    return list;
}

/**
 * Get status icon
 */
function getStatusIcon(status) {
    switch (status) {
        case 'ideal': return '✓';
        case 'ok': return '•';
        case 'low': return '↓';
        case 'high': return '↑';
        default: return '•';
    }
}

/**
 * Update an existing property bar's value
 * @param {HTMLElement} barElement - The property bar element
 * @param {number} newValue - New value
 * @param {string} newStatus - New status
 */
export function updatePropertyBar(barElement, newValue, newStatus) {
    // Update value display
    const valueSpan = barElement.querySelector('.property-value');
    if (valueSpan) {
        valueSpan.textContent = newValue.toFixed(1);
    }

    // Update marker position
    const marker = barElement.querySelector('.property-marker');
    if (marker) {
        const position = Math.min(100, Math.max(0, newValue));
        marker.style.left = `${position}%`;

        // Update marker class
        marker.className = `property-marker marker-${newStatus}`;
    }

    // Update container status class
    barElement.className = barElement.className.replace(/property-(low|ok|ideal|high)/, `property-${newStatus}`);
}
