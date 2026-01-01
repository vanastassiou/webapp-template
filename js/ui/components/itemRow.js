/**
 * Item Row Component
 * Reusable row for displaying and editing recipe materials
 */

import { createElement, parseFloatOr } from '../helpers.js';

/**
 * Create a material row element
 * @param {Object} options - Row configuration
 * @param {Object} options.item - { id, percentage, weight? }
 * @param {Object} options.material - Material data from database
 * @param {number} options.index - Row index
 * @param {boolean} options.isLocked - Whether the row is locked
 * @param {Object} options.callbacks - { onPercentageChange, onRemove, onLock, onInfo }
 * @param {string} options.mode - 'percentage' or 'weight'
 * @returns {HTMLElement} Row element
 */
export function createItemRow(options) {
    const {
        item,
        material,
        index,
        isLocked = false,
        callbacks = {},
        mode = 'percentage'
    } = options;

    const row = createElement('div', {
        className: `item-row ${isLocked ? 'locked' : ''}`,
        dataIndex: index,
        dataId: item.id
    });

    // Material name
    const nameCell = createElement('div', { className: 'item-name' });

    const nameBtn = createElement('button', {
        className: 'item-name-btn',
        type: 'button',
        'aria-label': `View ${material?.name || item.id} details`
    }, material?.name || item.id);

    if (callbacks.onInfo) {
        nameBtn.addEventListener('click', () => callbacks.onInfo(item.id, index));
    }
    nameCell.appendChild(nameBtn);

    // Type badge (optional)
    if (material?.type) {
        const typeBadge = createElement('span', {
            className: 'item-type-badge'
        }, material.type);
        nameCell.appendChild(typeBadge);
    }

    row.appendChild(nameCell);

    // Value input (percentage or weight)
    const valueCell = createElement('div', { className: 'item-value' });

    const valueInput = createElement('input', {
        type: 'number',
        className: 'item-input',
        value: mode === 'percentage'
            ? item.percentage.toFixed(1)
            : (item.weight || 0).toFixed(2),
        min: '0',
        max: mode === 'percentage' ? '100' : '',
        step: mode === 'percentage' ? '0.1' : '1',
        'aria-label': mode === 'percentage' ? 'Percentage' : 'Weight',
        disabled: isLocked
    });

    if (callbacks.onPercentageChange || callbacks.onWeightChange) {
        valueInput.addEventListener('input', (e) => {
            const value = parseFloatOr(e.target.value, 0);
            if (mode === 'percentage' && callbacks.onPercentageChange) {
                callbacks.onPercentageChange(index, value);
            } else if (mode === 'weight' && callbacks.onWeightChange) {
                callbacks.onWeightChange(index, value);
            }
        });
    }

    valueCell.appendChild(valueInput);

    const unitLabel = createElement('span', {
        className: 'item-unit'
    }, mode === 'percentage' ? '%' : 'g');
    valueCell.appendChild(unitLabel);

    row.appendChild(valueCell);

    // Actions
    const actionsCell = createElement('div', { className: 'item-actions' });

    // Lock button
    if (callbacks.onLock) {
        const lockBtn = createElement('button', {
            type: 'button',
            className: `item-action-btn lock-btn ${isLocked ? 'active' : ''}`,
            'aria-label': isLocked ? 'Unlock' : 'Lock',
            'aria-pressed': isLocked
        }, isLocked ? '🔒' : '🔓');

        lockBtn.addEventListener('click', () => callbacks.onLock(index));
        actionsCell.appendChild(lockBtn);
    }

    // Remove button
    if (callbacks.onRemove) {
        const removeBtn = createElement('button', {
            type: 'button',
            className: 'item-action-btn remove-btn',
            'aria-label': `Remove ${material?.name || item.id}`
        }, '×');

        removeBtn.addEventListener('click', () => callbacks.onRemove(index));
        actionsCell.appendChild(removeBtn);
    }

    row.appendChild(actionsCell);

    return row;
}

/**
 * Create a simple list item (for read-only displays)
 * @param {Object} item - { id, percentage, weight? }
 * @param {Object} material - Material data
 * @param {string} mode - 'percentage' or 'weight'
 * @returns {HTMLElement}
 */
export function createSimpleItem(item, material, mode = 'percentage') {
    const li = createElement('li', { className: 'simple-item' });

    const name = createElement('span', { className: 'simple-item-name' }, material?.name || item.id);
    li.appendChild(name);

    const value = mode === 'percentage'
        ? `${item.percentage.toFixed(1)}%`
        : `${(item.weight || 0).toFixed(2)} g`;

    const valueSpan = createElement('span', { className: 'simple-item-value' }, value);
    li.appendChild(valueSpan);

    return li;
}

/**
 * Render a list of items into a container
 * @param {HTMLElement} container - Container element
 * @param {Array} items - Array of { id, percentage }
 * @param {Object} materialsDB - Materials database
 * @param {Set} lockedIndices - Set of locked indices
 * @param {Object} callbacks - Event callbacks
 * @param {string} mode - 'percentage' or 'weight'
 */
export function renderItemList(container, items, materialsDB, lockedIndices, callbacks, mode = 'percentage') {
    container.innerHTML = '';

    if (items.length === 0) {
        const empty = createElement('div', { className: 'empty-message' }, 'No materials added yet.');
        container.appendChild(empty);
        return;
    }

    items.forEach((item, index) => {
        const material = materialsDB[item.id];
        const isLocked = lockedIndices?.has(index);

        const row = createItemRow({
            item,
            material,
            index,
            isLocked,
            callbacks,
            mode
        });

        container.appendChild(row);
    });
}
