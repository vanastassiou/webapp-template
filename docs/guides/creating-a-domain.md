# Creating a Domain

This guide walks you through creating a new calculation domain from scratch. We'll create a "Smoothie Blending" domain as an example.

## Overview

A domain consists of:
1. **Constants** - Property definitions and ranges
2. **Calculator** - How to calculate properties from recipes
3. **Registration** - Connecting to the domain registry
4. **Data** - Materials with domain-specific properties

## Step 1: Create Directory Structure

Create a new folder for your domain:

```
/js/domain/smoothie/
├── constants.js     # Property definitions
├── calculator.js    # Calculation logic
└── register.js      # Domain registration
```

And a data folder:

```
/data/smoothie/
├── materials.json   # Ingredients
├── glossary.json    # Terminology
└── procedures.json  # Blending techniques
```

## Step 2: Define Constants

Create `/js/domain/smoothie/constants.js`:

```javascript
/**
 * Smoothie Blending Domain Constants
 */

// Unique identifier for this domain
export const DOMAIN_ID = 'smoothie-blending';
export const DOMAIN_NAME = 'Smoothie Blending';

// Property definitions with ranges
export const PROPERTY_RANGES = {
    sweetness: {
        min: 0,
        max: 100,
        name: 'Sweetness',
        description: 'How sweet the smoothie tastes',
        ideal: { min: 40, max: 70 }  // Optional ideal range
    },
    thickness: {
        min: 0,
        max: 100,
        name: 'Thickness',
        description: 'Consistency from thin (0) to thick (100)',
        ideal: { min: 30, max: 60 }
    },
    nutrition: {
        min: 0,
        max: 100,
        name: 'Nutrition Score',
        description: 'Overall nutritional value',
        ideal: { min: 60, max: 100 }
    },
    calories: {
        min: 0,
        max: 500,
        name: 'Calories (per serving)',
        description: 'Caloric content'
        // No ideal range - just informational
    }
};

// Material constraints for optimizer
export const OPTIMIZATION_CONSTRAINTS = {
    minPercent: 5,      // Minimum percentage for any ingredient
    maxPercent: 60,     // Maximum percentage for any ingredient
    maxMaterials: 6     // Maximum ingredients in a smoothie
};

// Default values
export const DEFAULTS = {
    servingSize: 350,   // ml
    defaultPercentage: 20
};
```

## Step 3: Implement Calculator

Create `/js/domain/smoothie/calculator.js`:

```javascript
/**
 * Smoothie Blending Calculator
 *
 * Calculates smoothie properties from ingredient recipe.
 */

import { PROPERTY_RANGES } from './constants.js';

/**
 * Calculate all properties for a smoothie recipe
 *
 * @param {Array} recipe - [{id, percentage}, ...]
 * @param {Object} materialsDB - Materials database
 * @returns {Object} Calculated properties
 */
export function calculateProperties(recipe, materialsDB) {
    // Handle empty recipe
    if (!recipe || recipe.length === 0) {
        return {
            sweetness: 0,
            thickness: 0,
            nutrition: 0,
            calories: 0
        };
    }

    // Initialize totals
    let totalSweetness = 0;
    let totalThickness = 0;
    let totalNutrition = 0;
    let totalCalories = 0;
    let totalWeight = 0;

    // Calculate weighted values
    for (const item of recipe) {
        const ingredient = materialsDB[item.id];
        if (!ingredient?.details?.properties) continue;

        const props = ingredient.details.properties;
        const weight = item.percentage / 100;

        totalSweetness += (props.sweetness || 0) * weight;
        totalThickness += (props.thickness || 0) * weight;
        totalNutrition += (props.nutrition || 0) * weight;
        totalCalories += (props.calories || 0) * weight;
        totalWeight += weight;
    }

    // Normalize if needed
    if (totalWeight > 0 && Math.abs(totalWeight - 1) > 0.01) {
        totalSweetness /= totalWeight;
        totalThickness /= totalWeight;
        totalNutrition /= totalWeight;
        totalCalories /= totalWeight;
    }

    return {
        sweetness: Math.round(totalSweetness * 10) / 10,
        thickness: Math.round(totalThickness * 10) / 10,
        nutrition: Math.round(totalNutrition * 10) / 10,
        calories: Math.round(totalCalories)
    };
}

/**
 * Validate a smoothie recipe
 *
 * @param {Array} recipe - Recipe to validate
 * @param {Object} materialsDB - Materials database
 * @returns {Object} { valid: boolean, errors: string[] }
 */
export function validateRecipe(recipe, materialsDB) {
    const errors = [];

    // Check for empty recipe
    if (!recipe || recipe.length === 0) {
        errors.push('Add at least one ingredient to your smoothie');
        return { valid: false, errors };
    }

    // Check total percentage
    const total = recipe.reduce((sum, item) => sum + (item.percentage || 0), 0);
    if (Math.abs(total - 100) > 0.5) {
        errors.push(`Ingredient percentages must add up to 100% (currently ${total.toFixed(1)}%)`);
    }

    // Check each ingredient exists
    for (const item of recipe) {
        if (!materialsDB[item.id]) {
            errors.push(`Unknown ingredient: ${item.id}`);
        }
    }

    // Domain-specific validations
    if (recipe.length > 8) {
        errors.push('Too many ingredients! Keep it to 8 or fewer for best results.');
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Generate helpful notes based on properties
 *
 * @param {Object} properties - Calculated properties
 * @param {Array} recipe - Current recipe
 * @param {Object} materialsDB - Materials database
 * @returns {Array} Notes to display
 */
export function generateNotes(properties, recipe, materialsDB) {
    const notes = [];

    // Sweetness warnings
    if (properties.sweetness > 80) {
        notes.push({
            type: 'warning',
            icon: '🍯',
            text: 'Very sweet! Consider adding some greens or reducing fruit.'
        });
    } else if (properties.sweetness < 20) {
        notes.push({
            type: 'tip',
            icon: '🍌',
            text: 'A bit bland? Try adding banana or honey for natural sweetness.'
        });
    }

    // Thickness advice
    if (properties.thickness > 80) {
        notes.push({
            type: 'info',
            icon: '🥄',
            text: 'This will be very thick - you might need a spoon!'
        });
    } else if (properties.thickness < 20) {
        notes.push({
            type: 'tip',
            icon: '🧊',
            text: 'Try adding frozen fruit or banana for more body.'
        });
    }

    // Nutrition feedback
    if (properties.nutrition >= 70) {
        notes.push({
            type: 'success',
            icon: '💪',
            text: 'Great nutritional profile! This is a healthy choice.'
        });
    }

    // Calorie info
    if (properties.calories > 400) {
        notes.push({
            type: 'info',
            icon: '⚡',
            text: 'High-calorie smoothie - great for meal replacement or post-workout.'
        });
    }

    return notes;
}

/**
 * Generate custom markdown sections for export
 *
 * @param {Object} recipeOutput - Full recipe output object
 * @returns {Array} Markdown section strings
 */
export function generateMarkdownSections(recipeOutput) {
    const sections = [];

    // Nutritional Summary
    const props = recipeOutput.properties;
    sections.push(`## Nutritional Summary

| Property | Value |
|----------|-------|
| Sweetness | ${props.sweetness}/100 |
| Thickness | ${props.thickness}/100 |
| Nutrition Score | ${props.nutrition}/100 |
| Calories | ${props.calories} kcal |
`);

    // Tips section
    if (recipeOutput.notes?.length > 0) {
        sections.push(`## Tips

${recipeOutput.notes.map(n => `- ${n.icon} ${n.text}`).join('\n')}
`);
    }

    return sections;
}
```

## Step 4: Register the Domain

Create `/js/domain/smoothie/register.js`:

```javascript
/**
 * Smoothie Blending Domain Registration
 *
 * This file registers the domain with the application.
 * Import it to activate the domain.
 */

import domainRegistry from '../../core/domainRegistry.js';
import {
    DOMAIN_ID,
    DOMAIN_NAME,
    PROPERTY_RANGES,
    OPTIMIZATION_CONSTRAINTS
} from './constants.js';
import {
    calculateProperties,
    validateRecipe,
    generateNotes,
    generateMarkdownSections
} from './calculator.js';

/**
 * Register the smoothie blending domain
 */
export function registerSmoothieDomain() {
    domainRegistry.register(DOMAIN_ID, {
        // Required
        properties: PROPERTY_RANGES,
        calculateProperties,

        // Optional but recommended
        validateRecipe,
        generateNotes,
        generateMarkdownSections,

        // Optimizer settings
        optimizationConstraints: OPTIMIZATION_CONSTRAINTS,

        // Path to properties in material data
        materialPropertyPath: 'details.properties',

        // Unit configurations
        units: {
            metric: { weight: 'g', volume: 'mL' },
            imperial: { weight: 'oz', volume: 'fl oz' }
        }
    });

    console.log(`Registered domain: ${DOMAIN_NAME}`);
}

// Auto-register when this module is imported
registerSmoothieDomain();

// Export for use in main.js
export { DOMAIN_ID, DOMAIN_NAME };
```

## Step 5: Create Materials Data

Create `/data/smoothie/materials.json`:

```json
{
    "banana": {
        "name": "Banana",
        "type": "fruit",
        "description": "Sweet, creamy fruit that adds thickness",
        "details": {
            "properties": {
                "sweetness": 70,
                "thickness": 80,
                "nutrition": 60,
                "calories": 90
            },
            "usage": { "min": 10, "max": 40 }
        },
        "dietary": { "animalBased": false }
    },
    "strawberry": {
        "name": "Strawberries",
        "type": "fruit",
        "description": "Sweet berries with antioxidants",
        "details": {
            "properties": {
                "sweetness": 60,
                "thickness": 30,
                "nutrition": 70,
                "calories": 30
            },
            "usage": { "min": 10, "max": 50 }
        },
        "dietary": { "animalBased": false }
    },
    "spinach": {
        "name": "Spinach",
        "type": "greens",
        "description": "Nutrient-dense greens, mild flavor",
        "details": {
            "properties": {
                "sweetness": 5,
                "thickness": 20,
                "nutrition": 95,
                "calories": 7
            },
            "usage": { "min": 5, "max": 30 }
        },
        "dietary": { "animalBased": false }
    },
    "greek-yogurt": {
        "name": "Greek Yogurt",
        "type": "dairy",
        "description": "Creamy, protein-rich base",
        "details": {
            "properties": {
                "sweetness": 15,
                "thickness": 90,
                "nutrition": 80,
                "calories": 100
            },
            "usage": { "min": 10, "max": 40 }
        },
        "dietary": { "animalBased": true }
    },
    "almond-milk": {
        "name": "Almond Milk",
        "type": "liquid",
        "description": "Light, dairy-free liquid base",
        "details": {
            "properties": {
                "sweetness": 10,
                "thickness": 5,
                "nutrition": 40,
                "calories": 15
            },
            "usage": { "min": 20, "max": 60 }
        },
        "dietary": { "animalBased": false }
    },
    "honey": {
        "name": "Honey",
        "type": "sweetener",
        "description": "Natural sweetener with antioxidants",
        "details": {
            "properties": {
                "sweetness": 100,
                "thickness": 60,
                "nutrition": 30,
                "calories": 60
            },
            "usage": { "min": 2, "max": 10 }
        },
        "dietary": { "animalBased": false }
    }
}
```

## Step 6: Update main.js

In `/js/main.js`, import your new domain:

```javascript
// Change this line:
import { DOMAIN_ID } from './domain/demo/register.js';

// To this:
import { DOMAIN_ID } from './domain/smoothie/register.js';
```

Also update the data loading to use your domain's data folder:

```javascript
const demoPath = './data/smoothie';  // Changed from './data/demo'
```

## Step 7: Test Your Domain

1. Start your local server
2. Open the application
3. You should see smoothie ingredients in the dropdown
4. Add ingredients and see properties calculate

### Testing Checklist

- [ ] Properties calculate correctly
- [ ] Validation catches empty recipes
- [ ] Validation catches >100% total
- [ ] Notes appear for edge cases
- [ ] Export produces valid output

## Domain Contract Reference

### Required

```javascript
{
    properties: {
        [key]: { min, max, name, description?, ideal? }
    },
    calculateProperties: (recipe, materialsDB) => properties
}
```

### Optional

```javascript
{
    validateRecipe: (recipe, materialsDB) => { valid, errors },
    generateNotes: (properties, recipe, materialsDB) => notes[],
    generateMarkdownSections: (recipeOutput) => string[],
    calculateContribution: (recipe, materialsDB, propKey) => contributions,
    optimizationConstraints: { minPercent, maxPercent, maxMaterials },
    materialPropertyPath: 'details.properties',
    units: { metric: {...}, imperial: {...} }
}
```

## Next Steps

- Add more ingredients to `materials.json`
- Create a glossary in `glossary.json`
- Add procedures in `procedures.json`
- Create domain-specific CSS styles

See the demo domain (`/js/domain/demo/`) for a complete example.
