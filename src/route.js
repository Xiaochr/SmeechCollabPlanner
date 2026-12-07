(function (root) {
    "use strict";

    const planner = typeof module === "object" && module.exports ? require("./planner.js") : root.TftPlanner;
    const EARLY_STAGES = [
        { level: 4, maxCost: 2, collabMaxCost: 3 },
        { level: 6, maxCost: 3, collabMaxCost: 4 },
        { level: 8, maxCost: 4, collabMaxCost: 5 },
    ];
    const COLLAB_DEADLINE = 6;

    function build(data, lineup, assignedIds, options = {}) {
        const champions = new Map(data.champions.map(unit => [unit.id, unit]));
        const finalUnits = new Set(lineup.units);
        const stars = options.stars || {};
        const owned = new Set([...(options.ownedIds || []), ...Object.keys(stars)]);
        const unlocked = new Set([...(options.unlockedIds || []), ...owned]);
        const unlockedVariants = new Set([...unlocked].map(id => champions.get(id)?.exclusiveGroup).filter(Boolean));
        const requiredUnlocks = new Set(lineup.requiredUnlocks || []);
        const assignedCollab = new Set(assignedIds);
        const collabTrait = data.traits.find(trait => trait.id === (data.collabTrait || "collab"));
        const collabMinimum = collabTrait?.thresholds[0] ?? 3;
        const requireCollab = options.requireCollab !== false;
        const extraSlots = (lineup.populationLimit || 9) - 9;
        const fastTransition = options.mode !== "strength" && options.fastTransition === true;
        const strengthenAtEight = fastTransition || options.mode === "strength";
        const earlyOptions = {
            ...options,
            extraSlots,
            unlockedIds: [...unlocked],
            includeLocked: options.includeLocked === true || requiredUnlocks.size > 0,
            emblems: [],
            allowKdaUpgrade: false,
            fastTransition: false,
            requiredCarry: null,
            carryType: fastTransition ? null : lineup.carryType,
            carryClass: fastTransition ? null : lineup.carryClass,
        };
        const evaluateEarly = planner.createEvaluator(data, assignedIds, earlyOptions);
        const evaluateItemHolder = fastTransition && lineup.carryType && planner.createEvaluator(data, assignedIds, {
            ...earlyOptions,
            carryType: lineup.carryType,
        });
        const earlyEvaluator = evaluateItemHolder ? (units) => {
            const matching = evaluateItemHolder(units);
            return matching.carry ? matching : evaluateEarly(units);
        } : evaluateEarly;
        const levelEightOptions = { ...earlyOptions, mode: "strength", carryType: null, carryClass: null };
        const levelEightEvaluator = strengthenAtEight && planner.createEvaluator(data, assignedIds, levelEightOptions);
        const finalCarry = champions.get(lineup.carry);
        const finalTank = champions.get(lineup.tank);
        const pinnedCarry = finalCarry?.id === options.requiredCarry ? finalCarry : null;
        const earlyPinnedEvaluator = pinnedCarry?.cost < 4 && planner.createEvaluator(data, assignedIds, {
            ...earlyOptions,
            requiredCarry: pinnedCarry.id,
        });
        const plannedCarry = strengthenAtEight && finalCarry &&
            (finalCarry.cost === 4 || (pinnedCarry && finalCarry.cost < 4)) &&
            availableAt(finalCarry, 8) ? finalCarry : null;
        const plannedTank = strengthenAtEight && finalTank?.cost === 4 && availableAt(finalTank, 8) ? finalTank : null;
        const preferredCores = [plannedCarry, plannedTank].filter(Boolean);
        const plannedCarryEvaluator = plannedCarry && planner.createEvaluator(data, assignedIds, {
            ...levelEightOptions,
            requiredCarry: plannedCarry.id,
            requiredIds: [plannedCarry.id],
        });
        const milestones = [];
        const purchases = new Map();
        const collabPendingUnlocks = new Set();
        const collabShopRequirements = [];
        let previous = [];
        for (const { level, maxCost, collabMaxCost } of EARLY_STAGES) {
            const limit = level + extraSlots;
            const pivot = strengthenAtEight && level === 8;
            const expanded = fastTransition || pivot;
            const earlyPin = earlyPinnedEvaluator && pinnedCarry.cost <= maxCost && availableAt(pinnedCarry, level);
            const cores = pivot ? preferredCores : earlyPin ? [pinnedCarry] : [];
            const evaluate = pivot ? levelEightEvaluator : earlyEvaluator;
            const available = data.champions.filter(unit => unit.cost <= maxCost && availableAt(unit, level));
            const collabPool = requireCollab ? data.champions.filter(unit =>
                assignedCollab.has(unit.id) && (unit.cost <= collabMaxCost || owned.has(unit.id)) &&
                availableAt(unit, level, true)
            ) : [];
            const starter = chooseCollab(collabPool, limit, maxCost, evaluate, cores, pivot);
            for (const id of starter) {
                if (champions.get(id).unlock && !unlocked.has(id)) collabPendingUnlocks.add(id);
            }
            const harderToFind = starter.filter(id => champions.get(id).cost > maxCost && !owned.has(id) && !purchases.has(id));
            if (harderToFind.length) collabShopRequirements.push({ level, ids: harderToFind });
            const opening = [...starter];
            for (const unit of cores) {
                if (canAdd(unit, opening, limit - slots(opening))) opening.push(unit.id);
            }
            const usePlannedCarry = pivot && plannedCarry && opening.includes(plannedCarry.id);
            const useEarlyPin = earlyPin && opening.includes(pinnedCarry.id);
            const stageEvaluator = usePlannedCarry ? plannedCarryEvaluator : useEarlyPin ? earlyPinnedEvaluator : evaluate;
            const stage = assemble(available, limit, opening, stageEvaluator, { expanded, pivot });
            commit(level, limit, stageEvaluator(stage));
        }
        commit(9, 9 + extraSlots, lineup);
        for (const id of lineup.units) {
            const finalStars = Math.max(1, lineup.stars?.[id] || 1);
            const currentStars = Math.max(1, Math.min(3, Math.trunc(stars[id]) || 1));
            const alreadyHeld = owned.has(id) ? 3 ** (currentStars - 1) : 0;
            const remaining = 3 ** (finalStars - 1) - alreadyHeld - (purchases.get(id)?.copies || 0);
            if (remaining > 0) {
                const firstBoard = milestones.find(step => step.units.includes(id));
                recordPurchase(id, remaining, firstBoard.level);
            }
        }
        const firstCollab = milestones.find(step => step.collabCount >= collabMinimum);
        const missed = requireCollab && milestones.find(step =>
            (step.level >= COLLAB_DEADLINE || (firstCollab && step.level > firstCollab.level)) && step.collabCount < collabMinimum
        );
        const beforeEight = milestones.find(step => step.level === 6);
        const atEight = milestones.find(step => step.level === 8);
        const transition = fastTransition && beforeEight.carry && atEight.carry && beforeEight.carry !== atEight.carry &&
            champions.get(atEight.carry).cost === 4 ? {
                level: atEight.level,
                fromCarry: beforeEight.carry,
                toCarry: atEight.carry,
                tank: atEight.tank,
                collab: assignedCollab.has(atEight.carry),
            } : null;
        return {
            milestones,
            transition,
            purchases: [...purchases.values()],
            purchaseGold: [...purchases.values()].reduce((total, entry) => total + entry.cost, 0),
            collabDeadlineMet: !missed,
            collabStartLevel: firstCollab?.level ?? null,
            collabIssue: missed ? { level: missed.level, required: collabMinimum, fielded: missed.collabCount } : null,
            collabPendingUnlocks: [...collabPendingUnlocks],
            collabShopRequirements,
        };

        function availableAt(unit, level, forCollab = false) {
            if (unit.id === data.smeechId || unit.id === data.sonaId) return false;
            if (unlockedVariants.has(unit.exclusiveGroup) && !unlocked.has(unit.id)) return false;
            if (!unit.unlock) return true;
            if (unlocked.has(unit.id)) return (unit.unlockLevel ?? 0) <= level;
            if (forCollab && options.includeLocked === true) return (unit.unlockLevel ?? 1) <= level;
            return requiredUnlocks.has(unit.id) && (unit.unlockLevel ?? 9) <= level;
        }

        function slots(units) {
            return units.reduce((total, id) => total + (champions.get(id).slots || 1), 0);
        }

        function canAdd(unit, units, remaining) {
            return !units.includes(unit.id) && (unit.slots || 1) <= remaining &&
                !(unit.exclusiveGroup && units.some(id => champions.get(id).exclusiveGroup === unit.exclusiveGroup));
        }

        function chooseCollab(pool, limit, maxCost, evaluate, cores, pivot) {
            if (!pool.length) return [];
            let best = { units: [], rank: [] };
            visit([], 0, limit);
            return best.units;

            function visit(units, start, remaining) {
                const board = evaluate(units);
                const roster = units.map(id => champions.get(id));
                const newCards = roster.filter(unit => !owned.has(unit.id) && !purchases.has(unit.id));
                const pending = roster.filter(unit => unit.unlock && !unlocked.has(unit.id));
                const scarceCards = -newCards.filter(unit => unit.cost > maxCost).length;
                const finalMembers = units.filter(id => finalUnits.has(id)).length;
                const compatibleCores = [...units];
                for (const unit of cores) {
                    if (canAdd(unit, compatibleCores, limit - slots(compatibleCores))) compatibleCores.push(unit.id);
                }
                const rank = [
                    units.length,
                    ...cores.map(unit => Number(compatibleCores.includes(unit.id)) + Number(units.includes(unit.id))),
                    ...(pivot ? [scarceCards, finalMembers, -pending.length] : [-pending.length, scarceCards]),
                    -pending.reduce((burden, unit) => burden + (unit.unlockDifficulty ?? 2), 0),
                    -Math.max(0, 2 - Number(Boolean(board.tank)) - Number(Boolean(board.carry)) - remaining),
                    -newCards.reduce((gold, unit) => gold + unit.cost, 0),
                    units.filter(id => previous.includes(id)).length,
                    finalMembers,
                    boardScore(board),
                ];
                const different = rank.findIndex((value, index) => value !== best.rank[index]);
                if (!best.rank.length || rank[different] > best.rank[different]) best = { units, rank };
                if (units.length >= collabMinimum) return;
                for (let index = start; index < pool.length; index++) {
                    const unit = pool[index];
                    if (canAdd(unit, units, remaining)) visit([...units, unit.id], index + 1, remaining - (unit.slots || 1));
                }
            }
        }

        function assemble(available, limit, starter, evaluate, development) {
            const { expanded, pivot } = development;
            const availableIds = new Set(available.map(unit => unit.id));
            const continuing = available.filter(unit => finalUnits.has(unit.id));
            const ready = available.filter(unit => owned.has(unit.id) || purchases.has(unit.id));
            const protectedCollab = new Set(starter);
            let units = [...starter];
            if (expanded) {
                const roleCost = pivot ? 4 : 1;
                units = fillRole(units, available, limit, "tank", protectedCollab, evaluate, development, roleCost);
                units = fillRole(units, available, limit, "carry", protectedCollab, evaluate, development, roleCost);
                fill(units, available, limit, evaluate, development);
                return units;
            }
            for (const id of previous) {
                const unit = champions.get(id);
                if (finalUnits.has(id) && availableIds.has(id) && canAdd(unit, units, limit - slots(units))) units.push(id);
            }
            fill(units, continuing, limit, evaluate, development);
            units = fillRole(units, available, limit, "tank", protectedCollab, evaluate, development);
            units = fillRole(units, available, limit, "carry", protectedCollab, evaluate, development);
            fill(units, ready, limit, evaluate, development);
            return units;
        }

        function fill(units, candidates, limit, evaluate, development) {
            let next = bestAddition(units, candidates, limit - slots(units), evaluate, development);
            while (next) {
                units.push(next.id);
                next = bestAddition(units, candidates, limit - slots(units), evaluate, development);
            }
        }

        function fillRole(units, available, limit, role, protectedCollab, evaluate, development, roleCost = 1) {
            const current = evaluate(units);
            const currentRole = current[role];
            if (currentRole && (champions.get(currentRole).cost >= roleCost ||
                (role === "carry" && currentRole === options.requiredCarry))) return units;
            const eligible = available.filter(unit => {
                if (currentRole && unit.cost < roleCost) return false;
                if (role === "tank") return unit.role === "tank" || /Tank$/i.test(unit.roleNameEn || "");
                if (development.expanded) return Boolean(planner.carryClassFor(unit));
                if (!["carry", "bruiser"].includes(unit.role) || unit.damageType !== lineup.carryType) return false;
                return !lineup.carryClass || !planner.carryClassFor || planner.carryClassFor(unit) === lineup.carryClass;
            });
            if (!eligible.length) return units;

            const spare = limit - slots(units);
            if (spare > 0) {
                const pick = bestAddition(units, eligible, spare, evaluate, development);
                if (pick) return [...units, pick.id];
            }
            const otherRole = role === "tank" ? "carry" : "tank";
            let trimmed;
            let best = -Infinity;
            for (const removed of units) {
                if (protectedCollab.has(removed)) continue;
                const rest = units.filter(id => id !== removed);
                const result = evaluate(rest);
                if (current[otherRole] && !result[otherRole]) continue;
                const value = boardScore(result) - Number(previous.includes(removed));
                if (value > best) {
                    best = value;
                    trimmed = rest;
                }
            }
            if (!trimmed) return units;
            const pick = bestAddition(trimmed, eligible, limit - slots(trimmed), evaluate, development);
            return pick ? [...trimmed, pick.id] : units;
        }

        function bestAddition(units, candidates, remaining, evaluate, { expanded, pivot }) {
            let pick;
            let highScore = -Infinity;
            if (remaining <= 0) return undefined;
            for (const unit of candidates) {
                if (!canAdd(unit, units, remaining)) continue;
                const board = evaluate([...units, unit.id]);
                const planned = finalUnits.has(unit.id);
                const held = owned.has(unit.id) || purchases.has(unit.id);
                const pickCost = options.mode === "strength" && !expanded ? unit.cost * 0.6 : -unit.cost * 1.5;
                const plannedValue = pivot ? 16 : 7;
                let score = boardScore(board) + pickCost + (planned ? plannedValue : 0) + (held ? 10 : 0);
                if (expanded) {
                    score += (board.carryScore || 0) + (board.tankScore || 0) + (previous.includes(unit.id) ? 4 : 0);
                    if (pivot && assignedCollab.has(unit.id) && planner.isFeaturedFourCostCarry(unit)) score += 5;
                    if (!pivot && board.carry && board.carryType === lineup.carryType) {
                        score += 3 + Number(board.carryClass === lineup.carryClass);
                    }
                }
                if (score > highScore || (score === highScore && unit.id < pick.id)) {
                    pick = unit;
                    highScore = score;
                }
            }
            return pick;
        }

        function boardScore(board) {
            return board.traitCount * 4 + board.collabCount * 1.5 +
                (board.carry ? 12 : 0) + (board.tank ? 12 : 0);
        }

        function commit(level, limit, board) {
            const units = [...board.units];
            const additions = units.filter(id => !previous.includes(id));
            const removals = previous.filter(id => !units.includes(id));
            milestones.push({
                level,
                slots: slots(units),
                populationLimit: limit,
                units,
                additions,
                removals,
                temporary: units.filter(id => !finalUnits.has(id)),
                requiredUnlocks: units.filter(id => requiredUnlocks.has(id) ||
                    (level < 9 && champions.get(id).unlock && !unlocked.has(id))),
                tank: board.tank,
                carry: board.carry,
                traitCount: board.traitCount,
                actualTraitCount: board.actualTraitCount ?? board.traitCount,
                collabCount: board.collabCount,
            });
            for (const id of additions) {
                if (!owned.has(id) && !purchases.has(id)) recordPurchase(id, 1, level);
            }
            previous = units;
        }

        function recordPurchase(id, copies, level) {
            const current = purchases.get(id);
            const cost = copies * champions.get(id).cost;
            if (current) {
                current.copies += copies;
                current.cost += cost;
                current.upgradeLevel = level;
            } else {
                purchases.set(id, { id, copies, cost, level, temporary: !finalUnits.has(id) });
            }
        }
    }

    const api = { build };
    if (typeof module === "object" && module.exports) module.exports = api;
    else root.TftRoute = api;
})(typeof globalThis === "object" ? globalThis : this);
