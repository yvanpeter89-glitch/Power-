// src/game/npcCombatState.js
const state = new Map();

export function getNpcCombat(npc) {
  const maxHp = npc.maxHp ?? npc.hp ?? 100;
  if (!state.has(npc.id)) {
    state.set(npc.id, { hp: npc.hp ?? maxHp, maxHp, status: null, koAt: null });
  }
  return state.get(npc.id);
}

export function setNpcCombat(npcId, patch) {
  const prev = state.get(npcId) || { hp: 100, maxHp: 100, status: null, koAt: null };
  const next = { ...prev, ...patch };
  state.set(npcId, next);
  return next;
}
