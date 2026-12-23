# 0014 Fetch third-party previews server-side at editing time

Status: accepted
Date: 2026-12-23

## Context

A **Note** can embed a YouTube video. So that a reader's browser contacts YouTube only when the reader presses play, the **Note** shows a placeholder first. The placeholder should carry the video's thumbnail, and the editor should offer the video's title, and both live at YouTube.

Until now the API has never made a request to another service: everything it serves comes from PostgreSQL, and one database dump is a complete backup. Getting a title and a thumbnail means somebody has to ask YouTube. Who asks, when, and what is kept decides whether readers stay untracked, whether a **Note** still renders when YouTube is slow or gone, and whether the API can be used to reach addresses it should not.

## Considered Options

- The reader's browser loads the thumbnail from YouTube whenever a **Note** is shown.
- The author's browser asks YouTube while editing and hands the result to the API.
- The API asks YouTube when a **Note** is saved.
- The API asks YouTube when anyone first reads a **Note** that embeds the video.
- The API asks YouTube when a signed-in user's editor requests a preview, stores the result once per video, and serves the stored copy to everyone.

## Decision

Chosen option: the API fetches at editing time, on a signed-in user's request, and serves a stored copy.

- Requests to another service are made only by the API, only from one route that requires a session, and only to fixed addresses that the API builds itself from a validated identifier. Nothing in a response is followed: no redirects, no addresses taken from the answer.
- Every such request has a time limit and a size limit, and what comes back is checked for what it claims to be before it is stored.
- The result is stored once per video, not per **Note** or per user, and readers are served that copy from the platform. Reading never causes a request to the other service.
- The other service being slow, wrong or gone never fails an edit or a page: the outcome is only "no preview".
- The fetch sits behind a port, so the acceptance suite, and a deployment that needs a proxy, can replace where it goes.

The reader's browser loading from YouTube was rejected because every reader would contact YouTube just by opening a **Note**. The author's browser asking was rejected because YouTube does not reliably allow that across origins, and the picture would still have to be uploaded by a client the API cannot trust. Fetching on save was rejected because saving would wait on, or fail with, another service, and the author would not see the title before saving. Fetching on first read was rejected because any visitor could then make the server contact another service at will.

## Consequences

- Good, because readers contact YouTube only by their own choice, and a **Note** renders the same whether YouTube is reachable or not.
- Good, because the ways the API can be made to send a request are few and narrow: one route, signed-in users, two addresses, one kind of identifier.
- Good, because the same video costs one fetch for the whole platform.
- Bad, because the API now has an outbound dependency and needs outbound network access where it is deployed.
- Bad, because stored titles and thumbnails go stale when a video changes, and are refreshed only when an editor shows the video again after 30 days.
- Bad, because the platform keeps copies of another service's pictures and titles, which it shows as a preview beside a link to the original.
- Any further outbound request, to YouTube or to another service, should follow the same rules or revisit this decision: fixed addresses, a validated identifier, limits, a port, and no fetch on behalf of an anonymous reader.
