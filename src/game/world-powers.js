import { getZoneNpcs, getZoneNpcById } from "./npcs.js";

export function useWorldPower(player, power, zoneId, targetNpcId = null) {
  const targetNpc = targetNpcId === null ? null : getZoneNpcById(zoneId, targetNpcId);
  if (targetNpcId !== null && !targetNpc) {
    return { ok: false, text: "Ce PNJ n'est pas visible dans ton secteur." };
  }

  if (power.id === "power_mimicry" && targetNpc && !targetNpc.hasPower) {
    return { ok: false, text: `${targetNpc.name} ne possède aucun pouvoir à copier.` };
  }

  if (player.energy < power.energyCost) {
    return { ok: false, text: `Énergie insuffisante (${player.energy}/${power.energyCost}).` };
  }

  player.energy -= power.energyCost;
  player.lastPerk = power.perk;

  // Télépathie : lire les pensées de 2 PNJ différents + révéler certaines stats
  if (power.id === "telepathy") {
    const zoneNpcs = getZoneNpcs(zoneId, 6);
    const primary = targetNpc || zoneNpcs[0];
    const secondary = zoneNpcs.find((n) => n.id !== primary.id) || zoneNpcs[1];

    return {
      ok: true,
      text:
        `🧠 *Télépathie activée* (-${power.energyCost} EN)\n` +
        `1. *${primary.name}* (${primary.role}) : _« ${primary.thought} »_\n` +
        `   Stats visibles → Influence: ${primary.stats.influence} | Menace: ${primary.stats.threat}/10 | Pouvoir: ${primary.hasPower ? primary.power.name : "Aucun"}\n` +
        `2. *${secondary.name}* (${secondary.role}) : _« ${secondary.thought} »_`
    };
  }

  // Vision thermique / X : stats et statut de pouvoir d'un PNJ
  if (power.id === "thermal_xray_vision") {
    const zoneNpcs = getZoneNpcs(zoneId, 6);
    const npc = targetNpc || zoneNpcs[0];
    return {
      ok: true,
      text:
        `👁️ *Scan thermique/X* (-${power.energyCost} EN)\n` +
        `Cible : *${npc.name}* (${npc.alignment})\n` +
        `Furtivité: ${npc.stats.stealth} | Crédits estimés: ${npc.stats.wealth} | Méta-humain: ${npc.hasPower ? npc.power.name : "Non"}`
    };
  }

  // Mimétisme : copier temporairement le pouvoir d'un PNJ méta de la zone
  if (power.id === "power_mimicry") {
    const meta = targetNpc || getZoneNpcs(zoneId, 12).find((n) => n.hasPower);
    if (meta) {
      player.mimickedPowerId = meta.power.id;
      return {
        ok: true,
        text: `🧬 *Mimétisme* : tu as copié *${meta.power.name}* sur *${meta.name}*.`
      };
    }
  }

  if (targetNpc) {
    return {
      ok: true,
      text:
        `✨ *${power.name}* activé sur *${targetNpc.name}* (-${power.energyCost} EN).\n` +
        `${power.advantage}\n` +
        `${targetNpc.name} réagit avec ${targetNpc.mood.toLowerCase()}.`
    };
  }

  // Effet générique monde ouvert (exploration, rumeurs, crédits)
  const creditsGain = 15 + Math.floor(Math.random() * 35);
  player.credits += creditsGain;
  return {
    ok: true,
    text: `✨ *${power.name}* (-${power.energyCost} EN) — ${power.advantage}. (+${creditsGain} crédits d'opportunité)`
  };
}
