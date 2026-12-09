import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { LIMIT_REACHED_TRIGGER, TIME_LOW_TRIGGER, createService } from '../src/service.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeCloud, tempDir } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ refresh_token: 'token' });
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

async function setup() {
  const cloud = createFakeCloud({ 111: { usedSeconds: 1800, allowanceSeconds: 3600 } });
  const service = createService({ fetchFn: cloud.fetch, dataDir: await tempDir() });
  return { service, gladys: createFakeGladys() };
}

test('refresh_screen_time reads the cloud and returns the declared output', async () => {
  const { service, gladys } = await setup();
  const out = await SCENE_ACTIONS.refresh_screen_time(gladys, { fields: {}, config, service });
  assert.deepEqual(out, { children: 2 });
});

test('get_screen_time returns the declared outputs only', async () => {
  const { service, gladys } = await setup();
  const out = await SCENE_ACTIONS.get_screen_time(gladys, {
    fields: { child: gladys.externalIds('child', '111').device },
    config,
    service,
  });
  assert.deepEqual(out, { used_minutes: 30, remaining_minutes: 30, has_limit: true });
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'get_screen_time').outputs);
  assert.deepEqual(Object.keys(out).sort(), [...declared].sort());
});

test('get_screen_time fails on an unknown child', async () => {
  const { service, gladys } = await setup();
  await assert.rejects(
    SCENE_ACTIONS.get_screen_time(gladys, { fields: { child: 'nope' }, config, service }),
    /Unknown child/,
  );
});

test('fired trigger data only carries keys the trigger declares', async () => {
  const cloud = createFakeCloud({ 111: { usedSeconds: 600, allowanceSeconds: 3600 } });
  const service = createService({ fetchFn: cloud.fetch, dataDir: await tempDir() });
  const gladys = createFakeGladys();
  await service.refresh(gladys, config, { force: true });
  cloud.usage = { 111: { usedSeconds: 3000, allowanceSeconds: 3600 } };
  await service.refresh(gladys, config, { force: true });
  cloud.usage = { 111: { usedSeconds: 3600, allowanceSeconds: 3600 } };
  await service.refresh(gladys, config, { force: true });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TIME_LOW_TRIGGER, LIMIT_REACHED_TRIGGER],
  );
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} is not declared`);
      assert.ok(value === null || typeof value !== 'object');
    }
  }
});
