// game/powerScenarios.js

export function slugifyPower(name = "") {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

const SCENARIOS = {
  supervitesse: {
    dmg: 32, energyCost: 14, repDelta: -5, loot: [5, 30], status: "Choc cinétique",
    narrative: (p, n, d) => `⚡ *${p.name}* délivre cent coups en une fraction de seconde sur *${n.name}* (-${d} PV), laissant une onde de choc sur le bitume.`
  },
  teleportation: {
    dmg: 28, energyCost: 15, repDelta: -6, loot: [10, 40], status: "Désorienté",
    narrative: (p, n, d) => `✨ *${p.name}* enchaîne les sauts éclair autour de *${n.name}* (-${d} PV), le frappant dans le dos avant qu'il ne pivotent.`
  },
  voyage_dans_le_temps: {
    dmg: 36, energyCost: 26, repDelta: -12, loot: [15, 60], status: "Paradoxe temporel",
    narrative: (p, n, d) => `⏳ *${p.name}* ramène *${n.name}* à l'instant d'une blessure passée (-${d} PV) et réécrit l'issue de l'échange.`
  },
  vol: {
    dmg: 26, energyCost: 12, repDelta: -4, loot: [0, 25], status: "Chute lourde",
    narrative: (p, n, d) => `🕊️ *${p.name}* plonge depuis la stratosphère et percute *${n.name}* (-${d} PV) en cratérisant le sol.`
  },
  invisibilite: {
    dmg: 38, energyCost: 14, repDelta: -8, loot: [20, 75], status: "Embuscade furtive",
    narrative: (p, n, d) => `👻 Invisible, *${p.name}* neutralise la garde de *${n.name}* (-${d} PV) sans déclencher d'alerte.`
  },
  telekinesie: {
    dmg: 30, energyCost: 18, repDelta: -6, loot: [10, 50], status: "Projeté / Désarmé",
    narrative: (p, n, d) => `🌀 *${p.name}* arrache le mobilier urbain et écrase *${n.name}* (-${d} PV) contre une façade.`
  },
  telepathie: {
    dmg: 22, energyCost: 16, repDelta: -7, loot: [5, 35], status: "Migraine synaptique",
    narrative: (p, n, d) => `🧠 *${p.name}* sature le cortex de *${n.name}* (-${d} PV), brisant sa concentration.`
  },
  force_surhumaine: {
    dmg: 35, energyCost: 13, repDelta: -5, loot: [5, 40], status: "Fracture / Recul",
    narrative: (p, n, d) => `💪 *${p.name}* expédie *${n.name}* à travers un véhicule (-${d} PV) d'un direct massif.`
  },
  invulnerabilite: {
    dmg: 29, energyCost: 12, repDelta: -4, loot: [0, 30], status: "Percée frontale",
    narrative: (p, n, d) => `🛡️ *${p.name}* traverse les tirs de *${n.name}* sans broncher et le tamponne (-${d} PV).`
  },
  regeneration: {
    dmg: 20, energyCost: 14, repDelta: -3, loot: [0, 20], status: "Usure d'attrition",
    narrative: (p, n, d) => `🧬 *${p.name}* encaisse l'assaut, se referme instantanément et punit *${n.name}* (-${d} PV) au corps à corps.`
  },
  pyrokinesie: {
    dmg: 34, energyCost: 18, repDelta: -8, loot: [0, 35], status: "Brûlure (3 tours)",
    narrative: (p, n, d) => `🔥 *${p.name}* embrase l'air autour de *${n.name}* (-${d} PV), forçant les témoins à reculer.`
  },
  cryokinesie: {
    dmg: 24, energyCost: 16, repDelta: -5, loot: [5, 25], status: "Gelé (immobilisé)",
    narrative: (p, n, d) => `❄️ *${p.name}* fige les jambes de *${n.name}* dans la glace (-${d} PV), coupant toute riposte.`
  },
  electrokinsie: {
    dmg: 33, energyCost: 18, repDelta: -7, loot: [10, 45], status: "Électrocuté / Tressaillement",
    narrative: (p, n, d) => `⚡ *${p.name}* décharge un arc haute tension sur *${n.name}* (-${d} PV), grillant son équipement.`
  },
  hydrokinesie: {
    dmg: 27, energyCost: 16, repDelta: -5, loot: [5, 30], status: "Submergé",
    narrative: (p, n, d) => `🌊 *${p.name}* comprime une lame d'eau qui cisaille et plaque *${n.name}* (-${d} PV).`
  },
  geokinesie: {
    dmg: 34, energyCost: 18, repDelta: -6, loot: [5, 35], status: "Enseveli partiel",
    narrative: (p, n, d) => `🪨 *${p.name}* fait jaillir des pics rocheux sous *${n.name}* (-${d} PV).`
  },
  aerokinesie: {
    dmg: 26, energyCost: 14, repDelta: -4, loot: [0, 25], status: "Asphyxie / Cisaillement",
    narrative: (p, n, d) => `🌪️ *${p.name}* concentre un vortex qui lacère et soulève *${n.name}* (-${d} PV).`
  },
  photokinesie: {
    dmg: 31, energyCost: 17, repDelta: -6, loot: [5, 35], status: "Aveuglé",
    narrative: (p, n, d) => `☀️ *${p.name}* déclenche un flash stroboscopique qui brûle et aveugle *${n.name}* (-${d} PV).`
  },
  ombrokinesie: {
    dmg: 30, energyCost: 16, repDelta: -8, loot: [15, 55], status: "Étreinte d'ombre",
    narrative: (p, n, d) => `🌑 *${p.name}* étrangle *${n.name}* avec des tentacules d'ombre (-${d} PV).`
  },
  magnetokinesie: {
    dmg: 35, energyCost: 19, repDelta: -8, loot: [15, 65], status: "Désarmé / Métal tordu",
    narrative: (p, n, d) => `🧲 *${p.name}* retourne les objets métalliques et l'armure de *${n.name}* contre lui (-${d} PV).`
  },
  gravikinesie: {
    dmg: 36, energyCost: 21, repDelta: -9, loot: [10, 50], status: "Écrasement gravitaire",
    narrative: (p, n, d) => `🌌 *${p.name}* multiplie la gravité sur *${n.name}* (-${d} PV), l'enfonçant dans le sol.`
  },
  metamorphose: {
    dmg: 29, energyCost: 15, repDelta: -9, loot: [15, 60], status: "Trahison / Confusion",
    narrative: (p, n, d) => `🎭 *${p.name}* prend l'apparence d'un allié de *${n.name}* avant de le frapper à bout portant (-${d} PV).`
  },
  clonage: {
    dmg: 33, energyCost: 19, repDelta: -7, loot: [10, 45], status: "Encerclé",
    narrative: (p, n, d) => `👥 Quatre doubles de *${p.name}* encerclent et rouent de coups *${n.name}* (-${d} PV).`
  },
  intangibilite: {
    dmg: 31, energyCost: 16, repDelta: -7, loot: [15, 50], status: "Lésion interne",
    narrative: (p, n, d) => `👻 *${p.name}* traverse les défenses de *${n.name}* et matérialise un choc interne (-${d} PV).`
  },
  absorption_d_energie: {
    dmg: 28, energyCost: 10, repDelta: -6, loot: [10, 40], status: "Épuisé",
    narrative: (p, n, d) => `🔋 *${p.name}* aspire l'énergie vitale et cinétique de *${n.name}* (-${d} PV) et regagne du souffle.`
  },
  champ_de_force: {
    dmg: 25, energyCost: 14, repDelta: -4, loot: [0, 25], status: "Comprimé",
    narrative: (p, n, d) => `🔮 *${p.name}* referme une sphère d'énergie sur *${n.name}* puis la contracte (-${d} PV).`
  },
  vision_laser: {
    dmg: 37, energyCost: 18, repDelta: -9, loot: [5, 35], status: "Cautérisé",
    narrative: (p, n, d) => `🔴 *${p.name}* balaie *${n.name}* d'un faisceau thermique (-${d} PV), tranchant son couvert.`
  },
  vision_rayons_x: {
    dmg: 27, energyCost: 13, repDelta: -5, loot: [10, 45], status: "Point faible exposé",
    narrative: (p, n, d) => `🩻 *${p.name}* cible une faille anatomique précise chez *${n.name}* (-${d} PV).`
  },
  super_ouie: {
    dmg: 23, energyCost: 13, repDelta: -4, loot: [5, 25], status: "Rupture de l'équilibre",
    narrative: (p, n, d) => `👂 *${p.name}* projette un sifflement directionnel qui brise l'équilibre de *${n.name}* (-${d} PV).`
  },
  reflexes_quantiques: {
    dmg: 30, energyCost: 15, repDelta: -5, loot: [10, 40], status: "Contre parfait",
    narrative: (p, n, d) => `⚛️ *${p.name}* dévie chaque geste de *${n.name}* et place une frappe chirurgicale (-${d} PV).`
  },
  precognition: {
    dmg: 29, energyCost: 14, repDelta: -5, loot: [10, 45], status: "Anticipé",
    narrative: (p, n, d) => `🔮 *${p.name}* frappe là où *${n.name}* allait esquiver (-${d} PV).`
  },
  retrocognition: {
    dmg: 21, energyCost: 13, repDelta: -4, loot: [15, 55], status: "Schéma exposé",
    narrative: (p, n, d) => `⏪ *${p.name}* lit l'historique de combat de *${n.name}* et exploite sa vieille blessure (-${d} PV).`
  },
  controle_mental: {
    dmg: 24, energyCost: 20, repDelta: -14, loot: [15, 70], status: "Asservi brièvement",
    narrative: (p, n, d) => `👁️ *${p.name}* force *${n.name}* à se retourner contre sa propre garde (-${d} PV).`
  },
  illusions: {
    dmg: 22, energyCost: 14, repDelta: -6, loot: [10, 45], status: "Hallucination",
    narrative: (p, n, d) => `🌀 *${p.name}* piège *${n.name}* dans un mirage létal (-${d} PV) pendant qu'il frappe à vide.`
  },
  invocation: {
    dmg: 32, energyCost: 20, repDelta: -7, loot: [10, 50], status: "Submergé par alliés",
    narrative: (p, n, d) => ` summon *${p.name}* déchaîne des entités sur *${n.name}* (-${d} PV), coupant sa retraite.`.replace(" summon ", " ")
  },
  necromancie: {
    dmg: 36, energyCost: 22, repDelta: -15, loot: [15, 75], status: "Drain nécrotique",
    narrative: (p, n, d) => `💀 *${p.name}* invoque des spectres qui glacent l'âme de *${n.name}* (-${d} PV).`
  },
  guerison: {
    dmg: 18, energyCost: 15, repDelta: -5, loot: [0, 15], status: "Surcharge cellulaire",
    narrative: (p, n, d) => `💚 *${p.name}* provoque une nécrose par hyper-division cellulaire chez *${n.name}* (-${d} PV).`
  },
  corruption: {
    dmg: 35, energyCost: 21, repDelta: -14, loot: [15, 70], status: "Corrompu",
    narrative: (p, n, d) => `☣️ *${p.name}* infecte l'arme et la garde de *${n.name}* (-${d} PV), les retournant contre lui.`
  },
  technopathie: {
    dmg: 30, energyCost: 16, repDelta: -7, loot: [20, 80], status: "Systèmes piratés",
    narrative: (p, n, d) => `💻 *${p.name}* court-circuite les gadgets et drones de *${n.name}* (-${d} PV).`
  },
  biokinesie: {
    dmg: 34, energyCost: 19, repDelta: -11, loot: [10, 50], status: "Spasmes musculaires",
    narrative: (p, n, d) => `🌿 *${p.name}* tétanise les fibres de *${n.name}* (-${d} PV) d'un simple geste.`
  },
  chronostase: {
    dmg: 33, energyCost: 23, repDelta: -9, loot: [15, 60], status: "Figé dans le temps",
    narrative: (p, n, d) => `⏸️ *${p.name}* gèle *${n.name}* dans une bulle temporelle et déclenche l'impact accumulé (-${d} PV).`
  },
  manipulation_du_son: {
    dmg: 31, energyCost: 17, repDelta: -6, loot: [5, 35], status: "Onde sonique",
    narrative: (p, n, d) => `🔊 *${p.name}* libère une déflagration acoustique qui fissure le couvert de *${n.name}* (-${d} PV).`
  },
  manipulation_de_la_matiere: {
    dmg: 39, energyCost: 22, repDelta: -10, loot: [20, 85], status: "Structure altérée",
    narrative: (p, n, d) => `🧪 *${p.name}* fragilise la matière autour de *${n.name}* (-${d} PV), faisant céder le sol.`
  },
  teleportation_dimensionnelle: {
    dmg: 34, energyCost: 22, repDelta: -9, loot: [15, 65], status: "Déphasé",
    narrative: (p, n, d) => `🌌 *${p.name}* arrache *${n.name}* vers une poche instable avant de le rejeter (-${d} PV).`
  },
  mimetisme: {
    dmg: 29, energyCost: 15, repDelta: -6, loot: [10, 45], status: "Réplique létale",
    narrative: (p, n, d) => `🧬 *${p.name}* copie la technique de *${n.name}* en pire et le contre (-${d} PV).`
  },
  augmentation_sensorielle: {
    dmg: 24, energyCost: 12, repDelta: -4, loot: [10, 35], status: "Ciblé",
    narrative: (p, n, d) => `🎯 *${p.name}* perçoit le moindre battement de *${n.name}* et frappe sans angle mort (-${d} PV).`
  },
  resistance_mentale: {
    dmg: 21, energyCost: 12, repDelta: -3, loot: [0, 20], status: "Rejet psychique",
    narrative: (p, n, d) => `🧠 *${p.name}* renvoie la pression psychique de *${n.name}* en onde de choc (-${d} PV).`
  },
  armure_organique: {
    dmg: 30, energyCost: 14, repDelta: -5, loot: [5, 30], status: "Lacéré",
    narrative: (p, n, d) => `🦴 *${p.name}* déploie des plaques et ergots osseux pour briser *${n.name}* (-${d} PV).`
  },
  decharge_cinetique: {
    dmg: 36, energyCost: 18, repDelta: -7, loot: [10, 45], status: "Expulsé",
    narrative: (p, n, d) => `💥 *${p.name}* libère l'énergie accumulée en un souffle qui projette *${n.name}* (-${d} PV).`
  },
  portails: {
    dmg: 33, energyCost: 19, repDelta: -8, loot: [15, 60], status: "Sectionné / Redirigé",
    narrative: (p, n, d) => `🌀 *${p.name}* ouvre un portail sous *${n.name}* et le fait chuter depuis le ciel (-${d} PV).`
  },
  omnilinguisme: {
    dmg: 19, energyCost: 11, repDelta: -2, loot: [15, 65], status: "Démoralisé / Ordre brisé",
    narrative: (p, n, d) => `🗣️ *${p.name}* prononce le mot de commandement exact qui brise la cohésion de *${n.name}* (-${d} PV).`
  }
};

const DEFAULT_SCENARIO = {
  dmg: 25,
  energyCost: 15,
  repDelta: -5,
  loot: [0, 30],
  status: "Touché",
  narrative: (p, n, d) => `⚔️ *${p.name}* attaque *${n.name}* (-${d} PV).`
};

export function resolveNpcAttackScenario(player, power, npc) {
  const key = slugifyPower(power?.id || power?.name || "");
  const scenario = SCENARIOS[key] || DEFAULT_SCENARIO;

  const currentHp = npc.hp ?? npc.maxHp ?? 100;
  const dmg = scenario.dmg;
  const nextHp = Math.max(0, currentHp - dmg);
  const ko = nextHp === 0;

  const [minC, maxC] = scenario.loot;
  const loot = ko ? Math.floor(minC + Math.random() * (maxC - minC + 1)) : 0;

  const repDelta =
    player.alignment === "Héros" && npc.faction === "civil"
      ? scenario.repDelta * 2
      : scenario.repDelta;

  return {
    ok: true,
    key,
    energyCost: scenario.energyCost,
    dmg,
    nextHp,
    ko,
    loot,
    repDelta,
    status: scenario.status,
    text:
      `${scenario.narrative(player, npc, dmg)}\n` +
      `PV PNJ : *${nextHp}* | État : *${scenario.status}*` +
      (ko ? `\n💀 *${npc.name}* est hors combat (+${loot} crédits).` : "") +
      ` | Rép. ${repDelta >= 0 ? "+" : ""}${repDelta}`
  };
}
