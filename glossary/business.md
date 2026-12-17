# Business Glossary

| Term | Definition | Use When | Avoid |
| --- | --- | --- | --- |
| Account | The record identifying one person on the platform, holding their names, email, user name, roles and lifecycle state. | Referring to the identity and its lifecycle (registration, ban, deletion). | "profile", "login" |
| Registered User | A person who holds an Account and can authenticate. | Describing the actor who owns and manages Notes. | "member", "customer" |
| Administrator | A Registered User whose roles include the admin role, granting moderation and user-management powers over every Account and Note. | Describing privileged actions across all data. | "superuser", "moderator", "staff" |
| Note | A markdown document owned by exactly one Registered User, made of a title, optional 140-character markdown abstract, body text, mandatory Note Type, zero or more Tags and zero or more Categories. | Referring to the core content record. | "document", "post", "article" |
| Owner | The single Registered User a Note belongs to; ownership is fixed at creation and never transfers. | Expressing authorization rules on a Note. | "author", "creator" |
| Tag | A shared, normalized lowercase label created on demand by Registered Users that classifies zero or more Notes. | Referring to the user-created classification record shared across Notes. | "label", "keyword" |
| Publication Request | An Owner's request to make one of their Notes visible on the Public Feed, pending an Administrator decision. | Describing the act of asking for publication. | "publish", "share" |
| Publication State | A Note's position in the public-visibility lifecycle: private, pending or published. | Describing or querying a Note's visibility status. | "status", "isPublic" |
| Public Feed | The anonymously readable list of published Notes whose Owner is neither banned nor deleted. | Referring to what unauthenticated visitors can read. | "home page", "timeline" |
| Moderation Queue | The Administrator view listing every Note whose Publication State is pending. | Referring to the Administrator's review workload. | "inbox", "approvals" |
| Ban | A reversible Administrator action that blocks an Account from all authenticated access and hides its published Notes from the Public Feed. | Describing account suspension and its visibility effect. | "block", "suspend", "disable" |
| Seed Administrator | The always-present `hans.admin` Account inserted idempotently at database initialization. | Referring to the bootstrap Administrator that must exist in every environment. | "default user", "root" |
| Owner Page | The anonymously readable page listing every Note of one Owner that is on the Public Feed, identified by user name and existing only while that Owner has such a Note. | Referring to the public view of one Owner's published work. | "profile", "user page", "author page" |
| Tag Page | The anonymously readable page listing every Note on the Public Feed that carries one Tag, whoever owns it. | Referring to the public view of one Tag. | "tag feed" |
| Tag Index | The anonymously readable list of every Tag carried by at least one Note on the Public Feed. | Referring to the public list of Tags, as opposed to every Tag the platform stores. | "tag cloud", "all tags" |
| Category | An Administrator-curated domain label with a display name, Category Slug and optional description that classifies zero or more Notes. | Referring to the curated domain taxonomy managed only by Administrators. | "tag", "section", "topic" |
| Category Index | The anonymously readable list of every live Category on the platform, whether or not any published Note carries it yet. | Referring to the public list of curated Categories. | "category list", "taxonomy page" |
| Category Page | The anonymously readable page listing one live Category and every Note on the Public Feed that carries it, whoever owns it. | Referring to the public view of one Category. | "category feed", "topic page" |
| Sidebar Menu | The responsive left navigation panel (push menu on desktop, overlay drawer on mobile) holding Categories and Tags tabs, live tag filtering, published Note counts and multi-tag combination controls. | Referring to the persistent left navigation panel in the web client. | "drawer", "left rail", "side panel" |
| Category Group | One of the three fixed domain sections (`SUBJECTS`, `REGIONS`, `PERIODS`) organizing Categories across the Sidebar Menu, Category Index, Note editor and admin Categories screen. | Referring to the section a Category belongs to. | "parent category", "category folder" |
| Note Type | An Administrator-curated content kind (such as Standard, Person, Concept, Quote, Code, or Diagram) assigned to every Note at creation (defaulting to Standard) and locked against edits or deletion once any Note references it. | Referring to a Note's fixed structural kind or its admin-managed definition. | "template", "kind", "format" |
