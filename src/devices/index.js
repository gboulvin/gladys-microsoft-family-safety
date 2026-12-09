// -----------------------------------------------------------------------------
// Device helpers. The devices are discovered from the Microsoft family: one per
// child (see child.js). Their external ids come from the Microsoft account id.
// -----------------------------------------------------------------------------

import { buildDevice } from './child.js';

/** The discovery payload for Gladys: one device per child. */
export function buildDiscoveredDevices(gladys, children) {
  return children.map((child) => buildDevice(gladys, child));
}
