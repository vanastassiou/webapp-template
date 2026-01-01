# UI Components

This guide explains how to create and use UI components in the Recipe Template.

## Component Pattern

Components are **factory functions** that return DOM elements:

```javascript
function createComponent(props) {
    const element = document.createElement('div');
    element.className = 'component';
    element.innerHTML = `<span>${props.label}</span>`;

    // Attach event listeners
    element.querySelector('button')?.addEventListener('click', props.onClick);

    return element;
}
```

## Using the Helpers

Import DOM helpers from `/js/ui/helpers.js`:

```javascript
import { $, createElement, delegate } from './js/ui/helpers.js';
```

### `$(id)` - Get Element by ID

```javascript
const recipeList = $('recipe-list');  // Same as document.getElementById
```

### `$required(id)` - Get Element or Throw

```javascript
const container = $required('main-container');
// Throws if element doesn't exist
```

### `createElement(tag, props, children)` - Create Elements

```javascript
const button = createElement('button', {
    className: 'btn btn-primary',
    textContent: 'Click Me',
    onclick: () => console.log('clicked')
});

const list = createElement('ul', { className: 'list' }, [
    createElement('li', { textContent: 'Item 1' }),
    createElement('li', { textContent: 'Item 2' })
]);
```

### `delegate(container, selector, event, handler)` - Event Delegation

```javascript
// Instead of adding listeners to each button:
delegate($('recipe-list'), '.remove-btn', 'click', (e) => {
    const index = e.target.dataset.index;
    removeMaterial(index);
});
```

## Built-in Components

### Item Row

Creates a recipe item row with percentage input, lock button, and remove button.

```javascript
import { createItemRow, renderItemList } from './js/ui/components/itemRow.js';

// Single row
const row = createItemRow({
    item: { id: 'olive-oil', percentage: 30 },
    material: materialsDatabase['olive-oil'],
    index: 0,
    isLocked: false,
    callbacks: {
        onPercentageChange: (index, value) => { ... },
        onRemove: (index) => { ... },
        onLock: (index) => { ... },
        onInfo: (id, index) => { ... }
    },
    mode: 'percentage'  // or 'weight'
});

// Or render entire list
renderItemList(container, recipe, materialsDatabase, locks, callbacks);
```

### Property Bar

Visualizes a property with its range and current value:

```javascript
import { createPropertyBar, createPropertySummary } from './js/ui/components/propertyBar.js';

// Single property bar
const bar = createPropertyBar({
    name: 'Hardness',
    value: 45,
    min: 29,
    max: 54,
    ideal: { min: 35, max: 45 },
    status: 'ideal',  // 'low', 'ok', 'ideal', 'high'
    onClick: () => showPropertyInfo('hardness')
});

// Full property summary
const summary = createPropertySummary(evaluatedProperties, onPropertyClick);
```

### Toast Notifications

Show temporary messages:

```javascript
import { toast } from './js/ui/components/toast.js';

toast.success('Recipe saved!');
toast.warning('Total exceeds 100%');
toast.error('Failed to load data');
toast.info('Tip: Lock items to keep them fixed');

// With options
toast.success('Copied!', { duration: 2000 });
toast.warning('Continue?', {
    action: { label: 'Undo', callback: undoAction }
});
```

### Panel Manager

Handle modal dialogs and info panels:

```javascript
import { openPanel, closePanel, showInfoPanel } from './js/ui/panelManager.js';

// Open a panel by ID
openPanel('settings-panel', {
    modal: true,
    focusFirst: true,
    onClose: () => console.log('closed')
});

// Show info panel near an element
showInfoPanel({
    title: 'Olive Oil',
    content: 'A conditioning oil...',
    references: [...]
}, anchorElement);

// Close
closePanel('settings-panel');
```

## Creating a Custom Component

### Example: Star Rating

```javascript
// /js/ui/components/starRating.js

import { createElement } from '../helpers.js';

/**
 * Create a star rating component
 * @param {Object} props
 * @param {number} props.value - Current rating (1-5)
 * @param {number} props.max - Maximum stars (default: 5)
 * @param {boolean} props.readonly - Disable interaction
 * @param {Function} props.onChange - Called with new value
 * @returns {HTMLElement}
 */
export function createStarRating({
    value = 0,
    max = 5,
    readonly = false,
    onChange = () => {}
}) {
    const container = createElement('div', {
        className: 'star-rating',
        role: 'group',
        ariaLabel: `Rating: ${value} out of ${max}`
    });

    for (let i = 1; i <= max; i++) {
        const star = createElement('button', {
            className: `star ${i <= value ? 'filled' : ''}`,
            textContent: i <= value ? '★' : '☆',
            ariaLabel: `${i} star${i !== 1 ? 's' : ''}`,
            disabled: readonly
        });

        if (!readonly) {
            star.addEventListener('click', () => {
                onChange(i);
            });

            star.addEventListener('mouseenter', () => {
                highlightStars(container, i);
            });
        }

        container.appendChild(star);
    }

    if (!readonly) {
        container.addEventListener('mouseleave', () => {
            highlightStars(container, value);
        });
    }

    return container;
}

function highlightStars(container, count) {
    container.querySelectorAll('.star').forEach((star, i) => {
        star.textContent = i < count ? '★' : '☆';
        star.classList.toggle('filled', i < count);
    });
}
```

Usage:

```javascript
import { createStarRating } from './components/starRating.js';

const rating = createStarRating({
    value: 3,
    onChange: (newValue) => {
        console.log('New rating:', newValue);
        state.rating = newValue;
    }
});

container.appendChild(rating);
```

### Adding CSS

Add styles in `/css/styles.css`:

```css
.star-rating {
    display: inline-flex;
    gap: 0.25rem;
}

.star-rating .star {
    background: none;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    color: var(--color-text-muted);
    padding: 0.25rem;
    transition: transform 0.1s;
}

.star-rating .star.filled {
    color: var(--color-warning);
}

.star-rating .star:hover:not(:disabled) {
    transform: scale(1.2);
}

.star-rating .star:disabled {
    cursor: default;
}
```

## Component Best Practices

### 1. Accept Callbacks, Don't Import State

```javascript
// ✅ Good - accepts callback
function createItem({ onRemove }) {
    button.onclick = () => onRemove();
}

// ❌ Bad - imports state directly
import { state, removeMaterial } from '../state/state.js';
function createItem({ index }) {
    button.onclick = () => removeMaterial(index);
}
```

This makes components reusable and testable.

### 2. Return DOM Elements, Not Strings

```javascript
// ✅ Good - returns element with listeners attached
function createComponent(props) {
    const el = createElement('div', { ... });
    el.addEventListener('click', props.onClick);
    return el;
}

// ❌ Bad - returns HTML string (can't attach listeners)
function createComponent(props) {
    return `<div onclick="...">${props.label}</div>`;
}
```

### 3. Use Data Attributes for Context

```javascript
// Pass data through attributes
const button = createElement('button', {
    className: 'remove-btn',
    dataset: { index: index, id: item.id }
});

// Read in event handler
delegate(container, '.remove-btn', 'click', (e) => {
    const { index, id } = e.target.dataset;
    removeMaterial(parseInt(index));
});
```

### 4. Make Components Accessible

```javascript
const button = createElement('button', {
    className: 'icon-btn',
    ariaLabel: 'Remove item',  // Screen reader text
    title: 'Remove'            // Tooltip
});

const input = createElement('input', {
    type: 'number',
    id: `percentage-${index}`,
    ariaLabelledby: `label-${index}`
});
```

### 5. Clean Up Event Listeners

If components are removed and re-added, use event delegation or clean up:

```javascript
// Use delegation on a stable parent
delegate($('recipe-list'), '.item', 'click', handler);

// Or track and remove listeners
function createComponent() {
    const handler = () => { ... };
    element.addEventListener('click', handler);

    // Return cleanup function
    return {
        element,
        destroy: () => element.removeEventListener('click', handler)
    };
}
```

### 6. Keep Components Focused

Each component should do one thing:

```javascript
// ✅ Good - single responsibility
createPercentageInput({ value, onChange });
createRemoveButton({ onClick });
createLockToggle({ isLocked, onToggle });

// ❌ Bad - too much in one component
createItemWithInputAndButtonsAndLockAndMoreStuff({ ... });
```

### 7. Use Semantic HTML

```javascript
// ✅ Good
createElement('button', { ... });  // Clickable action
createElement('a', { href: '...' });  // Navigation
createElement('input', { type: 'number' });  // User input

// ❌ Bad
createElement('div', { onclick: ... });  // Use button!
createElement('span', { onclick: ... });  // Use button!
```

## Component Communication

### Parent → Child: Props

```javascript
const child = createChild({
    value: parentState.value,
    onChange: (newValue) => {
        parentState.value = newValue;
    }
});
```

### Child → Parent: Callbacks

```javascript
const parent = createElement('div', {});

const child = createChild({
    onAction: (data) => {
        // Parent handles the action
        handleChildAction(data);
    }
});

parent.appendChild(child);
```

### Sibling Communication: Via Parent State

```javascript
// Parent manages state
let selectedId = null;

const list = createList({
    onSelect: (id) => {
        selectedId = id;
        updateDetails(selectedId);
    }
});

const details = createDetails({
    id: selectedId
});

function updateDetails(id) {
    details.replaceWith(createDetails({ id }));
}
```

## Testing Components

```javascript
import { createStarRating } from './starRating.js';

describe('StarRating', () => {
    it('should render correct number of stars', () => {
        const rating = createStarRating({ value: 3, max: 5 });
        const stars = rating.querySelectorAll('.star');
        assert.equal(stars.length, 5);
    });

    it('should call onChange when clicked', () => {
        let newValue = null;
        const rating = createStarRating({
            value: 2,
            onChange: (v) => { newValue = v; }
        });

        rating.querySelectorAll('.star')[3].click();  // 4th star
        assert.equal(newValue, 4);
    });

    it('should not respond when readonly', () => {
        const rating = createStarRating({ readonly: true });
        const button = rating.querySelector('.star');
        assert.true(button.disabled);
    });
});
```
