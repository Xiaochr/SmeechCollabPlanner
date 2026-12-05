# TFT / Golden Spatula Collab Planner

[中文](README.md) · English

SmeechCollabPlanner uses TFT Set 19 rules and data from patch 19.1b to help you activate nine traits and unlock Smeech at level 9. It works on desktop and mobile and supports English and Chinese.

## Quick start

[Open the online planner](https://xiaochr.github.io/SmeechCollabPlanner/)

With Node.js 24 installed, run `node build.js` from the project root and open the generated `dist/index.html` in your browser. The standalone page includes the champion data, portraits, and solver for offline use.

1. Under **This game's Collab**, search for a champion or pick one directly from the pool. The pool contains the 55 champions found across 40 presets. Search and manual picks update the same suggestion list. Select a preset to fill in the full roster, or pick 4–5 champions manually.
2. Add required champions, emblems, or up to three extra team slots as needed. Duplicate emblems are supported. Turn off **Require active Collab** to skip the Collab picks and plan with your remaining settings.
3. Select **Find lineups**. **Fast setup** and **Strength first** show up to three boards each, prioritizing distinct Mage, Marksman, and Fighter carries. Cards list required upgrades and unlocks. Expand **Level-up route** for the full boards at levels 4, 6, 8, and 9.

## Planning rules

- **Fast setup** favors champions who are easy to find and inexpensive transitions. **Strength first** considers high-cost core champions, active traits, and overlap with popular 19.1b boards. Both favor carries who are available by default or easy to unlock.
- **Require active Collab** is on by default. Routes aim for 3 Collab at level 4, require it by level 6, and maintain it through the later stages. Temporary Collab champions can help fill the early boards.
- Only traits eligible for the Smeech unlock count toward the goal. K/DA counts star levels, and the target gold includes any required upgrades.

## Development

Run `node --test` from the project root. The build and tests use Node.js built-in modules. [Page and solver](src/) · [Build script](build.js) · [Tests](test/)

## Data and assets

The set data records its sources. Champion portraits and the Collab icon come from Riot Data Dragon. [Data and sources](data/set19.json) · [Riot Data Dragon documentation](https://developer.riotgames.com/docs/tft#data-dragon)

SmeechCollabPlanner uses assets owned by Riot Games under its “Legal Jibber Jabber” policy. Riot Games does not endorse or sponsor this project. [Riot Games asset policy](https://www.riotgames.com/en/legal)
