import type { IncomingMessage, ServerResponse } from 'node:http';
import { getCallConfig } from './call-config';
import { checkCaller } from './check-caller';

interface Settings {
  ULTRAVOX_API_KEY?: string;
  DEMO_PASSWORD?: string;
}

const MAX_BODY_BYTES = 10_000;
const API_TIMEOUT_MS = 15_000;

// Returns the request's text, or null as soon as it's too large. Counts the bytes as they arrive,
// because not every request says how long it is.
async function readBody(request: IncomingMessage): Promise<string | null> {
  if (Number(request.headers['content-length']) > MAX_BODY_BYTES) {
    return null;
  }
  const chunks: Buffer[] = [];
  let size = 0;
  // Without destroyOnReturn: false, stopping early closes the connection before we can reply.
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      return null;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString();
}

function getPassword(text: string): unknown {
  try {
    return JSON.parse(text)?.password;
  } catch {
    return undefined;
  }
}

// Handles POST /api/calls, which starts a call with the settings in call-config.ts and returns
// its join URL. The Ultravox API key stays here, on the server. If you take more values from the
// request, check each one. Never pass on a whole call config.
//
// vite.config.ts uses this for `pnpm dev` and `pnpm preview`. It's a plain Node.js handler, so
// you can use it in your own server too, for example in Express:
//   app.use('/api/calls', createCallHandler(process.env));
// Add it before express.json() and other body parsers, because it reads the request itself.
export function createCallHandler(settings: Settings) {
  return async (request: IncomingMessage, response: ServerResponse) => {
    const reply = (status: number, body: { joinUrl: string } | { error: string }) => {
      response.writeHead(status, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(body));
    };

    if (request.method !== 'POST') {
      return reply(405, { error: 'Use POST.' });
    }
    // An empty text here means that the visitor closed the connection.
    const text = await readBody(request).catch(() => '');
    if (text === null) {
      response.setHeader('Connection', 'close'); // Don't wait for the rest of the request.
      return reply(413, { error: 'The request is too large.' });
    }
    const refusal = await checkCaller(getPassword(text), settings.DEMO_PASSWORD ?? '');
    if (refusal) {
      return reply(refusal.status, { error: refusal.error });
    }
    if (!settings.ULTRAVOX_API_KEY) {
      console.error('Set ULTRAVOX_API_KEY to your Ultravox API key to allow calls.');
      return reply(503, { error: 'This demo is not set up yet.' });
    }

    try {
      const result = await fetch('https://api.ultravox.ai/api/calls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': settings.ULTRAVOX_API_KEY,
        },
        body: JSON.stringify(getCallConfig()),
        redirect: 'error', // A redirect would send the API key to another address.
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
      });
      if (!result.ok) {
        throw new Error(`Ultravox API error: ${result.status}, ${await result.text()}`);
      }
      const { joinUrl } = (await result.json()) as { joinUrl: string };
      reply(200, { joinUrl });
    } catch (error) {
      console.error('Error creating call:', error);
      reply(502, { error: 'Could not start the call.' });
    }
  };
}
