# Glossary Reference

| Term | Source Glossary | Context |
| --- | --- | --- |
| Access Token Cookie | `glossary/technical.md` | `HttpOnly` JWT cookie (`access_token`, default 2h) issued on sign-in and rotated on refresh. |
| Account | `glossary/business.md` | Revalidated on every refresh request so banned or deleted accounts are refused immediately (ADR-0003). |
