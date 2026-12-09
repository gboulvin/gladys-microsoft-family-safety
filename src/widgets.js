// -----------------------------------------------------------------------------
// Dashboard widget `screen_time`: today's screen time of every child, with a
// refresh button. Declarative content (no HTML), rendered by the core.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { formatDuration } from './messages.js';

const logger = createLogger({ name: 'widgets' });

export const SCREEN_TIME_WIDGET = 'screen_time';
const ACTIONS = { REFRESH: 'refresh' };

const NO_CHILD = {
  en: 'No child found: run a device scan.',
  fr: "Aucun enfant : lancez une recherche d'appareils.",
  de: 'Kein Kind gefunden: Starten Sie eine Gerätesuche.',
  es: 'Ningún niño: inicie una búsqueda de dispositivos.',
};

function row(child, lowMinutes) {
  const limit = child.limitMinutes;
  let color = WIDGET_COLORS.SUCCESS;
  if (limit !== null && child.remainingMinutes === 0) color = WIDGET_COLORS.DANGER;
  else if (limit !== null && child.remainingMinutes <= lowMinutes) color = WIDGET_COLORS.WARNING;
  return {
    label: child.name.slice(0, 40),
    icon: 'monitor',
    value:
      limit === null
        ? formatDuration(child.usedMinutes)
        : `${formatDuration(child.usedMinutes)} / ${formatDuration(limit)}`,
    color,
  };
}

export const WIDGETS = {
  [SCREEN_TIME_WIDGET]: {
    async get(gladys, { config, service }) {
      logger.debug(`onWidgetGet <- ${SCREEN_TIME_WIDGET}`);
      const children = service.children.slice(0, 10);
      return {
        // The service nudges the widget after each read: the TTL is a safety net.
        ttl_seconds: 300,
        components: [
          children.length > 0
            ? {
                type: 'status',
                items: children.map((child) => row(child, config.low_time_minutes)),
              }
            : { type: 'text', text: NO_CHILD, variant: 'caption' },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config, service }) {
      logger.info(`onWidgetAction <- ${SCREEN_TIME_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await service.refresh(gladys, config, { force: true });
        return { en: 'Updated.', fr: 'Mis à jour.', de: 'Aktualisiert.', es: 'Actualizado.' };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
