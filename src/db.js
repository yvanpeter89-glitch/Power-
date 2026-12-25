const players = new Map();

export function getPlayer(userId) {
  if (!players.has(userId)) {
    players.set(userId, {
      id: userId,
      zone: "downtown",
      hp: 100,
      energy: 50,
      karma: 0,
      powerId: "titanic_strength"
    });
  }
  return players.get(userId);
}

export function savePlayer(player) {
  players.set(player.id, player);
}
