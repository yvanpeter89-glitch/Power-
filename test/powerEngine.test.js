import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, resolvePowerUse } from '../src/powerEngine.js';

const basePower = {
  id: 'pulse_sismique',
  name: 'Pulsation sismique',
  power: 35,
  cost: 20,
  cooldownDays: 3,
  advancesTime: true,
  effects: [{ type: 'damage', value: 35 }],
};

test('addDays gère les fins de mois et années bissextiles', () => {
  assert.equal(addDays('31/12/2026', 1), '01/01/2027');
  assert.equal(addDays('28/02/2028', 1), '29/02/2028');
  assert.equal(addDays('29/02/2028', 1), '01/03/2028');
});

test('résolution réussie : dégâts, avance la date de +1 jour et pose le cooldown', () => {
  const state = { date: '10/05/2026', energy: 100, hp: 100, cooldowns: {} };
  const target = { hp: 100, zoneId: 4 };

  const res = resolvePowerUse({
    power: basePower,
    state,
    target,
    rollSuccess: 0.2,
    accuracy: 0.9,
  });

  assert.equal(res.ok, true);
  assert.equal(res.state.date, '11/05/2026');
  assert.equal(res.state.energy, 80);
  assert.equal(res.target.hp, 65);
  assert.equal(res.state.cooldowns.pulse_sismique, '14/05/2026');
  assert.equal(state.date, '10/05/2026'); // état d'origine non muté
});

test('bloque la réutilisation tant que le cooldown calendaire est actif', () => {
  const state = {
    date: '13/05/2026',
    energy: 100,
    cooldowns: { pulse_sismique: '14/05/2026' },
  };

  const res = resolvePowerUse({ power: basePower, state });

  assert.equal(res.ok, false);
  assert.equal(res.reason, 'ON_COOLDOWN');
  assert.equal(res.state.date, '13/05/2026');
});

test('autorise la réutilisation le jour où le cooldown expire', () => {
  const state = {
    date: '14/05/2026',
    energy: 100,
    cooldowns: { pulse_sismique: '14/05/2026' },
  };

  const res = resolvePowerUse({ power: basePower, state });

  assert.equal(res.ok, true);
  assert.equal(res.state.date, '15/05/2026');
  assert.equal(res.state.cooldowns.pulse_sismique, '18/05/2026');
});

test('échec de jet : n’avance pas la date et ne pose pas de cooldown', () => {
  const state = { date: '01/06/2026', energy: 100, cooldowns: {} };
  const target = { hp: 80 };

  const res = resolvePowerUse({
    power: basePower,
    state,
    target,
    rollSuccess: 0.95,
    accuracy: 0.5,
  });

  assert.equal(res.ok, false);
  assert.equal(res.reason, 'FAILED_ROLL');
  assert.equal(res.state.date, '01/06/2026');
  assert.equal(res.target.hp, 80);
  assert.equal(res.state.cooldowns.pulse_sismique, undefined);
});
