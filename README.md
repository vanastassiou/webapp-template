# Recipe Template

A domain-agnostic web application template for precision recipe construction. Build calculators for soapmaking, fragrance blending, color mixing, baking, and more.

## Features

- **Domain Plugin System** - Add your own calculation domains
- **Reactive State** - Automatic UI updates when data changes
- **No Build Step** - Pure ES6 modules, just open and run
- **LocalStorage Persistence** - Auto-saves your work
- **Export Options** - JSON and Markdown export
- **Validated Data** - JSON Schema validation catches errors early

## Quick Start

```bash
# Clone the repository
git clone https://github.com/your-username/recipe-template.git
cd recipe-template

# Start a local server (Python)
python -m http.server 8080

# Or with Node.js
npx http-server -p 8080
```

Then open http://localhost:8080

## Demo

The template includes a working **Color Mixing** demo that demonstrates all features:
- Add colors to a recipe
- See calculated properties (hue, saturation, brightness)
- Lock items, adjust percentages
- Export your recipe

## Documentation

### Architecture

- [Architecture Overview](./docs/ARCHITECTURE.md) - System design and data flow
- [ADR-001: Vanilla JavaScript](./docs/adr/001-vanilla-javascript.md) - Why no framework
- [ADR-002: Proxy-Based State](./docs/adr/002-proxy-based-state.md) - Reactive state management
- [ADR-003: Domain Registry](./docs/adr/003-domain-registry-pattern.md) - Plugin architecture
- [ADR-004: JSON Schema](./docs/adr/004-json-schema-validation.md) - Data validation
- [ADR-005: LocalStorage](./docs/adr/005-localstorage-persistence.md) - Persistence strategy

### How-To Guides

- [Getting Started](./docs/guides/getting-started.md) - Setup and first steps
- [Creating a Domain](./docs/guides/creating-a-domain.md) - Build your own calculator
- [Adding Materials](./docs/guides/adding-materials.md) - Add ingredients/items
- [State Management](./docs/guides/state-management.md) - Working with reactive state
- [UI Components](./docs/guides/ui-components.md) - Building interface components
- [Testing](./docs/guides/testing.md) - Writing and running tests

## Project Structure

```
recipe-template/
├── index.html              # Main application
├── css/styles.css          # Styling
├── js/
│   ├── main.js             # Entry point
│   ├── core/               # Calculator engine
│   │   ├── domainRegistry.js
│   │   ├── calculator.js
│   │   └── optimizer.js
│   ├── state/state.js      # Reactive state
│   ├── lib/                # Utilities
│   ├── ui/                 # UI components
│   └── domain/demo/        # Demo domain
├── data/
│   ├── schemas/            # JSON Schema definitions
│   └── demo/               # Demo domain data
├── tests/                  # Unit tests
└── docs/                   # Documentation
```

## Creating Your Domain

1. **Create domain folder**: `/js/domain/your-domain/`

2. **Define constants** (`constants.js`):
```javascript
export const DOMAIN_ID = 'your-domain';
export const PROPERTY_RANGES = {
    property1: { min: 0, max: 100, name: 'Property 1' },
    property2: { min: 0, max: 100, name: 'Property 2' }
};
```

3. **Implement calculator** (`calculator.js`):
```javascript
export function calculateProperties(recipe, materialsDB) {
    // Calculate and return properties
    return { property1: 50, property2: 75 };
}
```

4. **Register domain** (`register.js`):
```javascript
import domainRegistry from '../../core/domainRegistry.js';
domainRegistry.register(DOMAIN_ID, {
    properties: PROPERTY_RANGES,
    calculateProperties
});
```

5. **Create materials** (`/data/your-domain/materials.json`):
```json
{
    "item-1": {
        "name": "Item 1",
        "type": "category",
        "description": "Description",
        "details": {
            "properties": { "property1": 80, "property2": 40 }
        }
    }
}
```

6. **Update main.js** to import your domain

See [Creating a Domain](./docs/guides/creating-a-domain.md) for detailed instructions.

## Running Tests

Open `/tests/test-runner.html` in your browser:

```
http://localhost:8080/tests/test-runner.html
```

Or with auto-run:
```
http://localhost:8080/tests/test-runner.html?autorun
```

### Test Coverage

| Module | Tests |
|--------|-------|
| calculator.js | Property calculations, status evaluation |
| state.js | Reactive updates, subscriptions |
| domainRegistry.js | Registration, lookup |
| optimizer.js | Weight optimization, material selection |
| validation.js | Schema validation |
| persistence.js | Save/restore, serialization |
| references.js | Reference resolution |
| demo-calculator.js | Color mixing domain |

## Common Patterns & Gotchas

### DOM Helpers

**Hash prefix handling**: The `$()` function accepts both `'element-id'` and `'#element-id'`:
```javascript
$('my-element');     // Works
$('#my-element');    // Also works (# is stripped)
```

**Hidden attribute**: Always use `setHidden()` helper, never just class manipulation. HTML elements with the `hidden` attribute won't display even when `.hidden` class is removed:
```javascript
// ✓ Correct - handles both class and attribute
setHidden('panel', false);

// ✗ Incorrect - won't work if element has hidden attribute
$('panel').classList.remove('hidden');
```

**data-* attributes**: Use hyphenated format in `createElement()`:
```javascript
// ✓ Correct
createElement('div', { 'data-item-id': '123' });

// ✗ Incorrect - won't work
createElement('div', { dataItemId: '123' });
```

### State Persistence

By default, `enableAutoSave()` excludes properties ending in `Database`, `Data`, or `Schemas` (loaded data that shouldn't be persisted). You can customize this:
```javascript
// Save only specific properties
enableAutoSave(state, 'myapp', {
    include: ['recipe', 'settings', 'currentView']
});

// Or add additional exclusions
enableAutoSave(state, 'myapp', {
    exclude: ['temporaryData', 'cachedResults']
});
```

### Label Maps

For displaying enum values in UI, use label maps in constants.js:
```javascript
export const MATERIAL_TYPE_LABELS = {
    liquid: 'Liquid',
    solid: 'Solid',
    powder: 'Powder'
};

// Usage
import { getLabel } from './lib/constants.js';
getLabel(MATERIAL_TYPE_LABELS, material.type);  // 'Liquid'
```

### View Registry Pattern (Multi-View Apps)

For apps with multiple views/panels, use a view registry:
```javascript
const VIEWS = {
    main: {
        id: 'main-panel',
        init: initMainPanel,
        render: renderMainPanel
    },
    settings: {
        id: 'settings-panel',
        init: initSettingsPanel,
        render: renderSettingsPanel
    }
};

function showView(viewName) {
    const panels = $qa('.panel');
    panels.forEach(panel => {
        if (panel.id === VIEWS[viewName].id) {
            panel.classList.remove('hidden');
            panel.removeAttribute('hidden');  // Important!
        } else {
            panel.classList.add('hidden');
        }
    });
    VIEWS[viewName].render();
}
```

## Technology

- **Vanilla JavaScript** - ES6 modules, no framework
- **JSON Schema** - Data validation with Ajv
- **CSS Custom Properties** - Theming support
- **LocalStorage** - Client-side persistence

### Browser Support

Modern browsers with ES6 module support:
- Chrome 61+
- Firefox 60+
- Safari 11+
- Edge 16+

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Acknowledgments

Built with patterns from [Soapmaker](https://github.com/your-username/soapmaker) and inspired by precision formulation tools used in cosmetics, food science, and materials engineering.
