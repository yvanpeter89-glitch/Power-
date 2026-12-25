import { createGameDate } from "./game/calendar.js";

const players = new Map();

export function getPlayer(userId) {
  if (!players.has(userId)) {
    players.set(userId, {
      id: userId,
      name: null,
      alignment: null, // "Héros" | "Vilain" | "Neutre"
      powerId: null,
      mimickedPowerId: null,
      lastPerk: null,
      zone: "downtown",
      energy: 100,
      maxEnergy: 100,
      credits: 100,
      reputation: 0,
      combat: null,
      gameDate: createGameDate(),
      setupStep: "name" // "name" | "alignment" | "power" | "done"
    });
  }
  return players.get(userId);
}

export function savePlayer(player) {
  players.set(player.id, player);
}
