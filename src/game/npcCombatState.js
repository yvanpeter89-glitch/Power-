// src/game/npcCombatState.js
import { getNpcStateStore, saveNpcState } from "../db.js";

const DEFAULT_RESPAWN_MS = 1000 * 60 * 30; // 30 minutes par défaut

function normalizeEntry(npc, raw = null) {
  const maxHp = npc?.maxHp ?? npc?.hp ?? raw?.maxHp ?? 100;
  return {
    hp: raw?.hp ?? npc?.hp ?? maxHp,
    maxHp,
    status: raw?.status ?? null,
    koAt: raw?.koAt ?? null
  };
}

export function getNpcCombat(npc, { respawnAfterMs = DEFAULT_RESPAWN_MS } = {}) {
  if (!npc || npc.id == null) {
    return { hp: 100, maxHp: 100, status: null, koAt: null };
  }

  const store = getNpcStateStore();
  const key = npc.id;
  let entry = store.get(key);

  if (!entry) {
    entry = normalizeEntry(npc);
    saveNpcState(key, entry);
    return entry;
  }

  // Réveil automatique après délai KO
  if (
    entry.hp <= 0 &&
    typeof entry.koAt === "number" &&
    respawnAfterMs > 0 &&
    Date.now() - entry.koAt >= respawnAfterMs
  ) {
    entry = {
      hp: entry.maxHp,
      maxHp: entry.maxHp,
      status: null,
      koAt: null
    };
    saveNpcState(key, entry);
  }

  return entry;
}

export function setNpcCombat(npcId, patch) {
  const store = getNpcStateStore();
  const prev = store.get(npcId) || { hp: 100, maxHp: 100, status: null, koAt: null };
  const next = { ...prev, ...patch };
  saveNpcState(npcId, next);
  return next;
}

export function resetNpcCombat(npcId, maxHp = 100) {
  const next = { hp: maxHp, maxHp, status: null, koAt: null };
  saveNpcState(npcId, next);
  return next;
}
