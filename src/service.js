// -----------------------------------------------------------------------------
// Polling service: one read of the Microsoft cloud serves every child device,
// the dashboard widget and the scene actions. It keeps the last answer, the
// rotating refresh token (under /data, the only writable volume) and detects
// the transitions that fire the scene triggers.
// -----------------------------------------------------------------------------

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { exchangeRefreshToken, fetchChildren } from './familysafety.js';
import { buildStates, deviceExternalId } from './devices/child.js';

const logger = createLogger({ name: 'service' });

// Gladys' poll ticks drift by a few ms: a read due within the next half-minute
// runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

// Scene trigger keys, as declared in the manifest `scene_triggers`.
export const LIMIT_REACHED_TRIGGER = 'screen_time_limit_reached';
export const TIME_LOW_TRIGGER = 'screen_time_low';
export const SCENE_TRIGGER_KEYS = [LIMIT_REACHED_TRIGGER, TIME_LOW_TRIGGER];

export function createService({ fetchFn = fetch, dataDir = process.env.DATA_DIR ?? '/data' } = {}) {
  const sessionFile = path.join(dataDir, 'session.json');
  let children = [];
  let lastRefresh;
  let inFlight;
  // external_id -> { limitReached, low } of the previous read.
  const previous = new Map();

  // The refresh token rotates at each exchange. The stored one wins, unless
  // the user pasted a different one in the config since.
  async function currentRefreshToken(configToken) {
    try {
      const stored = JSON.parse(await readFile(sessionFile, 'utf8'));
      if (stored.source === configToken && stored.refresh_token) {
        return stored.refresh_token;
      }
    } catch {
      // No stored session yet.
    }
    return configToken;
  }

  async function saveSession(configToken, refreshToken) {
    try {
      await mkdir(dataDir, { recursive: true });
      await writeFile(
        sessionFile,
        JSON.stringify({ source: configToken, refresh_token: refreshToken }),
        { mode: 0o600 },
      );
    } catch (err) {
      // Not fatal: the configured token is tried again next time.
      logger.warn(`Cannot store the session: ${err.message}`);
    }
  }

  async function fetchAll(config) {
    const token = await currentRefreshToken(config.refresh_token);
    const session = await exchangeRefreshToken(fetchFn, token);
    await saveSession(config.refresh_token, session.refreshToken);
    return fetchChildren(fetchFn, session.accessToken);
  }

  async function fireTriggers(gladys, config, list) {
    for (const child of list) {
      const id = deviceExternalId(gladys, child);
      const state = {
        limitReached: child.limitMinutes !== null && child.remainingMinutes === 0,
        low:
          child.remainingMinutes !== null &&
          child.remainingMinutes > 0 &&
          child.remainingMinutes <= config.low_time_minutes,
      };
      const before = previous.get(id);
      previous.set(id, state);
      // No event on the very first read: it is a state, not something that
      // happened. One event per false -> true transition, never per poll.
      if (!before) continue;
      // Only the keys the trigger declares (fields and variables) are kept.
      const common = { child: id, child_name: child.name };
      if (state.limitReached && !before.limitReached) {
        await gladys.publishSceneEvent(LIMIT_REACHED_TRIGGER, {
          ...common,
          screen_time_minutes: child.usedMinutes,
        });
      } else if (state.low && !before.low && !state.limitReached) {
        await gladys.publishSceneEvent(TIME_LOW_TRIGGER, {
          ...common,
          remaining_minutes: child.remainingMinutes,
        });
      }
    }
  }

  return {
    get children() {
      return children;
    },

    /** The child behind a device external_id, from the last read. */
    findChild(gladys, externalId) {
      return children.find((child) => deviceExternalId(gladys, child) === externalId);
    },

    /**
     * Read the cloud, publish the states and fire the triggers. Resolves the
     * children, or `null` when the read was skipped (not due yet). Concurrent
     * calls share one request.
     */
    async refresh(gladys, config, { force = false } = {}) {
      const due =
        force ||
        lastRefresh === undefined ||
        Date.now() - lastRefresh >= config.poll_frequency * 1000 - POLL_TOLERANCE_MS;
      if (!due) return null;
      if (!inFlight) {
        inFlight = (async () => {
          const list = await fetchAll(config);
          children = list;
          lastRefresh = Date.now();
          const states = list.flatMap((child) => buildStates(gladys, child));
          if (states.length > 0)
            await gladys.publishChangedStates(states, { heartbeat: 30 * 60 * 1000 });
          await fireTriggers(gladys, config, list);
          return list;
        })().finally(() => {
          inFlight = undefined;
        });
      }
      return inFlight;
    },
  };
}
