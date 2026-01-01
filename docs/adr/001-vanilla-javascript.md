# ADR-001: Vanilla JavaScript (No Framework)

## Status

Accepted

## Context

When building this recipe calculator template, we needed to choose a frontend approach. Options considered:

1. **React/Vue/Angular** - Popular frameworks with component models
2. **Svelte** - Compiler-based, smaller bundle
3. **Vanilla JavaScript** - No framework, native ES6 modules
4. **jQuery** - Legacy DOM manipulation library

The template is meant to be:
- A starting point for hobbyist projects
- Easy to understand and modify
- Long-lived without maintenance burden
- Simple to deploy (no build step)

## Decision

We chose **vanilla JavaScript with ES6 modules**.

## Consequences

### Positive

1. **No Build Step**
   - Open `index.html` in a browser (with local server for modules)
   - No npm, webpack, babel, etc. required
   - Simpler deployment to any static host

2. **No Framework Churn**
   - React 16 → 17 → 18 breaking changes don't affect us
   - No worry about framework deprecation
   - Code works as long as browsers support ES6 (which they will)

3. **Smaller Learning Curve**
   - Junior developers learn web fundamentals
   - No framework-specific concepts (hooks, reactivity systems, etc.)
   - Skills transfer to any future project

4. **Smaller Bundle**
   - No framework code to download
   - Only load what we use
   - Fast initial load

5. **Full Control**
   - Understand every line of code
   - No "magic" behavior to debug
   - Customize anything without fighting the framework

### Negative

1. **More Boilerplate**
   - Manual DOM manipulation
   - Custom state management
   - No built-in component lifecycle

2. **No Ecosystem**
   - Can't easily add React/Vue component libraries
   - Must build or find vanilla alternatives

3. **Manual Reactivity**
   - Must implement our own subscription system
   - More code for state → UI updates

4. **No Virtual DOM**
   - Must be careful about DOM performance
   - No automatic diffing/patching

## Alternatives Considered

### React
- Pro: Large ecosystem, component model, hooks
- Con: Build step required, framework churn, larger bundle
- Rejected: Overkill for a template project

### Vue
- Pro: Template syntax, reactivity built-in
- Con: Build step for SFC, framework lock-in
- Rejected: Still adds unnecessary complexity

### Svelte
- Pro: Compiled away, small runtime
- Con: Less common, still needs build step
- Rejected: Build step requirement

### jQuery
- Pro: Simple DOM manipulation
- Con: Outdated patterns, doesn't scale well
- Rejected: ES6 provides better native alternatives

## Implementation Notes

To mitigate the downsides:

1. **State Management**: We implemented a Proxy-based reactive state (see ADR-002)
2. **Component Pattern**: Factory functions return DOM elements with event handlers
3. **Code Organization**: ES6 modules provide structure without bundling

Example component pattern:
```javascript
// Component factory
export function createItemRow({ item, onRemove }) {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.innerHTML = `<span>${item.name}</span>`;
    row.querySelector('button').onclick = () => onRemove(item.id);
    return row;
}

// Usage
container.appendChild(createItemRow({ item, onRemove: handleRemove }));
```

## References

- [You Might Not Need React](https://www.youtube.com/watch?v=o5K9mOR4suY)
- [Vanilla JS](http://vanilla-js.com/)
- [ES6 Modules in Browsers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)
