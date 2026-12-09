import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { createService, LIMIT_REACHED_TRIGGER, TIME_LOW_TRIGGER } from '../src/service.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeCloud, tempDir } from './helpers.js';

const config = normalizeConfig({ refresh_token: 'token' });
const usage = (usedMin, limitMin) => ({
  usedSeconds: usedMin * 60,
  allowanceSeconds: limitMin * 60,
});

async function setup(initial) {
  const cloud = createFakeCloud(initial);
  const service = createService({ fetchFn: cloud.fetch, dataDir: await tempDir() });
  return { cloud, service, gladys: createFakeGladys() };
}

test('devices: one per child, complete features, external ids from the account id', async () => {
  const { service, gladys } = await setup();
  const children = await service.refresh(gladys, config);
  const devices = buildDiscoveredDevices(gladys, children);
  assert.equal(devices.length, 2);
  assert.equal(devices[0].external_id, gladys.externalIds('child', '111').device);
  for (const feature of devices.flatMap((d) => d.features)) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id} lacks ${key}`);
    }
  }
  await gladys.publishDiscoveredDevices(devices); // the fake refuses an invalid payload
});

test('refresh publishes the states; remaining only with a limit', async () => {
  const { service, gladys } = await setup({ 111: usage(20, 60) });
  await service.refresh(gladys, config);
  const states = gladys.fake.states;
  assert.equal(states.length, 3, 'Alice: used + remaining, Bob: used only');
  assert.deepEqual(
    states.slice(0, 2).map((s) => s.state),
    [20, 40],
  );
});

test('the rotated refresh token is stored and reused, until the config token changes', async () => {
  const { service, gladys, cloud } = await setup();
  await service.refresh(gladys, config, { force: true });
  await service.refresh(gladys, config, { force: true });
  const bodies = cloud.calls.filter((c) => c.options.body).map((c) => String(c.options.body));
  assert.match(bodies[0], /refresh_token=token/);
  assert.match(bodies[1], /refresh_token=rotated-/);
  await service.refresh(gladys, { ...config, refresh_token: 'fresh' }, { force: true });
  const last = cloud.calls.filter((c) => c.options.body).at(-1);
  assert.match(String(last.options.body), /refresh_token=fresh/);
});

test('the session file is only written under the data directory', async () => {
  const dir = await tempDir();
  const cloud = createFakeCloud();
  const service = createService({ fetchFn: cloud.fetch, dataDir: dir });
  await service.refresh(createFakeGladys(), config);
  assert.match(await readFile(`${dir}/session.json`, 'utf8'), /rotated-/);
});

test('polls are skipped until the configured interval, and shared when concurrent', async () => {
  const { service, gladys, cloud } = await setup();
  const [a, b] = await Promise.all([
    service.refresh(gladys, config),
    service.refresh(gladys, config, { force: true }),
  ]);
  assert.equal(a, b, 'one read shared');
  assert.equal(await service.refresh(gladys, config), null, 'not due yet');
  assert.equal(cloud.calls.filter((c) => c.url.endsWith('/v1/roster')).length, 1);
});

test('triggers fire once per transition, never on the first read', async () => {
  const { service, gladys, cloud } = await setup({ 111: usage(10, 60) });
  const read = () => service.refresh(gladys, config, { force: true });
  await read();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read is a state');

  cloud.usage = { 111: usage(50, 60) }; // 10 left <= 15
  await read();
  await read();
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TIME_LOW_TRIGGER],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.remaining_minutes, 10);

  cloud.usage = { 111: usage(60, 60) };
  await read();
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TIME_LOW_TRIGGER, LIMIT_REACHED_TRIGGER],
  );
});

test('a failing read rejects and keeps the previous data', async () => {
  const { service, gladys, cloud } = await setup();
  await service.refresh(gladys, config, { force: true });
  cloud.tokenStatus = 401;
  await assert.rejects(service.refresh(gladys, config, { force: true }), { code: 'auth' });
  assert.equal(service.children.length, 2);
});
