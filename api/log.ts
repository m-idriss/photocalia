import type { VercelRequest, VercelResponse } from '@vercel/node';

const ALLOWED_LEVELS = ['error', 'warn', 'info'] as const;
const ALLOWED_ORIGINS = new Set(['https://photocalia.com', 'https://www.photocalia.com']);
const MAX_MESSAGE_LENGTH = 500;
const MAX_CONTEXT_LENGTH = 100;
// Only log known application events. Client-provided messages, context and
// arbitrary data may contain filenames, URLs, credentials or calendar text.
const KNOWN_EVENTS = new Map<string, readonly string[]>([
  [
    'AuthService',
    [
      'Firebase not configured - sign in unavailable',
      'Firebase not configured - sign out unavailable',
      'Error signing in with Google',
      'Error signing out',
    ],
  ],
  ['CalendarView', ['Error loading FullCalendar']],
  [
    'Converter',
    [
      'Failed to fetch quota status',
      'Error handling shared files',
      'Could not preserve checkout draft',
      'Failed to parse ICS',
      'Failed to parse repaired ICS',
      'Sign in error',
    ],
  ],
  ['ConverterService', ['Failed to fetch plans']],
  ['FilePreparationService', ['Error converting PDF to images']],
  ['GitHubService', ['Release API call failed or timed out']],
  ['GlobalErrorHandler', ['Unhandled application error']],
  ['Header', ['Sign in error', 'Sign out error']],
  ['HttpClient', []],
  ['LanguageService', ['Failed to load language "en"', 'Failed to load language "fr"']],
  ['Stats', ['Failed to load statistics']],
  ['StatsService', ['Statistics API call failed or timed out']],
]);

const HTTP_FAILURE = /^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS) (0|[1-5][0-9]{2}) [0-9]{1,9}ms$/;

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const origin = req.headers.origin;
  if (typeof origin !== 'string' || !ALLOWED_ORIGINS.has(origin)) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  const { level, message, context } = req.body ?? {};

  if (
    typeof message !== 'string' ||
    message.length === 0 ||
    message.length > MAX_MESSAGE_LENGTH ||
    (context !== undefined &&
      (typeof context !== 'string' || context.length > MAX_CONTEXT_LENGTH)) ||
    !ALLOWED_LEVELS.includes(level)
  ) {
    return res.status(400).json({ error: 'Invalid payload' });
  }

  const knownEvents = typeof context === 'string' ? KNOWN_EVENTS.get(context) : undefined;
  const isHttpFailure = context === 'HttpClient' && HTTP_FAILURE.exec(message)?.[0] === message;
  const entry = {
    level,
    message: isHttpFailure || knownEvents?.includes(message) ? message : 'Client log event',
    ...(knownEvents && { context }),
    timestamp: new Date().toISOString(),
  };

  if (level === 'error') {
    console.error(JSON.stringify(entry));
  } else if (level === 'warn') {
    console.warn(JSON.stringify(entry));
  } else {
    console.log(JSON.stringify(entry));
  }

  return res.status(204).end();
}
