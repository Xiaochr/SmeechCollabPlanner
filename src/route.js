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
        const earlyOptions = {
            ...options,
            extraSlots,
            unlockedIds: [...unlocked],
            includeLocked: options.includeLocked === true || requiredUnlocks.size > 0,
            emblems: [],
            allowKdaUpgrade: false,
            carryType: lineup.carryType,
            carryClass: lineup.carryClass,
        };
        const evaluate = planner.createEvaluator
            ? planner.createEvaluator(data, assignedIds, earlyOptions)
            : (units) => planner.evaluate(data, units, assignedIds, earlyOptions);
        const milestones = [];
        const purchases = new Map();
        const collabPendingUnlocks = new Set();
        const collabShopRequirements = [];
        let previous = [];
        for (const { level, maxCost, collabMaxCost } of EARLY_STAGES) {
            const limit = level + extraSlots;
            const available = data.champions.filter(unit => unit.cost <= maxCost && availableAt(unit, level));
            const collabPool = requireCollab ? data.champions.filter(unit =>
                assignedCollab.has(unit.id) && (unit.cost <= collabMaxCost || owned.has(unit.id)) &&
                availableAt(unit, level, true)
            ) : [];
            const starter = chooseCollab(collabPool, limit, maxCost);
            for (const id of starter) {
                if (champions.get(id).unlock && !unlocked.has(id)) collabPendingUnlocks.add(id);
            }
            const harderToFind = starter.filter(id => champions.get(id).cost > maxCost && !owned.has(id) && !purchases.has(id));
            if (harderToFind.length) collabShopRequirements.push({ level, ids: harderToFind });
            const stage = assemble(available, limit, starter);
            commit(level, limit, evaluate(stage));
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
        return {
            milestones,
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

        function chooseCollab(pool, limit, maxCost) {
            if (!pool.length) return [];
            let best = { units: [], rank: [] };
            visit([], 0, limit);
            return best.units;

            function visit(units, start, remaining) {
                const board = evaluate(units);
                const roster = units.map(id => champions.get(id));
                const newCards = roster.filter(unit => !owned.has(unit.id) && !purchases.has(unit.id));
                const pending = roster.filter(unit => unit.unlock && !unlocked.has(unit.id));
                const rank = [
                    units.length,
                    -pending.length,
                    -newCards.filter(unit => unit.cost > maxCost).length,
                    -pending.reduce((burden, unit) => burden + (unit.unlockDifficulty ?? 2), 0),
                    -Math.max(0, 2 - Number(Boolean(board.tank)) - Number(Boolean(board.carry)) - remaining),
                    -newCards.reduce((gold, unit) => gold + unit.cost, 0),
                    units.filter(id => previous.includes(id)).length,
                    units.filter(id => finalUnits.has(id)).length,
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

        function assemble(available, limit, starter) {
            const availableIds = new Set(available.map(unit => unit.id));
            const continuing = available.filter(unit => finalUnits.has(unit.id));
            const ready = available.filter(unit => owned.has(unit.id) || purchases.has(unit.id));
            const protectedCollab = new Set(starter);
            let units = [...starter];
            for (const id of previous) {
                const unit = champions.get(id);
                if (finalUnits.has(id) && availableIds.has(id) && canAdd(unit, units, limit - slots(units))) units.push(id);
            }
            fill(units, continuing, limit);
            units = fillRole(units, available, limit, "tank", protectedCollab);
            units = fillRole(units, available, limit, "carry", protectedCollab);
            fill(units, ready, limit);
            return units;
        }

        function fill(units, candidates, limit) {
            let next = bestAddition(units, candidates, limit - slots(units));
            while (next) {
                units.push(next.id);
                next = bestAddition(units, candidates, limit - slots(units));
            }
        }

        function fillRole(units, available, limit, role, protectedCollab) {
            if (evaluate(units)[role]) return units;
            const eligible = available.filter(unit => {
                if (role === "tank") return unit.role === "tank";
                if (!["carry", "bruiser"].includes(unit.role) || unit.damageType !== lineup.carryType) return false;
                return !lineup.carryClass || !planner.carryClassFor || planner.carryClassFor(unit) === lineup.carryClass;
            });
            if (!eligible.length) return units;

            const spare = limit - slots(units);
            if (spare > 0) {
                const pick = bestAddition(units, eligible, spare);
                if (pick) return [...units, pick.id];
            }
            const otherRole = role === "tank" ? "carry" : "tank";
            const current = evaluate(units);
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
            const pick = bestAddition(trimmed, eligible, limit - slots(trimmed));
            return pick ? [...trimmed, pick.id] : units;
        }

        function bestAddition(units, candidates, remaining) {
            let pick;
            let highScore = -Infinity;
            if (remaining <= 0) return undefined;
            for (const unit of candidates) {
                if (!canAdd(unit, units, remaining)) continue;
                const board = evaluate([...units, unit.id]);
                const planned = finalUnits.has(unit.id);
                const held = owned.has(unit.id) || purchases.has(unit.id);
                const pickCost = options.mode === "strength" ? unit.cost * 0.6 : -unit.cost * 1.5;
                const score = boardScore(board) + pickCost + (planned ? 7 : 0) + (held ? 10 : 0);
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
