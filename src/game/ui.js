import { formatGameDate } from "./calendar.js";

export function bar(value, max = 100, size = 8, full = "🟩", empty = "⬜") {
  const ratio = Math.max(0, Math.min(1, value / Math.max(1, max)));
  const filled = Math.round(ratio * size);
  return full.repeat(filled) + empty.repeat(size - filled);
}

const ALIGN_META = {
  "Héros": { badge: "🦸 HÉROS", tag: "🟦" },
  "Vilain": { badge: "🦹 VILAIN", tag: "🟥" },
  "Neutre": { badge: "⚖️ NEUTRE", tag: "🟨" }
};

export function renderZoneCard(zone, player, totalNpcs) {
  const meta = ALIGN_META[player.alignment] || { badge: "✨ ÉVEILLÉ", tag: "🟪" };
  const dangerDots = "🔸".repeat(Math.min(5, zone.danger || 1));

  return [
    `╔══════════════════════╗`,
    `║  🌆 <b>${escapeHtml(zone.name.toUpperCase())}</b>`,
    `║  🌐 ${zone.latitude.toFixed(1)}°, ${zone.longitude.toFixed(1)}°`,
    `║  Menace : ${dangerDots}  •  PNJ : ${totalNpcs}`,
    `╚══════════════════════╝`,
    `${meta.tag} <b>${escapeHtml(player.name || "Inconnu")}</b> · <i>${meta.badge}</i>`,
    `⚡ Énergie : ${bar(player.energy, player.maxEnergy, 8, "🟦", "⬜")} <b>${player.energy}/${player.maxEnergy}</b>`,
    `💳 Crédits : <b>${player.credits}</b>  |  🌟 Rép : <b>${player.reputation}</b>`,
    `📅 ${formatGameDate(player.gameDate)}`
  ].join("\n");
}

export function renderGlobeMap(zone, exits) {
  const nearby = exits.map((destination) =>
    `• <b>${escapeHtml(destination.name)}</b> — ${destination.latitude.toFixed(1)}°, ${destination.longitude.toFixed(1)}°`
  );

  return [
    `🌐 <b>Globe procédural — 500 zones</b>`,
    `Position : <b>${escapeHtml(zone.name)}</b>`,
    `Coordonnées : ${zone.latitude.toFixed(1)}° latitude, ${zone.longitude.toFixed(1)}° longitude`,
    ``,
    `<b>Zones accessibles :</b>`,
    ...nearby
  ].join("\n");
}

export function renderNpcCard(npc) {
  const powerLine = npc.hasPower
    ? `⚡ Pouvoir : <b>${escapeHtml(npc.power.name)}</b> <i>(détecté)</i>`
    : `💤 Pouvoir : <i>Aucun</i>`;

  return [
    `╭─ <b>${escapeHtml(npc.name)}</b> <code>#${npc.id}</code>`,
    `│ 🎭 ${escapeHtml(npc.role)} · 🏴 ${escapeHtml(npc.faction)}`,
    `│ 😊 Humeur : <b>${escapeHtml(npc.mood)}</b>`,
    `│ ${powerLine}`,
    `╰──────────────────────`
  ].join("\n");
}

export function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
