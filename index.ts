// Generates one short clip with Seedance 2.5 through the Higgsfield API. Each run is a paid request.
// Run with: npm run higgsfield -- --pay
import { config as loadEnv } from 'dotenv';
import { config, higgsfield } from '@higgsfield/client/v2';

loadEnv({ path: new URL('.env.local', import.meta.url).pathname, quiet: true });

const MODEL = 'bytedance/seedance-2.5/text-to-video';
const API = 'https://api.higgsfield.ai';
const MAX_WAIT_MS = 15 * 60_000;
const POLL_MS = 4_000;

async function main() {
  // Spending guard: nothing is submitted unless the run says so.
  if (!process.argv.includes('--pay')) {
    console.log('This makes a paid request (about $1.32 for 5 seconds at 720p). To go ahead: npm run higgsfield -- --pay');
    return;
  }

  const credentials = process.env.HF_CREDENTIALS?.trim();
  if (!credentials || !/^[^:\s]+:[^:\s]+$/.test(credentials)) {
    throw new Error('HF_CREDENTIALS is missing or malformed. Set it in .env.local as key-id:key-secret.');
  }

  // No automatic retries: repeating a submission that did go through would bill twice.
  config({ credentials, maxRetries: 0 });

  // The SDK's own polling (0.2.6) never stops on "canceled", so submit here and wait below.
  const job = await higgsfield.subscribe(MODEL, {
    input: { prompt: 'A cinematic scene at sunset', duration: 5, resolution: '720p', aspect_ratio: '16:9' },
    withPolling: false,
  });
  if (!job.request_id) throw new Error('The API accepted the call but returned no request ID.');
  console.log(`Submitted request ${job.request_id}`);

  const url = await waitForVideo(job.request_id, credentials);
  console.log(`Video URL: ${url}`);
}

async function waitForVideo(id: string, credentials: string): Promise<string> {
  const deadline = Date.now() + MAX_WAIT_MS;
  let last = '';
  while (Date.now() < deadline) {
    const res = await fetch(`${API}/requests/${encodeURIComponent(id)}/status`, {
      headers: { Authorization: `Key ${credentials}` },
      signal: AbortSignal.timeout(30_000),
    }).catch(() => null); // network blip: ask again
    if (res && !res.ok && res.status < 500 && res.status !== 429) {
      throw new Error(`Status check for request ${id} failed with HTTP ${res.status}.`);
    }
    if (res?.ok) {
      const body = (await res.json()) as { status?: string; video?: { url?: string } };
      const status = body.status ?? 'unknown';
      if (status !== last) console.log(`Status: ${(last = status)}`);
      switch (status) {
        case 'completed':
          if (!body.video?.url) throw new Error(`Request ${id} completed without a video URL.`);
          return body.video.url;
        case 'failed':
          throw new Error(`Request ${id} failed. No video was generated.`);
        case 'canceled':
        case 'cancelled':
          throw new Error(`Request ${id} was canceled. No video was generated.`);
        case 'nsfw':
          throw new Error(`Request ${id} was blocked by moderation. No video was generated.`);
      }
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
  throw new Error(`Gave up waiting for request ${id}. It may still finish and be billed, so check the console before rerunning.`);
}

main().catch((e: unknown) => {
  // Message only: full HTTP errors can carry the Authorization header.
  console.error(e instanceof Error ? `${e.name}: ${e.message}` : 'Unknown error');
  process.exitCode = 1;
});
