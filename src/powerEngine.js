/**
 * Parse une date "JJ/MM/AAAA" en objet { day, month, year }.
 */
export function parseDate(dateStr) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dateStr).trim());
  if (!match) {
    throw new Error(`Format de date invalide (attendu JJ/MM/AAAA) : ${dateStr}`);
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`Date calendaire invalide : ${dateStr}`);
  }
  return { day, month, year };
}

/**
 * Formate { day, month, year } en "JJ/MM/AAAA".
 */
export function formatDate({ day, month, year }) {
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${String(year).padStart(4, '0')}`;
}

/**
 * Convertit "JJ/MM/AAAA" en index de jour UTC (utile pour les comparaisons de cooldown).
 */
export function toDayIndex(dateStr) {
  const { day, month, year } = parseDate(dateStr);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

/**
 * Ajoute `daysToAdd` jours à une date "JJ/MM/AAAA" et retourne "JJ/MM/AAAA".
 */
export function addDays(dateStr, daysToAdd) {
  if (!Number.isInteger(daysToAdd) || daysToAdd < 0) {
    throw new Error(`daysToAdd doit être un entier >= 0 : ${daysToAdd}`);
  }
  const { day, month, year } = parseDate(dateStr);
  const next = new Date(Date.UTC(year, month - 1, day + daysToAdd));
  return formatDate({
    day: next.getUTCDate(),
    month: next.getUTCMonth() + 1,
    year: next.getUTCFullYear(),
  });
}

/**
 * Résout l'utilisation d'un pouvoir sur l'état du joueur / de la partie.
 *
 * @param {object} params
 * @param {object} params.power - Définition du pouvoir (id, name, power, cooldownDays, advancesTime, effects)
 * @param {object} params.state - État mutable ou cloné ({ date, energy, hp, cooldowns: { [id]: "JJ/MM/AAAA" } })
 * @param {object} [params.target] - Cible optionnelle ({ hp, zoneId })
 * @param {number} [params.rollSuccess=1] - Valeur dans [0, 1] (ex: < accuracy pour réussir)
 * @param {number} [params.accuracy=1] - Précision dans [0, 1]
 */
export function resolvePowerUse({
  power,
  state,
  target = null,
  rollSuccess = 1,
  accuracy = 1,
}) {
  if (!power || !power.id) {
    return { ok: false, reason: 'INVALID_POWER', message: 'Pouvoir invalide.' };
  }

  const nextState = {
    ...state,
    cooldowns: { ...(state.cooldowns || {}) },
  };

  const currentDayIdx = toDayIndex(nextState.date);
  const cooldownUntilStr = nextState.cooldowns[power.id];

  // 1. Vérification du cooldown
  if (cooldownUntilStr) {
    const untilIdx = toDayIndex(cooldownUntilStr);
    if (currentDayIdx < untilIdx) {
      return {
        ok: false,
        reason: 'ON_COOLDOWN',
        message: `${power.name} est en cooldown jusqu'au ${cooldownUntilStr}.`,
        state: nextState,
        target,
      };
    }
  }

  // 2. Vérification du coût en énergie (si défini)
  const cost = Number(power.cost ?? 0);
  const currentEnergy = Number(nextState.energy ?? 100);
  if (currentEnergy < cost) {
    return {
      ok: false,
      reason: 'INSUFFICIENT_ENERGY',
      message: `Énergie insuffisante (${currentEnergy}/${cost}).`,
      state: nextState,
      target,
    };
  }

  // 3. Résolution de la réussite (n'avance PAS la date en cas d'échec)
  const succeeded = rollSuccess <= accuracy;
  if (!succeeded) {
    nextState.energy = currentEnergy - Math.floor(cost / 2);
    return {
      ok: false,
      reason: 'FAILED_ROLL',
      message: `Échec de l'activation de ${power.name}.`,
      state: nextState,
      target,
    };
  }

  // 4. Consommation d'énergie et application des effets
  nextState.energy = currentEnergy - cost;
  let nextTarget = target ? { ...target } : null;
  const appliedEffects = [];

  for (const effect of power.effects || []) {
    if (effect.type === 'damage' && nextTarget) {
      const dmg = Number(effect.value ?? power.power ?? 0);
      nextTarget.hp = Math.max(0, (nextTarget.hp ?? 100) - dmg);
      appliedEffects.push({ type: 'damage', value: dmg });
    } else if (effect.type === 'heal') {
      const heal = Number(effect.value ?? 0);
      nextState.hp = Math.min(Number(nextState.maxHp ?? 100), (nextState.hp ?? 100) + heal);
      appliedEffects.push({ type: 'heal', value: heal });
    } else if (effect.type === 'move_zone' && effect.zoneId !== undefined) {
      nextState.zoneId = effect.zoneId;
      appliedEffects.push({ type: 'move_zone', zoneId: effect.zoneId });
    }
  }

  // 5. Avancement du calendrier d'un jour (selon la règle du README)
  const advancesTime = power.advancesTime !== false;
  if (advancesTime) {
    nextState.date = addDays(nextState.date, 1);
  }

  // 6. Pose du cooldown à partir de la nouvelle date (ou date courante)
  const cooldownDays = Number(power.cooldownDays ?? 0);
  if (cooldownDays > 0) {
    nextState.cooldowns[power.id] = addDays(nextState.date, cooldownDays);
  }

  return {
    ok: true,
    reason: 'SUCCESS',
    message: `${power.name} activé. Date : ${nextState.date}.`,
    appliedEffects,
    state: nextState,
    target: nextTarget,
  };
}
