# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Access Token Cookie | `glossary/technical.md` | `HttpOnly` JWT cookie (`access_token`, default 2h, `path: '/'`). |
| Account | `glossary/business.md` | Reloaded on every `POST /api/v1/auth/refresh` to enforce immediate ban/deletion checks (ADR-0003). |
| Auth Guard | `glossary/technical.md` | Continues validating `access_token` and reloading the **Account** on protected routes. |
