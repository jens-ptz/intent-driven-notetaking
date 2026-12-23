import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { ensureSignedIn } from '../support/actors.js';
import { API_BASE_URL } from '../support/config.js';
import { declareVideo, timesAsked, timesAskedAbout } from '../support/youtube-stub.js';

const previewPath = (videoId) => `/video-previews/youtube/${videoId}`;

/** The stored thumbnail as anyone may load it: no session, straight from the platform. */
export async function fetchThumbnail(videoId) {
  const response = await fetch(`${API_BASE_URL}${previewPath(videoId)}/thumbnail`);
  return { response, bytes: Buffer.from(await response.arrayBuffer()) };
}

// --- what YouTube knows -----------------------------------------------------

Given('YouTube knows the video {string} titled {string}', function (videoId, title) {
  declareVideo(videoId, title);
});

Given(
  'YouTube knows the video {string} titled {string} with a thumbnail that is not a picture',
  function (videoId, title) {
    declareVideo(videoId, title, 'garbage');
  },
);

// --- fetching ---------------------------------------------------------------

When('{word} asks for the preview of the YouTube video {string}', async function (person, videoId) {
  await ensureSignedIn(this, person);
  this.lastActor = person;
  this.preview = await this.post(person, previewPath(videoId));
});

When(
  'a visitor with no account asks for the preview of the YouTube video {string}',
  async function (videoId) {
    this.preview = await this.anonymous('POST', previewPath(videoId));
  },
);

When(
  'a visitor with no account reads the preview of the YouTube video {string}',
  async function (videoId) {
    this.preview = await this.anonymous('GET', previewPath(videoId));
  },
);

Then('the preview gives the title {string}', function (title) {
  const { response, body } = this.preview;
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.equal(body.title, title);
});

Then('{word} is told the video has no preview', function (_person) {
  assert.equal(this.preview.response.status, 404, JSON.stringify(this.preview.body));
});

Then('the visitor is told the preview does not exist', function () {
  assert.equal(this.preview.response.status, 404, JSON.stringify(this.preview.body));
});

Then('the request is refused as invalid', function () {
  assert.equal(this.lastResponse.status, 400, JSON.stringify(this.lastBody));
});

// --- the stored thumbnail ---------------------------------------------------

Then('the platform serves a JPEG thumbnail for the YouTube video {string}', async function (videoId) {
  const { response, bytes } = await fetchThumbnail(videoId);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/jpeg');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff], 'not a JPEG');
});

Then('the platform serves no thumbnail for the YouTube video {string}', async function (videoId) {
  const { response } = await fetchThumbnail(videoId);
  assert.equal(response.status, 404);
});

// --- what YouTube was asked -------------------------------------------------

Then('YouTube was asked about the video {string} {int} time(s)', function (videoId, count) {
  assert.equal(timesAskedAbout(videoId), count);
});

Then('YouTube was asked nothing', function () {
  assert.equal(timesAsked(), 0);
});
