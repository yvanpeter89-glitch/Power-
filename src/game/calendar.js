export function createGameDate(now = new Date()) {
  return {
    day: now.getUTCDate(),
    month: now.getUTCMonth() + 1,
    year: now.getUTCFullYear()
  };
}

export function advanceGameDay(player, days = 1) {
  const date = player.gameDate || createGameDate();
  const current = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
  player.gameDate = {
    day: current.getUTCDate(),
    month: current.getUTCMonth() + 1,
    year: current.getUTCFullYear()
  };
  return player.gameDate;
}

export function formatGameDate(date) {
  return `${String(date.day).padStart(2, "0")}/${String(date.month).padStart(2, "0")}/${date.year}`;
}
