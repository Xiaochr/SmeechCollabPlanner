"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const data = require("../data/set19.json");
const planner = require("../src/planner.js");
const route = require("../src/route.js");

const champions = new Map(data.champions.map(unit => [unit.id, unit]));
const options = { mode: "fast", includeLocked: true, fastTransition: true };

test("optional fast route uses a compatible low-cost holder before switching to the assigned carry at level eight", () => {
    const collab = data.collabGroups[7];
    const [lineup] = planner.plan(data, collab, options).lineups;
    const result = route.build(data, lineup, collab, options);
    const [four, six, eight, nine] = result.milestones;

    assert.equal(lineup.carry, "DA_Jhin19");
    assert.deepEqual(result.transition, {
        level: 8, fromCarry: six.carry, toCarry: lineup.carry, tank: eight.tank, collab: true,
    });
    for (const opening of [four, six]) {
        assert.ok(champions.get(opening.carry).cost <= (opening.level === 4 ? 2 : 3));
        assert.equal(champions.get(opening.carry).damageType, champions.get(lineup.carry).damageType);
    }
    assert.equal(eight.carry, lineup.carry);
    assert.equal(champions.get(eight.tank).cost, 4);
    assert.deepEqual(nine.units, lineup.units);
    assert.equal(result.collabDeadlineMet, true);
    assert.ok(result.milestones.every(step => step.collabCount >= 3 && step.slots === step.populationLimit));
    assert.ok(eight.units.filter(id => nine.units.includes(id)).length >= 7);
    assert.equal(route.build(data, lineup, collab, { ...options, fastTransition: false }).transition, null);
});

test("a locked four-cost transition records its unlock at level eight even when Collab is optional", () => {
    const collab = data.collabGroups[30];
    const carry = "DA_Vayne19";
    const settings = { ...options, requireCollab: false, requiredIds: [carry], requiredCarry: carry };
    const [lineup] = planner.plan(data, collab, settings).lineups;
    const result = route.build(data, lineup, collab, settings);
    const [four, six, eight, nine] = result.milestones;

    assert.ok([four, six].every(step => !step.units.includes(carry)));
    assert.equal(result.transition.toCarry, carry);
    assert.equal(eight.carry, carry);
    assert.ok(eight.requiredUnlocks.includes(carry));
    assert.ok(nine.requiredUnlocks.includes(carry));
    assert.equal(result.purchases.find(purchase => purchase.id === carry).level, 8);
});

test("a shop-eligible pinned carry leads the optional fast route from the opening", () => {
    const collab = data.collabGroups[7];
    const carry = "DA_Kayn19";
    const settings = { ...options, requiredIds: [carry], requiredCarry: carry };
    const [lineup] = planner.plan(data, collab, settings).lineups;
    const result = route.build(data, lineup, collab, settings);

    assert.equal(result.collabDeadlineMet, true);
    assert.ok(result.milestones.every(step => step.carry === carry));
    assert.equal(result.transition, null);
});
