// src/game/combat.js

import { resolveNpcAttackScenario } from "./powerScenarios.js";

import { getNpcCombat, setNpcCombat } from "./npcCombatState.js";

export function resolveTurn(player, power, enemyHp = 60, npc = null) {
  const cost = power?.energyCost ?? 10;

  // Mode attaque ciblée sur PNJ (scénarios distincts par pouvoir)
  if (npc) {
    const combatState = getNpcCombat(npc);
    const currentHp = combatState.hp ?? enemyHp;
    const scenario = resolveNpcAttackScenario(player, power, {
      ...npc,
      hp: currentHp,
      maxHp: combatState.maxHp ?? enemyHp
    });

    const effectiveCost = scenario.energyCost ?? cost;
    if ((player.energy ?? 0) < effectiveCost) {
      return {
        enemyHp: currentHp,
        ko: currentHp <= 0,
        loot: 0,
        repDelta: 0,
        status: combatState.status,
        log: "Pas assez d'énergie pour utiliser le pouvoir."
      };
    }

    player.energy -= effectiveCost;

    // Petite variation aléatoire (+/- 15%) autour du dégât du scénario
    const variance = 0.85 + Math.random() * 0.3;
    const dmg = Math.max(1, Math.round(scenario.dmg * variance));
    const nextHp = Math.max(0, currentHp - dmg);
    const ko = nextHp === 0;

    setNpcCombat(npc.id, {
      hp: nextHp,
      status: scenario.status,
      koAt: ko ? Date.now() : null
    });

    const loot = ko ? scenario.loot : 0;
    const repDelta = scenario.repDelta;

    return {
      enemyHp: nextHp,
      dmg,
      ko,
      loot,
      repDelta,
      status: scenario.status,
      energyCost: effectiveCost,
      log:
        `${scenario.narrative(player, npc, dmg)}\n` +
        `PV PNJ : *${nextHp}* | État : *${scenario.status}*` +
        (ko ? `\n💀 *${npc.name}* est hors combat (+${loot} crédits).` : "") +
        ` | Rép. ${repDelta >= 0 ? "+" : ""}${repDelta}`
    };
  }

  // Mode générique (sans PNJ ciblé)
  if ((player.energy ?? 0) < cost) {
    return { enemyHp, log: "Pas assez d'énergie pour utiliser le pouvoir." };
  }
  player.energy -= cost;
  const dmg = 20 + Math.floor(Math.random() * 15);
  return {
    enemyHp: Math.max(0, enemyHp - dmg),
    log: `Tu utilises ${power?.name ?? "ton pouvoir"} (-${cost} EN) et infliges ${dmg} dégâts.`
  };
}
