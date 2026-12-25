import fs from "node:fs";

const baseZones = JSON.parse(fs.readFileSync("./data/zones.json", "utf8"));
export const events = JSON.parse(fs.readFileSync("./data/events.json", "utf8"));
export const powers = JSON.parse(fs.readFileSync("./data/powers.json", "utf8"));

export const TOTAL_ZONES = 500;

const DISTRICTS = [
  "Secteur Nord", "Secteur Sud", "Secteur Est", "Secteur Ouest",
  "Bas-Fonds", "Quartier Haut", "Zone Portuaire", "Ceinture Industrielle",
  "Avenue Néon", "Vieille Ville", "Parc Central", "Tunnels Métro",
  "Terrasses Verre", "Rive Sombre", "Plaine Solaire", "Cité Tech"
];
const SUB_PLACES = [
  "Place", "Marché", "Tour", "Laboratoire", "Gare", "Entrepôt",
  "Bibliothèque", "Observatoire", "Passage", "Docks", "Refuge", "Carrefour"
];

export function getZone(zoneId) {
  const base = baseZones.find((z) => z.id === zoneId);
  if (base) {
    return {
      ...base,
      exits: [...base.exits, "zone_5", "zone_6"].slice(0, 4)
    };
  }

  const match = /^zone_(\d+)$/.exec(String(zoneId));
  const num = match ? Math.max(0, Math.min(TOTAL_ZONES - 1, Number(match[1]))) : 0;

  if (num < baseZones.length) {
    return baseZones[num];
  }

  const district = DISTRICTS[num % DISTRICTS.length];
  const sub = SUB_PLACES[Math.floor(num / DISTRICTS.length) % SUB_PLACES.length];
  const danger = 1 + (num % 5);

  const prev = num - 1 < baseZones.length ? baseZones[num - 1].id : `zone_${num - 1}`;
  const next = num + 1 >= TOTAL_ZONES ? baseZones[0].id : `zone_${num + 1}`;
  const jump = `zone_${(num + 37) % TOTAL_ZONES}`;

  return {
    id: `zone_${num}`,
    name: `${sub} — ${district} #${num}`,
    danger,
    exits: [prev, next, jump]
  };
}

export function rollEvent() {
  return events[Math.floor(Math.random() * events.length)];
}
