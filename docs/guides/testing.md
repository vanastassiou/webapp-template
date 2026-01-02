# Testing guide

This guide explains how to run and write tests for Recipe Template.

## Running tests

### In the browser

1. Start a local server:

   ```sh
   python -m http.server 8080
   ```

2. Open `http://localhost:8080/tests/test-runner.html`

3. Click "Run All Tests"

### Auto-run on load

Add `?autorun` to the URL to run tests automatically:

```
http://localhost:8080/tests/test-runner.html?autorun
```

### Viewing detailed output

Open the browser's Developer Console (`F12`) to see detailed test output with colors and stack traces.

## Test structure

Tests live in `tests/unit/`. Each test file corresponds to a source file:

```
js/state/state.js           →  tests/unit/state.test.js
js/core/calculator.js       →  tests/unit/calculator.test.js
js/core/domainRegistry.js   →  tests/unit/domainRegistry.test.js
js/lib/validation.js        →  tests/unit/validation.test.js
js/lib/persistence.js       →  tests/unit/persistence.test.js
js/lib/references.js        →  tests/unit/references.test.js
```

## Writing a test

### Basic test structure

```javascript
import { describe, it, assert } from '../test-utils.js';
import { myFunction } from '../../js/myModule.js';

describe('myModule.js', () => {
  describe('myFunction', () => {
    it('should do something specific', () => {
      const result = myFunction('input');
      assert.equal(result, 'expected output');
    });
  });
});
```

### Anatomy of a test

```javascript
it('should calculate total with tax', () => {
  // 1. ARRANGE - set up test data
  const price = 100;
  const taxRate = 0.1;

  // 2. ACT - call the function being tested
  const result = calculateTotal(price, taxRate);

  // 3. ASSERT - verify the result
  assert.equal(result, 110);
});
```

### Assertions

The test framework provides these assertions:

```javascript
// Equality
assert.equal(actual, expected);        // Strict equality (===)
assert.notEqual(actual, unexpected);   // Strict inequality (!==)
assert.deepEqual(obj1, obj2);          // Deep equality for objects/arrays

// Truthiness
assert.ok(value);                      // Value is truthy
assert.true(value);                    // Alias for ok()
assert.false(value);                   // Value is falsy

// Null/undefined
assert.null(value);                    // Value is null
assert.notNull(value);                 // Value is not null
assert.undefined(value);               // Value is undefined
assert.defined(value);                 // Value is not undefined

// Types
assert.typeOf(value, 'string');        // typeof check
assert.instanceOf(obj, ClassName);     // instanceof check
assert.isArray(value);                 // Array.isArray check

// Numbers
assert.greaterThan(a, b);              // a > b
assert.lessThan(a, b);                 // a < b
assert.closeTo(actual, expected, delta); // For floating point

// Strings/Arrays
assert.contains(haystack, needle);     // Includes check
assert.lengthOf(arr, 3);               // Length check

// Errors
assert.throws(() => badFunction());    // Function throws
assert.throws(() => fn(), /pattern/);  // Throws with message matching pattern
assert.doesNotThrow(() => goodFn());   // Function does not throw
```

### Custom error messages

Add a message as the last argument:

```javascript
assert.equal(result, 42, 'Calculator should return 42 for this input');
```

## Setup and teardown

### Run code before each test

```javascript
describe('calculator', () => {
  let calculator;

  beforeEach(() => {
    // Runs before each test in this describe block
    calculator = new Calculator();
  });

  it('should add numbers', () => {
    assert.equal(calculator.add(2, 3), 5);
  });

  it('should subtract numbers', () => {
    assert.equal(calculator.subtract(5, 3), 2);
  });
});
```

### Run code after each test

```javascript
describe('state management', () => {
  afterEach(() => {
    // Clean up after each test
    localStorage.clear();
  });

  it('should persist data', () => {
    saveToStorage('key', 'value');
    assert.equal(localStorage.getItem('key'), 'value');
  });
});
```

## Test fixtures

Shared test data lives in `tests/fixtures/test-data.js`:

```javascript
import { createMockState, mockMaterials } from '../fixtures/test-data.js';

describe('recipe operations', () => {
  it('should use mock data', () => {
    const state = createMockState();
    assert.equal(state.recipe.length, 0);
  });
});
```

## Example: Adding a new test

Suppose you add a new function `calculateRatio` in `js/core/calculator.js`:

```javascript
// js/core/calculator.js
export function calculateRatio(a, b) {
  if (b === 0) throw new Error('Cannot divide by zero');
  return a / b;
}
```

Add tests in `tests/unit/calculator.test.js`:

```javascript
import { describe, it, assert } from '../test-utils.js';
import { calculateRatio } from '../../js/core/calculator.js';

describe('calculator.js', () => {
  describe('calculateRatio', () => {
    it('should calculate ratio of two numbers', () => {
      const result = calculateRatio(10, 2);
      assert.equal(result, 5);
    });

    it('should handle decimal results', () => {
      const result = calculateRatio(1, 3);
      assert.closeTo(result, 0.333, 0.001);
    });

    it('should throw when dividing by zero', () => {
      assert.throws(
        () => calculateRatio(10, 0),
        /Cannot divide by zero/
      );
    });

    it('should handle negative numbers', () => {
      assert.equal(calculateRatio(-10, 2), -5);
      assert.equal(calculateRatio(10, -2), -5);
    });
  });
});
```

## Registering a new test file

After creating a test file, add it to the test runner:

1. Open `tests/test-runner.html`

2. Find the `testModules` array:

   ```javascript
   const testModules = [
       './unit/references.test.js',
       './unit/domainRegistry.test.js',
       // ... other test files
   ];
   ```

3. Add your new test file:

   ```javascript
   const testModules = [
       './unit/references.test.js',
       './unit/domainRegistry.test.js',
       './unit/calculator.test.js',  // Add this line
       // ... other test files
   ];
   ```

## Test file template

Use this template when creating a new test file:

```javascript
/**
 * Unit Tests: [module name]
 *
 * Brief description of what this module does.
 */

import { describe, it, beforeEach, afterEach, assert } from '../test-utils.js';
import { functionToTest } from '../../js/path/to/module.js';

describe('moduleName.js', () => {

  describe('functionToTest', () => {

    it('should handle normal input', () => {
      const result = functionToTest('input');
      assert.equal(result, 'expected');
    });

    it('should handle edge case', () => {
      const result = functionToTest('');
      assert.equal(result, 'default');
    });

    it('should throw on invalid input', () => {
      assert.throws(
        () => functionToTest(null),
        /Invalid input/
      );
    });
  });
});
```

## Debugging tests

### Inspect values during tests

```javascript
it('should calculate correctly', () => {
  const result = complexCalculation();
  console.log('Result:', result);  // Visible in browser console
  assert.equal(result.total, 100);
});
```

### Run a subset of tests

Temporarily rename other describe blocks to skip them:

```javascript
describe('this runs', () => { /* ... */ });

// Rename to skip:
xdescribe('this is skipped', () => { /* ... */ });
```

Or prefix test names to filter visually in the output.

### Check the console

Open Developer Tools (`F12`) and check the Console tab for:
- Detailed error messages
- Stack traces for failures
- Any `console.log` output from tests

## Common patterns

### Testing state changes

```javascript
it('should update state when adding material', () => {
  const initialLength = state.recipe.length;

  addMaterialToRecipe('water', 50);

  assert.equal(state.recipe.length, initialLength + 1);
  assert.equal(state.recipe[0].id, 'water');
  assert.equal(state.recipe[0].percentage, 50);
});
```

### Testing with localStorage

```javascript
beforeEach(() => {
  localStorage.clear();
});

it('should persist and restore data', () => {
  saveState({ value: 42 });
  const restored = loadState();
  assert.deepEqual(restored, { value: 42 });
});
```

### Testing validation

```javascript
it('should reject invalid data', () => {
  const result = validate({ name: '' });

  assert.false(result.valid);
  assert.contains(result.errors, 'Name is required');
});
```

## Troubleshooting

### "Failed to load module" error

Check the import path. Paths are relative to the test file:

```javascript
// From tests/unit/state.test.js
import { state } from '../../js/state/state.js';  // Correct
import { state } from '../js/state/state.js';     // Wrong
```

### Tests pass individually but fail together

Tests may be sharing state. Add cleanup in `beforeEach` or `afterEach`:

```javascript
beforeEach(() => {
  clearRecipe();
  localStorage.clear();
});
```

### Assertion error is unclear

Add a custom message:

```javascript
assert.equal(
  result.length,
  3,
  `Expected 3 items in result, got ${result.length}: ${JSON.stringify(result)}`
);
```

### Test times out or hangs

Check for:
- Infinite loops in the code being tested
- Unresolved promises (the framework doesn't handle async yet)
- Missing function exports

## Test organization tips

1. Group related tests with nested `describe` blocks
2. Use descriptive test names that explain the expected behavior
3. Test one thing per `it` block
4. Put setup in `beforeEach`, not in individual tests
5. Keep tests independent - no test should depend on another
