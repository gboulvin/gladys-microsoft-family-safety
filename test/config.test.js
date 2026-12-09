import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the token and coerces numbers', () => {
  const config = normalizeConfig({
    refresh_token: ' abc ',
    poll_frequency: '600',
    low_time_minutes: 'x',
  });
  assert.equal(config.refresh_token, 'abc');
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.low_time_minutes, DEFAULT_CONFIG.low_time_minutes);
});

test('normalizeConfig never polls faster than once a minute', () => {
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
});
