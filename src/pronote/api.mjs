/* PRONOTE credentials are never persisted here. The API reads the current STUDYX access token on each account request. */
export class PronoteError extends Error {
  constructor(code, message, retryAfterSeconds = 0) { super(message); this.code = code; this.retryAfterSeconds = retryAfterSeconds; }
}
const MESSAGES = {
  ORIGIN_DENIED: 'Le serveur PRONOTE ne reconnaît pas cette adresse STUDYX.',
  INVALID_INPUT: 'Vérifie les informations saisies et le format du QR code.',
  SESSION_EXPIRED: 'La session PRONOTE a expiré. Vérifie le service ou reconnecte PRONOTE.',
  NOT_CONNECTED: 'Connecte PRONOTE avant de synchroniser.',
  RATE_LIMITED: 'La synchronisation est trop rapprochée. Réessaie dans quelques minutes.',
  INVALID_QR: 'Ce QR code PRONOTE est invalide ou ne correspond pas à cet établissement.',
  AUTH_FAILED: 'Connexion refusée. Vérifie le QR code, son code à 4 chiffres et les demandes de sécurité de PRONOTE.',
  SECOND_FACTOR_REQUIRED: 'PRONOTE demande une vérification de sécurité supplémentaire. Renseigne le code demandé dans le champ prévu. Aucune étape de sécurité n’est désactivée.',
  UPSTREAM_INCOMPATIBLE: 'Cette version de PRONOTE n’est pas compatible avec la bibliothèque installée. Utilise l’import ICS en attendant.',
  STUDYX_AUTH_REQUIRED: 'Reconnecte-toi à ton compte STUDYX pour retrouver ta liaison PRONOTE.',
  AUTH_UNAVAILABLE: 'Le compte STUDYX ne peut pas être vérifié pour le moment. Réessaie dans quelques instants.',
  LINK_UNAVAILABLE: 'La liaison PRONOTE sur ce Mac est indisponible pour le moment.',
  LINK_STORAGE_UNAVAILABLE: 'Le Trousseau de ce Mac est indisponible. Vérifie son accès avant de réessayer.',
  LINK_RECONNECT_REQUIRED: 'PRONOTE demande une nouvelle connexion. Reconnecte ton espace élève pour rétablir la liaison.',
  WORKSPACE_REQUIRED: 'Recharge STUDYX pour identifier ton espace de données.',
  ACCOUNT_PIN_REQUIRED: 'PRONOTE demande un code de sécurité supplémentaire. Renseigne-le dans le champ prévu.',

  CSRF_INVALID: 'La session de connexion a changé. Recharge les paramètres PRONOTE.',
  WORKSPACE_MISMATCH: 'Reconnecte PRONOTE dans cet espace STUDYX.',
  INSTANCE_NOT_ALLOWED: 'Ce connecteur accepte uniquement ton établissement et la démonstration officielle.',
  UPSTREAM_UNAVAILABLE: 'PRONOTE ne répond pas ou cette version est incompatible. Le cache reste consultable.',
  CONNECTOR_UNAVAILABLE: 'STUDYX ne peut pas joindre le service de synchronisation. Tu peux toujours importer un calendrier ICS.',
};
/** @param {string} workspace @param {typeof fetch} [fetcher] @param {() => string | undefined} [accessToken] */
export function createPronoteAPI(workspace, fetcher = (...args) => fetch(...args), accessToken = () => undefined) {
  let csrf = '';
  async function request(path, body) {
    const headers = { Accept: 'application/json', 'X-STUDYX-Workspace': workspace };
    const token = workspace === 'guest' ? undefined : accessToken();
    if (token) {
      if (typeof location !== 'undefined' && location.hostname.endsWith('.chatgpt.site')) headers['X-STUDYX-Account'] = 'Bearer ' + token;
      else headers.Authorization = 'Bearer ' + token;
    }
    if (body !== undefined) { headers['Content-Type'] = 'application/json'; headers['X-STUDYX-CSRF'] = csrf; }
    let response, result;
    try {
      response = await fetcher('/api/pronote' + path, {method: body === undefined ? 'GET' : 'POST', headers, credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(90000), ...(body !== undefined ? {body: JSON.stringify(body)} : {})});
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Non JSON');
      result = await response.json();
    } catch { throw new PronoteError('CONNECTOR_UNAVAILABLE', MESSAGES.CONNECTOR_UNAVAILABLE); }
    if (!response.ok) {
      const receivedCode = String(result?.error?.code || result?.detail?.code || result?.code || (response.status === 429 ? 'RATE_LIMITED' : response.status === 401 ? 'SESSION_EXPIRED' : 'UPSTREAM_UNAVAILABLE')).toUpperCase();
      const code = Object.hasOwn(MESSAGES, receivedCode) ? receivedCode : 'UPSTREAM_UNAVAILABLE';
      const rawRetry = Number(result?.error?.retryAfterSeconds || result?.detail?.retryAfterSeconds || response.headers.get('Retry-After') || 0);
      const retry = Number.isFinite(rawRetry) ? Math.min(86400, Math.max(0, rawRetry)) : 0;
      throw new PronoteError(code, MESSAGES[code], retry);
    }
    if (typeof result?.csrfToken === 'string') csrf = result.csrfToken;
    return result;
  }
  return { status: () => request('/status'), resume: () => request('/resume', {}), connectDemo: () => request('/connect/demo', {}), connectPassword: payload => request('/connect/password', payload), connectQR: payload => request('/connect/qr', payload), sync: () => request('/sync', {}), disconnect: () => request('/disconnect', {}), forget: () => { csrf = ''; } };
}
