import { Bot, InlineKeyboard } from "grammy";
import { getPlayer, savePlayer } from "./db.js";
import { getZone, powers, rollEvent } from "./game/world.js";
import { resolveTurn } from "./game/combat.js";

const token = process.env.BOT_TOKEN;
if (!token) throw new Error("BOT_TOKEN manquant");

const bot = new Bot(token);

bot.command("start", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const zone = getZone(player.zone);
  const kb = new InlineKeyboard();
  zone.exits.forEach((exit) => kb.text(`→ ${exit}`, `move:${exit}`).row());
  kb.text("Explorer", "explore").text("Combattre", "fight");

  await ctx.reply(
    `Zone : *${zone.name}* (Danger ${zone.danger})\nPV: ${player.hp} | Énergie: ${player.energy}`,
    { parse_mode: "Markdown", reply_markup: kb }
  );
});

bot.callbackQuery(/^move:(.+)$/, async (ctx) => {
  const player = getPlayer(ctx.from.id);
  player.zone = ctx.match[1];
  savePlayer(player);
  const zone = getZone(player.zone);
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(`Tu arrives à *${zone.name}*.`, { parse_mode: "Markdown" });
});

bot.callbackQuery("explore", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const ev = rollEvent();
  player.karma += ev.karmaDelta;
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.reply(ev.text);
});

bot.callbackQuery("fight", async (ctx) => {
  const player = getPlayer(ctx.from.id);
  const power = powers.find((p) => p.id === player.powerId) || powers[0];
  const res = resolveTurn(player, power);
  savePlayer(player);
  await ctx.answerCallbackQuery();
  await ctx.reply(`${res.log}\nPV ennemi restants : ${res.enemyHp}`);
});

bot.start();
