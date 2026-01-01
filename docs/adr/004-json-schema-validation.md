# ADR-004: JSON Schema Validation

## Status

Accepted

## Context

The application relies on JSON data files for:
- Materials (ingredients with properties)
- Glossary (term definitions)
- Procedures (step-by-step instructions)
- Sources (reference citations)

These files are hand-edited and could contain errors:
- Missing required fields
- Wrong data types
- Invalid ranges
- Typos in enum values

We needed validation to:
1. Catch errors early during development
2. Provide helpful error messages
3. Document the expected data structure
4. Enable IDE autocompletion (with schema associations)

## Decision

We chose **JSON Schema (draft-07)** with the **Ajv** validator library.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "name": { "type": "string" },
    "value": { "type": "number", "minimum": 0, "maximum": 100 }
  },
  "required": ["name"]
}
```

```javascript
import Ajv from 'ajv';
const ajv = new Ajv({ allErrors: true });
const validate = ajv.compile(schema);
const valid = validate(data);
```

## Consequences

### Positive

1. **Standard Format**
   - JSON Schema is widely adopted
   - IDE support for autocompletion
   - Can generate documentation from schemas
   - Reusable with other tools

2. **Detailed Error Messages**
   - Ajv provides path to error
   - Explains what's wrong
   - Shows expected vs actual

3. **Schema Reuse**
   - `$ref` allows sharing definitions
   - Common patterns defined once
   - Consistent validation across files

4. **Development-Only Performance**
   - Skip validation in production
   - No performance penalty for users
   - Full validation during development

5. **Documentation**
   - Schema IS the documentation
   - Always up-to-date
   - Single source of truth

### Negative

1. **External Dependency**
   - Ajv library required (8KB minified)
   - Must be loaded before validation
   - Version management

2. **Schema Maintenance**
   - Must update schema when data changes
   - Easy to forget
   - Schema drift possible

3. **Learning Curve**
   - JSON Schema syntax is verbose
   - `$ref` can be confusing
   - Draft versions differ

4. **Limited Runtime Use**
   - Validation skipped in production
   - Users could import invalid JSON
   - Only catches errors in development

## Schema Organization

### common-definitions.schema.json
Shared definitions used by all schemas:

```json
{
  "$id": "common-definitions.schema.json",
  "definitions": {
    "references": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "sourceId": { "type": "string" },
          "section": { "type": "string" }
        },
        "required": ["sourceId"]
      }
    },
    "ranges": {
      "type": "object",
      "properties": {
        "min": { "type": "number" },
        "max": { "type": "number" },
        "ideal": {
          "type": "object",
          "properties": {
            "min": { "type": "number" },
            "max": { "type": "number" }
          }
        }
      }
    }
  }
}
```

### Using References
```json
{
  "properties": {
    "references": {
      "$ref": "common-definitions.schema.json#/definitions/references"
    }
  }
}
```

## Validation Strategy

### Development Mode
```javascript
if (!shouldSkipValidation()) {
    initValidation(schemas);
    validateAllStrict({
        materials: data.materials,
        glossary: data.glossary,
        procedures: data.procedures
    });
}
```

### Production Mode
```javascript
function shouldSkipValidation() {
    // Skip on non-localhost (production)
    return window.location.hostname !== 'localhost' &&
           window.location.hostname !== '127.0.0.1';
}
```

### Error Handling
```javascript
function validateAllStrict(data) {
    for (const [name, dataset] of Object.entries(data)) {
        const result = validate(name, dataset);
        if (!result.valid) {
            throw new Error(`${name} validation failed:\n${formatErrors(result.errors)}`);
        }
    }
}
```

## Alternatives Considered

### TypeScript Interfaces
```typescript
interface Material {
    name: string;
    type: string;
    details?: MaterialDetails;
}
```
- Pro: Type safety, IDE support
- Con: Requires build step, doesn't validate JSON at runtime
- Rejected: We chose vanilla JS

### Manual Validation
```javascript
function validateMaterial(material) {
    if (!material.name) throw new Error('name required');
    if (typeof material.name !== 'string') throw new Error('name must be string');
}
```
- Pro: Simple, no dependencies
- Con: Tedious, easy to miss cases, hard to maintain
- Rejected: Too error-prone

### Joi/Yup
```javascript
const schema = Joi.object({
    name: Joi.string().required(),
    value: Joi.number().min(0).max(100)
});
```
- Pro: JavaScript-native API
- Con: Not a standard, no IDE integration
- Rejected: JSON Schema is more universal

### Zod
```javascript
const schema = z.object({
    name: z.string(),
    value: z.number().min(0).max(100)
});
```
- Pro: TypeScript-first, great DX
- Con: Requires TypeScript
- Rejected: We chose vanilla JS

## Implementation Notes

### Loading Ajv
```html
<!-- In index.html -->
<script src="js/vendor/ajv.min.js"></script>
```

### Initialization
```javascript
let ajv;
const validators = {};

function initValidation(schemas) {
    ajv = new Ajv({ allErrors: true, strict: false });

    // Register common definitions for $ref resolution
    ajv.addSchema(schemas.commonDefinitions);

    // Compile other schemas
    for (const [name, schema] of Object.entries(schemas)) {
        if (name !== 'commonDefinitions') {
            validators[name] = ajv.compile(schema);
        }
    }
}
```

### Error Formatting
```javascript
function formatErrors(errors) {
    return errors
        .map(e => `  ${e.instancePath}: ${e.message}`)
        .join('\n');
}

// Output:
//   /materials/red/details: must have required property 'properties'
//   /materials/blue/type: must be string
```

## References

- [JSON Schema Specification](https://json-schema.org/)
- [Ajv Documentation](https://ajv.js.org/)
- [Understanding JSON Schema](https://json-schema.org/understanding-json-schema/)
