# Getting Started with Recipe Template

This guide will help you get the Recipe Template running locally and understand its basic structure.

## Prerequisites

You'll need:
- A modern web browser (Chrome, Firefox, Safari, Edge)
- A local web server (for ES6 modules to work)
- A text editor (VS Code recommended)

### Why a Local Server?

ES6 modules require HTTP(S) protocol, not `file://`. Opening `index.html` directly won't work.

## Quick Start

### Option 1: Python (Simplest)

If you have Python installed:

```bash
# Navigate to project directory
cd recipe-template

# Python 3
python -m http.server 8080

# Python 2 (legacy)
python -m SimpleHTTPServer 8080
```

Then open: http://localhost:8080

### Option 2: Node.js

```bash
# Install a simple server
npm install -g http-server

# Run it
cd recipe-template
http-server -p 8080
```

### Option 3: VS Code Live Server

1. Install the "Live Server" extension
2. Right-click `index.html`
3. Select "Open with Live Server"

## Project Overview

When you open the app, you'll see:

```
┌─────────────────────────────────────┐
│  Color Mixing Calculator            │
├──────────────────┬──────────────────┤
│  Recipe          │  Properties      │
│  ────────        │  ──────────      │
│  [Add colors]    │  Hue: ████░░ 120 │
│                  │  Sat: ██████ 80  │
│  Red     50%  🔒 │  Bri: ████░░ 50  │
│  Blue    50%  ×  │                  │
│                  │                  │
│  Total: 100%     │                  │
├──────────────────┴──────────────────┤
│  Final Recipe                       │
│  ─────────────                      │
│  [Generated recipe output]          │
└─────────────────────────────────────┘
```

### Key Areas

1. **Recipe Section** - Add and adjust colors
2. **Properties Section** - See calculated color properties
3. **Final Recipe** - Export-ready output

## Your First Change

Let's modify a color to understand how the app works.

### 1. Find the Materials File

Open `/data/demo/materials.json`:

```json
{
  "red": {
    "name": "Red",
    "type": "primary",
    "description": "A pure red pigment",
    "details": {
      "properties": {
        "hue": 0,
        "saturation": 100,
        "brightness": 50,
        "opacity": 100
      }
    }
  }
}
```

### 2. Add a New Color

Add this after the last color entry:

```json
"pink": {
    "name": "Pink",
    "type": "secondary",
    "description": "A light red-white mixture",
    "details": {
        "properties": {
            "hue": 350,
            "saturation": 60,
            "brightness": 80,
            "opacity": 100
        }
    },
    "dietary": { "animalBased": false }
}
```

### 3. Refresh and Test

1. Save the file
2. Refresh your browser
3. Select "Pink" from the dropdown
4. See it appear in your recipe!

## Understanding the Files

### Data Files (`/data/`)

| File | Purpose |
|------|---------|
| `sources.json` | Reference sources (books, websites) |
| `demo/materials.json` | Color pigments with properties |
| `demo/glossary.json` | Color theory definitions |
| `demo/procedures.json` | Step-by-step color mixing |

### JavaScript (`/js/`)

| Folder | Purpose |
|--------|---------|
| `/core/` | Calculation engine |
| `/state/` | Application state management |
| `/lib/` | Utility functions |
| `/ui/` | User interface components |
| `/domain/demo/` | Color mixing domain logic |

### Key Entry Points

- `main.js` - Application startup
- `ui/ui.js` - Main UI controller
- `domain/demo/register.js` - Domain registration

## Common Tasks

### Add a Color to Recipe

```javascript
// In browser console (for testing)
import { addMaterialToRecipe } from './js/state/state.js';
addMaterialToRecipe('red', 50);  // 50%
```

### Check Current Recipe

```javascript
import { state } from './js/state/state.js';
console.log(state.recipe);
// [{ id: 'red', percentage: 50 }, ...]
```

### Calculate Properties

```javascript
import { calculateProperties } from './js/core/calculator.js';
const props = calculateProperties('color-mixing', state.recipe, state.materialsDatabase);
console.log(props);
// { hue: 180, saturation: 75, brightness: 50, opacity: 100 }
```

## Running Tests

1. Open `/tests/test-runner.html` in your browser
2. Click "Run All Tests"
3. Check the console for detailed output

Or with auto-run:
```
http://localhost:8080/tests/test-runner.html?autorun
```

## Project Structure Quick Reference

```
recipe-template/
├── index.html          # Main application page
├── /css/
│   └── styles.css      # All styles
├── /js/
│   ├── main.js         # Entry point
│   ├── /core/          # Calculator, optimizer, registry
│   ├── /state/         # Reactive state
│   ├── /lib/           # Utilities
│   ├── /ui/            # UI components
│   └── /domain/demo/   # Color mixing domain
├── /data/
│   ├── /schemas/       # JSON Schema validation
│   └── /demo/          # Demo domain data
├── /tests/             # Unit tests
└── /docs/              # Documentation
```

## Next Steps

Now that you're up and running:

1. **Create a Domain** - See [Creating a Domain](./creating-a-domain.md)
2. **Add Materials** - See [Adding Materials](./adding-materials.md)
3. **Understand State** - See [State Management](./state-management.md)
4. **Build UI** - See [UI Components](./ui-components.md)

## Troubleshooting

### "Module not found" errors

Make sure you're using a local server, not opening the file directly.

### Changes not appearing

1. Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
2. Check browser console for errors
3. Verify JSON syntax is valid

### Validation errors on load

Check the console for specific validation errors. Common issues:
- Missing required fields in JSON
- Typos in property names
- Wrong data types

### Nothing loads

1. Check the Network tab in DevTools
2. Verify all JSON files exist
3. Check for syntax errors in JSON files
