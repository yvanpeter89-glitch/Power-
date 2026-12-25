import assert from "node:assert/strict";
import test from "node:test";
import { advanceGameDay, createGameDate, formatGameDate } from "../src/game/calendar.js";
import { powers, TOTAL_ZONES, getZone } from "../src/game/world.js";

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

  const zone = getZone("zone_499");
  assert.ok(zone.latitude >= -90 && zone.latitude <= 90);
  assert.ok(zone.longitude >= -180 && zone.longitude < 180);
  assert.equal(zone.exits.length, 3);
  assert.ok(zone.exits.every((exit) => getZone(exit).id !== zone.id));
});
