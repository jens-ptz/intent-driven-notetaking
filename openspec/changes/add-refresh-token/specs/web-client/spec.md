# web-client

## ADDED Requirements

### Requirement: Maintain Session - The browser silently refreshes an expired Access Token Cookie

When a protected API request (other than `/auth/login`, `/auth/logout`, or `/auth/refresh`) receives
unauthenticated, the browser client SHALL perform a single shared refresh request. If refresh succeeds, it
SHALL retry the original request once so the **Registered User** remains signed in. If refresh fails, it
SHALL clear the cached session so protected routes redirect to sign-in.

#### Scenario: The browser stays signed in when only the access token is gone

```gherkin
Given Priya is signed in with a refresh token in the browser
And Priya's access token cookie is removed from the browser
When Priya opens her note list
Then she is signed in
And her note list is shown
```

#### Scenario: The browser redirects to sign-in when refresh fails

```gherkin
Given Priya is signed in with a refresh token in the browser
And Priya opens her note list
When both session cookies are removed from the browser
And Priya opens a note from her list
Then she is redirected to the sign-in page
```
