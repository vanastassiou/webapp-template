# ADR-003: Domain Registry Pattern

## Status

Accepted

## Context

The Recipe Template needs to support multiple calculation domains:
- Color mixing (demo)
- Soapmaking
- Fragrance blending
- Baking
- etc.

Each domain has different:
- Properties to calculate (hue vs. lather vs. volatility)
- Calculation algorithms (circular mean for hue, weighted average for others)
- Validation rules
- Notes and warnings
- Export formats

We needed an architecture that:
1. Allows adding domains without modifying core code
2. Keeps domain logic encapsulated
3. Provides a clear contract between domains and UI
4. Supports runtime domain switching

## Decision

We implemented a **Registry Pattern** where domains register themselves with a central registry.

```javascript
// Domain registers itself
domainRegistry.register('soapmaking', {
    properties: { hardness: { min: 29, max: 54, name: 'Hardness' } },
    calculateProperties: (recipe, db) => { /* ... */ },
    validateRecipe: (recipe, db) => { /* ... */ },
    generateNotes: (props) => { /* ... */ }
});

// Calculator delegates to domain
function calculateProperties(domainId, recipe, materialsDB) {
    const domain = domainRegistry.get(domainId);
    return domain.calculateProperties(recipe, materialsDB);
}
```

## Consequences

### Positive

1. **Separation of Concerns**
   - Core code doesn't know about specific domains
   - Each domain is self-contained
   - Easy to understand domain boundaries

2. **Extensibility**
   - Add domains by creating new files
   - No changes to calculator.js, ui.js, etc.
   - Plugin-like architecture

3. **Clear Contract**
   - Registry enforces required functions
   - Domain knows exactly what to implement
   - Compile-time-like checks (throws on missing required)

4. **Runtime Flexibility**
   - Can switch domains dynamically
   - Could support multiple domains simultaneously
   - Enables domain selection UI

5. **Testability**
   - Mock domains for testing
   - Test domains in isolation
   - Clear function signatures

### Negative

1. **Indirection**
   - Extra lookup step for each calculation
   - Stack traces go through registry
   - Slightly harder to follow code flow

2. **Global State**
   - Registry is a singleton
   - Must manage domain lifecycle
   - Could have conflicts if same ID registered twice

3. **Contract Evolution**
   - Adding required functions breaks existing domains
   - Need versioning strategy for breaking changes
   - Must document contract clearly

## Domain Contract

### Required
```javascript
{
    // Property definitions with ranges
    properties: {
        [key]: {
            min: number,
            max: number,
            name: string,
            description?: string,
            ideal?: { min: number, max: number }
        }
    },

    // Calculate all properties from recipe
    calculateProperties: (recipe, materialsDB) => {
        // recipe: [{ id, percentage }, ...]
        // materialsDB: { id: { details: { properties: {...} } } }
        return { [propertyKey]: value, ... };
    }
}
```

### Optional
```javascript
{
    // Validate recipe constraints
    validateRecipe: (recipe, materialsDB) => {
        return { valid: boolean, errors: string[] };
    },

    // Generate contextual notes/warnings
    generateNotes: (properties, recipe, materialsDB) => {
        return [{ type: 'warning', icon: '⚠️', text: 'Message' }];
    },

    // Custom markdown sections for export
    generateMarkdownSections: (recipeOutput) => {
        return ['## Section\nContent...'];
    },

    // Calculate how each material contributes to a property
    calculateContribution: (recipe, materialsDB, propertyKey) => {
        return { [materialId]: contributionValue };
    },

    // Optimization constraints
    optimizationConstraints: {
        minPercent: number,
        maxPercent: number,
        maxMaterials: number
    },

    // Unit configurations
    units: {
        metric: { weight: 'g', volume: 'mL' },
        imperial: { weight: 'oz', volume: 'fl oz' }
    }
}
```

## Alternatives Considered

### Inheritance/Class Hierarchy
```javascript
class Domain { }
class SoapmakingDomain extends Domain { }
```
- Pro: Familiar OOP pattern
- Con: JavaScript inheritance is awkward, less flexible
- Rejected: Composition over inheritance

### Switch Statements
```javascript
function calculateProperties(domain, recipe) {
    switch(domain) {
        case 'soap': return calculateSoapProperties(recipe);
        case 'color': return calculateColorProperties(recipe);
    }
}
```
- Pro: Simple, explicit
- Con: Must modify every switch for new domains
- Rejected: Not extensible

### Dependency Injection
```javascript
function Calculator(domain) {
    this.domain = domain;
}
```
- Pro: Clean, testable
- Con: More complex setup, JS doesn't have native DI
- Rejected: Unnecessary complexity

### Module-Based (No Registry)
```javascript
import { calculateProperties } from './domains/soapmaking.js';
```
- Pro: No registry overhead
- Con: Can't switch domains at runtime
- Rejected: Need runtime flexibility

## Implementation Notes

### Registration
```javascript
// In domain's register.js
import domainRegistry from '../../core/domainRegistry.js';
import { DOMAIN_ID, PROPERTY_RANGES } from './constants.js';
import { calculateProperties } from './calculator.js';

domainRegistry.register(DOMAIN_ID, {
    properties: PROPERTY_RANGES,
    calculateProperties,
    // ... other functions
});
```

### Auto-Registration
Domains auto-register when their module is imported:
```javascript
// In main.js
import { DOMAIN_ID } from './domain/demo/register.js';
// Domain is now registered, DOMAIN_ID available for use
```

### Validation
Registry validates on registration:
```javascript
register(id, config) {
    if (!id || typeof id !== 'string') {
        throw new Error('Domain ID must be a non-empty string');
    }
    if (!config.properties) {
        throw new Error('Domain must define properties');
    }
    if (typeof config.calculateProperties !== 'function') {
        throw new Error('Domain must implement calculateProperties');
    }
    // ...
}
```

## References

- [Registry Pattern](https://martinfowler.com/eaaCatalog/registry.html)
- [Plugin Architecture](https://www.programcreek.com/2013/09/java-design-pattern-plugin/)
- [Strategy Pattern](https://refactoring.guru/design-patterns/strategy)
