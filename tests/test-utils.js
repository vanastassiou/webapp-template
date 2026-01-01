/**
 * Simple Browser-Based Test Framework
 * A lightweight testing utility for vanilla JavaScript projects
 *
 * Usage:
 *   describe('Module Name', () => {
 *     beforeEach(() => { /* setup */ });
 *     afterEach(() => { /* teardown */ });
 *
 *     it('should do something', () => {
 *       assert.equal(actual, expected);
 *     });
 *   });
 */

// ============================================
// Test Runner State
// ============================================

const testRunner = {
    suites: [],
    currentSuite: null,
    results: {
        passed: 0,
        failed: 0,
        errors: []
    }
};

// ============================================
// Assertion Library
// ============================================

export const assert = {
    /**
     * Assert two values are strictly equal (===)
     * @param {*} actual - The actual value
     * @param {*} expected - The expected value
     * @param {string} [message] - Optional error message
     */
    equal(actual, expected, message) {
        if (actual !== expected) {
            const msg = message || `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert two values are not strictly equal (!==)
     * @param {*} actual - The actual value
     * @param {*} unexpected - The value that should not match
     * @param {string} [message] - Optional error message
     */
    notEqual(actual, unexpected, message) {
        if (actual === unexpected) {
            const msg = message || `Expected value to not equal ${JSON.stringify(unexpected)}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert two objects/arrays are deeply equal
     * @param {*} actual - The actual value
     * @param {*} expected - The expected value
     * @param {string} [message] - Optional error message
     */
    deepEqual(actual, expected, message) {
        const actualStr = JSON.stringify(actual, sortReplacer);
        const expectedStr = JSON.stringify(expected, sortReplacer);
        if (actualStr !== expectedStr) {
            const msg = message || `Deep equality failed:\n  Expected: ${expectedStr}\n  Actual: ${actualStr}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert a value is truthy
     * @param {*} value - The value to check
     * @param {string} [message] - Optional error message
     */
    ok(value, message) {
        if (!value) {
            const msg = message || `Expected truthy value, got ${JSON.stringify(value)}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Alias for ok()
     */
    true(value, message) {
        this.ok(value, message);
    },

    /**
     * Assert a value is falsy
     * @param {*} value - The value to check
     * @param {string} [message] - Optional error message
     */
    false(value, message) {
        if (value) {
            const msg = message || `Expected falsy value, got ${JSON.stringify(value)}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert a value is null
     * @param {*} value - The value to check
     * @param {string} [message] - Optional error message
     */
    null(value, message) {
        if (value !== null) {
            const msg = message || `Expected null, got ${JSON.stringify(value)}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert a value is not null
     * @param {*} value - The value to check
     * @param {string} [message] - Optional error message
     */
    notNull(value, message) {
        if (value === null) {
            const msg = message || 'Expected non-null value';
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert a value is undefined
     * @param {*} value - The value to check
     * @param {string} [message] - Optional error message
     */
    undefined(value, message) {
        if (value !== undefined) {
            const msg = message || `Expected undefined, got ${JSON.stringify(value)}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert a value is defined (not undefined)
     * @param {*} value - The value to check
     * @param {string} [message] - Optional error message
     */
    defined(value, message) {
        if (value === undefined) {
            const msg = message || 'Expected defined value';
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert a function throws an error
     * @param {Function} fn - The function to call
     * @param {string|RegExp} [expected] - Expected error message or pattern
     * @param {string} [message] - Optional error message
     */
    throws(fn, expected, message) {
        let threw = false;
        let error = null;

        try {
            fn();
        } catch (e) {
            threw = true;
            error = e;
        }

        if (!threw) {
            const msg = message || 'Expected function to throw';
            throw new AssertionError(msg);
        }

        if (expected) {
            const errorMsg = error.message || String(error);
            if (typeof expected === 'string' && !errorMsg.includes(expected)) {
                throw new AssertionError(
                    message || `Expected error containing "${expected}", got "${errorMsg}"`
                );
            }
            if (expected instanceof RegExp && !expected.test(errorMsg)) {
                throw new AssertionError(
                    message || `Expected error matching ${expected}, got "${errorMsg}"`
                );
            }
        }
    },

    /**
     * Assert a function does not throw
     * @param {Function} fn - The function to call
     * @param {string} [message] - Optional error message
     */
    doesNotThrow(fn, message) {
        try {
            fn();
        } catch (e) {
            const msg = message || `Expected function not to throw, but it threw: ${e.message}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert a value is an instance of a constructor
     * @param {*} value - The value to check
     * @param {Function} constructor - The constructor function
     * @param {string} [message] - Optional error message
     */
    instanceOf(value, constructor, message) {
        if (!(value instanceof constructor)) {
            const msg = message || `Expected instance of ${constructor.name}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert a value is of a specific type
     * @param {*} value - The value to check
     * @param {string} type - Expected typeof result
     * @param {string} [message] - Optional error message
     */
    typeOf(value, type, message) {
        if (typeof value !== type) {
            const msg = message || `Expected type "${type}", got "${typeof value}"`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert an array contains a value
     * @param {Array} array - The array to search
     * @param {*} value - The value to find
     * @param {string} [message] - Optional error message
     */
    contains(array, value, message) {
        if (!Array.isArray(array) || !array.includes(value)) {
            const msg = message || `Expected array to contain ${JSON.stringify(value)}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert a number is within a range (inclusive)
     * @param {number} value - The value to check
     * @param {number} min - Minimum value
     * @param {number} max - Maximum value
     * @param {string} [message] - Optional error message
     */
    inRange(value, min, max, message) {
        if (value < min || value > max) {
            const msg = message || `Expected ${value} to be between ${min} and ${max}`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Assert two numbers are approximately equal
     * @param {number} actual - The actual value
     * @param {number} expected - The expected value
     * @param {number} [tolerance=0.001] - Acceptable difference
     * @param {string} [message] - Optional error message
     */
    approx(actual, expected, tolerance = 0.001, message) {
        if (Math.abs(actual - expected) > tolerance) {
            const msg = message || `Expected ${actual} to be approximately ${expected} (tolerance: ${tolerance})`;
            throw new AssertionError(msg);
        }
    },

    /**
     * Explicitly fail a test
     * @param {string} [message] - Error message
     */
    fail(message) {
        throw new AssertionError(message || 'Test failed');
    }
};

// ============================================
// Custom Error Class
// ============================================

class AssertionError extends Error {
    constructor(message) {
        super(message);
        this.name = 'AssertionError';
    }
}

// ============================================
// JSON Replacer for Consistent Ordering
// ============================================

function sortReplacer(key, value) {
    if (value instanceof Set) {
        return { _type: 'Set', values: [...value].sort() };
    }
    if (value instanceof Map) {
        return { _type: 'Map', entries: [...value.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]))) };
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
        return Object.keys(value).sort().reduce((sorted, k) => {
            sorted[k] = value[k];
            return sorted;
        }, {});
    }
    return value;
}

// ============================================
// Test Organization Functions
// ============================================

/**
 * Define a test suite
 * @param {string} name - Suite name
 * @param {Function} fn - Suite definition function
 */
export function describe(name, fn) {
    const suite = {
        name,
        tests: [],
        beforeEach: null,
        afterEach: null,
        beforeAll: null,
        afterAll: null
    };

    const previousSuite = testRunner.currentSuite;
    testRunner.currentSuite = suite;
    testRunner.suites.push(suite);

    try {
        fn();
    } finally {
        testRunner.currentSuite = previousSuite;
    }
}

/**
 * Define a test case
 * @param {string} name - Test name
 * @param {Function} fn - Test function
 */
export function it(name, fn) {
    if (!testRunner.currentSuite) {
        throw new Error('it() must be called inside describe()');
    }
    testRunner.currentSuite.tests.push({ name, fn });
}

/**
 * Alias for it()
 */
export const test = it;

/**
 * Setup function run before each test in the suite
 * @param {Function} fn - Setup function
 */
export function beforeEach(fn) {
    if (!testRunner.currentSuite) {
        throw new Error('beforeEach() must be called inside describe()');
    }
    testRunner.currentSuite.beforeEach = fn;
}

/**
 * Teardown function run after each test in the suite
 * @param {Function} fn - Teardown function
 */
export function afterEach(fn) {
    if (!testRunner.currentSuite) {
        throw new Error('afterEach() must be called inside describe()');
    }
    testRunner.currentSuite.afterEach = fn;
}

/**
 * Setup function run once before all tests in the suite
 * @param {Function} fn - Setup function
 */
export function beforeAll(fn) {
    if (!testRunner.currentSuite) {
        throw new Error('beforeAll() must be called inside describe()');
    }
    testRunner.currentSuite.beforeAll = fn;
}

/**
 * Setup function run once after all tests in the suite
 * @param {Function} fn - Teardown function
 */
export function afterAll(fn) {
    if (!testRunner.currentSuite) {
        throw new Error('afterAll() must be called inside describe()');
    }
    testRunner.currentSuite.afterAll = fn;
}

// ============================================
// Test Runner
// ============================================

/**
 * Run all registered test suites
 * @returns {Object} Test results
 */
export async function runTests() {
    testRunner.results = { passed: 0, failed: 0, errors: [] };
    const startTime = performance.now();

    for (const suite of testRunner.suites) {
        console.group(`Suite: ${suite.name}`);

        // Run beforeAll
        if (suite.beforeAll) {
            try {
                await suite.beforeAll();
            } catch (e) {
                console.error(`beforeAll failed: ${e.message}`);
                continue;
            }
        }

        for (const test of suite.tests) {
            // Run beforeEach
            if (suite.beforeEach) {
                try {
                    await suite.beforeEach();
                } catch (e) {
                    console.error(`beforeEach failed: ${e.message}`);
                    testRunner.results.failed++;
                    testRunner.results.errors.push({
                        suite: suite.name,
                        test: test.name,
                        error: `beforeEach: ${e.message}`
                    });
                    continue;
                }
            }

            // Run test
            try {
                await test.fn();
                testRunner.results.passed++;
                console.log(`  %c PASS %c ${test.name}`, 'background: #4caf50; color: white; padding: 2px 6px; border-radius: 3px;', '');
            } catch (e) {
                testRunner.results.failed++;
                testRunner.results.errors.push({
                    suite: suite.name,
                    test: test.name,
                    error: e.message,
                    stack: e.stack
                });
                console.log(`  %c FAIL %c ${test.name}`, 'background: #f44336; color: white; padding: 2px 6px; border-radius: 3px;', '');
                console.error(`    ${e.message}`);
            }

            // Run afterEach
            if (suite.afterEach) {
                try {
                    await suite.afterEach();
                } catch (e) {
                    console.error(`afterEach failed: ${e.message}`);
                }
            }
        }

        // Run afterAll
        if (suite.afterAll) {
            try {
                await suite.afterAll();
            } catch (e) {
                console.error(`afterAll failed: ${e.message}`);
            }
        }

        console.groupEnd();
    }

    const duration = performance.now() - startTime;
    testRunner.results.duration = duration;

    // Summary
    console.log('\n' + '='.repeat(50));
    const status = testRunner.results.failed === 0 ? 'PASSED' : 'FAILED';
    const color = testRunner.results.failed === 0 ? '#4caf50' : '#f44336';
    console.log(`%c ${status} %c ${testRunner.results.passed} passed, ${testRunner.results.failed} failed (${duration.toFixed(2)}ms)`,
        `background: ${color}; color: white; padding: 2px 8px; border-radius: 3px; font-weight: bold;`, '');

    return testRunner.results;
}

/**
 * Clear all registered suites (useful for re-running tests)
 */
export function clearTests() {
    testRunner.suites = [];
    testRunner.currentSuite = null;
    testRunner.results = { passed: 0, failed: 0, errors: [] };
}

/**
 * Get current test results
 * @returns {Object} Test results
 */
export function getResults() {
    return testRunner.results;
}

// ============================================
// DOM Rendering (for test-runner.html)
// ============================================

/**
 * Render test results to DOM
 * @param {HTMLElement} container - Container element
 * @param {Object} results - Test results from runTests()
 */
export function renderResults(container, results) {
    const { passed, failed, errors, duration } = results;
    const total = passed + failed;

    container.innerHTML = `
        <div class="test-summary ${failed === 0 ? 'success' : 'failure'}">
            <h2>${failed === 0 ? 'All Tests Passed' : 'Some Tests Failed'}</h2>
            <p class="stats">
                <span class="passed">${passed} passed</span>
                <span class="failed">${failed} failed</span>
                <span class="total">${total} total</span>
                <span class="duration">${duration.toFixed(2)}ms</span>
            </p>
        </div>

        ${errors.length > 0 ? `
            <div class="test-errors">
                <h3>Failed Tests</h3>
                ${errors.map(err => `
                    <div class="error-item">
                        <div class="error-location">${err.suite} > ${err.test}</div>
                        <div class="error-message">${escapeHtml(err.error)}</div>
                        ${err.stack ? `<pre class="error-stack">${escapeHtml(err.stack)}</pre>` : ''}
                    </div>
                `).join('')}
            </div>
        ` : ''}

        <div class="suite-list">
            <h3>Test Suites</h3>
            ${testRunner.suites.map(suite => {
                const suiteErrors = errors.filter(e => e.suite === suite.name);
                const suitePassed = suite.tests.length - suiteErrors.length;
                return `
                    <div class="suite-item ${suiteErrors.length > 0 ? 'has-failures' : ''}">
                        <div class="suite-header">
                            <span class="suite-name">${escapeHtml(suite.name)}</span>
                            <span class="suite-stats">${suitePassed}/${suite.tests.length}</span>
                        </div>
                        <ul class="test-list">
                            ${suite.tests.map(test => {
                                const testError = errors.find(e => e.suite === suite.name && e.test === test.name);
                                return `
                                    <li class="test-item ${testError ? 'failed' : 'passed'}">
                                        <span class="test-status">${testError ? '✗' : '✓'}</span>
                                        <span class="test-name">${escapeHtml(test.name)}</span>
                                    </li>
                                `;
                            }).join('')}
                        </ul>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Export runner for direct access if needed
export { testRunner };
