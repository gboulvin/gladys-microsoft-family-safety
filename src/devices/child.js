// -----------------------------------------------------------------------------
// Device type: CHILD. One Gladys device per child of the Microsoft family,
// carrying today's screen time (all Windows / Xbox devices together).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'child';

// Feature keys: forever, Gladys keys the history on them.
const FEATURE = { USED: 'used-today', REMAINING: 'remaining-today' };

// Minutes in a day: the upper bound of both features.
const DAY_MINUTES = 1440;

// The platform id is the Microsoft account id (puid), never the first name.
export function deviceExternalId(gladys, child) {
  return gladys.externalIds(DEVICE_TYPE, child.id).device;
}

export function buildDevice(gladys, child) {
  const ids = gladys.externalIds(DEVICE_TYPE, child.id);
  const feature = (name, key) => ({
    name,
    external_id: ids.feature(key),
    category: DEVICE_FEATURE_CATEGORIES.DURATION,
    type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
    unit: DEVICE_FEATURE_UNITS.MINUTES,
    min: 0,
    max: DAY_MINUTES,
    read_only: true,
    has_feedback: false,
    keep_history: true,
  });
  return {
    name: child.name,
    external_id: ids.device,
    // Gladys polls at most once a minute; the user's own interval is applied
    // by the service (see src/service.js).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      feature('Screen time today', FEATURE.USED),
      feature('Screen time remaining today', FEATURE.REMAINING),
    ],
  };
}

/** The states to publish for a child (remaining only when a limit is set). */
export function buildStates(gladys, child) {
  const ids = gladys.externalIds(DEVICE_TYPE, child.id);
  const states = [
    { device_feature_external_id: ids.feature(FEATURE.USED), state: child.usedMinutes },
  ];
  if (child.remainingMinutes !== null) {
    states.push({
      device_feature_external_id: ids.feature(FEATURE.REMAINING),
      state: child.remainingMinutes,
    });
  }
  return states;
}
