# ADR-005: LocalStorage Persistence

## Status

Accepted

## Context

Users need their recipes saved between sessions. Options considered:

1. **No persistence** - Start fresh each time
2. **localStorage** - Browser-native key-value storage
3. **IndexedDB** - Browser database for larger data
4. **Server-side** - Database with user accounts
5. **File download/upload** - Export/import manually

Requirements:
- No server infrastructure
- Works offline
- Simple implementation
- Survives browser refresh
- Supports multiple domains

## Decision

We chose **localStorage** as the primary persistence mechanism, with JSON/Markdown export as secondary.

```javascript
// Save
localStorage.setItem('recipe_demo', JSON.stringify(state));

// Restore
const saved = JSON.parse(localStorage.getItem('recipe_demo'));
```

## Consequences

### Positive

1. **No Server Required**
   - Completely client-side
   - Works offline
   - No hosting costs
   - No user accounts needed

2. **Automatic Persistence**
   - Auto-save on state changes
   - No manual save button needed
   - Survives refresh/close

3. **Simple API**
   - `getItem` / `setItem`
   - Synchronous (no promises)
   - Built into all browsers

4. **Domain Namespacing**
   - Key per domain: `recipe_soapmaking`, `recipe_fragrance`
   - Different domains don't conflict
   - Easy to list/clear

5. **Transparent Data**
   - Stored as JSON text
   - Users can inspect in DevTools
   - Easy to debug

### Negative

1. **Size Limit**
   - ~5-10MB per origin
   - Not suitable for large datasets
   - Must keep state small

2. **No Encryption**
   - Data visible in DevTools
   - Don't store sensitive data
   - No security guarantee

3. **Browser-Specific**
   - Data doesn't sync across devices
   - Lost if browser data cleared
   - Private browsing may not persist

4. **Synchronous API**
   - Can block main thread
   - Not ideal for large writes
   - Must be careful with frequency

5. **No Conflict Resolution**
   - Multiple tabs could conflict
   - Last write wins
   - No merge strategy

## Data Format

### Versioned Schema
```javascript
{
    version: 1,
    saved: '2025-01-15T12:00:00Z',

    // Recipe state
    recipe: [
        { id: 'red', percentage: 50 },
        { id: 'blue', percentage: 50 }
    ],
    recipeLocks: [0],  // Indices of locked items
    _recipeLocks_isSet: true,  // Marker for Set deserialization

    // UI state
    currentUnit: 'metric',
    currentMode: 'manual',
    excludedMaterials: []
}
```

### Set Serialization
JavaScript Sets don't JSON serialize, so we use a marker pattern:

```javascript
// Serialize
function serializeState(state) {
    const result = {};
    for (const [key, value] of Object.entries(state)) {
        if (value instanceof Set) {
            result[key] = [...value];
            result[`_${key}_isSet`] = true;
        } else {
            result[key] = value;
        }
    }
    return result;
}

// Deserialize
function deserializeState(data) {
    const result = {};
    for (const [key, value] of Object.entries(data)) {
        if (key.startsWith('_') && key.endsWith('_isSet')) continue;
        if (data[`_${key}_isSet`]) {
            result[key] = new Set(value);
        } else {
            result[key] = value;
        }
    }
    return result;
}
```

### Excluded Fields
Large data fields are not persisted (they're reloaded from JSON files):
- `materialsDatabase`
- `glossaryData`
- `proceduresData`
- `sourcesData`

```javascript
function shouldPersist(key) {
    return !key.endsWith('Database') && !key.endsWith('Data');
}
```

## Auto-Save Implementation

```javascript
function enableAutoSave(state, domainId, debounceMs = 1000) {
    let timeout;

    const debouncedSave = () => {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
            saveState(domainId, state);
        }, debounceMs);
    };

    return state.subscribeAll(debouncedSave);
}
```

### Why Debounce?
- User might change multiple values quickly
- Each keystroke would trigger save
- Debouncing waits for pause before saving
- 1 second default is good balance

## Version Migration

The version field enables future migrations:

```javascript
function restoreState(domainId) {
    const data = JSON.parse(localStorage.getItem(`recipe_${domainId}`));
    if (!data) return null;

    // Version migrations
    if (data.version === 1) {
        // Current version, no migration needed
    }
    // Future: if (data.version === 1) { migrate to v2 }

    return deserializeState(data);
}
```

## Alternatives Considered

### IndexedDB
```javascript
const db = await openDB('recipes');
await db.put('recipes', recipe, 'current');
```
- Pro: Larger storage, structured data
- Con: Complex async API, overkill for our needs
- Rejected: localStorage is sufficient

### Server-Side Storage
- Pro: Sync across devices, larger storage
- Con: Requires server, user accounts, hosting
- Rejected: Complexity not justified

### File-Based Only
```javascript
downloadFile('recipe.json', JSON.stringify(state));
```
- Pro: User controls their data
- Con: Manual save/load, no auto-persistence
- Rejected: Too inconvenient (but we keep it as secondary option)

### Session Storage
- Pro: Same API as localStorage
- Con: Cleared when tab closes
- Rejected: Users expect persistence

## Export as Backup

For data portability, we also support JSON/Markdown export:

```javascript
// JSON export
function exportRecipeJSON(recipe, properties, materials) {
    return {
        version: 1,
        exported: new Date().toISOString(),
        recipe: recipe.map(item => ({
            id: item.id,
            name: materials[item.id]?.name,
            percentage: item.percentage
        })),
        properties
    };
}

// Download
const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
const url = URL.createObjectURL(blob);
a.href = url;
a.download = 'recipe.json';
a.click();
```

## References

- [MDN: localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
- [Storage for the Web](https://web.dev/storage-for-the-web/)
- [LocalStorage vs IndexedDB](https://softwareengineering.stackexchange.com/questions/219953/how-is-localstorage-different-from-indexeddb)
