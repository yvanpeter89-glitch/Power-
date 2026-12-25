import fs from "node:fs";

export const zones = JSON.parse(fs.readFileSync("./data/zones.json", "utf8"));
export const events = JSON.parse(fs.readFileSync("./data/events.json", "utf8"));
export const powers = JSON.parse(fs.readFileSync("./data/powers.json", "utf8"));

export function getZone(zoneId) {
  return zones.find((z) => z.id === zoneId) || zones[0];
}

export function rollEvent() {
  return events[Math.floor(Math.random() * events.length)];
}
