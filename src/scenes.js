// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Both are read-only: they
// never fire a scene event as a consequence (it would loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the cloud now instead of waiting for the next poll.
  async refresh_screen_time(gladys, { config, service }) {
    logger.info('Scene action refresh_screen_time');
    const children = await service.refresh(gladys, config, { force: true });
    return { children: children.length };
  },

  // Read today's screen time of one child, for the following actions.
  async get_screen_time(gladys, { fields, config, service }) {
    logger.info(`Scene action get_screen_time <- ${fields.child}`);
    await service.refresh(gladys, config, { force: true });
    const child = service.findChild(gladys, fields.child);
    if (!child) throw new Error(`Unknown child ${fields.child}`);
    return {
      used_minutes: child.usedMinutes,
      remaining_minutes: child.remainingMinutes ?? -1,
      has_limit: child.limitMinutes !== null,
    };
  },
};
