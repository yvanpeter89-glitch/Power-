import assert from "node:assert/strict";
import test from "node:test";
import { advanceGameDay, createGameDate, formatGameDate } from "../src/game/calendar.js";
import { resolveTurn } from "../src/game/combat.js";
import { getZoneNpcs } from "../src/game/npcs.js";
import { powers, TOTAL_ZONES, getZone, getZones } from "../src/game/world.js";
import { useWorldPower } from "../src/game/world-powers.js";

test("calendar advances across month, year, and leap-year boundaries", () => {
  const player = { gameDate: { day: 28, month: 2, year: 2024 } };
  advanceGameDay(player);
  assert.deepEqual(player.gameDate, { day: 29, month: 2, year: 2024 });
  advanceGameDay(player, 2);
  assert.deepEqual(player.gameDate, { day: 2, month: 3, year: 2024 });
  player.gameDate = { day: 31, month: 12, year: 2024 };
  advanceGameDay(player);
  assert.equal(formatGameDate(player.gameDate), "01/01/2025");
});

test("calendar initialization and display use day/month/year", () => {
  assert.deepEqual(createGameDate(new Date("2025-04-09T23:00:00-07:00")), {
    day: 10,
    month: 4,
    year: 2025
  });
  assert.equal(formatGameDate({ day: 3, month: 7, year: 2026 }), "03/07/2026");
});

test("world keeps 50 powers and generates navigable globe coordinates", () => {
  assert.equal(powers.length, 50);
  assert.equal(TOTAL_ZONES, 500);
  const zones = getZones();
  assert.equal(zones.length, TOTAL_ZONES);
  assert.ok(zones.every((item) => item.latitude >= -90 && item.latitude <= 90));

  const zone = getZone("zone_499");
  assert.ok(zone.latitude >= -90 && zone.latitude <= 90);
  assert.ok(zone.longitude >= -180 && zone.longitude < 180);
  assert.equal(zone.exits.length, 3);
  assert.ok(zone.exits.every((exit) => getZone(exit).id !== zone.id));
});

test("powers can target a visible NPC and reject targets from another zone", () => {
  const zoneId = "zone_12";
  const [npc] = getZoneNpcs(zoneId);
  const telepathy = powers.find((power) => power.id === "telepathy");
  const player = { energy: 100, credits: 0 };

  const result = useWorldPower(player, telepathy, zoneId, npc.id);
  assert.equal(result.ok, true);
  assert.match(result.text, new RegExp(npc.name));
  assert.equal(player.energy, 100 - telepathy.energyCost);

  const otherZoneNpc = getZoneNpcs("zone_13").find((candidate) => candidate.id !== npc.id);
  const energyBeforeInvalidTarget = player.energy;
  const invalidResult = useWorldPower(player, telepathy, zoneId, otherZoneNpc.id);
  assert.equal(invalidResult.ok, false);
  assert.equal(player.energy, energyBeforeInvalidTarget);
});

test("combat turns spend energy only when sufficient", () => {
  const player = { energy: 0 };
  const power = powers.find((candidate) => candidate.id === "telekinesis");
  const failedTurn = resolveTurn(player, power, 60);
  assert.equal(failedTurn.enemyHp, 60);
  assert.equal(player.energy, 0);
  assert.match(failedTurn.log, /Pas assez/);

  player.energy = power.energyCost;
  const turn = resolveTurn(player, power, 60);
  assert.ok(turn.enemyHp < 60);
  assert.equal(player.energy, 0);
});
