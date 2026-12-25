import { Bot, InlineKeyboard } from "grammy";
import { getPlayer, savePlayer } from "./db.js";
import { getZone, powers } from "./game/world.js";
import { getZoneNpcs, getZoneNpcById, TOTAL_WORLD_NPCS } from "./game/npcs.js";
import { resolveTurn } from "./game/combat.js";
import { useWorldPower } from "./game/powersEngine.js";
import { startHealthServer } from "./health.js";
import { renderGlobeMap, renderZoneCard, renderNpcCard } from "./game/ui.js";
import { advanceGameDay, formatGameDate } from "./game/calendar.js";

const token = process.env.BOT_TOKEN;
if (!token) throw new Error("BOT_TOKEN manquant");

const webAppPublicUrl = process.env.WEBAPP_URL || process.env.RENDER_EXTERNAL_URL;
const webAppBaseUrl = webAppPublicUrl ? new URL(webAppPublicUrl) : null;
if (webAppBaseUrl && webAppBaseUrl.protocol !== "https:") {
  throw new Error("WEBAPP_URL doit utiliser HTTPS pour Telegram.");
}

const bot = new Bot(token);

function mainMenuKeyboard(zone) {
  const kb = new InlineKeyboard();
  zone.exits.forEach((exit) => kb.text(`🧭 ${exit}`, `move:${exit}`).row());
  kb.text("👥 PNJ du secteur", "npcs:0")
    .text("⚡ Utiliser pouvoir", "use_power")
    .row()
    .text("🌐 Carte du globe", "globe")
    .text("📅 Calendrier", "calendar")
    .row()
    .text("🧍 Profil / Menu", "menu");
  return kb;
}

function powerPickerKeyboard(page = 0) {
  const perPage = 8;
  const maxPage = Math.ceil(powers.length / perPage) - 1;
  const safePage = Math.max(0, Math.min(page, maxPage));
  const slice = powers.slice(safePage * perPage, safePage * perPage + perPage);

  const kb = new InlineKeyboard();
  slice.forEach((p, idx) => {
    if (idx % 2 === 0 && idx > 0) kb.row();
    kb.text(p.name, `pick_power:${p.id}`);
  });
  kb.row();
  if (safePage > 0) kb.text("◀ Préc.", `power_page:${safePage - 1}`);
  if (safePage < maxPage) kb.text("Suiv. ▶", `power_page:${safePage + 1}`);
  return kb;
}

function npcListKeyboard(npcs, action = "npc_view") {
  const kb = new InlineKeyboard();
  npcs.forEach((npc, index) => {
    if (index % 2 === 0 && index > 0) kb.row();
    kb.text(`#${npc.id} ${npc.name}`, `${action}:${npc.id}`);
  });
  return kb.row().text("⬅️ Retour au monde", "world");
}

function npcInteractionKeyboard(npcId, power) {
  const kb = new InlineKeyboard()
    .text("🗣️ Discuter", `npc_talk:${npcId}`)
    .text("🤝 Convaincre", `npc_persuade:${npcId}`)
    .row();
  if (power) kb.text(`⚡ Utiliser ${power.name}`, `power_target:${power.id}:${npcId}`).row();
  return kb
    .text("⚔️ Engager le combat", `combat_start:${npcId}`)
    .row()
    .text("⬅️ Fiche du PNJ", `npc_view:${npcId}`);
}

function combatKeyboard(npcId) {
  return new InlineKeyboard()
    .text("⚡ Attaquer avec mon pouvoir", `combat_attack:${npcId}`)
    .row()
    .text("🏃 Fuir", `combat_run:${npcId}`);
}

function activePower(player) {
  return powers.find((power) => power.id === player.mimickedPowerId)
    || powers.find((power) => power.id === player.powerId);
}

function travelPlayer(player, destinationId) {
  if (player.combat) return { ok: false, text: "Quitte d'abord le combat." };
  const currentZone = getZone(player.zone);
  if (!currentZone.exits.includes(destinationId)) {
    return { ok: false, text: "Cette zone n'est pas accessible depuis ta position." };
  }

  const power = powers.find((item) => item.id === player.powerId);
  const moveCost = power?.id === "aerokinesis" ? 2 : 5;
  player.zone = destinationId;
  player.energy = Math.min(player.maxEnergy, Math.max(0, player.energy - moveCost) + 3);
  advanceGameDay(player);
  savePlayer(player);
  return {
    ok: true,
    text: `Tu arrives à ${getZone(destinationId).name} (-${moveCost} EN de trajet, +3 régén.).`
  };
}

async function sendCreationMenu(ctx, player) {
  const kb = new InlineKeyboard()
    .text("🦸 Héros", "align:Héros")
    .text("🦹 Vilain", "align:Vilain")
    .text("⚖️ Neutre", "align:Neutre");

  await ctx.reply(
    `🌆 *Menu de création — Monde Ouvert*\n` +
      `Nom actuel : *${player.name || "Non défini"}*\n` +
      `1. Envoie ton nom de héros/vilain en message texte.\n` +
      `2. Choisis ton alignement :`,
    { parse_mode: "Markdown", reply_markup: kb }
  );
}

bot.command("start", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  if (!player.name || !player.alignment || !player.powerId) {
    player.setupStep = "name";
    savePlayer(player);
    return sendCreationMenu(ctx, player);
  }
  const zone = getZone(player.zone);
  await ctx.reply(
    renderZoneCard(zone, player, TOTAL_WORLD_NPCS),
    { parse_mode: "HTML", reply_markup: mainMenuKeyboard(zone) }
  );
});

bot.on("message:text", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  if (player.setupStep === "name" || !player.name) {
    player.name = ctx.message.text.trim().slice(0, 32);
    player.setupStep = "alignment";
    savePlayer(player);
    return sendCreationMenu(ctx, player);
  }
});

bot.callbackQuery("menu", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const power = powers.find((p) => p.id === player.powerId);
  const kb = new InlineKeyboard()
    .text("✏️ Changer nom", "reset_name")
    .text("🎭 Alignement", "reset_align")
    .row()
    .text("⚡ Changer pouvoir", "power_page:0")
    .text("🏙️ Retour au monde", "world");
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `🧍 *${player.name || "Sans nom"}* — *${player.alignment || "?"}*\n` +
      `Pouvoir : *${power ? power.name : "Aucun"}*\n` +
      `Énergie : ${player.energy}/${player.maxEnergy} | Crédits : ${player.credits} | Réputation : ${player.reputation}\n` +
      `Date : ${formatGameDate(player.gameDate)}`,
    { parse_mode: "Markdown", reply_markup: kb }
  );
});

bot.callbackQuery("reset_name", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  player.setupStep = "name";
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.reply("Envoie le nouveau nom de ton personnage.");
});

bot.callbackQuery("reset_align", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await sendCreationMenu(ctx, player);
});

bot.callbackQuery(/^align:(.+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  player.alignment = ctx.match[1];
  player.reputation = player.alignment === "Héros" ? 25 : player.alignment === "Vilain" ? -25 : 0;
  player.setupStep = "power";
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `Alignement : *${player.alignment}*. Choisis ton superpouvoir (50 disponibles) :`,
    { parse_mode: "Markdown", reply_markup: powerPickerKeyboard(0) }
  );
});

bot.callbackQuery(/^power_page:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText("Choisis ton superpouvoir :", {
    reply_markup: powerPickerKeyboard(Number(ctx.match[1]))
  });
});

bot.callbackQuery(/^pick_power:(.+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  player.powerId = ctx.match[1];
  player.mimickedPowerId = null;
  player.setupStep = "done";
  savePlayer(player);
  const power = powers.find((p) => p.id === player.powerId);
  const zone = getZone(player.zone);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `✅ *${player.name}* (${player.alignment}) est prêt avec *${power.name}*.\n_${power.advantage}_`,
    { parse_mode: "Markdown", reply_markup: mainMenuKeyboard(zone) }
  );
});

bot.callbackQuery("world", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const zone = getZone(player.zone);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    renderZoneCard(zone, player, TOTAL_WORLD_NPCS),
    { parse_mode: "HTML", reply_markup: mainMenuKeyboard(zone) }
  );
});

bot.callbackQuery("calendar", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(`📅 *Calendrier du monde*\nDate : *${formatGameDate(player.gameDate)}*`, {
    parse_mode: "Markdown",
    reply_markup: new InlineKeyboard().text("⬅️ Retour au monde", "world")
  });
});

bot.callbackQuery("globe", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  await ctx.answerCallbackQuery();
  if (webAppBaseUrl) {
    const globeUrl = new URL("/globe", webAppBaseUrl);
    globeUrl.searchParams.set("zone", player.zone);
    await ctx.editMessageText(
      "🌍 Le globe 3D affiche les 500 zones. Fais tourner la planète, sélectionne une zone voisine puis choisis « Voyager ici ».",
      { reply_markup: new InlineKeyboard().webApp("🌐 Ouvrir le globe 3D", globeUrl.toString()) }
    );
    return;
  }

  const zone = getZone(player.zone);
  const destinations = zone.exits.map((exit) => getZone(exit));
  const kb = new InlineKeyboard();
  destinations.forEach((destination) => kb.text(`🧭 ${destination.name}`, `move:${destination.id}`).row());
  kb.row().text("⬅️ Retour au monde", "world");
  await ctx.editMessageText(
    `Globe 3D disponible sur /globe. Configure WEBAPP_URL avec l'URL HTTPS publique pour l'ouvrir depuis Telegram.\n\n${renderGlobeMap(zone, destinations)}`,
    { parse_mode: "HTML", reply_markup: kb }
  );
});

bot.callbackQuery(/^move:(.+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const result = travelPlayer(player, ctx.match[1]);
  if (!result.ok) {
    await ctx.answerCallbackQuery({ text: result.text, show_alert: true });
    return;
  }
  const zone = getZone(player.zone);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `${result.text}\n📅 ${formatGameDate(player.gameDate)}`,
    { parse_mode: "Markdown", reply_markup: mainMenuKeyboard(zone) }
  );
});

bot.on("message:web_app_data", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const result = travelPlayer(player, ctx.message.web_app_data.data);
  if (!result.ok) {
    await ctx.reply(result.text);
    return;
  }
  await ctx.reply(`${result.text}\n📅 ${formatGameDate(player.gameDate)}`, {
    parse_mode: "Markdown",
    reply_markup: mainMenuKeyboard(getZone(player.zone))
  });
});

bot.callbackQuery(/^npcs:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npcs = getZoneNpcs(player.zone, 6);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `👥 *PNJ visibles dans le secteur* (sur ${TOTAL_WORLD_NPCS} dans le monde) :\nChoisis un PNJ pour discuter, utiliser ton pouvoir ou le défier.`,
    { parse_mode: "Markdown", reply_markup: npcListKeyboard(npcs) }
  );
});

bot.callbackQuery(/^use_power$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const power = activePower(player);
  if (!power) {
    await ctx.answerCallbackQuery({ text: "Choisis d'abord un pouvoir dans ton profil.", show_alert: true });
    return;
  }
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `⚡ *${power.name}* — ${power.advantage}\nChoisis le PNJ sur lequel utiliser ton pouvoir :`,
    { parse_mode: "Markdown", reply_markup: npcListKeyboard(getZoneNpcs(player.zone, 6), "power_select") }
  );
});

bot.callbackQuery(/^npc_view:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npc = getZoneNpcById(player.zone, Number(ctx.match[1]));
  if (!npc) {
    await ctx.answerCallbackQuery({ text: "Ce PNJ n'est plus dans ton secteur.", show_alert: true });
    return;
  }
  const power = activePower(player);
  const kb = new InlineKeyboard()
    .text("🗣️ Engager", `npc_engage:${npc.id}`)
    .row();
  if (power) kb.text("⚡ Utiliser mon pouvoir", `power_target:${power.id}:${npc.id}`).row();
  kb.text("⬅️ Liste PNJ", "npcs:0");
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    renderNpcCard(npc),
    { parse_mode: "HTML", reply_markup: kb }
  );
});

bot.callbackQuery(/^power_select:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npc = getZoneNpcById(player.zone, Number(ctx.match[1]));
  const power = activePower(player);
  if (!npc || !power) {
    await ctx.answerCallbackQuery({ text: "PNJ ou pouvoir indisponible.", show_alert: true });
    return;
  }
  const res = useWorldPower(player, power, player.zone, npc.id);
  if (res.ok) advanceGameDay(player);
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(res.text, {
    parse_mode: "Markdown",
    reply_markup: npcInteractionKeyboard(npc.id, activePower(player))
  });
});

bot.callbackQuery(/^power_target:([^:]+):(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npc = getZoneNpcById(player.zone, Number(ctx.match[2]));
  const power = activePower(player);
  if (!npc || !power || power.id !== ctx.match[1]) {
    await ctx.answerCallbackQuery({ text: "PNJ ou pouvoir indisponible.", show_alert: true });
    return;
  }
  const targetId = Number(ctx.match[2]);
  const res = useWorldPower(player, power, player.zone, targetId);
  if (res.ok) advanceGameDay(player);
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.reply(res.text, { parse_mode: "Markdown", reply_markup: npcInteractionKeyboard(npc.id, activePower(player)) });
});

bot.callbackQuery(/^npc_engage:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npc = getZoneNpcById(player.zone, Number(ctx.match[1]));
  if (!npc) {
    await ctx.answerCallbackQuery({ text: "Ce PNJ n'est plus dans ton secteur.", show_alert: true });
    return;
  }
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `🗣️ *${npc.name}* — ${npc.role}, ${npc.faction}\nHumeur : ${npc.mood}\n\nQue veux-tu faire ?`,
    { parse_mode: "Markdown", reply_markup: npcInteractionKeyboard(npc.id, activePower(player)) }
  );
});

bot.callbackQuery(/^npc_talk:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npc = getZoneNpcById(player.zone, Number(ctx.match[1]));
  if (!npc) {
    await ctx.answerCallbackQuery({ text: "Ce PNJ n'est plus dans ton secteur.", show_alert: true });
    return;
  }
  const replies = {
    Calme: "« La ville est plus tranquille quand on prend le temps d'écouter. »",
    Méfiant: "« Je ne parle pas de tout à n'importe qui. »",
    Pressé: "« Fais vite, j'ai un rendez-vous. »",
    Curieux: "« Toi aussi, tu enquêtes sur ce qui se passe ici ? »",
    Agité: "« Il se passe quelque chose dans le quartier, je le sens. »",
    Serein: "« Tout finit par s'arranger, d'une façon ou d'une autre. »",
    Tendu: "« Garde tes distances et tout ira bien. »",
    Amusé: "« Ça, c'est une entrée en matière originale ! »"
  };
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `🗨️ *${npc.name}* : _${replies[npc.mood]}_\n\nLa conversation est terminée pour le moment.`,
    { parse_mode: "Markdown", reply_markup: npcInteractionKeyboard(npc.id, activePower(player)) }
  );
});

bot.callbackQuery(/^npc_persuade:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npc = getZoneNpcById(player.zone, Number(ctx.match[1]));
  if (!npc) {
    await ctx.answerCallbackQuery({ text: "Ce PNJ n'est plus dans ton secteur.", show_alert: true });
    return;
  }
  const success = Math.random() * 100 + player.reputation >= npc.stats.influence;
  if (success) {
    player.credits += 10;
    player.reputation += 1;
    advanceGameDay(player);
    savePlayer(player);
  }
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    success
      ? `🤝 *${npc.name}* accepte de t'aider. Tu gagnes 10 crédits et 1 point de réputation.`
      : `🤝 *${npc.name}* n'est pas convaincu. Sa méfiance reste intacte.`,
    { parse_mode: "Markdown", reply_markup: npcInteractionKeyboard(npc.id, activePower(player)) }
  );
});

bot.callbackQuery(/^combat_start:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npc = getZoneNpcById(player.zone, Number(ctx.match[1]));
  if (!npc) {
    await ctx.answerCallbackQuery({ text: "Ce PNJ n'est plus dans ton secteur.", show_alert: true });
    return;
  }
  player.combat = { npcId: npc.id, enemyHp: 60 };
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `⚔️ *Combat contre ${npc.name}*\nRésistance : ${player.combat.enemyHp}/60`,
    { parse_mode: "Markdown", reply_markup: combatKeyboard(npc.id) }
  );
});

bot.callbackQuery(/^combat_attack:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npcId = Number(ctx.match[1]);
  const npc = getZoneNpcById(player.zone, npcId);
  const power = activePower(player);
  if (!npc || !power || player.combat?.npcId !== npcId) {
    await ctx.answerCallbackQuery({ text: "Combat ou pouvoir indisponible.", show_alert: true });
    return;
  }
  const canAttack = player.energy >= power.energyCost;
  const result = resolveTurn(player, power, player.combat.enemyHp);
  if (canAttack) {
    player.combat.enemyHp = result.enemyHp;
    advanceGameDay(player);
  }
  const victory = player.combat.enemyHp === 0;
  if (victory) {
    player.combat = null;
    player.credits += 20;
    player.reputation += player.alignment === "Héros" ? 2 : player.alignment === "Vilain" ? -2 : 0;
  }
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    victory
      ? `🏆 *Victoire contre ${npc.name} !* ${result.log}\n+20 crédits.`
      : `⚔️ *Combat contre ${npc.name}* — ${player.combat.enemyHp}/60\n${result.log}`,
    { parse_mode: "Markdown", reply_markup: victory ? npcInteractionKeyboard(npc.id, power) : combatKeyboard(npc.id) }
  );
});

bot.callbackQuery(/^combat_run:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npcId = Number(ctx.match[1]);
  const npc = getZoneNpcById(player.zone, npcId);
  if (!npc || player.combat?.npcId !== npcId) {
    await ctx.answerCallbackQuery({ text: "Combat indisponible.", show_alert: true });
    return;
  }
  player.combat = null;
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `🏃 Tu romps le combat contre ${npc.name}.`,
    { reply_markup: npcInteractionKeyboard(npc.id, activePower(player)) }
  );
});

startHealthServer();
bot.start();
