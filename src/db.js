// src/db.js
import fs from "node:fs";
import path from "node:path";
import { createGameDate } from "./game/calendar.js";

const DATA_FILE = process.env.DB_PATH || path.resolve(process.cwd(), "data/db.json");
const players = new Map();
const npcStates = new Map();

function normalizePlayer(userId, raw = {}) {
  const maxEnergy = raw.maxEnergy ?? 100;
  const maxHp = raw.maxHp ?? 100;
  return {
    id: userId,
    name: null,
    alignment: null, // "Héros" | "Vilain" | "Neutre"
    powerId: null,
    mimickedPowerId: null,
    lastPerk: null,
    zone: "downtown",
    hp: maxHp,
    maxHp,
    energy: maxEnergy,
    maxEnergy,
    credits: 100,
    reputation: 0,
    cooldowns: {},
    gameDate: createGameDate(),
    setupStep: "name", // "name" | "alignment" | "power" | "done"
    ...raw,
    cooldowns: { ...(raw.cooldowns || {}) }
  };
}

function loadFromDisk() {
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    for (const [id, p] of Object.entries(parsed.players || {})) {
      players.set(Number.isNaN(Number(id)) ? id : Number(id), normalizePlayer(p.id ?? id, p));
    }
    for (const [id, s] of Object.entries(parsed.npcStates || {})) {
      npcStates.set(Number.isNaN(Number(id)) ? id : Number(id), s);
    }
  } catch (err) {
    console.error("DB load error:", err.message);
  }
}

function flushToDisk() {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    const tmpFile = `${DATA_FILE}.tmp`;
    const payload = {
      players: Object.fromEntries(players.entries()),
      npcStates: Object.fromEntries(npcStates.entries())
    };
    fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), "utf8");
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error("DB save error:", err.message);
  }
}

loadFromDisk();

export function getPlayer(userId) {
  if (!players.has(userId)) {
    players.set(userId, normalizePlayer(userId));
    flushToDisk();
  }
  return players.get(userId);
}

export function savePlayer(player) {
  if (!player || player.id == null) return;
  players.set(player.id, normalizePlayer(player.id, player));
  flushToDisk();
}

export function getNpcStateStore() {
  return npcStates;
}

export function saveNpcState(npcId, state) {
  npcStates.set(npcId, state);
  flushToDisk();
}
