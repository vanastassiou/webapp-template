# Recipe Template Architecture

This document explains the architecture of the Recipe Template for developers who need to understand, modify, or extend the codebase.

## Overview

Recipe Template is a domain-agnostic web application for precision recipe construction. It supports multiple calculation domains (color mixing, soapmaking, fragrance blending, etc.) through a plugin architecture.

**Key Characteristics:**
- Vanilla JavaScript (ES6 modules, no build step)
- Browser-based with no server requirements
- Reactive state management using JavaScript Proxy
- Plugin architecture for domain-specific calculations
- JSON Schema validation for data integrity

## Directory Structure

```
/recipe-template/
├── /data/
│   ├── /schemas/           # JSON Schema definitions
│   │   ├── common-definitions.schema.json  # Shared definitions ($ref target)
│   │   ├── materials.schema.json           # Material data validation
│   │   ├── glossary.schema.json            # Term definitions
│   │   └── procedures.schema.json          # Step-by-step processes
│   ├── /demo/              # Demo domain data
│   │   ├── materials.json  # Color pigments
│   │   ├── glossary.json   # Color theory terms
│   │   └── procedures.json # Color mixing steps
│   ├── sources.json        # Reference sources
│   └── *.json              # Base/shared data
│
├── /js/
│   ├── /core/              # Core calculation engine
│   │   ├── domainRegistry.js   # Plugin registration
│   │   ├── calculator.js       # Generic calculations
│   │   └── optimizer.js        # Recipe optimization
│   ├── /state/
│   │   └── state.js        # Reactive state management
│   ├── /lib/               # Utility libraries
│   │   ├── constants.js    # Configuration constants
│   │   ├── validation.js   # JSON Schema validation
│   │   ├── persistence.js  # localStorage handling
│   │   ├── references.js   # Reference resolution
│   │   ├── recipeOutput.js # Output formatting
│   │   ├── markdownGenerator.js  # Markdown export
│   │   └── jsonExport.js   # JSON export/import
│   ├── /ui/                # User interface
│   │   ├── /components/    # Reusable UI components
│   │   │   ├── itemRow.js      # Recipe item row
│   │   │   ├── propertyBar.js  # Property visualization
│   │   │   └── toast.js        # Notifications
│   │   ├── helpers.js      # DOM utilities
│   │   ├── ui.js           # Main UI controller
│   │   ├── panelManager.js # Modal/panel handling
│   │   └── finalRecipe.js  # Output rendering
│   ├── /domain/            # Domain implementations
│   │   └── /demo/          # Demo: Color mixing
│   │       ├── constants.js    # Domain constants
│   │       ├── calculator.js   # Color calculations
│   │       └── register.js     # Domain registration
│   ├── /vendor/
│   │   └── ajv.min.js      # JSON Schema validator
│   └── main.js             # Application entry point
│
├── /css/
│   └── styles.css          # Application styles
│
├── /tests/                 # Unit tests
│   ├── test-runner.html    # Browser test runner
│   ├── test-utils.js       # Assertion library
│   ├── /fixtures/          # Test data
│   └── /unit/              # Unit test files
│
├── /docs/                  # Documentation
│   ├── ARCHITECTURE.md     # This file
│   ├── /adr/               # Architecture Decision Records
│   └── /guides/            # How-to guides
│
└── index.html              # Main application page
```

## Core Concepts

### 1. Domain Registry Pattern

The application uses a plugin architecture where calculation domains register themselves with a central registry.

```javascript
// Registering a domain
domainRegistry.register('my-domain', {
    properties: {
        propertyKey: { min: 0, max: 100, name: 'Property Name' }
    },
    calculateProperties: (recipe, materialsDB) => { /* ... */ },
    validateRecipe: (recipe, materialsDB) => { /* ... */ },
    generateNotes: (properties, recipe, materialsDB) => { /* ... */ }
});

// Using a domain
const domain = domainRegistry.get('my-domain');
const properties = domain.calculateProperties(recipe, materials);
```

**Why this pattern?**
- Domains can be added without modifying core code
- Each domain encapsulates its own calculation logic
- UI components remain domain-agnostic

### 2. Reactive State

State management uses JavaScript Proxy for automatic change detection:

```javascript
// State changes trigger subscribers
state.subscribe('recipe', (newValue, oldValue) => {
    console.log('Recipe changed!');
    renderRecipe();
});

// Changing state notifies subscribers
state.recipe = [...state.recipe, newItem];
```

**Important:** Always use immutable updates (create new arrays/objects) rather than mutating existing ones, because the Proxy compares references.

### 3. Weighted Average Calculations

Most recipe properties are calculated using weighted averages:

```
property = Σ(material.property × material.percentage) / Σ(percentages)
```

For example, mixing 50% red (saturation=100) with 50% white (saturation=0):
```
saturation = (100 × 0.5) + (0 × 0.5) = 50
```

### 4. Reference Resolution

Data is normalized (references stored separately from sources) and joined at runtime:

```javascript
// In material data
{ "references": [{ "sourceId": "wiki", "section": "Color" }] }

// In sources data
{ "wiki": { "name": "Wikipedia", "baseUrl": "https://..." } }

// At runtime, references are enriched with source metadata
```

## Data Flow

### Application Initialization

```
1. main.js: init()
   ├── Load JSON data files in parallel
   ├── Validate data against schemas
   ├── Enrich data with resolved references
   ├── Populate state
   ├── Restore saved state from localStorage
   ├── Enable auto-save
   └── Initialize UI

2. ui.js: initUI()
   ├── Set active domain
   ├── Setup material selector
   ├── Setup state subscriptions
   └── Initial render
```

### User Adds Material

```
User selects material from dropdown
    ↓
addMaterial(id, percentage) called
    ↓
state.recipe updated (new array)
    ↓
Subscription triggered
    ↓
renderRecipe() + renderProperties()
    ↓
calculateProperties() via domainRegistry
    ↓
evaluateProperties() determines status
    ↓
Property bars updated with visual feedback
```

### Recipe Optimization

```
User sets target profile
    ↓
findMaterialsForProfile() called
    ↓
Score all available materials
    ↓
Greedy selection of best materials
    ↓
optimizeWeights() via gradient descent
    ↓
Return optimized recipe + achieved properties
```

## Module Responsibilities

| Module | Responsibility |
|--------|---------------|
| `domainRegistry.js` | Plugin registration and lookup |
| `calculator.js` | Generic calculations, property evaluation |
| `optimizer.js` | Recipe optimization algorithms |
| `state.js` | Reactive state management |
| `validation.js` | JSON Schema validation with Ajv |
| `persistence.js` | localStorage save/restore |
| `references.js` | Reference resolution and formatting |
| `ui.js` | Main UI controller, event handling |
| `helpers.js` | DOM utilities, event delegation |

## Key Design Patterns

| Pattern | Where Used | Purpose |
|---------|------------|---------|
| **Registry/Plugin** | domainRegistry.js | Extensible domain support |
| **Proxy Observer** | state.js | Reactive updates |
| **Factory** | itemRow.js, propertyBar.js | Component creation |
| **Delegation** | calculator.js | Domain-specific logic |
| **Debounce** | persistence.js | Efficient auto-save |
| **Strategy** | optimizer.js | Multiple algorithms |

## Common Gotchas

### 1. Mutating State Directly
```javascript
// ❌ WRONG - Proxy won't detect this
state.recipe.push(newItem);
state.recipeLocks.add(index);

// ✓ CORRECT - Creates new reference
state.recipe = [...state.recipe, newItem];
state.recipeLocks = new Set([...state.recipeLocks, index]);
```

### 2. Forgetting to Register Domain
If you create a new domain, you must import and register it:
```javascript
// In main.js
import { DOMAIN_ID } from './domain/my-domain/register.js';
initUI({ domainId: DOMAIN_ID });
```

### 3. Circular Hue Calculations
Hue is circular (0-360 wraps around). Simple averaging gives wrong results:
- Red (0°) + Blue (240°) linear average = 120° (green) ❌
- Should use circular mean to get magenta (~300°)

### 4. Property Path Strings
Use dot notation for nested properties:
```javascript
// Accessing material.details.properties.hue
getNestedProperty(material, 'details.properties.hue');
```

### 5. Validation Only in Development
Validation is skipped in production (non-localhost) for performance:
```javascript
if (!shouldSkipValidation()) {
    validateAllStrict(data);
}
```

## Extension Points

### Adding a New Domain

1. Create `/js/domain/yourname/constants.js`
2. Create `/js/domain/yourname/calculator.js`
3. Create `/js/domain/yourname/register.js`
4. Create `/data/yourname/materials.json`
5. Import in `main.js`

See `/docs/guides/creating-a-domain.md` for detailed instructions.

### Adding New Data Types

1. Create schema in `/data/schemas/`
2. Add loader in `main.js`
3. Add validation in initialization
4. Update state structure if needed

### Adding UI Components

1. Create component in `/js/ui/components/`
2. Export factory function
3. Use in UI controller

## Testing

Run tests by opening `/tests/test-runner.html` in a browser, or add `?autorun` to run automatically.

Tests use a simple assertion library without external dependencies:
```javascript
describe('Module', () => {
    it('should do something', () => {
        assert.equal(actual, expected);
    });
});
```

## Related Documents

- [ADR-001: Vanilla JavaScript](./adr/001-vanilla-javascript.md)
- [ADR-002: Proxy-Based State](./adr/002-proxy-based-state.md)
- [ADR-003: Domain Registry Pattern](./adr/003-domain-registry-pattern.md)
- [ADR-004: JSON Schema Validation](./adr/004-json-schema-validation.md)
- [ADR-005: LocalStorage Persistence](./adr/005-localstorage-persistence.md)
- [Getting Started Guide](./guides/getting-started.md)
