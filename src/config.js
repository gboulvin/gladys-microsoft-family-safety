// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the
// received object so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest `config_schema`.
export const DEFAULT_CONFIG = {
  refresh_token: '',
  // Seconds between two reads of the Microsoft cloud (Gladys polls once a
  // minute at most, slower intervals skip polls).
  poll_frequency: 300,
  // Minutes left under which the `screen_time_low` trigger fires.
  low_time_minutes: 15,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const number = (key) => {
    const value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
    return Number.isFinite(value) ? value : DEFAULT_CONFIG[key];
  };
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    refresh_token: String(raw.refresh_token ?? '').trim(),
    poll_frequency: Math.max(60, number('poll_frequency')),
    low_time_minutes: Math.max(1, number('low_time_minutes')),
  };
}
