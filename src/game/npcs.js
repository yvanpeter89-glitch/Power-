import { powers } from "./world.js";

const FIRST_NAMES = [
  "Nadia", "Kael", "Sora", "Mateo", "Lina", "Tariq", "Elena", "Devon", "Mira", "Jonas", "Yuki", "Caleb",
  "Amina", "Rohan", "Cléo", "Dante", "Zara", "Malik", "Inès", "Téo", "Hana", "Victor", "Sana", "Noah"
];
const LAST_NAMES = [
  "Vance", "Moreau", "Kovacs", "Chen", "Reyes", "Solis", "Mercer", "Lind", "Bauer", "Okafor",
  "Laurent", "Sato", "Diallo", "Costa", "Novak", "Haddad", "Silva", "Keller", "Dupont", "Tanaka"
];
const ROLES = [
  "Civil", "Journaliste", "Courtier", "Agent", "Mécano", "Indic", "Médecin", "Veilleur",
  "Chercheur", "Livreur", "Gardien", "Avocat", "Hackeur", "Commerçant", "Détective", "Pilote"
];
const FACTIONS = ["Citoyens", "Ordre", "Syndicat", "Veilleurs", "Cercle Gris", "Consortium"];
const MOODS = ["Calme", "Méfiant", "Pressé", "Curieux", "Agité", "Serein", "Tendu", "Amusé"];
const THOUGHTS = [
  "Je sais qui a déplacé le dossier du port hier soir.",
  "Si la faction locale apprend ce que j'ai vu, je suis fini.",
  "Personne ne regarde sous les vieux panneaux du métro.",
  "Ce méta-humain cache son vrai alignement.",
  "J'ai besoin d'un allié fiable avant la tombée de la nuit.",
  "Les caméras du secteur nord ont été coupées pendant 4 minutes.",
  "Quelqu'un achète des informations sur les nouveaux éveillés.",
  "On dit qu'un portail instable s'est ouvert près des docks."
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const TOTAL_WORLD_NPCS = 500_000;

export function getNpcById(globalIndex) {
  const idx = ((globalIndex % TOTAL_WORLD_NPCS) + TOTAL_WORLD_NPCS) % TOTAL_WORLD_NPCS;
  const rng = mulberry32(hashString(`npc:${idx}:v2`));

  const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
  const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
  const role = ROLES[Math.floor(rng() * ROLES.length)];
  const faction = FACTIONS[Math.floor(rng() * FACTIONS.length)];
  const mood = MOODS[Math.floor(rng() * MOODS.length)];
  const thought = THOUGHTS[Math.floor(rng() * THOUGHTS.length)];

  const hasPower = rng() < 0.32;
  const power = hasPower ? powers[Math.floor(rng() * powers.length)] : null;

  const alignmentRoll = rng();
  const alignment = alignmentRoll < 0.33 ? "Héros" : alignmentRoll < 0.66 ? "Vilain" : "Neutre";

  return {
    id: idx,
    name: `${first} ${last}`,
    role,
    faction,
    alignment,
    mood,
    hasPower,
    power,
    thought,
    stats: {
      influence: 10 + Math.floor(rng() * 90),
      wealth: 50 + Math.floor(rng() * 4950),
      stealth: 10 + Math.floor(rng() * 90),
      threat: 1 + Math.floor(rng() * 10)
    }
  };
}

export function getZoneNpcs(zoneId, count = 6, page = 0) {
  const base = hashString(`zone:${zoneId}`) % TOTAL_WORLD_NPCS;
  const offset = page * count;
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push(getNpcById((base + (offset + i) * 997) % TOTAL_WORLD_NPCS));
  }
  return list;
}

export function getZoneNpcById(zoneId, npcId) {
  return getZoneNpcs(zoneId).find((npc) => npc.id === npcId) || null;
}
