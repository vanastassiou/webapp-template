# State Management

This guide explains how the reactive state system works and how to use it correctly.

## Overview

The application uses a Proxy-based reactive state system. When you change state, the UI updates automatically.

```javascript
// State change triggers UI update
state.recipe = [...state.recipe, newItem];
// → Subscribers are called
// → UI re-renders
```

## Basic Usage

### Importing State

```javascript
import { state } from './js/state/state.js';
```

### Reading State

Read state like a normal object:

```javascript
const currentRecipe = state.recipe;
const materials = state.materialsDatabase;
const isMetric = state.currentUnit === 'metric';
```

### Writing State

**Always create new references** when modifying arrays and objects:

```javascript
// Adding to an array
state.recipe = [...state.recipe, newItem];

// Removing from an array
state.recipe = state.recipe.filter((_, i) => i !== indexToRemove);

// Updating an item in an array
state.recipe = state.recipe.map((item, i) =>
    i === index ? { ...item, percentage: newValue } : item
);

// Updating an object
state.config = { ...state.config, key: newValue };
```

### Working with Sets

Sets require the same pattern:

```javascript
// Adding to a Set
state.recipeLocks = new Set([...state.recipeLocks, index]);

// Removing from a Set
const newLocks = new Set(state.recipeLocks);
newLocks.delete(index);
state.recipeLocks = newLocks;

// Toggling in a Set
const newLocks = new Set(state.recipeLocks);
if (newLocks.has(index)) {
    newLocks.delete(index);
} else {
    newLocks.add(index);
}
state.recipeLocks = newLocks;
```

## Subscribing to Changes

### Subscribe to Specific Key

```javascript
// Called whenever state.recipe changes
state.subscribe('recipe', (newValue, oldValue) => {
    console.log('Recipe changed from', oldValue, 'to', newValue);
    renderRecipe();
});
```

### Subscribe to All Changes

```javascript
// Called on any state change
state.subscribeAll((newValue, oldValue, key) => {
    console.log(`${key} changed`);
});
```

### Unsubscribing

Subscriptions return an unsubscribe function:

```javascript
const unsubscribe = state.subscribe('recipe', callback);

// Later, when you want to stop listening:
unsubscribe();
```

## Common Patterns

### Adding a Material to Recipe

```javascript
import { addMaterialToRecipe } from './js/state/state.js';

// Returns true if added, false if already exists
const success = addMaterialToRecipe('olive-oil', 25);
```

### Removing a Material

```javascript
import { removeMaterialFromRecipe } from './js/state/state.js';

// Removes by index, adjusts lock indices
removeMaterialFromRecipe(2);
```

### Updating Percentage

```javascript
import { updateMaterialPercentage } from './js/state/state.js';

updateMaterialPercentage(0, 30);  // Set index 0 to 30%
```

### Toggling Lock

```javascript
import { toggleRecipeLock } from './js/state/state.js';

toggleRecipeLock(0);  // Toggle lock on index 0
```

### Clearing Recipe

```javascript
import { clearRecipe } from './js/state/state.js';

clearRecipe();  // Empties recipe and locks
```

### Getting Total Percentage

```javascript
import { getTotalPercentage } from './js/state/state.js';

const total = getTotalPercentage();  // e.g., 100
```

### Getting Locked Materials

```javascript
import { getLockedMaterials } from './js/state/state.js';

const locked = getLockedMaterials();
// [{ id: 'olive-oil', percentage: 30 }, ...]
```

## State Structure

```javascript
{
    // Recipe data
    recipe: [
        { id: 'material-id', percentage: 50 },
        { id: 'another-id', percentage: 50 }
    ],
    recipeLocks: Set([0]),  // Indices of locked items

    // Loaded data (from JSON files)
    materialsDatabase: { ... },
    glossaryData: { ... },
    proceduresData: { ... },
    sourcesData: { ... },

    // UI state
    excludedMaterials: ['material-to-exclude'],
    currentUnit: 'metric',  // or 'imperial'
    currentMode: 'manual',  // or 'optimizer'

    // Current domain
    domainId: 'color-mixing'
}
```

## Common Mistakes

### Mutating Arrays Directly

```javascript
// ❌ WRONG - Proxy won't detect this
state.recipe.push(newItem);
state.recipe[0].percentage = 50;
state.recipe.splice(1, 1);

// ✅ CORRECT - Create new arrays
state.recipe = [...state.recipe, newItem];
state.recipe = state.recipe.map((item, i) =>
    i === 0 ? { ...item, percentage: 50 } : item
);
state.recipe = state.recipe.filter((_, i) => i !== 1);
```

### Mutating Sets Directly

```javascript
// ❌ WRONG - Proxy won't detect this
state.recipeLocks.add(index);
state.recipeLocks.delete(index);

// ✅ CORRECT - Create new Sets
state.recipeLocks = new Set([...state.recipeLocks, index]);
const newLocks = new Set(state.recipeLocks);
newLocks.delete(index);
state.recipeLocks = newLocks;
```

### Mutating Nested Objects

```javascript
// ❌ WRONG
state.config.theme = 'dark';

// ✅ CORRECT
state.config = { ...state.config, theme: 'dark' };
```

### Forgetting to Unsubscribe

If your component is removed but subscriptions remain, you'll have memory leaks:

```javascript
// Store the unsubscribe function
const unsubscribe = state.subscribe('recipe', handleChange);

// Call it when cleaning up
function cleanup() {
    unsubscribe();
}
```

## Debugging State

### Log All Changes

```javascript
state.subscribeAll((newValue, oldValue, key) => {
    console.log(`[STATE] ${key}:`, oldValue, '→', newValue);
});
```

### Inspect Current State

In browser console:

```javascript
import('./js/state/state.js').then(m => console.log(m.state));
```

### Check Subscription Count

If you need to debug subscription issues, you can access the internal state:

```javascript
console.log(state._subscribers);  // If exposed
```

## Creating Custom Reactive State

For component-level state:

```javascript
import { createReactiveState } from './js/state/state.js';

const componentState = createReactiveState({
    isOpen: false,
    selectedIndex: -1
});

componentState.subscribe('isOpen', (isOpen) => {
    if (isOpen) showModal();
    else hideModal();
});

// Later
componentState.isOpen = true;  // Triggers subscriber
```

## Best Practices

### 1. Use Helper Functions

Instead of directly manipulating state, use the provided helpers:

```javascript
// Prefer
addMaterialToRecipe('olive-oil', 25);

// Over
state.recipe = [...state.recipe, { id: 'olive-oil', percentage: 25 }];
```

### 2. Keep State Flat

Avoid deeply nested state that's hard to update:

```javascript
// Harder to update
{
    recipe: {
        items: [{
            material: {
                id: 'olive-oil',
                settings: {
                    percentage: 25
                }
            }
        }]
    }
}

// Easier to update
{
    recipe: [{ id: 'olive-oil', percentage: 25 }]
}
```

### 3. Derive, Don't Duplicate

Calculate derived values instead of storing them:

```javascript
// ❌ Duplicates data
state.recipe = [...];
state.totalPercentage = calculateTotal(state.recipe);

// ✅ Calculate when needed
const total = getTotalPercentage();
```

### 4. Batch Related Changes

If you need multiple updates, do them in sequence:

```javascript
// These happen synchronously, but subscribers fire after each
state.recipe = newRecipe;
state.recipeLocks = new Set();
state.currentMode = 'manual';
```

### 5. Keep Subscriptions Focused

Subscribe to specific keys rather than everything:

```javascript
// ✅ Focused - only fires for recipe changes
state.subscribe('recipe', renderRecipe);

// ⚠️ Broad - fires for any change
state.subscribeAll(renderEverything);
```

## Advanced: Custom State with Computed Properties

```javascript
const state = createReactiveState({
    recipe: [],

    // Computed-like getter
    get totalPercentage() {
        return this.recipe.reduce((sum, item) => sum + item.percentage, 0);
    }
});

// Usage
console.log(state.totalPercentage);  // Calculates on access
```

Note: Getters don't trigger subscriptions when their dependencies change. Subscribe to the underlying data instead.
