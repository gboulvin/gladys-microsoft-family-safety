import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCREEN_TIME_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { createService } from '../src/service.js';
import { normalizeConfig } from '../src/config.js';
import { createFakeCloud, tempDir } from './helpers.js';

const config = normalizeConfig({ refresh_token: 'token' });
const widget = WIDGETS[SCREEN_TIME_WIDGET];

async function setup(usage) {
  const cloud = createFakeCloud(usage);
  const service = createService({ fetchFn: cloud.fetch, dataDir: await tempDir() });
  return { service, gladys: createFakeGladys() };
}

const getContent = ({ gladys, service }) => widget.get(gladys, { settings: {}, config, service });

test('the content is valid with children, colored by remaining time', async () => {
  const ctx = await setup({
    111: { usedSeconds: 3600, allowanceSeconds: 3600 },
    222: { usedSeconds: 600, allowanceSeconds: 7200 },
  });
  await ctx.service.refresh(ctx.gladys, config);
  const content = await getContent(ctx);
  assert.deepEqual(validateWidgetContent(content), []);
  const [status] = content.components;
  assert.deepEqual(
    status.items.map((i) => i.color),
    ['danger', 'success'],
  );
});

test('the content is valid before the first read', async () => {
  const content = await getContent(await setup());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the refresh button reads the cloud and answers a short toast', async () => {
  const ctx = await setup();
  const message = await widget.action(ctx.gladys, {
    actionKey: 'refresh',
    config,
    service: ctx.service,
  });
  assert.ok(message.en.length <= 200);
  assert.equal(ctx.service.children.length, 2);
});

test('an unknown widget action fails', async () => {
  const ctx = await setup();
  await assert.rejects(
    widget.action(ctx.gladys, { actionKey: 'nope', config, service: ctx.service }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
