"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const data = require("../data/set19.json");
const portraits = require("../data/portraits.json");
const { evaluate, plan } = require("../src/planner.js");
const route = require("../src/route.js");

const champion = name => "DA_" + name + "19";
const byId = new Map(data.champions.map(unit => [unit.id, unit]));
const fixture = data.collabGroups[38];
const kdaBoard = ["Gnar", "Kayn", "Neeko", "Gragas", "RenataGlasc", "Syndra", "Viego", "Jhin", "Yorick"].map(champion);
const kdaGroup = data.collabGroups[11];
const unlocks = ids => ids.filter(id => byId.get(id).unlock);

test("offline portraits cover every champion, including the distinct Akali variants", () => {
    assert.equal(Object.keys(portraits).length, data.champions.length);
    for (const id of byId.keys()) {
        assert.match(portraits[id], /^data:image\/webp;base64,UklGR/);
    }
    assert.notEqual(portraits.DA_AkaliKDA19, portraits.DA_Akali_TrueDamage19);
});

test("K/DA keeps the two extra copies separate from the current trait count", () => {
    const neeko = champion("Neeko");
    const opts = { mode: "fast", unlockedIds: unlocks(kdaBoard) };
    const pending = evaluate(data, kdaBoard, kdaGroup, opts);
    assert.equal(pending.actualTraitCount, 8);
    assert.equal(pending.traitCount, 9);
    assert.equal(pending.stars[neeko], 2);
    const upgraded = evaluate(data, kdaBoard, kdaGroup, { ...opts, ownedIds: [neeko], stars: { [neeko]: 2 } });
    assert.equal(upgraded.actualTraitCount, 9);
    assert.equal(upgraded.acquisitionGold, pending.acquisitionGold - 3 * byId.get(neeko).cost);
    const pendingRoute = route.build(data, pending, kdaGroup, opts);
    const purchase = pendingRoute.purchases.find(item => item.id === neeko);
    assert.equal(purchase.copies, 3);
    assert.equal(pendingRoute.milestones.at(-1).actualTraitCount, 8);
    assert.equal(pendingRoute.milestones.at(-1).traitCount, 9);
});

test("repeated emblems need distinct non-native holders and a free item slot", () => {
    const units = ["Lillia", "Neeko", "Lucian"].map(champion);
    const jazz = "DA_Jazz19";
    const board = evaluate(data, units, [], { emblems: [jazz, jazz, jazz] });
    const placements = board.emblemAssignments.filter(item => item.id === jazz);
    assert.equal(placements.length, 2);
    assert.equal(new Set(placements.map(item => item.unitId)).size, 2);
    assert.ok(placements.every(item => item.unitId !== champion("Lucian")));
    const oneFree = evaluate(data, units, [], { emblems: [jazz, jazz], itemSlots: { [champion("Lillia")]: 0 } });
    assert.equal(oneFree.emblemAssignments.filter(item => item.id === jazz).length, 1);
});

test("the last item slot goes to an emblem that unlocks a new trait", () => {
    const units = ["Kayn", "Varus", "Camille", "Illaoi", "Lucian", "Bard", "Swain", "Xayah"].map(champion);
    const camille = champion("Camille");
    const itemSlots = Object.fromEntries(units.map(id => [id, Number(id === camille)]));
    const arcanist = "DA_Arcanist19";
    const heartsteel = "DA_Heartsteel19";
    for (const emblems of [[heartsteel, arcanist], [arcanist, heartsteel]]) {
        const lineup = evaluate(data, units, fixture, { emblems, itemSlots });
        assert.equal(lineup.actualTraitCount, 9);
        assert.deepEqual(lineup.emblemAssignments, [{ id: arcanist, unitId: camille }]);
    }
});

test("a Tactician's Crown lets ten units fit at level 9 and Baron still takes two slots", () => {
    const units = ["Elise", "Lillia", "Neeko", "Kayn", "Lucian", "Bard", "Illaoi", "Swain", "Xayah", "Zoe"].map(champion);
    assert.throws(() => evaluate(data, units, fixture));
    assert.equal(evaluate(data, units, fixture, { extraSlots: 1 }).slots, 10);
    const baron = champion("BaronNashor");
    const board = [...units.slice(0, 8), baron];
    assert.throws(() => evaluate(data, board, fixture, { unlockedIds: [baron] }));
    assert.equal(evaluate(data, board, fixture, { unlockedIds: [baron], extraSlots: 1 }).slots, 10);
});

test("conditional unlocks are shown and gated by level until the final board", () => {
    const alistar = champion("Alistar");
    const samira = champion("Samira");
    const board = ["Alistar", "Samira", "Lillia", "Neeko", "Zoe", "Bard", "Lucian", "Illaoi", "Kayn"].map(champion);
    assert.throws(() => evaluate(data, board, fixture));
    const options = { includeLocked: true };
    const lineup = evaluate(data, board, fixture, options);
    assert.deepEqual(new Set(lineup.requiredUnlocks), new Set([alistar, samira]));
    assert.equal(lineup.qualifiesNow, false);
    const milestones = route.build(data, lineup, fixture).milestones;
    assert.ok(milestones.filter(step => step.level < 7).every(step => !step.units.includes(alistar)));
    assert.ok(milestones.filter(step => step.level < 9).every(step => !step.units.includes(samira)));
    assert.deepEqual(new Set(milestones.at(-1).requiredUnlocks), new Set([alistar, samira]));
    const known = evaluate(data, board, fixture, { ...options, unlockedIds: [alistar] });
    assert.deepEqual(known.requiredUnlocks, [samira]);
});

test("conditional planning excludes Smeech, Sona and incompatible Akali variants", () => {
    const kda = "DA_AkaliKDA19";
    const trueDamage = "DA_Akali_TrueDamage19";
    const options = { includeLocked: true };
    for (const id of [data.smeechId, data.sonaId]) {
        assert.throws(() => evaluate(data, [id], fixture, { ...options, unlockedIds: [id] }));
    }
    assert.throws(() => evaluate(data, [kda, trueDamage], fixture, options));
    assert.throws(() => evaluate(data, [trueDamage], fixture, { ...options, unlockedIds: [kda] }));
});

test("fast roles favor strong low-cost units and strength roles favor four-cost units", () => {
    const [neeko, gragas, ahri, garen, janna, rell] = [
        champion("Neeko"), champion("Gragas"), "DA_19_Ahri", champion("Garen"), champion("Janna"), champion("Rell"),
    ];
    const units = [neeko, gragas, ahri, garen, janna, rell];
    const stars = { [janna]: 2, [rell]: 2 };
    const fast = evaluate(data, units, [], { mode: "fast", stars });
    assert.equal(fast.carry, neeko);
    assert.equal(fast.tank, gragas);
    const strength = evaluate(data, units, [], { mode: "strength", stars });
    assert.equal(strength.carry, ahri);
    assert.equal(strength.tank, garen);
    assert.ok(strength.units.includes(janna) && strength.units.includes(rell));
});

test("a stronger four-cost carry can take the role with an unlock still pending", () => {
    const units = [champion("Vayne"), champion("Xayah"), champion("Swain"), champion("Olaf")];
    const options = { mode: "strength", includeLocked: true };
    const pending = evaluate(data, units, [], options);
    const available = evaluate(data, units, [], { ...options, unlockedIds: [units[0]] });
    assert.equal(pending.carry, units[0]);
    assert.equal(available.carry, pending.carry);
    assert.deepEqual(pending.requiredUnlocks, [units[0]]);
    assert.deepEqual(available.requiredUnlocks, []);
});

test("a required carry takes the role on all recommended boards", () => {
    const requiredCarry = champion("Zoe");
    const requiredIds = [requiredCarry, champion("Alistar")];
    for (const mode of ["fast", "strength"]) {
        const options = { mode, requiredCarry, requiredIds, includeLocked: true };
        const result = plan(data, fixture, options);
        assert.equal(result.requiredIssue, null);
        assert.ok(result.lineups.length > 0);
        for (const lineup of result.lineups) {
            assert.equal(lineup.carry, requiredCarry);
            assert.ok(requiredIds.every(id => lineup.units.includes(id)));
        }
    }
    for (const [carry, ids] of [[requiredCarry, []], [requiredIds[1], requiredIds]]) {
        const invalid = plan(data, fixture, { requiredCarry: carry, requiredIds: ids, includeLocked: true });
        assert.equal(invalid.requiredIssue, "carry");
        assert.equal(invalid.searched, 0);
    }
});

test("equivalent flex slots prefer ordinary cards followed by easier unlocks", () => {
    const core = ["Kayn", "Varus", "Camille", "Illaoi", "Lucian", "Bard", "Swain", "Xayah"].map(champion);
    const base = { ...byId.get(champion("Zoe")), role: "support" };
    const variants = [
        base,
        { ...base, id: "easy-flex", unlock: "Equip an item", unlockDifficulty: 1 },
        { ...base, id: "hard-flex", unlock: "Complete a long quest", unlockDifficulty: 3 },
    ];
    const testSet = { ...data, champions: [...core.map(id => byId.get(id)), ...variants], metaComps: [] };
    const collab = fixture.filter(id => core.includes(id));
    for (const mode of ["fast", "strength"]) {
        const { lineups } = plan(testSet, collab, { mode, includeLocked: true, requiredIds: core, limit: 3 });
        assert.deepEqual(lineups.map(board => board.unlockBurden), [0, 1, 6]);
        assert.deepEqual(lineups.map(board => board.units.find(id => !core.includes(id))), variants.map(unit => unit.id));
    }
});

test("both modes keep must-field champions while filling the remaining Collab slots", () => {
    const requiredIds = ["Zoe", "Alistar"].map(champion);
    for (const mode of ["fast", "strength"]) {
        const options = { mode, requiredIds: [...requiredIds, requiredIds[0]], includeLocked: true };
        const result = plan(data, fixture, options);
        assert.equal(result.requiredIssue, null);
        assert.equal(result.lineups.length, 3);
        assert.deepEqual(new Set(result.lineups.map(lineup => lineup.carryClass)), new Set(["mage", "marksman", "fighter"]));
        for (const lineup of result.lineups) {
            assert.ok(requiredIds.every(id => lineup.units.includes(id)));
            assert.ok(lineup.requiredUnlocks.includes(champion("Alistar")));
            assert.ok(lineup.collabCount >= 3);
            assert.ok(lineup.slots <= result.populationLimit);
        }
        assert.deepEqual(evaluate(data, [champion("Lillia")], fixture, options).units, [champion("Lillia")]);
    }
});

test("closest alternatives keep every must-field champion when the requirements cannot qualify", () => {
    const requiredIds = ["Alistar", "Swain", "Lucian", "Annie", "Lillia", "Neeko", "Jax", "Kayn", "Tibbers"].map(champion);
    const result = plan(data, fixture, { requiredIds, includeLocked: true });
    assert.equal(result.requiredIssue, null);
    assert.deepEqual(result.lineups, []);
    assert.equal(result.bestEffort.length, 1);
    assert.deepEqual(new Set(result.bestEffort[0].units), new Set(requiredIds));
});

test("invalid must-field selections distinguish availability, exclusivity and real slot overflow", () => {
    const unavailable = ["Unknown", data.sonaId, data.smeechId];
    const exclusive = ["DA_AkaliKDA19", "DA_Akali_TrueDamage19"];
    const capacity = ["BaronNashor", "Kayn", "Zoe", "Camille", "Illaoi", "Bard", "Xayah", "Swain", "Alistar"].map(champion);
    for (const [requiredIssue, requiredIds] of Object.entries({ unavailable, exclusive, capacity })) {
        const result = plan(data, fixture, { requiredIds, includeLocked: true });
        assert.equal(result.requiredIssue, requiredIssue);
        assert.deepEqual(new Set(result.requiredInvalidIds), new Set(requiredIds));
        assert.deepEqual(result.lineups, []);
        assert.deepEqual(result.bestEffort, []);
        assert.equal(result.searched, 0);
    }
    const unlockedRoom = plan(data, fixture, { requiredIds: capacity, includeLocked: true, extraSlots: 1 });
    assert.equal(unlockedRoom.requiredIssue, null);
    const [board] = [...unlockedRoom.lineups, ...unlockedRoom.bestEffort];
    assert.equal(board.slots, 10);
    assert.deepEqual(new Set(board.units), new Set(capacity));
});

test("each objective returns distinct mage, marksman and fighter paths from zero with prerequisites", () => {
    for (const mode of ["fast", "strength"]) {
        const options = { mode, includeLocked: true };
        const { lineups } = plan(data, fixture, options);
        assert.equal(lineups.length, 3);
        assert.equal(new Set(lineups.map(lineup => lineup.units.join(","))).size, 3);
        assert.deepEqual(new Set(lineups.map(lineup => lineup.carryClass)), new Set(["mage", "marksman", "fighter"]));
        for (const lineup of lineups) {
            assert.ok(lineup.traitCount >= 9 && lineup.collabCount >= 3 && lineup.slots <= 9);
            assert.ok(lineup.carry && lineup.tank && lineup.carry !== lineup.tank);
            assert.deepEqual(lineup.requiredUnlocks, unlocks(lineup.units));
            const path = route.build(data, lineup, fixture, options);
            assert.deepEqual(path.milestones.map(milestone => milestone.level), [4, 6, 8, 9]);
            assert.deepEqual(path.milestones.at(-1).units, lineup.units);
            assert.ok(path.milestones.every(milestone => milestone.slots <= milestone.populationLimit));
            assert.ok(path.purchaseGold >= lineup.acquisitionGold);
            assert.equal(path.purchaseGold, path.purchases.reduce((sum, purchase) => sum + purchase.cost, 0));
        }
    }
});

test("optional Collab can find nine traits with no assigned champions and keep a required unit", () => {
    const requiredId = champion("Zoe");
    for (const mode of ["fast", "strength"]) {
        const options = { mode, requireCollab: false, requiredIds: [requiredId], allowKdaUpgrade: false, includeLocked: true };
        const result = plan(data, [], options);
        assert.equal(result.lineups.length, 3);
        assert.deepEqual(new Set(result.lineups.map(lineup => lineup.carryClass)), new Set(["mage", "marksman", "fighter"]));
        for (const lineup of result.lineups) {
            assert.ok(lineup.qualifies && lineup.actualTraitCount >= 9 && lineup.collabCount === 0);
            assert.ok(lineup.units.includes(requiredId));
        }
        const [board] = result.lineups;
        const strict = plan(data, [], { mode, includeLocked: true, requiredIds: board.units });
        assert.equal(strict.lineups.length, 0);
        assert.equal(strict.bestEffort[0].qualifies, false);

        const twoAssigned = evaluate(data, board.units, board.units.slice(0, 2), options);
        assert.equal(twoAssigned.collabCount, 2);
        assert.equal(twoAssigned.qualifies, true);
        assert.equal(twoAssigned.activeTraits.some(trait => trait.id === data.collabTrait), false);

        const threeAssigned = evaluate(data, board.units, board.units.slice(0, 3), options);
        assert.equal(threeAssigned.qualifies, true);
        assert.equal(threeAssigned.actualTraitCount, twoAssigned.actualTraitCount + 1);
        assert.equal(threeAssigned.activeTraits.find(trait => trait.id === data.collabTrait).threshold, 3);
    }
});

const collabRouteBoard = [
    "Elise", "Kayn", "Lucian", "Galio", "Jhin", "Mel", "MissFortune", "Rell", "Vladimir",
].map(champion);

test("a five-cost carry can be pinned in fast setup with a clear strength-mode issue", () => {
    const collab = data.collabGroups[7];
    const requiredCarry = champion("MissFortune");
    const options = { requiredIds: collabRouteBoard, requiredCarry, includeLocked: true };
    const fast = plan(data, collab, options);
    assert.equal(fast.requiredIssue, null);
    assert.equal(fast.lineups[0].carry, requiredCarry);
    const strength = plan(data, collab, { ...options, mode: "strength" });
    assert.equal(strength.requiredIssue, "carryCost");
    assert.equal(strength.searched, 0);
});

test("preset 8 starts three Collab with temporary Karthus and keeps the trait active", () => {
    const collab = data.collabGroups[7];
    const options = { includeLocked: true, mode: "strength" };
    const lineup = evaluate(data, collabRouteBoard, collab, options);
    assert.equal(lineup.qualifies, true);
    const result = route.build(data, lineup, collab, options);
    assert.equal(result.collabDeadlineMet, true);
    assert.equal(result.collabStartLevel, 4);
    assert.ok(result.milestones.every(step => step.collabCount >= 3 && step.slots <= step.populationLimit));
    assert.deepEqual(result.milestones[0].temporary, [champion("Karthus")]);
    assert.ok(result.milestones[0].units.includes(champion("Karthus")));
    assert.ok(result.milestones[1].units.includes(champion("Karthus")));
    assert.deepEqual(result.collabShopRequirements, []);
    assert.deepEqual(result.collabPendingUnlocks, []);
});

test("strict Collab can reserve a level 6 four-cost and reports a later lock or shop requirement", () => {
    const options = { includeLocked: true, mode: "strength" };
    const jhin = ["Elise", "Kayn", "Jhin"].map(champion);
    const bySix = route.build(data, evaluate(data, collabRouteBoard, jhin, options), jhin, options);
    assert.equal(bySix.milestones[0].collabCount, 2);
    assert.equal(bySix.collabStartLevel, 6);
    assert.equal(bySix.collabDeadlineMet, true);
    assert.deepEqual(bySix.collabShopRequirements, [{ level: 6, ids: [champion("Jhin")] }]);

    const vladimir = ["Elise", "Kayn", "Vladimir"].map(champion);
    const later = route.build(data, evaluate(data, collabRouteBoard, vladimir, options), vladimir, options);
    assert.equal(later.collabDeadlineMet, false);
    assert.equal(later.collabStartLevel, 8);
    assert.deepEqual(later.collabIssue, { level: 6, required: 3, fielded: 2 });
    assert.deepEqual(later.collabPendingUnlocks, [champion("Vladimir")]);
    assert.deepEqual(later.collabShopRequirements, [{ level: 8, ids: [champion("Vladimir")] }]);

    const optional = { ...options, requireCollab: false };
    const notForced = route.build(data, evaluate(data, collabRouteBoard, jhin, optional), jhin, optional);
    assert.ok(notForced.milestones.slice(0, 2).every(step => step.collabCount === 2));
    assert.equal(notForced.collabDeadlineMet, true);
    assert.deepEqual(notForced.collabShopRequirements, []);
});

test("strict route starters count two-slot champions and avoid mutually exclusive alternatives", () => {
    const baron = champion("BaronNashor");
    const akalis = ["DA_AkaliKDA19", "DA_Akali_TrueDamage19"];
    const earlier = new Set([baron, ...akalis]);
    const testSet = {
        ...data,
        champions: data.champions.map(unit => earlier.has(unit.id)
            ? { ...unit, cost: 2, unlock: null, unlockLevel: null } : unit),
    };
    const collab = [champion("Elise"), baron, ...akalis];
    const board = [baron, akalis[0], ...collabRouteBoard.slice(0, 6)];
    const options = { mode: "strength", includeLocked: true };
    const lineup = evaluate(testSet, board, collab, options);
    const result = route.build(testSet, lineup, collab, options);
    assert.equal(result.collabDeadlineMet, true);
    assert.equal(result.collabStartLevel, 4);
    assert.equal(result.milestones[0].units.length, 3);
    assert.equal(result.milestones[0].slots, 4);
    assert.ok(result.milestones.every(step => step.units.filter(id => akalis.includes(id)).length === 1));
    assert.ok(result.milestones.every(step => step.slots <= step.populationLimit));
});
