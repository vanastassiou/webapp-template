# ADR-002: Proxy-Based State Management

## Status

Accepted

## Context

Without a framework, we needed a way to:
1. Centralize application state
2. Automatically update the UI when state changes
3. Keep the implementation simple and understandable

Options considered:
1. **Manual callbacks** - Explicitly call render functions
2. **Event emitter** - Custom EventEmitter class
3. **JavaScript Proxy** - Native ES6 feature
4. **Object.observe** - Deprecated API
5. **MobX/Redux** - State management libraries

## Decision

We chose **JavaScript Proxy** to create a reactive state object.

```javascript
const state = createReactiveState({
    recipe: [],
    recipeLocks: new Set()
});

// Subscribe to changes
state.subscribe('recipe', (newValue, oldValue) => {
    renderRecipe();
});

// Changes automatically notify subscribers
state.recipe = [...state.recipe, newItem];
```

## Consequences

### Positive

1. **Automatic Change Detection**
   - Setting any property triggers subscribers
   - No need to call `setState()` or dispatch actions
   - Natural JavaScript syntax

2. **Targeted Updates**
   - Subscribe to specific keys
   - Only affected UI updates
   - Efficient re-renders

3. **No Dependencies**
   - Proxy is native ES6
   - No external libraries
   - Works in all modern browsers

4. **Simple Mental Model**
   - State is just an object
   - Subscriptions are just callbacks
   - Easy to debug

5. **Similar to Vue 3's Reactivity**
   - Developers familiar with Vue will understand
   - Proven pattern

### Negative

1. **Requires Immutable Updates**
   - `state.array.push()` won't trigger updates
   - Must use `state.array = [...state.array, item]`
   - Easy to forget

2. **Deep Reactivity Requires Extra Work**
   - Nested object changes need careful handling
   - We compare via JSON.stringify
   - Could miss deeply nested changes

3. **Set/Map Handling**
   - Built-in Set/Map methods don't trigger Proxy
   - Need custom comparison logic
   - Special handling for serialization

4. **No Time-Travel Debugging**
   - Unlike Redux, no action history
   - Harder to trace state changes
   - Must use console.log

## Alternatives Considered

### Manual Callbacks
```javascript
function updateRecipe(newRecipe) {
    state.recipe = newRecipe;
    renderRecipe();
    renderProperties();
    saveState();
}
```
- Pro: Explicit, easy to understand
- Con: Easy to forget updates, duplicate code
- Rejected: Too error-prone

### Event Emitter
```javascript
state.on('recipe:change', renderRecipe);
state.emit('recipe:change', newRecipe);
```
- Pro: Familiar pattern
- Con: Still need manual emit calls
- Rejected: No advantage over Proxy

### Redux/MobX
- Pro: Battle-tested, devtools
- Con: External dependency, more concepts
- Rejected: Overkill for project size

## Implementation Details

### Proxy Handler

```javascript
const handler = {
    get(target, key) {
        if (key === 'subscribe') return subscribe;
        return target[key];
    },
    set(target, key, value) {
        const oldValue = target[key];
        if (!hasChanged(oldValue, value)) return true;
        target[key] = value;
        notify(key, value, oldValue);
        return true;
    }
};
```

### Change Detection

```javascript
function hasChanged(oldValue, newValue) {
    // Handle Sets specially
    if (oldValue instanceof Set && newValue instanceof Set) {
        return !setsEqual(oldValue, newValue);
    }
    // Use JSON for deep comparison
    return JSON.stringify(oldValue) !== JSON.stringify(newValue);
}
```

### Subscription System

```javascript
const subscribers = new Map();

function subscribe(key, callback) {
    if (!subscribers.has(key)) {
        subscribers.set(key, new Set());
    }
    subscribers.get(key).add(callback);

    // Return unsubscribe function
    return () => subscribers.get(key).delete(callback);
}

function notify(key, newValue, oldValue) {
    subscribers.get(key)?.forEach(cb => cb(newValue, oldValue, key));
    subscribers.get('*')?.forEach(cb => cb(newValue, oldValue, key));
}
```

## Usage Guidelines

### Do
```javascript
// Create new arrays
state.recipe = [...state.recipe, newItem];

// Create new Sets
state.recipeLocks = new Set([...state.recipeLocks, index]);

// Create new objects
state.config = { ...state.config, key: newValue };
```

### Don't
```javascript
// Mutating doesn't trigger updates!
state.recipe.push(newItem);  // ❌
state.recipeLocks.add(index);  // ❌
state.config.key = newValue;  // ❌
```

## References

- [MDN: Proxy](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy)
- [Vue 3 Reactivity in Depth](https://vuejs.org/guide/extras/reactivity-in-depth.html)
- [Patterns for Reactivity with Vanilla JS](https://dev.to/ryansolid/patterns-for-reactivity-with-modern-vanilla-javascript-2opm)
