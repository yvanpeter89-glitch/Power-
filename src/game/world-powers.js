// src/game/worldPower.js
import { getZoneNpcs, getNpcById } from "./npcs.js";
import { resolveTurn } from "./combat.js";
import { getNpcCombat } from "./npcCombatState.js";

export function useWorldPower(player, power, zoneId, targetNpcId = null, options = {}) {
  const cost = Number(power?.energyCost ?? 10);
  if ((player.energy ?? 0) < cost) {
    return { ok: false, text: `Énergie insuffisante (${player.energy}/${cost}).` };
  }

  const zoneNpcs = getZoneNpcs(zoneId, 12);
  const targetNpc = targetNpcId !== null ? getNpcById(Number(targetNpcId)) : null;

  // 1. Mode attaque ciblée sur PNJ (scénarios distincts par pouvoir)
  if ((options.mode === "attack" || power?.mode === "attack") && targetNpc) {
    const combatState = getNpcCombat(targetNpc);
    if (combatState.hp <= 0) {
      return { ok: false, text: `⚠️ *${targetNpc.name}* est déjà hors combat.` };
    }

    const prevEnergy = player.energy;
    const result = resolveTurn(player, power, combatState.maxHp ?? 60, targetNpc);
    if (player.energy === prevEnergy) {
      return { ok: false, text: `Énergie insuffisante (${player.energy}/${cost}).` };
    }

    player.lastPerk = power.perk ?? player.lastPerk ?? null;
    player.credits = (player.credits || 0) + (result.loot || 0);
    player.reputation = (player.reputation || 0) + (result.repDelta || 0);

    return {
      ok: true,
      ko: Boolean(result.ko),
      text: `${result.log}\n⚡ -${result.energyCost ?? cost} EN (reste ${player.energy}/${player.maxEnergy ?? 100})`
    };
  }

  // Consommation standard pour les pouvoirs monde / scan / mimétisme
  player.energy -= cost;
  player.lastPerk = power.perk ?? player.lastPerk ?? null;

  // 2. Télépathie : lire les pensées de 2 PNJ différents + stats
  if (power.id === "telepathy") {
    const primary = targetNpc || zoneNpcs[0];
    if (!primary) {
      return { ok: true, text: `🧠 *Télépathie activée* (-${cost} EN) — Aucun PNJ détecté dans ce secteur.` };
    }
    const secondary = zoneNpcs.find((n) => n.id !== primary.id) || null;
    const pStats = primary.stats || {};

    let text =
      `🧠 *Télépathie activée* (-${cost} EN)\n` +
      `1. *${primary.name}* (${primary.role || "PNJ"}) : _« ${primary.thought || "..."} »_\n` +
      `   Stats visibles → Influence: ${pStats.influence ?? "?"} | Menace: ${pStats.threat ?? "?"}/10 | Pouvoir: ${primary.hasPower ? primary.power?.name : "Aucun"}`;

    if (secondary) {
      text += `\n2. *${secondary.name}* (${secondary.role || "PNJ"}) : _« ${secondary.thought || "..."} »_`;
    }
    return { ok: true, text };
  }

  // 3. Vision thermique / X : stats et statut de pouvoir d'un PNJ
  if (power.id === "thermal_xray_vision") {
    const npc = targetNpc || zoneNpcs[0];
    if (!npc) {
      return { ok: true, text: `👁️ *Scan thermique/X* (-${cost} EN) — Aucune cible dans le secteur.` };
    }
    const stats = npc.stats || {};
    const combat = getNpcCombat(npc);
    return {
      ok: true,
      text:
        `👁️ *Scan thermique/X* (-${cost} EN)\n` +
        `Cible : *${npc.name}* (${npc.alignment || "Neutre"})\n` +
        `PV : ${combat.hp}/${combat.maxHp} | Furtivité: ${stats.stealth ?? "?"} | Crédits estimés: ${stats.wealth ?? "?"} | Méta-humain: ${npc.hasPower ? npc.power?.name : "Non"}`
    };
  }

  // 4. Mimétisme : copier temporairement le pouvoir d'un PNJ méta de la zone (ou de la cible)
  if (power.id === "power_mimicry") {
    const meta =
      (targetNpc?.hasPower ? targetNpc : null) ||
      zoneNpcs.find((n) => n.hasPower && n.power?.id);
    if (meta?.power?.id) {
      player.mimickedPowerId = meta.power.id;
      return {
        ok: true,
        text: `🧬 *Mimétisme* : tu as copié *${meta.power.name}* sur *${meta.name}*.`
      };
    }
    return {
      ok: true,
      text: `🧬 *Mimétisme* (-${cost} EN) — Aucun méta-humain exploitable dans le secteur.`
    };
  }

  // 5. Effet générique monde ouvert (exploration, rumeurs, crédits)
  const creditsGain = 15 + Math.floor(Math.random() * 35);
  player.credits = (player.credits || 0) + creditsGain;
  return {
    ok: true,
    text: `✨ *${power.name}* (-${cost} EN) — ${power.advantage || "Effet actif"}. (+${creditsGain} crédits d'opportunité)`
  };
}
