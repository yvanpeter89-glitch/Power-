import { Bot, InlineKeyboard } from "grammy";
import { getPlayer, savePlayer } from "./db.js";
import { getZone, powers } from "./game/world.js";
import { getZoneNpcs, getNpcById, TOTAL_WORLD_NPCS } from "./game/npcs.js";
import { useWorldPower } from "./game/powersEngine.js";
import { startHealthServer } from "./health.js";
import { renderGlobeMap, renderZoneCard, renderNpcCard } from "./game/ui.js";
import { advanceGameDay, formatGameDate } from "./game/calendar.js";
import { resolveTurn } from "./game/combat.js";
import { getNpcCombat } from "./game/npcCombatState.js";

const token = process.env.BOT_TOKEN;
if (!token) throw new Error("BOT_TOKEN manquant");

const bot = new Bot(token);

async function safeAnswerCallback(ctx, options) {
  try {
    await ctx.answerCallbackQuery(options);
  } catch (err) {
    const msg = String(err?.description || err?.message || "");
    if (
      msg.includes("query is too old") ||
      msg.includes("query ID is invalid") ||
      msg.includes("response timeout expired")
    ) {
      return;
    }
    throw err;
  }
}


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
  const zone = getZone(player.zone);
  const destinations = zone.exits.map((exit) => getZone(exit));
  const kb = new InlineKeyboard();
  destinations.forEach((destination) => kb.text(`🧭 ${destination.name}`, `move:${destination.id}`).row());
  kb.text("⬅️ Retour au monde", "world");
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(renderGlobeMap(zone, destinations), {
    parse_mode: "HTML",
    reply_markup: kb
  });
});

bot.callbackQuery(/^move:(.+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const power = powers.find((p) => p.id === player.powerId);
  const moveCost = power?.id === "aerokinesis" ? 2 : 5;
  player.zone = ctx.match[1];
  player.energy = Math.min(player.maxEnergy, Math.max(0, player.energy - moveCost) + 3);
  advanceGameDay(player);
  savePlayer(player);
  const zone = getZone(player.zone);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `Tu arrives à *${zone.name}* (-${moveCost} EN de trajet, +3 régén.).\n📅 ${formatGameDate(player.gameDate)}`,
    { parse_mode: "Markdown", reply_markup: mainMenuKeyboard(zone) }
  );
});

bot.callbackQuery(/^npcs:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npcs = getZoneNpcs(player.zone, 6);
  const kb = new InlineKeyboard();
  npcs.forEach((n, i) => {
    if (i % 2 === 0 && i > 0) kb.row();
    kb.text(`#${n.id} ${n.name}`, `npc_view:${n.id}`);
  });
  kb.row().text("⬅️ Retour", "world");
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `👥 *PNJ visibles dans le secteur* (sur ${TOTAL_WORLD_NPCS} dans le monde) :`,
    { parse_mode: "Markdown", reply_markup: kb }
  );
});

bot.callbackQuery(/^npc_view:(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const npc = getNpcById(Number(ctx.match[1]));
  if (!npc) {
    await ctx.answerCallbackQuery({ text: "PNJ introuvable." });
    return;
  }
  const activePowerId = player.mimickedPowerId || player.powerId || powers[0]?.id;
  const combatState = getNpcCombat(npc);
  const kb = new InlineKeyboard()
    .text("⚔️ Attaquer (Pouvoir)", `attack_npc:${activePowerId}:${npc.id}`)
    .row()
    .text("🧠 Lire pensées (Télépathie)", `power_target:telepathy:${npc.id}`)
    .row()
    .text("👁️ Scanner stats", `power_target:thermal_xray_vision:${npc.id}`)
    .row()
    .text("⬅️ Liste PNJ", "npcs:0");
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    `${renderNpcCard(npc)}\nPV combat : <b>${combatState.hp}/${combatState.maxHp}</b>${combatState.status ? ` | État : <b>${combatState.status}</b>` : ""}`,
    { parse_mode: "HTML", reply_markup: kb }
  );
});

bot.callbackQuery(/^attack_npc:([^:]+):(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const power = powers.find((p) => p.id === ctx.match[1]) || powers[0];
  const npc = getNpcById(Number(ctx.match[2]));
  if (!npc) {
    await ctx.answerCallbackQuery({ text: "PNJ introuvable." });
    return;
  }

  const combatState = getNpcCombat(npc);
  if (combatState.hp <= 0) {
    await ctx.answerCallbackQuery({ text: `${npc.name} est déjà KO.`, show_alert: true });
    return;
  }

  const prevEnergy = player.energy;
  const result = resolveTurn(player, power, combatState.maxHp ?? 60, npc);

  if (player.energy === prevEnergy) {
    await ctx.answerCallbackQuery({ text: "Énergie insuffisante.", show_alert: true });
    return;
  }

  player.credits = (player.credits || 0) + (result.loot || 0);
  player.reputation = (player.reputation || 0) + (result.repDelta || 0);

  advanceGameDay(player);
  savePlayer(player);

  await ctx.answerCallbackQuery();
  await ctx.reply(
    `${result.log}\n⚡ -${result.energyCost} EN (reste ${player.energy}/${player.maxEnergy})`,
    { parse_mode: "Markdown" }
  );
});

bot.callbackQuery("use_power", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const activeId = player.mimickedPowerId || player.powerId;
  const power = powers.find((p) => p.id === activeId) || powers[0];
  const res = useWorldPower(player, power, player.zone, null);
  if (res.ok) advanceGameDay(player);
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.reply(res.text, { parse_mode: "Markdown" });
});

bot.callbackQuery(/^power_target:([^:]+):(\d+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const power = powers.find((p) => p.id === ctx.match[1]) || powers.find((p) => p.id === player.powerId);
  const targetId = Number(ctx.match[2]);
  const res = useWorldPower(player, power, player.zone, targetId);
  if (res.ok) advanceGameDay(player);
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.reply(res.text, { parse_mode: "Markdown" });
});

startHealthServer();
bot.catch((err) => {
  console.error("Bot error:", err.error || err);
});

bot.start();
