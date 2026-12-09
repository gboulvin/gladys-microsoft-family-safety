// Shared fixtures: a fake Microsoft cloud served through an injected `fetch`.
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ENDPOINTS } from '../src/familysafety.js';

export const ROSTER = {
  members: [
    { user: { puid: '111', firstName: 'Alice', lastName: 'Martin', role: 'Child' } },
    { user: { puid: '222', firstName: 'Bob', role: 'Child' } },
    { user: { puid: '999', firstName: 'Parent', role: 'Admin' } },
  ],
};

/**
 * Fake cloud. `usage` maps a puid to the screen-time answer; `calls` records
 * every request. The token endpoint rotates the refresh token.
 */
export function createFakeCloud(usage = {}) {
  const cloud = {
    calls: [],
    tokenStatus: 200,
    usage,
    async fetch(url, options = {}) {
      cloud.calls.push({ url, options });
      const json = (status, body) => ({ status, ok: status < 400, json: async () => body });
      if (url === ENDPOINTS.token) {
        if (cloud.tokenStatus !== 200) return json(cloud.tokenStatus, {});
        return json(200, {
          access_token: 'access',
          refresh_token: `rotated-${cloud.calls.length}`,
        });
      }
      if (url.endsWith('/v1/roster')) return json(200, ROSTER);
      const puid = url.split('/').at(-2);
      return json(200, cloud.usage[puid] ?? { usedSeconds: 0, allowanceSeconds: null });
    },
  };
  return cloud;
}

export const tempDir = () => mkdtemp(path.join(os.tmpdir(), 'mfs-'));
