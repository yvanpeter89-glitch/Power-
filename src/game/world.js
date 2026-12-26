import fs from "node:fs";

const baseZones = JSON.parse(fs.readFileSync("./data/zones.json", "utf8"));
export const events = JSON.parse(fs.readFileSync("./data/events.json", "utf8"));
export const powers = JSON.parse(fs.readFileSync("./data/powers.json", "utf8"));

export const TOTAL_ZONES = 500;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const ID_ALIASES = {
  superspeed: "supervitesse",
  teleportation: "teleportation",
  time_travel: "voyage_dans_le_temps",
  flight: "vol",
  invisibility: "invisibilite",
  telekinesis: "telekinesie",
  telepathy: "telepathie",
  super_strength: "force_surhumaine",
  invulnerability: "invulnerabilite",
  regeneration: "regeneration",
  pyrokinesis: "pyrokinesie",
  cryokinesis: "cryokinesie",
  electrokinesis: "electrokinsie",
  hydrokinesis: "hydrokinesie",
  geokinesis: "geokinesie",
  aerokinesis: "aerokinesie",
  photokinesis: "photokinesie",
  umbrokinesis: "ombrokinesie",
  magnetokinesis: "magnetokinesie",
  gravikinesis: "gravikinesie"
};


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

const globeNodes = Array.from({ length: TOTAL_ZONES }, (_, index) => {
  const latitude = Math.asin(1 - (2 * (index + 0.5)) / TOTAL_ZONES) * (180 / Math.PI);
  const longitude = ((index * GOLDEN_ANGLE * (180 / Math.PI) + 180) % 360) - 180;
  const base = baseZones[index];
  const district = DISTRICTS[index % DISTRICTS.length];
  const sub = SUB_PLACES[Math.floor(index / DISTRICTS.length) % SUB_PLACES.length];

  return {
    id: base?.id || `zone_${index}`,
    name: base?.name || `${sub} — ${district} #${index}`,
    latitude,
    longitude
  };
});

function globeNeighbors(index) {
  const origin = globeNodes[index];
  const toVector = ({ latitude, longitude }) => {
    const lat = latitude * (Math.PI / 180);
    const lon = longitude * (Math.PI / 180);
    return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  };
  const originVector = toVector(origin);

  return globeNodes
    .map((node, nodeIndex) => {
      if (nodeIndex === index) return { node, distance: Infinity };
      const vector = toVector(node);
      const distance = vector.reduce((sum, value, axis) => sum + (value - originVector[axis]) ** 2, 0);
      return { node, distance };
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3)
    .map(({ node }) => node.id);
}

const neighbors = globeNodes.map((_, index) => globeNeighbors(index));

function getGlobeIndex(zoneId) {
  const baseIndex = baseZones.findIndex((zone) => zone.id === zoneId);
  if (baseIndex >= 0) return baseIndex;
  const match = /^zone_(\d+)$/.exec(String(zoneId));
  return match ? Math.max(0, Math.min(TOTAL_ZONES - 1, Number(match[1]))) : 0;
}

export function getZone(zoneId) {
  const index = getGlobeIndex(zoneId);
  const node = globeNodes[index];
  const base = baseZones.find((zone) => zone.id === zoneId) || baseZones[index];
  const proceduralZone = {
    id: node.id,
    name: node.name,
    danger: 1 + (index % 5),
    exits: neighbors[index]
  };
  const exits = [...new Set([...(base?.exits || []), ...proceduralZone.exits])].slice(0, 4);

  return {
    ...(base || proceduralZone),
    id: node.id,
    name: node.name,
    danger: base?.danger ?? proceduralZone.danger,
    exits,
    latitude: node.latitude,
    longitude: node.longitude
  };
}

export function rollEvent() {
  return events[Math.floor(Math.random() * events.length)];
}
