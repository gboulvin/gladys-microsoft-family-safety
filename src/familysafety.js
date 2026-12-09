// -----------------------------------------------------------------------------
// Microsoft Family Safety cloud client.
//
// Microsoft publishes no official API for Family Safety: like the Home
// Assistant integration (built on the community `pyfamilysafety` library), this
// talks to the endpoints the Family Safety mobile app uses, with an OAuth
// refresh token the user extracts once (see docs). Every URL and identifier
// lives in ENDPOINTS below, and every response is read in ONE parser each, so
// a change on Microsoft's side is a one-place fix. No network in the tests:
// the client takes an injectable `fetch`.
// -----------------------------------------------------------------------------

export const ENDPOINTS = {
  token: 'https://login.live.com/oauth20_token.srf',
  clientId: '0000000048093EE3',
  scope: 'service::familysafety.microsoft.com::MBI_SSL',
  api: 'https://mobileaggregator.family.microsoft.com/api',
};

// Roles that are children, case-insensitive (the parents have no screen time
// to watch).
const CHILD_ROLES = ['child', 'user'];

export class FamilySafetyError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'FamilySafetyError';
    // 'no_token' | 'auth' | 'http' | 'network'
    this.code = code;
  }
}

async function requestJson(fetchFn, url, options) {
  let response;
  try {
    response = await fetchFn(url, { signal: AbortSignal.timeout(20_000), ...options });
  } catch (err) {
    throw new FamilySafetyError('network', `Request failed: ${err.message}`);
  }
  if (response.status === 401 || response.status === 400) {
    throw new FamilySafetyError('auth', `Rejected by Microsoft (HTTP ${response.status})`);
  }
  if (!response.ok) {
    throw new FamilySafetyError('http', `Unexpected HTTP ${response.status}`);
  }
  return response.json();
}

/**
 * Exchange a refresh token for an access token. Microsoft rotates the refresh
 * token on every exchange: the caller must keep the new one.
 */
export async function exchangeRefreshToken(fetchFn, refreshToken) {
  if (!refreshToken) {
    throw new FamilySafetyError('no_token', 'No refresh token configured');
  }
  const body = await requestJson(fetchFn, ENDPOINTS.token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: ENDPOINTS.clientId,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      scope: ENDPOINTS.scope,
    }),
  });
  if (!body.access_token) {
    throw new FamilySafetyError('auth', 'No access token in the answer');
  }
  return { accessToken: body.access_token, refreshToken: body.refresh_token ?? refreshToken };
}

const authHeaders = (accessToken) => ({
  Authorization: `MSAuth1.0 usertoken="${accessToken}", type="MSA"`,
  Accept: 'application/json',
});

/** Read the roster: `{ members: [{ user: { puid, firstName, role } }] }`. */
export function parseRoster(body) {
  return (body?.members ?? [])
    .map((member) => member.user ?? member)
    .filter(
      (user) => user?.puid && CHILD_ROLES.includes(String(user.role ?? 'child').toLowerCase()),
    )
    .map((user) => ({
      id: String(user.puid),
      name: [user.firstName, user.lastName].filter(Boolean).join(' ') || `Child ${user.puid}`,
    }));
}

/**
 * Read one child's usage of today:
 * `{ usedSeconds, allowanceSeconds | null, devices: [{ name, usedSeconds }] }`.
 */
export function parseUsage(body) {
  const minutes = (seconds) => Math.max(0, Math.round(Number(seconds) / 60));
  const used = Number(body?.usedSeconds);
  const allowance = body?.allowanceSeconds;
  const hasLimit = allowance !== null && allowance !== undefined && Number.isFinite(+allowance);
  const usedMinutes = Number.isFinite(used) ? minutes(used) : 0;
  const limitMinutes = hasLimit ? minutes(allowance) : null;
  return {
    usedMinutes,
    limitMinutes,
    remainingMinutes: hasLimit ? Math.max(0, limitMinutes - usedMinutes) : null,
    devices: (body?.devices ?? []).map((device) => ({
      name: String(device.name ?? 'Device'),
      usedMinutes: Number.isFinite(Number(device.usedSeconds)) ? minutes(device.usedSeconds) : 0,
    })),
  };
}

/** Fetch every child with today's screen time. */
export async function fetchChildren(fetchFn, accessToken) {
  const headers = authHeaders(accessToken);
  const roster = parseRoster(await requestJson(fetchFn, `${ENDPOINTS.api}/v1/roster`, { headers }));
  const children = [];
  for (const child of roster) {
    const usage = await requestJson(
      fetchFn,
      `${ENDPOINTS.api}/v1/screentime/${encodeURIComponent(child.id)}/today`,
      { headers },
    );
    children.push({ ...child, ...parseUsage(usage) });
  }
  return children;
}
