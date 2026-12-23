import http from 'node:http';
import { sampleBytes } from './assets.js';

/**
 * A stand-in for YouTube, for the API.
 *
 * The API fetches a video's title and thumbnail from two addresses. The suite
 * points both here, so no scenario depends on or contacts YouTube, and a
 * scenario can say which videos exist and read back what was asked.
 */
export const YOUTUBE_STUB_PORT = Number(process.env.TEST_YOUTUBE_PORT ?? 3299);
export const YOUTUBE_STUB_URL = `http://localhost:${YOUTUBE_STUB_PORT}`;

const videos = new Map();
let asked = [];
let server;

/** Makes a video known. `thumbnail` is "picture" or "garbage". */
export function declareVideo(id, title, thumbnail = 'picture') {
  videos.set(id, { title, thumbnail });
}

export function resetYouTubeStub() {
  videos.clear();
  asked = [];
}

/** How often the title of `id` was asked for; every fetch of a video starts there. */
export function timesAskedAbout(id) {
  return asked.filter((entry) => entry.kind === 'title' && entry.id === id).length;
}

export function timesAsked() {
  return asked.length;
}

function handle(request, response) {
  const url = new URL(request.url, YOUTUBE_STUB_URL);
  if (url.pathname === '/oembed') {
    const id = new URL(url.searchParams.get('url') ?? 'http://invalid/').searchParams.get('v');
    asked.push({ kind: 'title', id });
    const video = videos.get(id);
    if (!video) {
      response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not Found');
      return;
    }
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(
      JSON.stringify({
        title: video.title,
        type: 'video',
        // Deliberately somewhere else: the API must not follow this address.
        thumbnail_url: 'http://127.0.0.1:1/never-fetched.jpg',
      }),
    );
    return;
  }
  const thumbnail = /^\/vi\/([^/]+)\/hqdefault\.jpg$/.exec(url.pathname);
  if (thumbnail) {
    const id = thumbnail[1];
    asked.push({ kind: 'thumbnail', id });
    const video = videos.get(id);
    if (!video) {
      response.writeHead(404).end();
      return;
    }
    if (video.thumbnail === 'garbage') {
      response.writeHead(200, { 'Content-Type': 'image/jpeg' }).end('<html>not a picture</html>');
      return;
    }
    response.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(sampleBytes('portrait.jpg'));
    return;
  }
  asked.push({ kind: 'other', id: url.pathname });
  response.writeHead(404).end();
}

export function startYouTubeStub() {
  return new Promise((resolve, reject) => {
    server = http.createServer(handle);
    server.once('error', reject);
    server.listen(YOUTUBE_STUB_PORT, '127.0.0.1', resolve);
  });
}

export function stopYouTubeStub() {
  return new Promise((resolve) => {
    if (!server) return resolve();
    server.close(() => resolve());
    server.closeAllConnections?.();
    server = undefined;
  });
}
