export function resolveTurn(player, power, enemyHp = 60) {
  const cost = power?.energyCost ?? 10;
  if (player.energy < cost) {
    return { enemyHp, log: "Pas assez d'énergie pour utiliser le pouvoir." };
  }
  player.energy -= cost;
  const dmg = 20 + Math.floor(Math.random() * 15);
  return {
    enemyHp: Math.max(0, enemyHp - dmg),
    log: `Tu utilises ${power?.name ?? "ton pouvoir"} (-${cost} EN) et infliges ${dmg} dégâts.`
  };
}
