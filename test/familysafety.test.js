import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FamilySafetyError,
  exchangeRefreshToken,
  fetchChildren,
  parseRoster,
  parseUsage,
} from '../src/familysafety.js';
import { ROSTER, createFakeCloud } from './helpers.js';

test('parseRoster keeps the children only', () => {
  assert.deepEqual(parseRoster(ROSTER), [
    { id: '111', name: 'Alice Martin' },
    { id: '222', name: 'Bob' },
  ]);
  assert.deepEqual(parseRoster(undefined), []);
});

test('parseUsage computes minutes and remaining time', () => {
  const usage = parseUsage({
    usedSeconds: 3600,
    allowanceSeconds: 5400,
    devices: [{ name: 'PC', usedSeconds: 1800 }],
  });
  assert.equal(usage.usedMinutes, 60);
  assert.equal(usage.limitMinutes, 90);
  assert.equal(usage.remainingMinutes, 30);
  assert.deepEqual(usage.devices, [{ name: 'PC', usedMinutes: 30 }]);
});

test('parseUsage without limit has no remaining time, and never goes negative', () => {
  assert.equal(parseUsage({ usedSeconds: 60 }).remainingMinutes, null);
  assert.equal(parseUsage({ usedSeconds: 7200, allowanceSeconds: 3600 }).remainingMinutes, 0);
  assert.equal(parseUsage({}).usedMinutes, 0);
});

test('exchangeRefreshToken returns the rotated token', async () => {
  const cloud = createFakeCloud();
  const session = await exchangeRefreshToken(cloud.fetch, 'old');
  assert.equal(session.accessToken, 'access');
  assert.match(session.refreshToken, /^rotated-/);
  assert.match(String(cloud.calls[0].options.body), /refresh_token=old/);
});

test('exchangeRefreshToken fails with typed errors', async () => {
  await assert.rejects(exchangeRefreshToken(createFakeCloud().fetch, ''), { code: 'no_token' });
  const cloud = createFakeCloud();
  cloud.tokenStatus = 400;
  await assert.rejects(exchangeRefreshToken(cloud.fetch, 'x'), { code: 'auth' });
  const offline = async () => {
    throw new Error('offline');
  };
  await assert.rejects(exchangeRefreshToken(offline, 'x'), (err) => {
    assert.ok(err instanceof FamilySafetyError);
    return err.code === 'network';
  });
});

test('fetchChildren reads every child with its usage', async () => {
  const cloud = createFakeCloud({ 111: { usedSeconds: 1200, allowanceSeconds: 3600 } });
  const children = await fetchChildren(cloud.fetch, 'access');
  assert.equal(children.length, 2);
  assert.equal(children[0].remainingMinutes, 40);
  assert.equal(children[1].limitMinutes, null);
  assert.match(cloud.calls[0].options.headers.Authorization, /access/);
});
