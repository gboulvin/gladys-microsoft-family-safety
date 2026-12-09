// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration "Microsoft Family Safety".
// SDK wiring only: handlers are registered BEFORE connect(); the work lives in
// src/ (service.js reads the Microsoft cloud, child.js builds the devices).
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices } from './src/devices/index.js';
import { errorMessage, childrenFound } from './src/messages.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { createService } from './src/service.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Read the cloud, publish the devices and states, nudge the widget.
async function sync(options) {
  const children = await service.refresh(gladys, config, options);
  if (children) {
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, children));
    refreshWidgets(gladys);
  }
  return children;
}

// Report the application-level status shown in the Configuration screen.
async function reportStatus(err) {
  if (!err) return gladys.setConnectionStatus(true);
  logger.error(`Microsoft Family Safety read failed: ${err.message}`);
  return gladys.setConnectionStatus(false, errorMessage(err)).catch(() => {});
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the family');
  await sync({ force: true });
});

// Polling: Gladys polls once a minute at most, the service applies the user's
// own interval and shares one cloud read between all the children.
gladys.onPoll(async () => {
  try {
    await sync();
    await reportStatus();
  } catch (err) {
    await reportStatus(err);
    throw err;
  }
});

// Manifest action: the "Test the connection" button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  try {
    const children = await sync({ force: true });
    await reportStatus();
    return childrenFound(children.length);
  } catch (err) {
    await reportStatus(err);
    // Resolve the explanation: it is displayed under the button.
    return errorMessage(err);
  }
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config, service }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, service }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config, service }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  if (!config.refresh_token) return;
  try {
    await sync({ force: true });
    await reportStatus();
  } catch (err) {
    await reportStatus(err);
  }
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    if (!config.refresh_token) {
      await gladys.setConnectionStatus(false, errorMessage({ code: 'no_token' }));
      return;
    }
    await sync({ force: true });
    await reportStatus();
  } catch (err) {
    await reportStatus(err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Microsoft Family Safety integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
