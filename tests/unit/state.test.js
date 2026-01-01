/**
 * Unit Tests: state.js
 *
 * Tests for the Proxy-based reactive state management system.
 */

import { describe, it, beforeEach, assert } from '../test-utils.js';
import { createMockState, mockMaterials } from '../fixtures/test-data.js';
import {
    createReactiveState,
    state,
    addMaterialToRecipe,
    removeMaterialFromRecipe,
    updateMaterialPercentage,
    toggleRecipeLock,
    clearRecipe,
    getTotalPercentage,
    getLockedMaterials,
    createToggleLock,
    adjustIndicesAfterRemoval
} from '../../js/state/state.js';

describe('state.js', () => {

    // ============================================
    // createReactiveState()
    // ============================================

    describe('createReactiveState', () => {

        it('should create a reactive state object', () => {
            const initial = { count: 0, name: 'test' };
            const reactive = createReactiveState(initial);

            assert.equal(reactive.count, 0);
            assert.equal(reactive.name, 'test');
        });

        it('should allow reading properties', () => {
            const reactive = createReactiveState({ value: 42 });
            assert.equal(reactive.value, 42);
        });

        it('should allow setting properties', () => {
            const reactive = createReactiveState({ value: 0 });
            reactive.value = 100;
            assert.equal(reactive.value, 100);
        });

        it('should have subscribe method', () => {
            const reactive = createReactiveState({});
            assert.typeOf(reactive.subscribe, 'function');
        });

        it('should have subscribeAll method', () => {
            const reactive = createReactiveState({});
            assert.typeOf(reactive.subscribeAll, 'function');
        });
    });

    // ============================================
    // subscribe()
    // ============================================

    describe('subscribe', () => {

        it('should call subscriber when property changes', () => {
            const reactive = createReactiveState({ value: 0 });
            let called = false;
            let receivedNew, receivedOld;

            reactive.subscribe('value', (newVal, oldVal) => {
                called = true;
                receivedNew = newVal;
                receivedOld = oldVal;
            });

            reactive.value = 10;

            assert.true(called);
            assert.equal(receivedNew, 10);
            assert.equal(receivedOld, 0);
        });

        it('should not call subscriber when value unchanged', () => {
            const reactive = createReactiveState({ value: 5 });
            let callCount = 0;

            reactive.subscribe('value', () => {
                callCount++;
            });

            reactive.value = 5; // Same value

            assert.equal(callCount, 0);
        });

        it('should return unsubscribe function', () => {
            const reactive = createReactiveState({ value: 0 });
            let callCount = 0;

            const unsubscribe = reactive.subscribe('value', () => {
                callCount++;
            });

            reactive.value = 1;
            assert.equal(callCount, 1);

            unsubscribe();
            reactive.value = 2;
            assert.equal(callCount, 1); // Still 1, not called again
        });

        it('should support multiple subscribers for same key', () => {
            const reactive = createReactiveState({ value: 0 });
            let count1 = 0, count2 = 0;

            reactive.subscribe('value', () => count1++);
            reactive.subscribe('value', () => count2++);

            reactive.value = 1;

            assert.equal(count1, 1);
            assert.equal(count2, 1);
        });

        it('should only notify subscriber for matching key', () => {
            const reactive = createReactiveState({ a: 0, b: 0 });
            let aCalled = false, bCalled = false;

            reactive.subscribe('a', () => { aCalled = true; });
            reactive.subscribe('b', () => { bCalled = true; });

            reactive.a = 1;

            assert.true(aCalled);
            assert.false(bCalled);
        });
    });

    // ============================================
    // subscribeAll()
    // ============================================

    describe('subscribeAll', () => {

        it('should call subscriber on any property change', () => {
            const reactive = createReactiveState({ a: 0, b: 0 });
            let callCount = 0;
            let lastKey;

            reactive.subscribeAll((newVal, oldVal, key) => {
                callCount++;
                lastKey = key;
            });

            reactive.a = 1;
            assert.equal(callCount, 1);
            assert.equal(lastKey, 'a');

            reactive.b = 2;
            assert.equal(callCount, 2);
            assert.equal(lastKey, 'b');
        });
    });

    // ============================================
    // Change detection for complex types
    // ============================================

    describe('Change detection', () => {

        it('should detect array changes', () => {
            const reactive = createReactiveState({ items: [] });
            let called = false;

            reactive.subscribe('items', () => { called = true; });

            reactive.items = [1, 2, 3];

            assert.true(called);
        });

        it('should not fire when array content is same', () => {
            const reactive = createReactiveState({ items: [1, 2, 3] });
            let called = false;

            reactive.subscribe('items', () => { called = true; });

            reactive.items = [1, 2, 3]; // Same content

            assert.false(called);
        });

        it('should detect object changes', () => {
            const reactive = createReactiveState({ data: { a: 1 } });
            let called = false;

            reactive.subscribe('data', () => { called = true; });

            reactive.data = { a: 2 };

            assert.true(called);
        });

        it('should detect Set changes', () => {
            const reactive = createReactiveState({ locks: new Set() });
            let called = false;

            reactive.subscribe('locks', () => { called = true; });

            reactive.locks = new Set([1, 2]);

            assert.true(called);
        });

        it('should not fire when Set content is same', () => {
            const reactive = createReactiveState({ locks: new Set([1, 2]) });
            let called = false;

            reactive.subscribe('locks', () => { called = true; });

            reactive.locks = new Set([1, 2]); // Same content

            assert.false(called);
        });
    });

    // ============================================
    // addMaterialToRecipe()
    // ============================================

    describe('addMaterialToRecipe', () => {

        beforeEach(() => {
            state.recipe = [];
            state.recipeLocks = new Set();
        });

        it('should add material to empty recipe', () => {
            const result = addMaterialToRecipe('red', 50);

            assert.true(result);
            assert.equal(state.recipe.length, 1);
            assert.equal(state.recipe[0].id, 'red');
            assert.equal(state.recipe[0].percentage, 50);
        });

        it('should use default percentage if not specified', () => {
            addMaterialToRecipe('blue');

            assert.equal(state.recipe[0].percentage, 10); // Default from DEFAULTS
        });

        it('should return false if material already in recipe', () => {
            addMaterialToRecipe('red', 50);
            const result = addMaterialToRecipe('red', 30);

            assert.false(result);
            assert.equal(state.recipe.length, 1);
        });

        it('should allow adding different materials', () => {
            addMaterialToRecipe('red', 50);
            addMaterialToRecipe('blue', 30);

            assert.equal(state.recipe.length, 2);
        });
    });

    // ============================================
    // removeMaterialFromRecipe()
    // ============================================

    describe('removeMaterialFromRecipe', () => {

        beforeEach(() => {
            state.recipe = [
                { id: 'red', percentage: 30 },
                { id: 'blue', percentage: 40 },
                { id: 'yellow', percentage: 30 }
            ];
            state.recipeLocks = new Set([0, 2]); // Lock first and last
        });

        it('should remove material at index', () => {
            removeMaterialFromRecipe(1);

            assert.equal(state.recipe.length, 2);
            assert.equal(state.recipe[0].id, 'red');
            assert.equal(state.recipe[1].id, 'yellow');
        });

        it('should adjust lock indices after removal', () => {
            // Remove index 1 (blue)
            // Lock at 0 stays at 0
            // Lock at 2 becomes 1
            removeMaterialFromRecipe(1);

            assert.true(state.recipeLocks.has(0));
            assert.true(state.recipeLocks.has(1)); // Was 2
            assert.false(state.recipeLocks.has(2));
        });

        it('should remove lock if locked item is removed', () => {
            removeMaterialFromRecipe(0); // Remove locked item

            assert.false(state.recipeLocks.has(0));
            assert.equal(state.recipeLocks.size, 1);
        });

        it('should handle removing last item', () => {
            state.recipe = [{ id: 'red', percentage: 100 }];
            state.recipeLocks = new Set();

            removeMaterialFromRecipe(0);

            assert.equal(state.recipe.length, 0);
        });
    });

    // ============================================
    // updateMaterialPercentage()
    // ============================================

    describe('updateMaterialPercentage', () => {

        beforeEach(() => {
            state.recipe = [{ id: 'red', percentage: 50 }];
        });

        it('should update percentage at index', () => {
            updateMaterialPercentage(0, 75);

            assert.equal(state.recipe[0].percentage, 75);
        });

        it('should handle string input', () => {
            updateMaterialPercentage(0, '80');

            assert.equal(state.recipe[0].percentage, 80);
        });

        it('should handle decimal values', () => {
            updateMaterialPercentage(0, 33.3);

            assert.equal(state.recipe[0].percentage, 33.3);
        });
    });

    // ============================================
    // toggleRecipeLock()
    // ============================================

    describe('toggleRecipeLock', () => {

        beforeEach(() => {
            state.recipe = [
                { id: 'red', percentage: 50 },
                { id: 'blue', percentage: 50 }
            ];
            state.recipeLocks = new Set();
        });

        it('should add lock when unlocked', () => {
            toggleRecipeLock(0);

            assert.true(state.recipeLocks.has(0));
        });

        it('should remove lock when locked', () => {
            state.recipeLocks = new Set([0]);

            toggleRecipeLock(0);

            assert.false(state.recipeLocks.has(0));
        });

        it('should toggle between states', () => {
            toggleRecipeLock(1);
            assert.true(state.recipeLocks.has(1));

            toggleRecipeLock(1);
            assert.false(state.recipeLocks.has(1));

            toggleRecipeLock(1);
            assert.true(state.recipeLocks.has(1));
        });
    });

    // ============================================
    // clearRecipe()
    // ============================================

    describe('clearRecipe', () => {

        it('should clear recipe array', () => {
            state.recipe = [{ id: 'red', percentage: 100 }];

            clearRecipe();

            assert.deepEqual(state.recipe, []);
        });

        it('should clear recipe locks', () => {
            state.recipeLocks = new Set([0, 1, 2]);

            clearRecipe();

            assert.equal(state.recipeLocks.size, 0);
        });
    });

    // ============================================
    // getTotalPercentage()
    // ============================================

    describe('getTotalPercentage', () => {

        it('should return 0 for empty recipe', () => {
            state.recipe = [];

            assert.equal(getTotalPercentage(), 0);
        });

        it('should sum all percentages', () => {
            state.recipe = [
                { id: 'red', percentage: 30 },
                { id: 'blue', percentage: 40 },
                { id: 'yellow', percentage: 30 }
            ];

            assert.equal(getTotalPercentage(), 100);
        });

        it('should handle decimal percentages', () => {
            state.recipe = [
                { id: 'red', percentage: 33.3 },
                { id: 'blue', percentage: 33.3 },
                { id: 'yellow', percentage: 33.4 }
            ];

            assert.equal(getTotalPercentage(), 100);
        });
    });

    // ============================================
    // getLockedMaterials()
    // ============================================

    describe('getLockedMaterials', () => {

        it('should return empty array when no locks', () => {
            state.recipe = [{ id: 'red', percentage: 100 }];
            state.recipeLocks = new Set();

            const locked = getLockedMaterials();

            assert.deepEqual(locked, []);
        });

        it('should return locked recipe items', () => {
            state.recipe = [
                { id: 'red', percentage: 50 },
                { id: 'blue', percentage: 50 }
            ];
            state.recipeLocks = new Set([0]);

            const locked = getLockedMaterials();

            assert.equal(locked.length, 1);
            assert.equal(locked[0].id, 'red');
        });

        it('should filter out invalid indices', () => {
            state.recipe = [{ id: 'red', percentage: 100 }];
            state.recipeLocks = new Set([0, 5, 10]); // 5 and 10 are invalid

            const locked = getLockedMaterials();

            assert.equal(locked.length, 1);
        });
    });

    // ============================================
    // createToggleLock()
    // ============================================

    describe('createToggleLock', () => {

        it('should create a toggle function for any set', () => {
            const obj = { mySet: new Set() };
            const toggle = createToggleLock(obj, 'mySet');

            toggle(5);
            assert.true(obj.mySet.has(5));

            toggle(5);
            assert.false(obj.mySet.has(5));
        });
    });

    // ============================================
    // adjustIndicesAfterRemoval()
    // ============================================

    describe('adjustIndicesAfterRemoval', () => {

        it('should adjust indices greater than removed', () => {
            const locks = new Set([0, 2, 4]);

            const adjusted = adjustIndicesAfterRemoval(locks, 1);

            assert.true(adjusted.has(0));
            assert.true(adjusted.has(1)); // Was 2
            assert.true(adjusted.has(3)); // Was 4
            assert.false(adjusted.has(2));
            assert.false(adjusted.has(4));
        });

        it('should remove the removed index', () => {
            const locks = new Set([1, 2, 3]);

            const adjusted = adjustIndicesAfterRemoval(locks, 2);

            assert.false(adjusted.has(2));
            assert.equal(adjusted.size, 2);
        });

        it('should handle empty set', () => {
            const locks = new Set();

            const adjusted = adjustIndicesAfterRemoval(locks, 0);

            assert.equal(adjusted.size, 0);
        });
    });
});
