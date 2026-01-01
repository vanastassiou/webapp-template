# Adding Materials

This guide explains how to add new materials (ingredients) to your domain.

## Materials File Structure

Materials are stored in a JSON file at `/data/[domain]/materials.json`:

```json
{
    "material-id": {
        "name": "Display Name",
        "type": "category",
        "description": "Brief description",
        "details": {
            "properties": { ... },
            "usage": { ... }
        },
        "dietary": { ... },
        "references": [ ... ]
    }
}
```

## Required Fields

Every material must have these fields:

### `name` (string)
The display name shown in the UI.

```json
"name": "Coconut Oil"
```

### `type` (string)
Category for grouping. Used for filtering and display.

```json
"type": "oil"
```

Common types by domain:
- **Colors**: `"primary"`, `"secondary"`, `"neutral"`
- **Soap**: `"oil"`, `"butter"`, `"additive"`
- **Fragrance**: `"top-note"`, `"middle-note"`, `"base-note"`

### `description` (string)
Brief explanation shown in tooltips and info panels.

```json
"description": "A saturated fat from coconut meat, creates hard bubbly soap"
```

## Domain-Specific Properties

The `details.properties` object contains domain-specific values:

### Example: Color Mixing
```json
"details": {
    "properties": {
        "hue": 0,
        "saturation": 100,
        "brightness": 50,
        "opacity": 100
    }
}
```

### Example: Soapmaking
```json
"details": {
    "properties": {
        "hardness": 79,
        "cleansing": 67,
        "bubbly": 67,
        "creamy": 12,
        "conditioning": 10
    }
}
```

### Example: Fragrance
```json
"details": {
    "properties": {
        "volatility": 80,
        "longevity": 2,
        "intensity": 70,
        "sweetness": 30
    }
}
```

## Usage Recommendations

The `details.usage` object defines recommended percentages:

```json
"details": {
    "usage": {
        "min": 5,
        "max": 30,
        "basis": "total-weight"
    }
}
```

- **min**: Minimum recommended percentage
- **max**: Maximum recommended percentage
- **basis**: What the percentage is relative to (usually `"total-weight"`)

The UI uses these to show warnings if a material is over/under-used.

## Optional Fields

### dietary

Dietary and allergen information:

```json
"dietary": {
    "animalBased": false,
    "commonAllergen": false
}
```

Used by the optimizer to filter materials based on user preferences.

### ethicalConcerns

Environmental and ethical information:

```json
"ethicalConcerns": {
    "environmental": ["Palm oil deforestation"],
    "social": [],
    "political": [],
    "certifications": ["RSPO"],
    "notes": "Choose certified sustainable sources"
}
```

### safety

Safety and regulatory information:

```json
"safety": {
    "casNumber": "8001-31-8",
    "maxConcentration": 100
}
```

### references

Academic or authoritative references:

```json
"references": [
    {
        "sourceId": "soap-calculator",
        "section": "Coconut Oil",
        "url": "https://example.com/coconut"
    }
]
```

The `sourceId` links to `/data/sources.json`.

### substitutes and complementary

Related materials:

```json
"substitutes": ["palm-kernel-oil", "babassu-oil"],
"complementary": ["olive-oil", "shea-butter"]
```

## Complete Example

Here's a full material entry:

```json
{
    "coconut-oil": {
        "name": "Coconut Oil",
        "type": "oil",
        "description": "A saturated fat from coconut meat. Creates hard, cleansing, bubbly soap.",
        "details": {
            "properties": {
                "hardness": 79,
                "cleansing": 67,
                "bubbly": 67,
                "creamy": 12,
                "conditioning": 10,
                "iodine": 10,
                "ins": 258
            },
            "usage": {
                "min": 10,
                "max": 30,
                "basis": "total-weight"
            },
            "sourcing": {
                "primaryRegions": ["Philippines", "Indonesia", "India"],
                "productionMethod": "Cold-pressed or refined"
            }
        },
        "dietary": {
            "animalBased": false,
            "commonAllergen": false
        },
        "ethicalConcerns": {
            "environmental": [],
            "certifications": ["Organic", "Fair Trade"]
        },
        "safety": {
            "casNumber": "8001-31-8",
            "maxConcentration": 100
        },
        "references": [
            {
                "sourceId": "soap-calc",
                "section": "Coconut Oil Properties"
            }
        ],
        "substitutes": ["palm-kernel-oil", "babassu-oil"],
        "complementary": ["olive-oil", "shea-butter", "castor-oil"]
    }
}
```

## Adding a Material: Step by Step

### 1. Choose an ID

The ID is the JSON key. Use lowercase with hyphens:

```json
{
    "my-new-material": { ... }
}
```

**Good IDs:**
- `olive-oil`
- `red-oxide`
- `vanilla-bean`

**Bad IDs:**
- `Olive Oil` (spaces, capitals)
- `olive_oil` (underscores)
- `1-olive` (starting with number)

### 2. Add Required Fields

```json
"lavender-essential-oil": {
    "name": "Lavender Essential Oil",
    "type": "essential-oil",
    "description": "Calming floral scent from lavender flowers"
}
```

### 3. Add Domain Properties

Look at existing materials to see what properties are needed:

```json
"details": {
    "properties": {
        "volatility": 75,
        "longevity": 4,
        "intensity": 60
    }
}
```

### 4. Add Usage Limits

```json
"details": {
    "properties": { ... },
    "usage": {
        "min": 1,
        "max": 5
    }
}
```

### 5. Add Optional Fields as Needed

```json
"dietary": {
    "animalBased": false
},
"references": [
    { "sourceId": "tisserand", "section": "Lavender" }
]
```

### 6. Validate

Save the file and refresh the browser. Check the console for validation errors:

```
materials validation failed:
  /lavender-essential-oil/details: must have required property 'properties'
```

## Common Validation Errors

### "must have required property"

You're missing a required field. Check:
- `name`
- `type`
- `description`

### "must be string"

You have a number or other type where a string is expected:

```json
// Wrong
"name": 123

// Right
"name": "One Two Three"
```

### "must be number"

Property values should be numbers:

```json
// Wrong
"hue": "180"

// Right
"hue": 180
```

### "must be >= X"

Value is below the allowed minimum:

```json
// If min is 0
"saturation": -10  // Error

// Fix
"saturation": 0
```

## Testing Your Material

After adding, verify:

1. **Appears in dropdown** - Select it from the material list
2. **Shows correct name** - Check display in recipe
3. **Properties calculate** - Add to recipe, see properties update
4. **Info displays** - Click to see material details

## Tips

### Consistent Property Scales

Keep property scales consistent within your domain:
- 0-100 for percentages
- 0-360 for angles (like hue)
- Absolute values for things like calories

### Descriptive Names

Use full, descriptive names:
- "Virgin Coconut Oil" not "VCO"
- "Lavender Essential Oil" not "Lavender EO"

### Helpful Descriptions

Write descriptions for users who don't know the material:
- What is it?
- Where does it come from?
- What does it contribute?

### Link References

When you have sources, reference them:

```json
"references": [
    {
        "sourceId": "wikipedia",
        "section": "Coconut oil",
        "url": "https://en.wikipedia.org/wiki/Coconut_oil"
    }
]
```

First add the source to `/data/sources.json`:

```json
"wikipedia": {
    "name": "Wikipedia",
    "description": "Free online encyclopedia",
    "baseUrl": "https://en.wikipedia.org/wiki"
}
```
