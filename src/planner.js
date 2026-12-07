(function (root) {
    "use strict";

    const BASE_SLOTS = 9;
    const TRAIT_GOAL = 9;
    const MAX_LINEUPS = 3;
    const STRENGTH_ROLE = [0, 4, 7, 11, 23];
    const FAST_ROLE = [0, 7, 9, 10, 4];
    const FIND_COST = [0, 0, 0.2, 1.3, 5.5, 15, 21, 24];
    const UNLOCK_BURDEN = [0, 1, 3, 6];
    const DAMAGE_TYPES = ["physical", "magic"];
    const CARRY_CLASSES = ["mage", "marksman", "fighter"];
    const CARRY_BUCKET_COUNT = CARRY_CLASSES.length * DAMAGE_TYPES.length;
    // Role priorities for the 19.1b comp snapshot bundled with this planner.
    const FEATURED_FOUR_COST_CARRIES = new Set([
        "DA_19_Ahri", "DA_Alune19", "DA_Graves19", "DA_Jhin19", "DA_Mel19", "DA_Vayne19", "DA_Yone19",
    ]);
    const FEATURED_FOUR_COST_TANKS = new Set([
        "DA_Garen19", "DA_Leona19", "DA_Thresh19", "DA_Yorick19", "DA_Zac19",
    ]);
    const FEATURED_FAST_CORES = new Set([
        "DA_Neeko19", "DA_Gragas19", "DA_Seraphine19_Indie", "DA_Draven19",
        "DA_Braum19", "DA_Galio19", "DA_Kaisa19", "DA_Swain19",
    ]);

    function carryClassFor(unit) {
        if (!["carry", "bruiser"].includes(unit.role) || /Tank$/i.test(unit.roleNameEn || "")) return null;
        const title = unit.roleNameEn || "";
        if (/Marksman|Attack (Caster|Specialist)/i.test(title)) return "marksman";
        if (/Fighter|Assassin|Hybrid Specialist/i.test(title) || unit.role === "bruiser") return "fighter";
        return unit.damageType === "magic" ? "mage" : "marksman";
    }

    function isFeaturedFourCostCarry(unit) {
        return unit?.cost === 4 && FEATURED_FOUR_COST_CARRIES.has(unit.id);
    }

    function prepare(data, inputIds, options) {
        const selected = new Set(inputIds);
        const unlocked = new Set(options.unlockedIds || []);
        const owned = new Set(options.ownedIds || []);
        for (const [id, stars] of Object.entries(options.stars || {})) {
            if (stars >= 1 && stars <= 3) owned.add(id);
        }
        const knownIds = new Set(data.champions.map(unit => unit.id));
        for (const id of selected) {
            if (!knownIds.has(id)) throw new Error(`Unknown champion: ${id}`);
        }

        const collabId = data.collabTrait || "collab";
        const mode = options.mode === "strength" ? "strength" : "fastest";
        const fastTransition = mode === "fastest" && options.fastTransition === true;
        const levelEightCore = mode === "strength" || fastTransition;
        const traits = data.traits.map(trait => ({
            ...trait,
            countsForGoal: trait.thresholds.length > 0 && (trait.id === collabId || !trait.unique),
            countStars: trait.rule === "stars" || trait.countBy === "stars" || /(?:^|_)kda(?:19)?$/i.test(trait.id),
        }));
        const traitIndex = new Map(traits.map((trait, index) => [trait.id, index]));
        const collabIndex = traitIndex.get(collabId);
        const kdaIndex = traits.findIndex(trait => trait.countStars);
        if (collabIndex === undefined) throw new Error("Collab trait is missing from the dataset");

        const emblemIndices = (options.emblems || []).map(id => {
            const index = traitIndex.get(id);
            const trait = traits[index];
            if (!trait?.countsForGoal || trait.emblem === false) throw new Error(`Invalid emblem: ${id}`);
            return index;
        }).sort((first, second) => first - second);
        const emblemGroups = [];
        for (const [position, index] of emblemIndices.entries()) {
            let group = emblemGroups[emblemGroups.length - 1];
            if (group?.index !== index) {
                group = { index, positions: [] };
                emblemGroups.push(group);
            }
            group.positions.push(position);
        }
        const metaComps = levelEightCore ? data.metaComps || [] : [];
        const metaMemberships = new Map();
        for (const [index, comp] of metaComps.entries()) {
            for (const id of new Set(comp.units)) {
                if (!metaMemberships.has(id)) metaMemberships.set(id, []);
                metaMemberships.get(id).push(index);
            }
        }
        const available = new Set([...unlocked, ...owned]);
        const exclusiveChoices = new Set(data.champions.filter(unit =>
            unit.exclusiveGroup && available.has(unit.id)
        ).map(unit => unit.exclusiveGroup));
        const eligible = data.champions.filter(unit =>
            unit.id !== data.sonaId && unit.id !== data.smeechId &&
            !/(?:^|_)(?:Sona|Smeech)(?:19)?$/i.test(unit.id) &&
            (unit.unlockLevel ?? BASE_SLOTS) <= BASE_SLOTS &&
            (!unit.unlock || available.has(unit.id) ||
                (options.includeLocked === true && !exclusiveChoices.has(unit.exclusiveGroup)))
        );
        const collabUnits = eligible.filter(unit => selected.has(unit.id));
        const collabPositions = new Map(collabUnits.map((unit, index) => [unit.id, index]));
        const units = eligible.map((unit, index) => {
            const carryClass = carryClassFor(unit);
            const requiresUnlock = Boolean(unit.unlock) && !available.has(unit.id);
            const difficulty = [1, 2, 3].includes(unit.unlockDifficulty) ? unit.unlockDifficulty : 2;
            const unlockBurden = requiresUnlock ? UNLOCK_BURDEN[difficulty] : 0;
            const carryUnlockRank = unit.unlock ? (requiresUnlock ? difficulty + 1 : 1) : 0;
            return {
                ...unit,
                index,
                owned: owned.has(unit.id),
                requiresUnlock,
                unlockBurden,
                carryUnlockRank,
                tankRole: unit.role === "tank" || /Tank$/i.test(unit.roleNameEn || ""),
                carryClass,
                carryBucket: carryClass && DAMAGE_TYPES.includes(unit.damageType)
                    ? CARRY_CLASSES.indexOf(carryClass) * DAMAGE_TYPES.length + DAMAGE_TYPES.indexOf(unit.damageType) : -1,
                itemSlots: Math.max(0, Math.min(3, Math.trunc(options.itemSlots?.[unit.id] ?? 3) || 0)),
                slots: unit.slots || (/BaronNashor/i.test(unit.id) ? 2 : 1),
                exclusiveGroup: unit.exclusiveGroup || (/Akali/i.test(unit.id) ? "akali" : null),
                collabBit: selected.has(unit.id) ? 1 << collabPositions.get(unit.id) : 0,
                stars: Math.max(1, Math.min(3, Math.trunc(options.stars?.[unit.id]) || 1)),
                metaIndices: metaMemberships.get(unit.id) || [],
                traitIndices: [...new Set([
                    ...unit.traits.filter(id => id !== collabId),
                    ...(selected.has(unit.id) ? [collabId] : []),
                ])].map(id => traitIndex.get(id)).filter(index => index !== undefined),
            };
        });
        const extraSlots = Math.max(0, Math.min(3, Math.trunc(options.extraSlots) || 0));
        return {
            traits, units, collabIndex, kdaIndex, mode, emblemIndices, emblemGroups,
            requiredCarry: options.requiredCarry || null, fastTransition, levelEightCore,
            metaCompCount: metaComps.length,
            populationLimit: BASE_SLOTS + extraSlots,
            byId: new Map(units.map(unit => [unit.id, unit])),
            collabUnits: units.filter(unit => unit.collabBit),
            requiredCollabCount: options.requireCollab === false ? 0 : traits[collabIndex].thresholds[0],
            kdaMinimum: traits[kdaIndex]?.minUnits || 2,
            allowKdaUpgrade: options.allowKdaUpgrade !== false,
        };
    }

    const EMPTY_STATE = {
        members: [], key: "", slots: 0, gold: 0, collabMask: 0,
        missingGold: 0, missingCount: 0, findCost: 0, upgradedCount: 0,
        unlockBurden: 0,
        fourCost: 0, legendaryCount: 0, frontlineCount: 0, metaCounts: null,
        kdaStars: 0, kdaUpgrade: null,
    };

    function canAdd(context, state, unit) {
        return state.slots + unit.slots <= context.populationLimit && !state.members.some(member =>
            member.index === unit.index || (unit.exclusiveGroup && member.exclusiveGroup === unit.exclusiveGroup)
        );
    }

    function insertMember(members, unit) {
        const position = members.findIndex(member => member.index > unit.index);
        if (position === -1) return [...members, unit];
        return [...members.slice(0, position), unit, ...members.slice(position)];
    }

    function addUnit(context, state, unit, members, key) {
        const counts = state.counts ? state.counts.slice() : new Uint8Array(context.traits.length);
        for (const index of unit.traitIndices) counts[index]++;

        let kdaUpgrade = state.kdaUpgrade;
        let kdaStars = state.kdaStars;
        if (unit.traitIndices.includes(context.kdaIndex)) {
            kdaStars += unit.stars;
            kdaUpgrade = cheaperUpgrade(kdaUpgrade, unit);
        }

        let metaCounts = state.metaCounts;
        if (unit.metaIndices.length) {
            metaCounts = metaCounts ? metaCounts.slice() : new Uint8Array(context.metaCompCount);
            for (const index of unit.metaIndices) metaCounts[index]++;
        }
        return {
            members, key, counts, kdaStars, kdaUpgrade, metaCounts,
            slots: state.slots + unit.slots,
            gold: state.gold + unit.cost,
            collabMask: state.collabMask | unit.collabBit,
            missingGold: state.missingGold + (unit.owned ? 0 : unit.cost),
            missingCount: state.missingCount + Number(!unit.owned),
            findCost: state.findCost + (unit.owned ? 0 : FIND_COST[unit.cost]),
            upgradedCount: state.upgradedCount + Number(unit.stars > 1),
            unlockBurden: state.unlockBurden + unit.unlockBurden,
            fourCost: state.fourCost + Number(unit.cost === 4),
            legendaryCount: state.legendaryCount + Number(unit.cost >= 5),
            frontlineCount: state.frontlineCount + Number(unit.tankRole || unit.carryClass === "fighter"),
        };
    }

    function cheaperUpgrade(previous, unit) {
        if (unit.stars !== 1) return previous;
        if (!previous || unit.cost < previous.cost || (unit.cost === previous.cost && unit.index < previous.index)) return unit;
        return previous;
    }

    function tierIndex(thresholds, count) {
        let tier = 0;
        while (tier < thresholds.length && count >= thresholds[tier]) tier++;
        return tier;
    }

    function placeEmblems(context, state) {
        if (!context.emblemIndices.length || !state.members.length) return null;
        const { members } = state;
        let openSlots = members.reduce((sum, unit) => sum + unit.itemSlots, 0);
        if (!openSlots) return null;
        const options = [];
        const activations = [];
        for (const group of context.emblemGroups) {
            const { index, positions } = group;
            const candidates = [];
            for (const [position, unit] of members.entries()) {
                if (unit.itemSlots > 0 && !unit.traitIndices.includes(index)) candidates.push(position);
            }
            for (const position of positions) options[position] = candidates;
            const threshold = context.traits[index].thresholds[0];
            if (index === context.kdaIndex) {
                candidates.sort((a, b) => members[b].stars - members[a].stars || members[a].cost - members[b].cost);
                if (state.counts[index] >= context.kdaMinimum && state.kdaStars >= threshold) continue;
                const available = Math.min(positions.length, candidates.length);
                let totalStars = state.kdaStars;
                let canUpgrade = Boolean(state.kdaUpgrade);
                let projected = false;
                for (let count = 1; count <= available; count++) {
                    const unit = members[candidates[count - 1]];
                    totalStars += unit.stars;
                    canUpgrade ||= unit.stars === 1;
                    if (state.counts[index] + count < context.kdaMinimum) continue;
                    if (totalStars >= threshold) {
                        activations.push({ group, count, conditional: false, hosts: candidates.length });
                        break;
                    }
                    if (!projected && context.allowKdaUpgrade && canUpgrade && totalStars + 1 === threshold) {
                        activations.push({ group, count, conditional: true, hosts: candidates.length });
                        projected = true;
                    }
                }
            } else {
                const count = threshold - state.counts[index];
                const available = Math.min(positions.length, candidates.length);
                if (count > 0 && count <= available) {
                    activations.push({ group, count, conditional: false, hosts: candidates.length });
                }
            }
        }
        let equipment = members.map(() => []);
        const placed = new Set();
        // Reserve slots for emblems that activate a new trait before assigning surplus items.
        activations.sort((a, b) => Number(a.conditional) - Number(b.conditional) ||
            a.count - b.count || a.hosts - b.hosts || a.group.index - b.group.index);
        for (const { group, count } of activations) {
            if (count > openSlots || placed.has(group.positions[0])) continue;
            const bundle = group.positions.slice(0, count);
            const previous = count > 1 ? equipment.map(held => held.slice()) : equipment;
            if (bundle.every(place)) {
                for (const emblem of bundle) placed.add(emblem);
                openSlots -= count;
            } else {
                equipment = previous;
            }
        }
        const fullTraits = new Set();
        for (const [emblem, index] of context.emblemIndices.entries()) {
            if (openSlots === 0) break;
            if (placed.has(emblem) || fullTraits.has(index)) continue;
            if (place(emblem)) openSlots--;
            else fullTraits.add(index);
        }

        function place(emblem) {
            for (const position of options[emblem]) {
                const held = equipment[position];
                if (held.length < members[position].itemSlots && !wearsSameTrait(held, emblem)) {
                    held.push(emblem);
                    return true;
                }
            }

            // Follow alternating edges from available trait to holder to existing emblem.
            // Reaching a free slot gives a sequence of moves without changing any assigned trait totals.
            const visitedTraits = new Set([context.emblemIndices[emblem]]);
            const visitedHolders = new Set();
            const queue = [{ emblem, parent: null }];
            for (const move of queue) {
                for (const position of options[move.emblem]) {
                    const held = equipment[position];
                    if (visitedHolders.has(position) || wearsSameTrait(held, move.emblem)) continue;
                    visitedHolders.add(position);
                    if (held.length < members[position].itemSlots) {
                        held.push(move.emblem);
                        for (let step = move; step.parent; step = step.parent) {
                            equipment[step.position][step.slot] = step.parent.emblem;
                        }
                        return true;
                    }
                    for (const [slot, displaced] of held.entries()) {
                        const index = context.emblemIndices[displaced];
                        if (visitedTraits.has(index)) continue;
                        visitedTraits.add(index);
                        queue.push({ emblem: displaced, parent: move, position, slot });
                    }
                }
            }
            return false;
        }

        function wearsSameTrait(held, emblem) {
            return held.some(other => context.emblemIndices[other] === context.emblemIndices[emblem]);
        }

        return equipment;
    }

    function scoreState(context, state) {
        const { traits, collabIndex, kdaIndex, mode, levelEightCore, requiredCarry, fastTransition } = context;
        const equipment = placeEmblems(context, state);
        let counts = state.counts;
        let kdaStars = state.kdaStars;
        let kdaUpgrade = state.kdaUpgrade;
        if (equipment) {
            counts = counts.slice();
            for (const [position, held] of equipment.entries()) {
                for (const emblem of held) {
                    const index = context.emblemIndices[emblem];
                    counts[index]++;
                    if (index === kdaIndex) {
                        const unit = state.members[position];
                        kdaStars += unit.stars;
                        kdaUpgrade = cheaperUpgrade(kdaUpgrade, unit);
                    }
                }
            }
        }
        const kdaCount = counts[kdaIndex] >= context.kdaMinimum ? kdaStars : 0;
        const kdaBreakpoint = traits[kdaIndex]?.thresholds[0] ?? 0;
        let traitCount = 0;
        let traitProgress = 0;
        let higherTiers = 0;
        let activeLow = 0;
        let activeHigh = 0;
        for (let index = 0; index < traits.length; index++) {
            const trait = traits[index];
            if (!trait.countsForGoal || !counts[index]) continue;
            const count = index === kdaIndex ? kdaCount : counts[index];
            const tier = tierIndex(trait.thresholds, count);
            if (tier) {
                traitCount++;
                higherTiers += tier - 1;
                if (index < 32) activeLow |= 1 << index;
                else activeHigh |= 1 << (index - 32);
            } else if (index === kdaIndex && counts[index] === 1) {
                traitProgress += context.allowKdaUpgrade || kdaStars >= 2 ? 1.7 : 1.05;
            } else {
                const fraction = count / trait.thresholds[0];
                traitProgress += fraction * fraction * 4;
            }
        }

        const actualTraitCount = traitCount;
        const kdaUpgradeNeeded = Boolean(context.allowKdaUpgrade && kdaUpgrade && kdaCount > 0 &&
            kdaCount + 1 === kdaBreakpoint && actualTraitCount < TRAIT_GOAL);
        if (kdaUpgradeNeeded) {
            traitCount++;
            if (kdaIndex < 32) activeLow |= 1 << kdaIndex;
            else activeHigh |= 1 << (kdaIndex - 32);
        }

        let tank = null;
        let tankValue = 0;
        const carriers = Array(CARRY_BUCKET_COUNT).fill(null);
        const carryValues = Array(CARRY_BUCKET_COUNT).fill(0);
        const baseValues = levelEightCore ? STRENGTH_ROLE : FAST_ROLE;
        for (const [position, unit] of state.members.entries()) {
            const pinned = unit.id === requiredCarry;
            const coreAvailable = unit.cost <= 4 && (!levelEightCore || (unit.unlockLevel ?? 0) <= 8);
            const canTank = unit.tankRole && coreAvailable;
            const canCarry = unit.carryBucket >= 0 && (!requiredCarry || pinned) &&
                (coreAvailable || (pinned && mode === "fastest"));
            if (!canTank && !canCarry) continue;
            let synergies = 0;
            for (const index of unit.traitIndices) {
                const active = index < 32 ? activeLow & (1 << index) : activeHigh & (1 << (index - 32));
                if (active) synergies += index === collabIndex ? 0.85 : 1.7;
            }
            if (equipment) {
                for (const emblem of equipment[position]) {
                    const index = context.emblemIndices[emblem];
                    if (index < 32 ? activeLow & (1 << index) : activeHigh & (1 << (index - 32))) synergies += 1.7;
                }
            }
            const fastCoreBonus = !levelEightCore && unit.cost <= 3 && FEATURED_FAST_CORES.has(unit.id) ? 2.5 : 0;
            const worth = (baseValues[unit.cost] ?? baseValues[3]) + synergies + (unit.stars - 1) * 3 + fastCoreBonus;
            const frontlineValue = worth + (levelEightCore && unit.cost === 4 && FEATURED_FOUR_COST_TANKS.has(unit.id) ? 3 : 0);
            if (canTank && frontlineValue > tankValue) {
                tank = unit;
                tankValue = frontlineValue;
            }
            if (!canCarry) continue;
            const featured = levelEightCore && isFeaturedFourCostCarry(unit);
            const roleBonus = featured ? (fastTransition && unit.collabBit ? 9 : 3) : 0;
            const damageValue = worth + roleBonus - (unit.role === "bruiser" ? 1.5 : 0);
            const bucket = unit.carryBucket;
            if (damageValue <= carryValues[bucket]) continue;
            carriers[bucket] = unit;
            carryValues[bucket] = damageValue;
        }

        let metaOverlap = 0;
        if (state.metaCounts) {
            for (const count of state.metaCounts) metaOverlap = Math.max(metaOverlap, count);
        }

        const collabCount = counts[collabIndex];
        const upgradeGold = kdaUpgradeNeeded ? kdaUpgrade.cost * 2 : 0;
        const acquisitionGold = state.missingGold + upgradeGold;
        const findCost = state.findCost + (kdaUpgradeNeeded ? 2 * FIND_COST[kdaUpgrade.cost] : 0);
        const frontline = Math.min(state.frontlineCount, 3);
        const speedCost = acquisitionGold * 1.3 + findCost * 1.65 + state.missingCount * 0.7 + state.unlockBurden * 6;
        const metaValue = Math.max(0, metaOverlap - 1) * 2.5;
        const expensiveCore = 2.2 * state.fourCost - 2.9 * state.legendaryCount;
        const beamPreference = levelEightCore
            ? metaValue * 0.7 + expensiveCore * 0.7 - acquisitionGold * 0.12 - state.unlockBurden * 1.75
            : -speedCost * 0.54;
        const beamScore = Math.min(traitCount, TRAIT_GOAL) * 7.2 + traitProgress + higherTiers * 0.4 +
            collabCount * 0.65 + frontline * 0.6 + tankValue * 0.55 + beamPreference;
        const quality = levelEightCore
            ? Math.max(0, traitCount - TRAIT_GOAL) * 1.8 + higherTiers * 1.8 + collabCount * 1.2 +
                frontline * 1.5 + tankValue + metaValue + expensiveCore + state.upgradedCount * 0.8 -
                acquisitionGold * 0.26 - state.unlockBurden * 2.3
            : Math.max(0, traitCount - TRAIT_GOAL) * 0.45 + higherTiers * 0.35 + collabCount * 0.8 +
                frontline + tankValue * 0.65 - speedCost - Number(kdaUpgradeNeeded) * 1.1;
        return Object.assign(state, {
            traitCount, actualTraitCount, collabCount, kdaCount, kdaUpgradeNeeded,
            projectedUpgrade: kdaUpgradeNeeded ? kdaUpgrade : null,
            tank, tankValue, carriers, carryValues, quality, beamScore, acquisitionGold,
            equipment, effectiveCounts: counts,
            beamOverall: beamScore + Math.max(...carryValues) * 0.57,
        });
    }

    function makeRequiredSeed(context, requiredIds) {
        const ids = [...new Set(requiredIds)];
        const unavailable = ids.filter(id => !context.byId.has(id));
        if (unavailable.length) return { requiredIssue: "unavailable", requiredInvalidIds: unavailable };
        if (context.requiredCarry) {
            const carry = context.byId.get(context.requiredCarry);
            const requiredInvalidIds = [context.requiredCarry];
            if (!ids.includes(context.requiredCarry) || !carry || carry.carryBucket < 0) {
                return { requiredIssue: "carry", requiredInvalidIds };
            }
            if (context.mode === "strength" && (carry.cost >= 5 || carry.unlockLevel > 8)) {
                return { requiredIssue: "carryCost", requiredInvalidIds };
            }
        }

        const units = ids.map(id => context.byId.get(id)).sort((first, second) => first.index - second.index);
        const groups = new Map();
        for (const unit of units) {
            if (!unit.exclusiveGroup) continue;
            if (!groups.has(unit.exclusiveGroup)) groups.set(unit.exclusiveGroup, []);
            groups.get(unit.exclusiveGroup).push(unit.id);
        }
        const incompatible = [...groups.values()].filter(group => group.length > 1).flat();
        if (incompatible.length) return { requiredIssue: "exclusive", requiredInvalidIds: incompatible };
        if (units.reduce((total, unit) => total + unit.slots, 0) > context.populationLimit) {
            return { requiredIssue: "capacity", requiredInvalidIds: ids };
        }

        let state = { ...EMPTY_STATE, counts: new Uint8Array(context.traits.length) };
        for (const unit of units) {
            const members = [...state.members, unit];
            state = addUnit(context, state, unit, members, members.map(member => member.index).join(","));
        }
        return { state, requiredIssue: null, requiredInvalidIds: [] };
    }

    function makeSeeds(context, initial) {
        if (!context.requiredCollabCount) return [initial];
        const pool = context.collabUnits.filter(unit => canAdd(context, initial, unit));
        const offered = context.emblemIndices.filter(index => index === context.collabIndex).length;
        const needed = Math.min(pool.length, Math.max(0, context.requiredCollabCount - offered - initial.counts[context.collabIndex]));
        const seeds = [];
        function visit(state, start, remaining) {
            if (remaining === 0) {
                seeds.push(state);
                return;
            }
            for (let index = start; index <= pool.length - remaining; index++) {
                const unit = pool[index];
                if (!canAdd(context, state, unit)) continue;
                const members = insertMember(state.members, unit);
                const key = members.map(member => member.index).join(",");
                visit(addUnit(context, state, unit, members, key), index + 1, remaining - 1);
            }
        }
        visit(initial, 0, needed);
        // A closest alternative still has to hold the required board if there is no room for enough Collab units.
        return seeds.length ? seeds : [initial];
    }

    function selectBeam(states, width) {
        if (states.length <= width) return states;
        const selected = new Set();
        const overall = states.sort((a, b) => b.beamOverall - a.beamOverall);
        const masks = new Map();
        for (const state of overall) {
            const count = masks.get(state.collabMask) || 0;
            if (count >= 4) continue;
            selected.add(state);
            masks.set(state.collabMask, count + 1);
            if (selected.size >= Math.floor(width / 3)) break;
        }
        addTop(overall, Math.floor(width * 0.40));
        const classQuota = Math.floor(width * 0.20);
        for (const [index] of CARRY_CLASSES.entries()) {
            const first = index * DAMAGE_TYPES.length;
            const rank = state => state.beamScore + Math.max(state.carryValues[first], state.carryValues[first + 1]) * 0.78;
            addTop(states.sort((a, b) => rank(b) - rank(a)), selected.size + classQuota);
        }
        if (selected.size < width) addTop(states.sort((a, b) => b.beamOverall - a.beamOverall), width);
        return [...selected];

        function addTop(ranked, target) {
            for (const state of ranked) {
                if (selected.size >= target) break;
                selected.add(state);
            }
        }
    }

    function compareEntries(a, b) {
        return b.rank - a.rank || a.state.acquisitionGold - b.state.acquisitionGold ||
            a.state.key.localeCompare(b.state.key) || a.carryBucket - b.carryBucket;
    }

    function record(context, state, winners, fallbacks) {
        if (!state.tank) return;
        const qualified = state.traitCount >= TRAIT_GOAL && state.collabCount >= context.requiredCollabCount;
        const table = qualified ? winners : fallbacks;
        if (!qualified && winners.size) return;

        for (const [carryBucket, carry] of state.carriers.entries()) {
            if (!carry) continue;
            const key = `${carryBucket}:${carry.id}`;
            const bucket = table.get(key) || [];
            const closeness = qualified ? 0 : state.traitCount * 60 +
                Math.min(state.collabCount, context.requiredCollabCount) * 7;
            const rank = state.quality + state.carryValues[carryBucket] + closeness;
            const size = qualified ? 28 : 2;
            if (bucket.length === size && rank < bucket[bucket.length - 1].rank) continue;
            bucket.push({ state, carryBucket, carry, rank });
            bucket.sort(compareEntries);
            if (bucket.length > size) bucket.pop();
            table.set(key, bucket);
        }
    }

    function chooseBoards(context, entries, limit, qualifying = false) {
        const sorted = entries.sort(compareEntries);
        if (!sorted.length) return [];
        const transition = qualifying && context.fastTransition && !context.requiredCarry && sorted.find(entry =>
            entry.carry.collabBit && isFeaturedFourCostCarry(entry.carry)
        );
        const selected = [transition || sorted[0]];

        while (selected.length < limit) {
            const usedClasses = new Set(selected.map(entry => entry.carry.carryClass));
            const usedTypes = new Set(selected.map(entry => entry.carry.damageType));
            let best = null;
            let bestCoverage = -1;
            let bestScore = -Infinity;
            for (const entry of sorted) {
                if (selected.some(previous => previous.state.key === entry.state.key)) continue;
                const coverage = Number(!usedClasses.has(entry.carry.carryClass)) * 2 +
                    Number(!usedTypes.has(entry.carry.damageType));
                if (coverage < bestCoverage) continue;
                let similarityPenalty = 0;
                for (const previous of selected) {
                    const overlap = entry.state.members.filter(unit => previous.state.members.includes(unit)).length;
                    const changes = Math.max(entry.state.members.length, previous.state.members.length) - overlap;
                    let penalty = Math.max(0, 4 - changes) * 1.6;
                    if (changes === 1) penalty += 3;
                    if (entry.carry === previous.carry) penalty += 2;
                    similarityPenalty = Math.max(penalty, similarityPenalty);
                }
                const score = entry.rank - similarityPenalty;
                if (coverage > bestCoverage || score > bestScore) {
                    best = entry;
                    bestScore = score;
                    bestCoverage = coverage;
                }
            }
            if (!best) break;
            selected.push(best);
        }
        return selected;
    }

    function makeLineup(context, state, carryBucket) {
        const activeTraits = [];
        for (let index = 0; index < context.traits.length; index++) {
            const trait = context.traits[index];
            const actualCount = index === context.kdaIndex ? state.kdaCount : state.effectiveCounts[index];
            const count = actualCount + Number(index === context.kdaIndex && state.kdaUpgradeNeeded);
            const tier = tierIndex(trait.thresholds, count);
            if (!tier) continue;
            activeTraits.push({
                id: trait.id, count, tier, actualCount,
                conditional: actualCount < trait.thresholds[0],
                threshold: trait.thresholds[tier - 1],
                countsForGoal: trait.countsForGoal,
            });
        }
        const stars = {};
        for (const unit of state.members) {
            if (unit.stars > 1) stars[unit.id] = unit.stars;
        }
        const requiredUpgrades = state.projectedUpgrade ? [{ id: state.projectedUpgrade.id, stars: 2, copies: 2 }] : [];
        if (state.projectedUpgrade) stars[state.projectedUpgrade.id] = 2;
        const emblemAssignments = state.equipment?.flatMap((held, position) => held.map(emblem => ({
            id: context.traits[context.emblemIndices[emblem]].id, unitId: state.members[position].id,
        }))) || [];
        const carry = state.carriers[carryBucket];
        const hasCore = Boolean(state.tank && carry) && state.collabCount >= context.requiredCollabCount;
        const qualifiesAtCurrentStars = hasCore && state.actualTraitCount >= TRAIT_GOAL;
        const requiredUnlocks = state.members.filter(unit => unit.requiresUnlock).map(unit => unit.id);
        const qualifiesNow = qualifiesAtCurrentStars && requiredUnlocks.length === 0;
        const missingUnits = state.members.filter(unit => !unit.owned).map(unit => unit.id);
        return {
            units: state.members.map(unit => unit.id),
            slots: state.slots,
            populationLimit: context.populationLimit,
            gold: state.gold,
            acquisitionGold: state.acquisitionGold,
            missingUnits,
            traitCount: state.traitCount,
            actualTraitCount: state.actualTraitCount,
            collabCount: state.collabCount,
            tank: state.tank?.id || null,
            tankScore: state.tankValue,
            carry: carry?.id || null,
            carryScore: state.carryValues[carryBucket] || 0,
            carryType: carry?.damageType || null,
            carryClass: carry?.carryClass || null,
            carryUnlockRank: carry?.carryUnlockRank ?? null,
            unlockBurden: state.unlockBurden,
            activeTraits,
            unlocks: state.members.filter(unit => unit.unlock).map(unit => unit.id),
            requiredUnlocks,
            stars, requiredUpgrades, emblemAssignments,
            qualifies: hasCore && state.traitCount >= TRAIT_GOAL,
            qualifiesAtCurrentStars,
            qualifiesNow,
            canFieldNow: qualifiesNow && missingUnits.length === 0,
        };
    }

    function plan(data, inputIds, options = {}) {
        const context = prepare(data, inputIds, options);
        const { state: initial, requiredIssue, requiredInvalidIds } = makeRequiredSeed(context, options.requiredIds || []);
        const resultInfo = {
            requiredIssue,
            requiredInvalidIds,
            eligibleCollabCount: context.collabUnits.length,
            mode: context.mode,
            populationLimit: context.populationLimit,
        };
        if (requiredIssue) {
            return { lineups: [], bestEffort: [], searched: 0, bestTraitCount: 0, searchExhaustive: true, ...resultInfo };
        }
        const width = Math.max(12, Math.trunc(options.beamWidth) || 420);
        const limit = Math.max(1, Math.min(MAX_LINEUPS, Math.trunc(options.limit) || MAX_LINEUPS));
        const winners = new Map();
        const fallbacks = new Map();
        let beam = makeSeeds(context, initial).map(state => scoreState(context, state));
        let searchExhaustive = true;
        let searched = beam.length;
        let bestTraitCount = 0;
        for (const state of beam) consider(state);

        while (beam.length) {
            const children = [];
            const seen = new Set();
            for (const state of beam) {
                if (state.slots >= context.populationLimit) continue;
                for (const unit of context.units) {
                    if (!canAdd(context, state, unit)) continue;
                    const members = insertMember(state.members, unit);
                    const key = members.map(member => member.index).join(",");
                    if (seen.has(key)) continue;
                    seen.add(key);
                    const child = scoreState(context, addUnit(context, state, unit, members, key));
                    searched++;
                    consider(child);
                    if (child.slots < context.populationLimit) children.push(child);
                }
            }
            if (children.length > width) searchExhaustive = false;
            beam = selectBeam(children, width);
        }

        const lineups = chooseBoards(context, [...winners.values()].flat(), limit, true)
            .map(entry => makeLineup(context, entry.state, entry.carryBucket));
        const bestEffort = lineups.length ? [] : chooseBoards(context, [...fallbacks.values()].flat(), limit)
            .map(entry => makeLineup(context, entry.state, entry.carryBucket));
        return { lineups, bestEffort, searched, bestTraitCount, searchExhaustive, ...resultInfo };

        function consider(state) {
            if (state.tank && state.carriers.some(Boolean)) {
                bestTraitCount = Math.max(bestTraitCount, state.traitCount);
                record(context, state, winners, fallbacks);
            }
        }
    }

    function evaluate(data, unitIds, inputIds, options = {}) {
        return createEvaluator(data, inputIds, options)(unitIds);
    }

    function createEvaluator(data, inputIds, options = {}) {
        const context = prepare(data, inputIds, options);
        return (unitIds, override = {}) => {
            let state = { ...EMPTY_STATE, counts: new Uint8Array(context.traits.length) };
            for (const id of unitIds) {
                const unit = context.byId.get(id);
                if (!unit || !canAdd(context, state, unit)) throw new Error(`Champion cannot join this board: ${id}`);
                state = addUnit(context, state, unit, insertMember(state.members, unit), "");
            }
            scoreState(context, state);
            const carryType = override.carryType ?? options.carryType;
            const carryClass = override.carryClass ?? options.carryClass;
            let chosenBucket = -1;
            let chosenValue = 0;
            for (const [index, carry] of state.carriers.entries()) {
                if (!carry || (!context.requiredCarry &&
                    ((carryType && carry.damageType !== carryType) || (carryClass && carry.carryClass !== carryClass)))) continue;
                if (state.carryValues[index] > chosenValue) {
                    chosenBucket = index;
                    chosenValue = state.carryValues[index];
                }
            }
            return makeLineup(context, state, chosenBucket);
        };
    }

    const api = { plan, evaluate, createEvaluator, carryClassFor, isFeaturedFourCostCarry };
    if (typeof module === "object" && module.exports) module.exports = api;
    else root.TftPlanner = api;
})(typeof globalThis === "object" ? globalThis : this);
