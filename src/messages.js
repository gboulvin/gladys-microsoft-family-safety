// -----------------------------------------------------------------------------
// User-facing texts built by the code, in the four languages of the manifest.
// -----------------------------------------------------------------------------

export const NO_TOKEN_MESSAGE = {
  en: 'Paste your Microsoft refresh token in the configuration first.',
  fr: "Collez d'abord votre jeton de rafraîchissement Microsoft dans la configuration.",
  de: 'Fügen Sie zuerst Ihr Microsoft-Refresh-Token in der Konfiguration ein.',
  es: 'Pegue primero su token de actualización de Microsoft en la configuración.',
};

export const AUTH_MESSAGE = {
  en: 'Microsoft refused the token: generate a new one (see the documentation).',
  fr: 'Microsoft a refusé le jeton : générez-en un nouveau (voir la documentation).',
  de: 'Microsoft hat das Token abgelehnt: Erzeugen Sie ein neues (siehe Dokumentation).',
  es: 'Microsoft rechazó el token: genere uno nuevo (consulte la documentación).',
};

export const UNREACHABLE_MESSAGE = {
  en: 'The Microsoft Family Safety cloud could not be reached, try again later.',
  fr: 'Le cloud Microsoft Family Safety est injoignable, réessayez plus tard.',
  de: 'Die Microsoft Family Safety-Cloud ist nicht erreichbar, versuchen Sie es später erneut.',
  es: 'No se pudo contactar con la nube de Microsoft Family Safety, inténtelo más tarde.',
};

/** Translate a client error into a message the user can act on. */
export function errorMessage(err) {
  if (err?.code === 'no_token') return NO_TOKEN_MESSAGE;
  if (err?.code === 'auth') return AUTH_MESSAGE;
  return UNREACHABLE_MESSAGE;
}

export function childrenFound(count) {
  return {
    en: `Connected: ${count} child account(s) found.`,
    fr: `Connecté : ${count} compte(s) enfant trouvé(s).`,
    de: `Verbunden: ${count} Kinderkonto/-konten gefunden.`,
    es: `Conectado: ${count} cuenta(s) de niño encontrada(s).`,
  };
}

export const UNKNOWN_CHILD_MESSAGE = {
  en: 'Unknown child: run a device scan first.',
  fr: "Enfant inconnu : lancez d'abord une recherche d'appareils.",
  de: 'Unbekanntes Kind: Starten Sie zuerst eine Gerätesuche.',
  es: 'Niño desconocido: inicie primero una búsqueda de dispositivos.',
};

/** "1 h 05" / "42 min", language-neutral. */
export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
}
