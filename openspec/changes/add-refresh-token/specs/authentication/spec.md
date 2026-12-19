# authentication

## MODIFIED Requirements

### Requirement: Carry Session - A session is carried by the Access Token Cookie

On sign-in the platform SHALL issue an `HttpOnly` **Access Token Cookie** (default 2h) and an `HttpOnly`
`refresh_token` cookie (default 30d, scoped to `/api/v1/auth`). Neither cookie MAY be readable by page
scripts. Requests to protected operations without a valid **Access Token Cookie** MUST be refused as
unauthenticated. Signing out MUST revoke the presented refresh token and clear both cookies.

#### Scenario: A signed-in user reaches a protected operation

```gherkin
Given Priya has signed in
When Priya lists her notes
Then the notes are returned
```

#### Scenario: An unauthenticated request is refused

```gherkin
Given no one is signed in
When the note list is requested
Then the request is refused as unauthenticated
```

#### Scenario: Signing out ends the session

```gherkin
Given Priya has signed in
When Priya signs out
And Priya lists her notes
Then the request is refused as unauthenticated
```

#### Scenario: Signing out revokes the refresh token

```gherkin
Given Priya has signed in
When Priya saves her refresh token cookie and signs out
And Priya refreshes her session with the saved refresh token
Then the request is refused as unauthenticated
```

## ADDED Requirements

### Requirement: Refresh Session - A valid refresh token issues fresh credentials

`POST /api/v1/auth/refresh` SHALL accept a valid, unrevoked, unexpired `refresh_token` cookie, check that
its **Account** is live and not banned, rotate the refresh token (revoking the old one and issuing a new
30d token), and set a fresh **Access Token Cookie** (default 2h). Missing, unknown, expired, or revoked
tokens MUST return unauthenticated and clear both cookies; banned **Accounts** MUST be refused as banned.

#### Scenario: Refreshing with a valid refresh token issues a new access token

```gherkin
Given Priya has signed in
When Priya drops her access token cookie
And Priya refreshes her session
And Priya lists her notes
Then the notes are returned
```

#### Scenario: A refresh token cannot be reused after rotation

```gherkin
Given Priya has signed in
When Priya saves her refresh token cookie
And Priya refreshes her session
And Priya refreshes her session with the saved refresh token
Then the request is refused as unauthenticated
```

#### Scenario: Refreshing without a refresh token is refused

```gherkin
Given no one is signed in
When someone refreshes the session
Then the request is refused as unauthenticated
```

#### Scenario: Refreshing with an expired refresh token is refused

```gherkin
Given Priya has signed in
And Priya's refresh token has expired
When Priya refreshes her session
Then the request is refused as unauthenticated
```

#### Scenario: Refreshing is refused immediately for a banned account

```gherkin
Given Priya has signed in
When Hans bans Priya's account
And Priya refreshes her session
Then the request is refused because the account is banned
```

#### Scenario: Refreshing is refused immediately for a deleted account

```gherkin
Given Priya has signed in
When Hans deletes Priya's account
And Priya refreshes her session
Then the request is refused as unauthenticated
```
