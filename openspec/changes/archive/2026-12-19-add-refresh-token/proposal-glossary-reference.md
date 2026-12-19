# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Acceptance Suite | `glossary/technical.md` | Extended with API scenarios for `Refresh Session` and a browser scenario for `Maintain Session`. |
| Access Token Cookie | `glossary/technical.md` | `HttpOnly` JWT cookie (`access_token`, default 2h) paired with the new 30-day refresh cookie. |
| Account | `glossary/business.md` | Revalidated on every refresh (ADR-0003); banning or deleting revokes all live refresh tokens for it. |
| Auth Guard | `glossary/technical.md` | Continues reloading the **Account** on every protected request (ADR-0003). |
| Registered User | `glossary/business.md` | Authenticated user whose session stays active seamlessly via refresh tokens. |
