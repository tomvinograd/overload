# Overload

Play or install: https://tomvinograd.github.io/overload/

A fast online game for 2 to 8 pilots (or one against the computer). You sit in the cockpit of a ship; every task on the console has a timer, and missing one costs one of your 3 lives. Parts of the console break off and float away. A loose part is no task: drag it back when a task needs it, or before. A game is 20-second rounds with a short break between them. In the break each pilot picks an attack: easy, medium or hard. In the next round blue tasks of that difficulty appear; they are optional, and finishing one sends the attack to a rival. Red tasks with a heart must be done, also those a rival sent: a miss costs a life. The last pilot flying wins.

- `docs/index.html` is the whole game in one file. It also runs when opened from disk.
- `src/engine.js` rules and pace, `src/cockpit.js` 3D view and controls, `src/net.js` rooms, `src/main.js` screens, `src/audio.js` sound.
- "Find a rival" uses one shared room, the hall: everyone with the menu open hears who is looking, and two who look get a room of their own.
- Rooms use free public MQTT relays (EMQX, HiveMQ); messages are encrypted with a key made from the room number. `?relay=wss://...` uses another relay.
- `docs/` is the site (GitHub Pages) and an installable web app; `src/sw.js` keeps it on the device. `tools/icons.mjs` draws the icon.
- Single player: practice (`Practice` in `src/engine.js`: every task in turn, one picked task, or all together; a miss costs nothing) or the computer at three levels.
- Asteroid flight: free 3D flight with a cabin, a horizon, a radar. A green planet is always below, so up and down are clear, and a sign shows when the ship is upside down. The controls are part of the 3D cabin: the stick steers (dragging on the window works too; on a computer also the keys), and Boost is the only button. Rules in `src/flight.js`, picture in `src/sky.js`, screen in `src/main.js`. A crash costs one of 3 lives, a blue ring gives one back. `node tests/flight.mjs port|small|land|tiny|desk|drag`, and `node tests/flight-pace.mjs` `[level]` shows how long each level lasts, also for tricks such as circling.
- Campaign, "The Long Night": the story and the flights are in `src/story.js`, the rules of a flight in `Story` in `src/engine.js`. Eight chapters, two endings; progress is kept on the device. `node tests/story.mjs port|small|land|desk start|end`, and `node tests/story-pace.mjs` shows how hard each flight is.
- The version number in the menu is the number of the commit a build goes into, so build right before each commit. `docs/version.json` tells open games whether they are up to date.
- Build: `npm install`, `npm run build`. Tests: `npm test`, `node tests/play.mjs mouse|touch|land`, `node tests/practice.mjs port|small|land|desk`, `node tests/duel.mjs [2-8|real]`, `node tests/match.mjs` (finding a rival), `node tests/crowd.mjs desk|land|port` (a full room), `node tests/looks.mjs desk|land|port`. Run at most two or three browser tests at a time; more slows the pages and fails them.
