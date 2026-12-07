(() => {
  "use strict";

  const messages = {
    language: ["界面语言", "Interface language"],
    title: ["云顶/金铲铲合奏阵容规划器", "TFT / Golden Spatula Collab Lineup Planner"],
    settings: ["搜索条件", "Planning settings"],
    collab: ["本局合奏", "This game's Collab"],
    collabHint: ["搜索或点选棋子，下方会显示匹配的合奏预设。", "Search for or pick champions to see matching Collab presets below."],
    collabOptionalHint: ["合奏可选。已选棋子实际凑到档位时，合奏仍计入羁绊。", "Collab is optional. It still counts if the chosen champions reach its activation threshold."],
    requireCollab: ["必须激活合奏", "Require active Collab"],
    requireCollabHint: ["最迟 6 级开出 3 合奏。关闭后可跳过合奏名单。", "Reach 3 Collab by level 6. Turn off to skip Collab picks."],
    fastTransition: ["快速成型在 8 级转型", "Level 8 pivot for Fast setup"],
    fastTransitionHint: ["前期用低费主 C 过渡，8 级有合适的强势 4 费棋子时换主 C，优先本局合奏棋子。", "Start with a low-cost carry and pivot to a strong 4-cost carry at level 8 when available. Favor this game's Collab champions."],
    presetSuggestions: ["匹配的合奏预设", "Matching Collab presets"],
    presetMatches: ["匹配的合奏预设 · {0} 套", "{0} matching Collab presets"],
    presetSearchNoMatches: ["没有符合当前条件的预设。", "No presets match the current search and picks."],
    presetNoMatches: ["没有预设同时包含已选棋子。", "No preset contains all the selected champions."],
    presetNumber: ["组合 {0}", "Group {0}"],
    presetSelected: ["已选择组合 {0} · {1} 名棋子", "Selected group {0} · {1} champions"],
    presetCount: ["{0} 人预设", "{0}-champion preset"],
    searchChampion: ["搜索棋子名称", "Search champion names"],
    collabSearchLabel: ["按棋子名称搜索合奏棋子及预设", "Find Collab champions and presets by champion name"],
    candidates: ["合奏候选棋子", "Eligible Collab champions"],
    clear: ["清空", "Clear"],
    requiredUnits: ["必上棋子（可选）", "Required champions (optional)"],
    requiredSearch: ["搜索必上棋子", "Search for a required champion"],
    requiredCandidates: ["可指定上场的棋子", "Champions you can require"],
    requiredClear: ["清空必上棋子", "Clear required champions"],
    requiredCount: ["已指定 {0} 名", "{0} required"],
    requiredMark: ["必上", "Required"],
    requiredCarry: ["指定主 C", "Choose a carry"],
    autoCarry: ["自动推荐", "Recommend automatically"],
    pinnedCarry: ["{0} 主 C", "{0} carry"],
    invalidCarry: ["指定的主 C 必须是可担任输出的必上棋子。", "The chosen carry must be a required champion with a damage role."],
    strengthCarryCost: ["战力优先需要 8 级可用的 4 费及以下主 C。", "Strength first needs a carry that costs 4g or less and is available by level 8."],
    strengthCarryHint: ["改选可在 8 级使用的主 C，或切换到快速成型。", "Choose a carry available at level 8, or switch to Fast setup."],
    requiredUnavailable: ["有指定棋子无法参与 9 级解锁阵容。", "A required champion cannot join the level 9 unlock board."],
    requiredExclusive: ["{0}不能同时上场。", "{0} cannot be fielded together."],
    requiredCapacity: ["指定棋子占 {0} 人口，当前上限为 {1}。", "Required champions use {0} slots. The current limit is {1}."],
    requiredHint: ["返回输入，调整指定棋子或额外人口。", "Return to setup to adjust the required champions or extra slots."],
    backToSetup: ["返回选择", "Back to setup"],
    resultTabs: ["规划目标", "Planning goals"],
    fast: ["快速成型", "Fast setup"],
    strength: ["战力优先", "Strength first"],
    fastHint: ["优先能用低费强势主 C、主坦快速成型的阵容，并计入必要升星。", "Favor lineups with strong low-cost carries and tanks, including the cost of required upgrades."],
    strengthHint: ["围绕 8 级战力选阵容，优先使用强势 4 费主 C 和主坦。", "Prioritize strong 4-cost carries and tanks for level 8 boards."],
    options: ["纹章与额外人口", "Emblems and extra slots"],
    bonusSlots: ["额外人口", "Extra slots"],
    bonusHint: ["自然之力及战术家冠冕、斗篷、盾牌每件 +1 人口。", "Force of Nature and Tactician's Crown, Cape, or Shield each add one team slot."],
    chooseEmblem: ["选择纹章", "Choose an emblem"],
    addEmblem: ["添加", "Add"],
    emblemHint: ["可重复添加。分配时假定棋子有空装备格。", "Duplicates are allowed. The planner assumes item slots are available."],
    emblemCount: ["{0} 枚纹章", "{0} emblems"],
    increaseEmblem: ["再添加一枚{0}纹章", "Add one {0} Emblem"],
    decreaseEmblem: ["移除一枚{0}纹章", "Remove one {0} Emblem"],
    noEmblems: ["没有可选纹章", "No supported emblems"],
    unlockable: ["需先解锁", "Unlock required"],
    calculate: ["计算阵容", "Find lineups"],
    results: ["阵容推荐", "Recommended lineups"],
    startTitle: ["选好棋子就能开始", "Pick your Collab champions to start"],
    optionalStartTitle: ["可以开始计算", "Ready to find lineups"],
    startHint: ["查看主 C、主坦、购卡成本和分阶段过渡。", "See the carry, tank, purchase cost, and level-by-level route."],
    riotNotice: ["SmeechCollabPlanner 根据 Riot Games 的《Legal Jibber Jabber》政策使用 Riot Games 拥有的素材。Riot Games 未认可或赞助本项目。", "SmeechCollabPlanner was created under Riot Games’ “Legal Jibber Jabber” policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project."],
    selected: ["已选 {0} / 5", "{0} / 5 selected"],
    removeChampion: ["移除{0}", "Remove {0}"],
    matched: ["已匹配本局合奏组合。", "Matched this game's Collab group."],
    matchedExtra: ["已匹配 {0} 人组合，补全了 {1}。", "Matched a {0}-champion group and added {1}."],
    ambiguous: ["匹配到多组，按已选棋子计算。", "Multiple groups match. Planning with your picks."],
    mismatch: ["未匹配到预设组合。本次按你选的棋子计算。", "No preset matches. Planning with your picks."],
    noResults: ["没有找到对应棋子。", "No champions found."],
    cost: ["{0}费", "{0}g"],
    carry: ["主 C", "Carry"],
    tank: ["主坦", "Tank"],
    mage: ["法师", "Mage"],
    marksman: ["射手", "Marksman"],
    fighter: ["战士", "Fighter"],
    carryRole: ["{0}主 C", "{0} carry"],
    tankAndCarry: ["{0}主 C · {1}主坦", "{0} carry · {1} tank"],
    slots: ["{0}/{1} 人口", "{0}/{1} slots"],
    traitCount: ["{0} 个羁绊", "{0} traits"],
    conditionalTraits: ["{0}→{1} 羁绊", "{0} → {1} traits"],
    conditionalTitle: ["当前星级 {0} 羁绊，完成标注升星后 {1} 羁绊。", "{0} traits at current stars, {1} after the listed upgrades."],
    unique: ["专属羁绊", "Unique trait"],
    starTier: ["星级合计 {0}，激活 {1} 星档", "{0} total stars, {1}-star tier"],
    unitTier: ["当前计数 {0}，激活 {1} 档", "{0} trait count, tier at {1}"],
    targetGold: ["目标 {0} 金", "Target {0}g"],
    targetGoldTip: ["目标阵容的购卡费用，含必要升星。", "Shop cost of the target lineup, including required upgrades."],
    upgrade: ["升星后达成", "Upgrade required"],
    extraCopies: ["再买 {0} 张", "{0} more copies"],
    unlockedForPlan: ["本路线需先解锁", "Unlock prerequisites for this route"],
    emblemPlacements: ["纹章分配", "Emblem placements"],
    placeEmblem: ["{0}纹章给{1}", "{0} Emblem on {1}"],
    unusedEmblems: ["可留 {0} 枚纹章未分配。", "{0} emblems can be left unused."],
    route: ["成型路线", "Level-up route"],
    stage: ["{0} 级", "Level {0}"],
    stageTraits: ["{0} 合奏 · {1} 羁绊", "{0} Collab · {1} traits"],
    earlyShop: ["需较早找到 {0}", "Find {0} early"],
    carrySwap: ["换主 C · {0} → {1}", "Carry swap · {0} → {1}"],
    collabCarrySwap: ["换主 C · {0} → {1}（合奏）", "Carry swap · {0} → {1} (Collab)"],
    updated: ["条件已更新", "Settings updated"],
    updatedHint: ["重新计算查看新结果。", "Run the search again to see updated lineups."],
    insufficient: ["可上场的合奏棋子不足 3 名", "Fewer than 3 eligible Collab champions"],
    insufficientHint: ["请核对所选棋子，或直接点选本局合奏预设。", "Check your picks or choose this game's Collab preset."],
    earlyCollabUnavailable: ["未找到能在 6 级开出 3 合奏的路线", "No route activates 3 Collab by level 6"],
    earlyCollabHint: ["核对本局合奏名单，或关闭「必须激活合奏」。", "Check your Collab picks or turn off Require active Collab."],
    notFound: ["这次搜索未找到达标阵容", "This search found no qualifying lineups"],
    noPossible: ["当前条件下没有达标阵容", "No lineups qualify with these settings"],
    notFoundHint: ["核对本局名单，或调整纹章与人口。", "Check this game's picks, or adjust emblems or team slots."],
    resultsQualified: ["{0} 套达标方案", "{0} qualifying options"],
    resultsWithPrerequisites: ["{0} 套方案", "{0} options"],
    resultsFallback: ["{0} 套参考方案", "{0} alternatives"],
    fallbackNote: ["下列阵容供换牌参考。", "These boards are starting points for swaps."],
    missingClasses: ["本次搜索未找到这些主 C 职业的达标方案 · {0}", "No qualifying carry options found for {0}."],
    searching: ["正在搜索阵容", "Searching for lineups"],
    searchingHint: ["正在匹配羁绊、主力与阵容目标。", "Checking traits, core champions, and your planning goal."],
    error: ["计算出错", "Calculation failed"],
    errorHint: ["请重新计算，或重新打开网页。", "Run the search again or reopen the page."],
  };

  const find = (id) => document.getElementById(id);
  const data = JSON.parse(find("set-data").textContent);
  const portraits = JSON.parse(find("portraits-data")?.textContent || "{}");
  const champions = new Map(data.champions.map((unit) => [unit.id, unit]));
  const traits = new Map(data.traits.map((trait) => [trait.id, trait]));
  const collab = traits.get(data.collabTrait) || data.traits.find((trait) => trait.nameEn === "Collab");
  const groups = data.collabGroups || [];
  const presets = groups.map((ids, index) => ({ ids, index }));
  const collabCandidates = [...new Set(groups.flat())].map((id) => champions.get(id));
  const emblemTraits = data.traits.filter((trait) => trait.emblem);
  const selected = new Set();
  const required = new Set();
  const emblems = new Map();
  const excluded = new Set([data.smeechId, data.sonaId]);
  const requiredCandidates = data.champions.filter((unit) => !excluded.has(unit.id));
  const modes = ["fast", "strength"];
  const views = new Map();
  const emptyGlyph = find("results-fast").querySelector(".empty-glyph").cloneNode(true);
  const search = find("champion-search");
  const requiredSearch = find("required-search");
  const requiredCarrySelect = find("required-carry");
  const presetOptions = find("preset-options");
  const collabRequirement = find("require-collab");
  const fastTransition = find("fast-transition");
  const submit = find("submit");
  const emblemSelect = find("emblem-select");
  const slots = find("bonus-slots");
  let locale = "zh-CN";
  try {
    if (localStorage.getItem("tft-collab-language") === "en") locale = "en";
  } catch { /* Local storage may be unavailable for file URLs. */ }
  let activeMode = "fast";
  let selectedPreset = null;
  let requiredCarry = "";
  let worker;
  let request = 0;

  const copy = (key, ...params) => messages[key][locale === "en" ? 1 : 0]
    .replace(/\{(\d+)\}/g, (_, index) => params[index] ?? "");
  const displayName = (item) => locale === "en" ? item.nameEn || item.name : item.name;
  const unlockText = (unit) => locale === "en" ? unit.unlockEn || copy("unlockable") : unit.unlock;
  const sortName = (first, second) => displayName(first).localeCompare(displayName(second), locale);
  const byCost = (first, second) => first.cost - second.cost || sortName(first, second);
  const names = (ids) => ids.map((id) => displayName(champions.get(id))).join(locale === "en" ? ", " : "、");
  const normalize = (value) => value.toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");
  const includesQuery = (unit, query) => [unit.name, unit.nameEn, ...(unit.aliases || [])]
    .some((name) => normalize(name).includes(query));
  const languageButtons = { zh: "zh-CN", en: "en" };
  const carryClasses = ["mage", "marksman", "fighter"];

  function node(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value !== undefined) element.textContent = value;
    return element;
  }

  function avatar(unit) {
    const badge = node("span", "avatar");
    badge.dataset.cost = unit.cost;
    badge.setAttribute("aria-hidden", "true");
    const initials = locale === "en" ? [...unit.nameEn].slice(0, 2).join("") : [...unit.name].slice(0, 2).join("");
    badge.append(node("span", "avatar-fallback", initials));
    const source = portraits[unit.id] || unit.portrait || "";
    if (/^(https:\/\/|data:image\/(?:jpeg|png|webp|avif);base64,|assets\/)/i.test(source)) {
      const image = node("img");
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      image.referrerPolicy = "no-referrer";
      image.addEventListener("error", () => image.remove(), { once: true });
      image.src = source;
      badge.append(image);
    }
    return badge;
  }

  function presetsContaining(picks) {
    return presets.filter(({ ids }) => picks.every((id) => ids.includes(id)));
  }

  function matchGroup() {
    const picks = [...selected];
    if (selectedPreset !== null) {
      return { ids: groups[selectedPreset], matches: 1, added: [] };
    }
    if (picks.length < 4) return { ids: picks, matches: 0, added: [] };
    const matched = presetsContaining(picks);
    const ids = matched.length === 1 ? matched[0].ids : picks;
    return { ids, matches: matched.length, added: ids.filter((id) => !selected.has(id)) };
  }

  function invalidateResults() {
    request += 1;
    worker?.terminate();
    worker = undefined;
    for (const mode of modes) {
      if (views.has(mode)) views.set(mode, { title: "updated", description: "updatedHint" });
      renderMode(mode);
    }
    updateSelection();
  }

  function toggleChampion(unitId) {
    const firstPick = selected.size === 0 && !normalize(search.value);
    if (selected.has(unitId)) selected.delete(unitId);
    else if (selected.size < 5) selected.add(unitId);
    else return;
    selectedPreset = null;
    invalidateResults();
    renderChampions();
    renderPresets();
    if (firstPick) presetOptions.firstElementChild?.scrollIntoView({ block: "nearest" });
  }

  function toggleRequired(unitId) {
    if (required.has(unitId)) {
      required.delete(unitId);
      if (requiredCarry === unitId) requiredCarry = "";
    } else required.add(unitId);
    invalidateResults();
    renderRequired();
  }

  function renderRequiredCarry() {
    const eligible = [...required].map((id) => champions.get(id))
      .filter((unit) => ["physical", "magic"].includes(unit.damageType) && globalThis.TftPlanner.carryClassFor(unit))
      .sort(byCost);
    const automatic = node("option", "", copy("autoCarry"));
    automatic.value = "";
    requiredCarrySelect.replaceChildren(automatic, ...eligible.map((unit) => {
      const option = node("option", "", displayName(unit) + " · " + copy("cost", unit.cost));
      option.value = unit.id;
      return option;
    }));
    requiredCarrySelect.value = requiredCarry;
    find("required-carry-row").hidden = !eligible.length;
  }

  function requiredCapacity() {
    const occupied = [...required].reduce((slots, id) => slots + (champions.get(id).slots || 1), 0);
    return [occupied, 9 + Number(slots.value)];
  }

  function requiredValidation() {
    const groups = new Map();
    for (const id of required) {
      const group = champions.get(id).exclusiveGroup;
      if (!group) continue;
      if (groups.has(group)) return { type: "exclusive", ids: [groups.get(group), id] };
      groups.set(group, id);
    }
    const [occupied, limit] = requiredCapacity();
    return occupied > limit ? { type: "capacity" } : null;
  }

  function requiredMessage(type, ids) {
    if (type === "capacity") return { key: "requiredCapacity", args: requiredCapacity() };
    if (type === "exclusive" && ids?.length) return { key: "requiredExclusive", args: [names(ids)] };
    if (type === "carry") return { key: "invalidCarry", args: [] };
    if (type === "carryCost") return { key: "strengthCarryCost", args: [], hint: "strengthCarryHint" };
    return { key: "requiredUnavailable", args: [] };
  }

  function setWorkspaceStep(step) {
    find("planner-workspace").dataset.step = step;
    if (!globalThis.matchMedia?.("(max-width: 720px)").matches) return;
    const heading = find(step === "results" ? "results-heading" : "collab-heading");
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: "start" });
  }

  function costBadge(unit) {
    const badge = node("span", "cost", copy("cost", unit.cost));
    badge.dataset.cost = unit.cost;
    return badge;
  }

  function renderChampions(resetScroll = false) {
    renderChampionPool(find("champion-list"), search, collabCandidates, selected, toggleChampion, 5, resetScroll);
  }

  function renderRequired(resetScroll = false) {
    renderChampionPool(find("required-list"), requiredSearch, requiredCandidates, required, toggleRequired, Infinity, resetScroll);
  }

  function renderChampionPool(list, input, candidates, picked, toggle, limit, resetScroll) {
    const query = normalize(input.value);
    const scroll = list.scrollTop;
    const buttons = candidates.filter((unit) => includesQuery(unit, query)).sort(byCost).map((unit) => {
      const button = node("button");
      button.type = "button";
      button.dataset.unit = unit.id;
      button.disabled = picked.size >= limit && !picked.has(unit.id);
      button.setAttribute("aria-pressed", String(picked.has(unit.id)));
      button.title = locale === "en" ? unit.name : unit.nameEn;
      const info = node("span", "picker-info");
      info.append(node("span", "picker-name", displayName(unit)), costBadge(unit));
      button.append(avatar(unit), info);
      button.addEventListener("click", () => {
        toggle(unit.id);
        list.querySelector('[data-unit="' + unit.id + '"]')?.focus({ preventScroll: true });
      });
      return button;
    });
    list.replaceChildren(...(buttons.length ? buttons : [node("p", "list-message", copy("noResults"))]));
    list.scrollTop = resetScroll ? 0 : scroll;
  }

  function renderSelected(container, choices, remove, input) {
    const pills = [...choices].map((id) => {
      const unit = champions.get(id);
      const button = node("button");
      button.type = "button";
      button.setAttribute("aria-label", copy("removeChampion", displayName(unit)));
      const mark = node("span", "remove", "×");
      mark.setAttribute("aria-hidden", "true");
      button.append(avatar(unit), node("span", "", displayName(unit)), mark);
      button.addEventListener("click", () => {
        remove(id);
        input.focus();
      });
      return button;
    });
    container.replaceChildren(...pills);
  }

  function updateSelection() {
    find("collab-hint").textContent = copy(collabRequirement.checked ? "collabHint" : "collabOptionalHint");
    find("selection-count").textContent = selectedPreset === null ? copy("selected", selected.size) : copy("presetCount", selected.size);
    find("clear").disabled = selected.size === 0 && !search.value;
    renderSelected(find("selected"), selected, toggleChampion, search);
    renderSelected(find("required-selected"), required, toggleRequired, requiredSearch);
    renderRequiredCarry();
    const requiredCount = required.size ? copy("requiredCount", required.size) : "";
    find("required-count").textContent = requiredCarry
      ? requiredCount + " · " + copy("pinnedCarry", names([requiredCarry]))
      : requiredCount;
    find("required-clear").disabled = !required.size && !requiredSearch.value;
    const match = matchGroup();
    const message = find("group-status");
    let note = "";
    if (selectedPreset !== null) note = copy("presetSelected", selectedPreset + 1, match.ids.length);
    else if (match.added.length) note = copy("matchedExtra", match.ids.length, names(match.added));
    else if (match.matches === 1) note = copy("matched");
    else if (match.matches > 1) note = copy("ambiguous");
    message.hidden = !note;
    message.classList.toggle("uncertain", match.matches > 1);
    message.textContent = note;
    const validation = requiredValidation();
    const requiredStatus = find("required-status");
    const error = validation ? requiredMessage(validation.type, validation.ids) : null;
    requiredStatus.hidden = !error;
    requiredStatus.textContent = error ? copy(error.key, ...error.args) : "";
    submit.disabled = (collabRequirement.checked && selected.size < 4) ||
      Boolean(error) || [...views.values()].some((view) => view.loading);
  }

  function settingsLabels() {
    const modifiers = [];
    if (+slots.value) modifiers.push("+" + slots.value);
    if (emblems.size) modifiers.push(copy("emblemCount", emblemCount()));
    find("board-modifiers").textContent = modifiers.join(" · ");
  }

  function selectPreset(index) {
    selectedPreset = index;
    selected.clear();
    groups[index].forEach((id) => selected.add(id));
    search.value = "";
    invalidateResults();
    renderChampions(true);
    renderPresets();
  }

  function presetCard({ ids, index }, isHighlighted) {
    const option = node("button", "preset-option");
    option.type = "button";
    option.dataset.preset = index;
    const caption = copy("presetNumber", index + 1);
    option.setAttribute("aria-label", caption + ", " + names(ids));
    const heading = node("span", "preset-heading");
    heading.append(
      node("span", "preset-number", caption),
      node("span", "preset-size", copy("presetCount", ids.length))
    );
    const members = node("span", "preset-members");
    for (const id of ids) {
      const unit = champions.get(id);
      const highlighted = isHighlighted(unit);
      const label = node("span", highlighted ? "preset-member is-match" : "preset-member");
      label.title = displayName(unit);
      label.append(avatar(unit), node(highlighted ? "mark" : "span", "preset-member-name", displayName(unit)));
      members.append(label);
    }
    option.append(heading, members);
    option.addEventListener("click", () => {
      selectPreset(index);
      find("collab-heading").focus();
    });
    return option;
  }

  function renderPresets() {
    const query = normalize(search.value);
    const picks = selectedPreset === null ? [...selected] : [];
    const showSuggestions = Boolean(query || picks.length);
    const matchesPicks = showSuggestions ? presetsContaining(picks) : [];
    const matchesQuery = (unit) => Boolean(query && includesQuery(unit, query));
    const matches = query ? matchesPicks.filter(({ ids }) => ids.some((id) => matchesQuery(champions.get(id)))) : matchesPicks;
    const status = find("preset-status");
    let statusText = "";
    if (matches.length) statusText = copy("presetMatches", matches.length);
    else if (!matchesPicks.length && picks.length >= 4) statusText = copy("mismatch");
    else if (query) statusText = copy("presetSearchNoMatches");
    else if (picks.length) statusText = copy("presetNoMatches");
    status.hidden = !statusText;
    status.textContent = statusText;
    status.classList.toggle("uncertain", showSuggestions && !matches.length);
    presetOptions.hidden = !matches.length;
    presetOptions.replaceChildren(...matches.map((preset) => {
      const row = node("li");
      row.append(presetCard(preset, (unit) => picks.includes(unit.id) || matchesQuery(unit)));
      return row;
    }));
    presetOptions.scrollTop = 0;
  }

  function emblemCount() {
    return [...emblems.values()].reduce((sum, count) => sum + count, 0);
  }

  function renderEmblemOptions() {
    const selectedValue = emblemSelect.value;
    const placeholder = node("option", "", copy(emblemTraits.length ? "chooseEmblem" : "noEmblems"));
    placeholder.value = "";
    emblemSelect.replaceChildren(placeholder, ...emblemTraits.slice().sort(sortName).map((trait) => {
      const option = node("option", "", displayName(trait));
      option.value = trait.id;
      return option;
    }));
    emblemSelect.value = selectedValue;
    if (!emblemSelect.value) emblemSelect.value = "";
    emblemSelect.disabled = !emblemTraits.length;
  }

  function adjustEmblem(id, change) {
    if (!id || (change > 0 && emblemCount() >= 36)) return;
    const count = (emblems.get(id) || 0) + change;
    if (count > 0) emblems.set(id, count);
    else emblems.delete(id);
    settingsLabels();
    invalidateResults();
    renderEmblems();
  }

  function renderEmblems() {
    find("emblem-add").disabled = !emblemSelect.value || emblemCount() >= 36;
    const list = find("emblem-list");
    const chips = [...emblems].map(([id, count]) => {
      const name = displayName(traits.get(id));
      const chip = node("div", "emblem-chip");
      const remove = node("button", "", "−");
      const add = node("button", "", "+");
      remove.type = add.type = "button";
      remove.dataset.emblemRemove = add.dataset.emblemMore = id;
      add.disabled = emblemCount() >= 36;
      remove.setAttribute("aria-label", copy("decreaseEmblem", name));
      add.setAttribute("aria-label", copy("increaseEmblem", name));
      remove.addEventListener("click", () => {
        adjustEmblem(id, -1);
        (list.querySelector('[data-emblem-remove="' + id + '"]') || emblemSelect).focus({ preventScroll: true });
      });
      add.addEventListener("click", () => {
        adjustEmblem(id, 1);
        list.querySelector('[data-emblem-more="' + id + '"]')?.focus({ preventScroll: true });
      });
      chip.append(node("span", "", name + " × " + count), remove, add);
      return chip;
    });
    list.replaceChildren(...chips);
  }

  function drawUnit(id, lineup, assigned, requiredIds) {
    const unit = champions.get(id);
    const isCarry = id === lineup.carry;
    const isTank = id === lineup.tank;
    const starLevel = lineup.stars?.[id];
    const onCollab = assigned.has(id);
    const tile = node("div", "unit" + (isCarry ? " carry" : "") + (isTank ? " tank" : ""));
    tile.dataset.cost = unit.cost;
    const caption = node("div", "unit-caption");
    caption.append(costBadge(unit));
    if (isCarry) caption.append(node("span", "", copy("carry")));
    if (isTank) caption.append(node("span", "", copy("tank")));
    if (onCollab) caption.append(node("span", "collab", displayName(collab)));
    if (requiredIds.includes(id)) caption.append(node("span", "", copy("requiredMark")));
    if (starLevel > 1) caption.append(node("span", "stars", starLevel + "★"));
    tile.title = unit.traits.map((id) => displayName(traits.get(id)))
      .concat(onCollab && !unit.traits.includes(collab?.id) ? [displayName(collab)] : []).join(" · ");
    tile.append(avatar(unit), node("span", "unit-name", displayName(unit)), caption);
    return tile;
  }

  function drawTrait(active) {
    const trait = traits.get(active.id);
    const isCollab = active.id === collab?.id;
    const unique = !active.countsForGoal;
    const chip = node("span", "trait" + (isCollab ? " collab" : "") + (unique ? " unique" : ""));
    const starTrait = trait.rule === "stars";
    chip.append(node("b", "", active.threshold + (starTrait ? "★" : "")), node("span", "", displayName(trait)));
    chip.title = unique ? copy("unique") : copy(starTrait ? "starTier" : "unitTier", active.count, active.threshold);
    return chip;
  }

  function drawRouteUnit(id, step) {
    const unit = champions.get(id);
    const chip = node("span", "route-unit");
    chip.append(avatar(unit), node("span", "route-unit-name", displayName(unit)));
    if (id === step.carry) chip.append(node("span", "route-unit-role", copy("carry")));
    if (id === step.tank) chip.append(node("span", "route-unit-role", copy("tank")));
    return chip;
  }

  function drawRoute(route, initiallyOpen) {
    const detail = node("details", "lineup-detail lineup-route");
    detail.open = initiallyOpen;
    const steps = node("ol", "route-steps");
    for (const step of route.milestones) {
      const row = node("li", "route-step");
      const stage = node("div", "route-stage");
      const current = step.actualTraitCount ?? step.traitCount;
      const projected = step.traitCount;
      const traitTotal = current < projected ? current + "→" + projected : projected;
      const stageTraits = node("span", "", step.collabCount
        ? copy("stageTraits", step.collabCount, traitTotal)
        : copy("traitCount", traitTotal));
      if (current < projected) stageTraits.title = copy("conditionalTitle", current, projected);
      stage.append(node("strong", "", copy("stage", step.level)), stageTraits);
      const earlyShop = route.collabShopRequirements?.find((entry) => entry.level === step.level);
      if (earlyShop) stage.append(node("span", "route-early-shop", copy("earlyShop", names(earlyShop.ids))));
      const board = node("div");
      const swap = route.transition;
      if (swap?.level === step.level) {
        const label = swap.collab ? "collabCarrySwap" : "carrySwap";
        board.append(node("p", "route-transition", copy(label, names([swap.fromCarry]), names([swap.toCarry]))));
      }
      const roster = node("div", "route-roster");
      roster.append(...step.units.map((id) => drawRouteUnit(id, step)));
      board.append(roster);
      row.append(stage, board);
      steps.append(row);
    }
    detail.append(node("summary", "", copy("route")), steps);
    return detail;
  }

  function drawLineup(lineup, match, settings, route, index) {
    const assigned = new Set(match.ids);
    const card = node("article", "lineup");
    card.dataset.carryClass = lineup.carryClass;
    const header = node("div", "lineup-header");
    const title = node("h3", "", copy("tankAndCarry", names([lineup.carry]), names([lineup.tank])));
    const labels = node("div", "lineup-labels");
    const actual = lineup.actualTraitCount ?? lineup.traitCount;
    const projected = lineup.traitCount;
    const needsStars = actual < projected;
    const score = node("span", "lineup-label lineup-score" + (actual < 9 ? " short" : ""),
      needsStars ? copy("conditionalTraits", actual, projected) : copy("traitCount", projected));
    if (needsStars) score.title = copy("conditionalTitle", actual, projected);
    const gold = node("span", "lineup-label lineup-gold", copy("targetGold", lineup.acquisitionGold ?? lineup.gold));
    gold.title = copy("targetGoldTip");
    labels.append(score, gold);
    if (carryClasses.includes(lineup.carryClass)) {
      labels.append(node("span", "lineup-label lineup-class", copy("carryRole", copy(lineup.carryClass))));
    }
    const populationLimit = lineup.populationLimit ?? (9 + settings.extraSlots);
    if (lineup.slots !== 9 || populationLimit !== 9) {
      labels.append(node("span", "lineup-label lineup-population", copy("slots", lineup.slots, populationLimit)));
    }
    header.append(title, labels);

    const roster = node("div", "roster");
    const sorted = [...lineup.units].sort((first, second) => {
      const order = (id) => id === lineup.carry ? 0 : id === lineup.tank ? 1 : assigned.has(id) ? 2 : 3;
      return order(first) - order(second) || byCost(champions.get(first), champions.get(second));
    });
    roster.append(...sorted.map((id) => drawUnit(id, lineup, assigned, settings.requiredIds)));
    const active = node("div", "traits");
    const ordered = [...lineup.activeTraits].sort((first, second) => {
      const order = (trait) => !trait.countsForGoal ? 2 : trait.id === collab?.id ? 0 : 1;
      return order(first) - order(second) || sortName(traits.get(first.id), traits.get(second.id));
    });
    active.append(...ordered.map(drawTrait));
    card.append(header, roster, active);

    if (lineup.requiredUpgrades?.length) {
      const upgrades = lineup.requiredUpgrades.map(({ id, stars, copies }) => {
        return names([id]) + " " + stars + "★" + (copies > 0 ? " (" + copy("extraCopies", copies) + ")" : "");
      });
      card.append(node("p", "lineup-prereq", copy("upgrade") + " · " + upgrades.join(locale === "en" ? ", " : "、")));
    }
    if (lineup.emblemAssignments?.length || settings.emblems.length) {
      const row = node("div", "lineup-utility");
      row.append(node("span", "utility-label", copy("emblemPlacements")));
      const assignment = lineup.emblemAssignments || [];
      const items = assignment.map(({id, unitId}) => copy("placeEmblem", displayName(traits.get(id)), names([unitId])));
      const unused = settings.emblems.length - assignment.length;
      if (unused > 0) items.push(copy("unusedEmblems", unused));
      row.append(node("span", "", items.join(" · ")));
      card.append(row);
    }
    if (route?.milestones.length) card.append(drawRoute(route, index === 0));
    const routeUnlocks = route?.milestones.flatMap((step) => step.requiredUnlocks || []) || [];
    const requiredUnlocks = [...new Set([...(lineup.requiredUnlocks ?? lineup.unlocks ?? []), ...routeUnlocks])];
    if (requiredUnlocks?.length) {
      const detail = node("details", "lineup-detail");
      const units = requiredUnlocks.map((id) => champions.get(id));
      detail.append(node("summary", "", copy("unlockedForPlan") + " · " + names(requiredUnlocks)));
      const list = node("ul");
      list.append(...units.map((unit) => node("li", "", displayName(unit) + " · " + unlockText(unit))));
      detail.append(list);
      card.append(detail);
    }
    return card;
  }

  function updateResultSummary() {
    const view = views.get(activeMode);
    const count = find("result-count");
    count.hidden = !view?.options?.length;
    const type = view?.options?.some(({lineup}) => !lineup.qualifiesNow) ? "resultsWithPrerequisites" : "resultsQualified";
    count.textContent = count.hidden ? "" : copy(view.result.lineups.length ? type : "resultsFallback", view.options.length);
    const startTitle = collabRequirement.checked ? "startTitle" : "optionalStartTitle";
    find("status").textContent = count.textContent || copy(view?.title || startTitle, ...(view?.titleArgs || []));
  }

  function renderMode(mode) {
    const view = views.get(mode);
    const results = find("results-" + mode);
    results.setAttribute("aria-busy", String(Boolean(view?.loading)));
    if (!view?.options?.length) {
      const empty = node("div", view?.loading ? "empty loading" : "empty");
      const startTitle = collabRequirement.checked ? "startTitle" : "optionalStartTitle";
      empty.append(
        emptyGlyph.cloneNode(true),
        node("h3", "", copy(view?.title || startTitle, ...(view?.titleArgs || []))),
        node("p", "", copy(view?.description || "startHint"))
      );
      results.replaceChildren(empty);
      if (mode === activeMode) updateResultSummary();
      return;
    }
    const {result, match, settings, options} = view;
    const modeHint = mode === "strength" ? "strengthHint" : settings.fastTransition ? "fastTransitionHint" : "fastHint";
    results.replaceChildren(node("p", "result-note search-mode", copy(modeHint)));
    if (!result.lineups.length) {
      const title = result.searchExhaustive ? "noPossible" : "notFound";
      const detail = settings.requireCollab && result.eligibleCollabCount < 3 ? copy("insufficient") + " · " : "";
      results.append(node("p", "result-note warning", copy(title) + " · " + detail + copy("fallbackNote")));
    } else if (!settings.requiredCarry) {
      const classes = new Set(options.map(({lineup}) => lineup.carryClass));
      const missing = carryClasses.filter((className) => !classes.has(className)).map((className) => copy(className));
      if (missing.length) {
        results.append(node("p", "result-note", copy("missingClasses", missing.join(locale === "en" ? ", " : "、"))));
      }
    }
    results.append(...options.map(({lineup, route}, index) => drawLineup(lineup, match, settings, route, index)));
    if (mode === activeMode) updateResultSummary();
  }

  function selectTab(mode, focus = false) {
    activeMode = mode;
    for (const id of modes) {
      const selected = id === mode;
      const tab = find("tab-" + id);
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute("aria-selected", String(selected));
      find("panel-" + id).hidden = !selected;
    }
    if (focus) find("tab-" + mode).focus();
    updateResultSummary();
  }

  function prepareResult(result, match, settings) {
    if (result.requiredIssue) {
      const message = requiredMessage(result.requiredIssue, result.requiredInvalidIds);
      return { title: message.key, titleArgs: message.args, description: message.hint || "requiredHint" };
    }
    const lineups = result.lineups.length ? result.lineups : result.bestEffort || [];
    if (!lineups.length) {
      return settings.requireCollab && result.eligibleCollabCount < 3
        ? { title: "insufficient", description: "insufficientHint" }
        : { title: "notFound", description: "notFoundHint" };
    }
    const options = lineups.flatMap((lineup) => {
      const route = globalThis.TftRoute.build(data, lineup, match.ids, settings);
      if (settings.requireCollab && !route.collabDeadlineMet) return [];
      return [{ lineup, route }];
    });
    if (!options.length) {
      return { title: "earlyCollabUnavailable", description: "earlyCollabHint" };
    }
    return { result, match, settings, options };
  }

  function solve() {
    if (submit.disabled) return;
    const match = matchGroup();
    const settings = {
      includeLocked: true,
      requireCollab: collabRequirement.checked,
      fastTransition: fastTransition.checked,
      requiredIds: [...required],
      requiredCarry,
      emblems: [...emblems].flatMap(([id, count]) => Array(count).fill(id)),
      extraSlots: Number(slots.value),
    };
    const current = ++request;
    const order = [activeMode, modes.find((mode) => mode !== activeMode)];
    for (const mode of order) {
      views.set(mode, { title: "searching", description: "searchingHint", loading: true });
      renderMode(mode);
    }
    updateSelection();
    setWorkspaceStep("results");

    function complete({mode, result, error}) {
      if (request !== current || !views.get(mode)?.loading) return;
      try {
        if (!result) throw new Error(error);
        views.set(mode, prepareResult(result, match, {...settings, mode}));
      } catch (failure) {
        views.set(mode, { title: "error", description: "errorHint" });
        console.error(failure);
      }
      if (order.every((id) => !views.get(id).loading)) {
        worker?.terminate();
        worker = undefined;
      }
      renderMode(mode);
      updateSelection();
    }

    function solveOnPage() {
      if (request !== current) return;
      const mode = order.find((id) => views.get(id)?.loading);
      if (!mode) return;
      setTimeout(() => {
        if (request !== current || !views.get(mode)?.loading) return;
        try {
          complete({mode, result: globalThis.TftPlanner.plan(data, match.ids, {...settings, mode})});
        } catch (error) {
          complete({mode, error: String(error)});
        }
        solveOnPage();
      }, 30);
    }

    let url;
    try {
      const workerScript = find("planner-source").textContent + [
        "",
        "self.onmessage = ({data: [set, ids, options, modes]}) => {",
        "  for (const mode of modes) {",
        "    try { self.postMessage({mode, result: self.TftPlanner.plan(set, ids, {...options, mode})}); }",
        "    catch (error) { self.postMessage({mode, error: String(error)}); }",
        "  }",
        "};",
      ].join("\n");
      url = URL.createObjectURL(new Blob([workerScript], { type: "text/javascript" }));
      worker = new Worker(url);
      worker.onmessage = (event) => complete(event.data);
      worker.onerror = (event) => {
        event.preventDefault();
        if (request !== current) return;
        worker?.terminate();
        worker = undefined;
        solveOnPage();
      };
      worker.postMessage([data, match.ids, settings, order]);
    } catch {
      worker?.terminate();
      worker = undefined;
      solveOnPage();
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }

  function renderLocale() {
    document.documentElement.lang = locale;
    document.title = copy("title");
    for (const element of document.querySelectorAll("[data-text]")) element.textContent = copy(element.dataset.text);
    for (const element of document.querySelectorAll("[data-label]")) element.setAttribute("aria-label", copy(element.dataset.label));
    for (const element of document.querySelectorAll("[data-placeholder]")) element.placeholder = copy(element.dataset.placeholder);
    for (const [id, value] of Object.entries(languageButtons)) find("lang-" + id).setAttribute("aria-pressed", String(locale === value));
    renderChampions();
    renderRequired();
    renderPresets();
    renderEmblemOptions();
    renderEmblems();
    settingsLabels();
    updateSelection();
    for (const mode of modes) renderMode(mode);
    selectTab(activeMode);
  }

  function shouldHandleEnter(event) {
    return event.key === "Enter" && !event.isComposing && event.keyCode !== 229;
  }

  for (const [id, value] of Object.entries(languageButtons)) {
    find("lang-" + id).addEventListener("click", () => {
      locale = value;
      try { localStorage.setItem("tft-collab-language", value); } catch { /* Optional persistence. */ }
      renderLocale();
    });
  }
  for (const mode of modes) {
    find("tab-" + mode).addEventListener("click", () => selectTab(mode));
  }
  find("result-tabs").addEventListener("keydown", (event) => {
    const alternate = modes.find((mode) => mode !== activeMode);
    const next = {
      ArrowLeft: alternate, ArrowRight: alternate, Home: modes[0], End: modes[modes.length - 1],
    }[event.key];
    if (!next) return;
    event.preventDefault();
    selectTab(next, true);
  });
  slots.addEventListener("change", () => {
    settingsLabels();
    invalidateResults();
  });
  collabRequirement.addEventListener("change", invalidateResults);
  fastTransition.addEventListener("change", invalidateResults);
  requiredCarrySelect.addEventListener("change", () => {
    requiredCarry = requiredCarrySelect.value;
    invalidateResults();
  });
  emblemSelect.addEventListener("change", renderEmblems);
  find("emblem-add").addEventListener("click", () => adjustEmblem(emblemSelect.value, 1));
  search.addEventListener("input", renderPresets);
  search.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" || event.isComposing || event.keyCode === 229) return;
    const firstPreset = presetOptions.querySelector("button");
    if (!firstPreset) return;
    event.preventDefault();
    firstPreset.focus();
  });
  function bindChampionFilter(input, listId, render, toggle) {
    input.addEventListener("input", () => {
      render(true);
      updateSelection();
    });
    input.addEventListener("keydown", (event) => {
      if (!shouldHandleEnter(event) || !input.value.trim()) return;
      event.preventDefault();
      const list = find(listId);
      const visible = list.querySelectorAll("button:not(:disabled)");
      if (visible.length === 1) {
        input.value = "";
        list.scrollTop = 0;
        toggle(visible[0].dataset.unit);
      } else visible[0]?.focus();
    });
  }
  bindChampionFilter(search, "champion-list", renderChampions, toggleChampion);
  bindChampionFilter(requiredSearch, "required-list", renderRequired, toggleRequired);
  find("required-clear").addEventListener("click", () => {
    required.clear();
    requiredCarry = "";
    requiredSearch.value = "";
    invalidateResults();
    renderRequired(true);
    requiredSearch.focus();
  });
  find("clear").addEventListener("click", () => {
    selectedPreset = null;
    selected.clear();
    search.value = "";
    invalidateResults();
    renderChampions(true);
    renderPresets();
    search.focus();
  });
  find("setup-form").addEventListener("submit", (event) => {
    event.preventDefault();
    solve();
  });
  find("back-to-setup").addEventListener("click", () => setWorkspaceStep("setup"));

  find("version").textContent = "S" + data.set + " · " + data.patch;
  renderLocale();
})();
