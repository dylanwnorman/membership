# Membership

A lightweight, shop-based membership and training platform. Membership gives authorized users a central place to access lessons, watch training videos, read articles, download resources, and track their own progress. Administrators can manage member and shop access without maintaining a separate administration portal.

The application is intentionally small: Airtable is the database and content management system, Next.js handles the website and server-side application logic, and Vercel hosts the application. No separate backend service, automation workflow, or external authentication provider is required.

## Contents

- [Architecture](#architecture)
- [Pages and Navigation](#pages-and-navigation)
- [Airtable Data Model](#airtable-data-model)
- [Membership and Access Control](#membership-and-access-control)
- [Managing Training Content](#managing-training-content)
- [Account and Administration](#account-and-administration)
- [Local Development and Deployment](#local-development-and-deployment)
- [Source Code Guide](#source-code-guide)
- [Interface Conventions](#interface-conventions)
- [Security and Current Limitations](#security-and-current-limitations)
- [Testing Checklist](#testing-checklist)
- [Troubleshooting](#troubleshooting)

## Architecture

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Application | Next.js 15 App Router, React 19 | Server-rendered pages, navigation, forms, route handlers |
| Hosting | Vercel | Builds, deployments, Node.js runtime, environment variables |
| Database and CMS | Airtable REST API | Shops, users, sections, lessons, attachments and completion records |
| Authentication | bcryptjs and jose | Password hashing and signed session cookies |
| Article rendering | react-markdown, remark-gfm, remark-breaks | Markdown and Airtable rich-text rendering |
| Video | YouTube | Embedded lesson videos |
| Interface | Global CSS, Lucide React | Responsive layout, outline icons and controls |

~~~text
Member's browser
       |
       v
Next.js application on Vercel
       |
       +-- Server components: read and render authorized content
       +-- Server actions: validate and write changes
       +-- Download route: verify access and stream attachments
       |
       v
Airtable REST API
       |
       +-- Shop
       +-- Users
       +-- Sections
       +-- Lessons
~~~

The Airtable personal access token stays on the server. Browsers interact with Next.js rather than calling the Airtable API directly. Protected pages are rendered dynamically, and Airtable requests use no-store caching so membership and content changes are checked against current records on subsequent requests.

The app does not require n8n, Baserow, Stripe, or a background job to support its current features. Airtable is the source of truth; the application does not maintain a second database.

## Pages and Navigation

| Route | Access | Purpose |
| --- | --- | --- |
| / | Authorized members | Lesson dashboard, section grouping, completion counts and shortcuts |
| /login | Public | Email and password sign-in |
| /register | Public | Create an account with an active shop's registration code |
| /account | Authorized members | Profile editing, password changes and Sign Out; administration for administrators only |
| /downloads | Authorized members | Central library of downloadable lesson resources |
| /lessons/[id] | Authorized members | Individual published lesson, video, article, attachment and completion control |
| /api/lessons/[id]/download | Authorized members | Protected download of a published lesson's first attachment |
| /admin | Redirect | Legacy route redirects to /account |

The dashboard header contains the Membership title and one Account button. Small outlined shortcut buttons appear above Lessons, without a visible shortcut heading. The Downloads shortcut is currently the only entry. Back links return to the lesson dashboard. Sign Out is located on the Account page.

## Airtable Data Model

The existing base is identified by AIRTABLE_BASE_ID. Its display name should be Membership. Table IDs are currently defined in lib/data.js; changing a table's display name does not change its ID, but switching to an entirely different base requires updating the table constants to match that base.

| Table | Current table ID | Purpose |
| --- | --- | --- |
| Shop | tblgrd16xQLUOqacn | Shop/location registration and access |
| Users | tbl0AwCMM2wlJafSp | Individual member identities, credentials and progress |
| Sections | tbljzqB98kkfufMqq | Course organization |
| Lessons | tblYJxNzH5KWIwwZV | Training content and downloadable resources |

The following field names and relationships are used by the application. Preserve their spelling and capitalization unless the relevant code is updated at the same time.

### Shop

One record represents one shop or location.

| Field | Airtable type | Function |
| --- | --- | --- |
| Name | Single line text | Shop display name |
| Code | Single line text | Shared, case-sensitive registration code |
| Users | Linked records | Reciprocal relationship from Users.Shop |
| Active | Checkbox | Enables or suspends access for the shop's non-admin members |

Use unique, randomly generated registration codes. At least 16 characters is recommended, although the application does not enforce that minimum. Codes must not exceed 256 characters and should be distributed privately. New shops must be activated explicitly.

### Users

One record represents one individual account.

| Field | Airtable type | Function |
| --- | --- | --- |
| Name | Single line text | Member's full name |
| Email | Email | Sign-in identifier, normalized to lowercase by the app |
| Shop | Linked records to Shop | Exactly one active shop required for a non-admin member |
| Active | Checkbox | Individual account access |
| Password Hash | Single line text | bcrypt password hash; never store plaintext passwords here |
| Completed Lessons | Linked records to Lessons | Lessons marked complete by the individual user |
| Administrator | Checkbox | Grants site-wide administrative access to an active user |
| Code (from Shop) | Lookup | Existing convenience field; not required by website logic |

The lookup field can be hidden or removed if no other Airtable workflow depends on it. Do not remove reciprocal linked fields casually: Airtable uses them to maintain both sides of the relationship.

### Sections

| Field | Airtable type | Function |
| --- | --- | --- |
| Name | Single line text | Section title |
| Lessons | Linked records | Reciprocal relationship from Lessons.Section |
| Order | Number | Section display order |

### Lessons

| Field | Airtable type | Function |
| --- | --- | --- |
| Name | Single line text | Lesson title |
| Section | Linked records to Sections | Parent section or sections |
| Article | Long text with rich-text formatting | Written lesson content, returned as Markdown |
| Video | Single line text | YouTube URL or video ID |
| Users | Linked records | Reciprocal relationship from Users.Completed Lessons |
| Order | Number | Lesson display order |
| Published | Checkbox | Makes a lesson accessible to members |
| Download | Attachment | One downloadable resource per lesson; only the first attachment is served |

### Relationships

~~~text
Shop 1 -------- many Users
Sections many -- many Lessons
Users many ----- many Lessons (completion)
~~~

The application requires exactly one Shop link for a regular member, even though Airtable's linked-record field supports multiple links. A lesson may appear in multiple sections if linked to them; its completion is still tracked once per user and lesson.

## Membership and Access Control

There are two roles: Member and Administrator. Shop-level access and individual access are independent.

| User Active | Administrator | Shop situation | Access |
| --- | --- | --- | --- |
| No | Either | Any | Denied |
| Yes | Yes | Any, including no shop | Full member and administrator access |
| Yes | No | Exactly one active linked shop | Member access |
| Yes | No | Inactive, missing, invalid or multiple shops | Denied |

All authorized members have access to the same published lesson library. There is no per-shop curriculum, individual content entitlement, payment integration, or sequential lesson unlocking.

### Self-Registration

1. An administrator creates a Shop record in Airtable, assigns a unique code and checks Active.
2. The shop shares its code with authorized technicians.
3. A new user visits /register and enters their name, email, code, password and password confirmation.
4. The server validates the inputs, finds exactly one matching shop code, verifies the shop is active and checks for an existing email.
5. The server hashes the password, creates an active non-admin Users record linked to the shop, and creates a session.
6. The new member is redirected to the lesson dashboard.

A shared shop code is a registration credential, not the member's login password. Rotating a shop code affects future registrations but does not revoke existing users' access. Duplicate or invalid codes are rejected.

### Sign-In and Sessions

Sign-in normalizes the email address, requires exactly one matching Users record, verifies the bcrypt password hash and checks current member/shop access.

Passwords are hashed with bcrypt at cost factor 12. Registration and password changes require at least 12 characters and at most 72 UTF-8 bytes. Passwords must match their confirmation. A changed password must differ from the previous one.

After successful authentication, jose issues an HS256-signed JWT using SESSION_SECRET. The membership cookie is HTTP-only, SameSite=Lax, scoped to the entire app, secure in production and expires after seven days.

Each protected page or action calls member() to verify the session, read the current Users record, compare the session's password-derived version with the current stored hash and enforce current shop access. Password changes invalidate sessions associated with the previous hash and issue a replacement session for the current browser. Sign Out deletes the browser's session cookie.

Administrator operations additionally call administrator() on the server. Hiding the administration section in the interface is not the security boundary.

### Suspension and Reactivation

- Suspending a shop prevents its non-admin members from accessing protected pages, downloads and actions on subsequent requests.
- Reactivating a shop restores eligibility for members who are individually active.
- Deactivating an individual user blocks their access independently of the shop's status.
- Neither operation deletes member accounts or completion records.
- Administrators remain exempt from shop-level restrictions, but must have their own Active checkbox checked.

## Managing Training Content

Training content is maintained in Airtable; adding or editing a lesson does not require a code change or redeployment.

### Creating a Section and Lesson

1. Add a Sections record with a descriptive Name and numerical Order.
2. Add a Lessons record with a Name and link it to the intended Section.
3. Set the lesson's Order. Use spaced values such as 10, 20 and 30 to make inserting future items easier.
4. Add an article, a video, a download, or any combination of these.
5. Leave Published unchecked while preparing the lesson.
6. Check Published when the content is ready.

Sections and lessons sort by numerical Order, then by Name for ties. Missing Order values sort as zero. The dashboard includes named sections even if they contain no published lessons. Published, named lessons without a matching named section appear under Other Lessons.

Unpublished lessons are omitted from the dashboard and download library and cannot be opened directly through their lesson or download routes.

### Articles and Rich Text

Enable rich-text formatting on the Article field and use the Airtable editor. The website renders the returned Markdown using react-markdown, remark-gfm and remark-breaks. The normalizer in lib/airtable-markdown.js converts bare Airtable checklist markers into Markdown task-list items outside fenced code blocks.

Supported rendering includes headings, paragraphs, lists, links, bold, italics, blockquotes, code, tables, strikethrough and display-only checklists. Raw HTML is skipped. Airtable-specific formatting may not translate exactly to HTML; preview important articles in the actual website.

Article checklists are separate from the lesson completion system.

### Videos

Upload a video to YouTube, then paste its URL into the Video field. The parser accepts a standard watch URL, a youtu.be URL, supported YouTube paths such as embed/shorts, or an 11-character video ID. A valid video is embedded using youtube-nocookie.com.

Use unlisted videos for content that should not appear in public YouTube search. Unlisted is not private or access-controlled: anyone with the video URL may be able to watch or share it outside Membership. Embedding must be permitted by the video's YouTube settings.

### Downloads

Attach a file to the lesson's Download field. A published lesson with an attachment displays a Download File button and its original filename. The Downloads page automatically lists resources by section, with their filename, source lesson link and download button.

The application currently serves one file per lesson. If several attachments exist, only the first is displayed and served. Files remain in Airtable; they are not copied into GitHub or Vercel's public directory.

The download endpoint:

1. Verifies current user and shop access.
2. Validates the lesson record ID and publication status.
3. Reads the lesson again to retrieve a fresh attachment URL.
4. Fetches the attachment over HTTPS from an allowed Airtable host, validating any redirects.
5. Streams the response as an attachment with the original filename (sanitized where required), private/no-store caching and nosniff protection.

The Airtable API token is not forwarded to the attachment host. Vercel runtime and transfer constraints still apply; test large resources in the deployed environment.

### Completion Tracking

Members can mark or unmark any published lesson from the dashboard or lesson page. The toggle server action verifies membership and publication before updating the current user's Completed Lessons links. The app calculates overall and per-section completion counts from those links.

Completion is user-specific, does not restrict access to other lessons, and is not inferred from video playback or article reading. Unpublishing a lesson hides it from current dashboard counts but does not explicitly clear previously stored completion links.

## Account and Administration

### Member Account

Every authorized user has an Account page with:

- Full name and email editing.
- Read-only shop, role and membership status.
- Password change form.
- Sign Out.

Profile updates require the current password. The server checks whether the submitted email is already used by another record, then updates Name and Email on the authenticated user's own record. An email change also changes the user's sign-in identifier. Users cannot promote themselves, switch shops or change their active status through this form.

### Administrator Account

Administrators see an additional Administration section at the bottom of their Account page. It includes:

- Shops: list named shops, count linked members, suspend or reactivate shops.
- Add Member: select an active shop, enter name and email, and choose whether to activate immediately.
- Members: view member identities, shop assignment and access status; activate or deactivate non-admin accounts.

Admin-created accounts receive a randomly generated temporary password, hashed before storage. The plaintext credential is returned to the administrator in the creation result and is not retrievable from Airtable. Share it privately and ask the member to change it. A mandatory password-change-on-first-login flow is not implemented.

Administrators cannot deactivate themselves or other administrators from the website. Create shops, rotate registration codes, move members between shops, manage administrator roles and recover forgotten passwords directly in Airtable.

### Manual Administrator Bootstrap or Password Recovery

Use this only when needed; self-registration and the Add Member interface are the normal member-creation workflows.

After installing project dependencies, run:

~~~sh
node scripts/hash.mjs
~~~

The script generates a random temporary password and its bcrypt hash. In Airtable, create or update the intended Users record with the generated Password Hash, correct email and Active status. For a site administrator, check Administrator. For a regular member, link exactly one active shop. Share only the temporary password securely with its intended recipient. Do not commit either credential or paste it into public issue trackers.

Changing a stored hash invalidates sessions associated with the previous password.

## Local Development and Deployment

### Prerequisites

- Git and a Node.js/npm environment compatible with Next.js 15 and the hosting configuration.
- Access to the Membership GitHub repository and Airtable base.
- An Airtable personal access token with data.records:read and data.records:write scopes, restricted to the intended base.

### Local Setup

~~~sh
git clone https://github.com/wizarddn/membership.git
cd membership
npm install
cp .env.example .env.local
~~~

Populate .env.local with the required values:

| Environment variable | Purpose |
| --- | --- |
| AIRTABLE_BASE_ID | Existing Airtable base ID |
| AIRTABLE_TOKEN | Secret Airtable personal access token |
| SESSION_SECRET | Secret signing key, at least 32 characters |

Generate a random session secret locally, for example:

~~~sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

Never commit .env.local or prefix these variables with NEXT_PUBLIC_. Rotating SESSION_SECRET invalidates existing session cookies.

Start the development server:

~~~sh
npm run dev
~~~

Open http://localhost:3000. Use an existing authorized test account or a test shop code. Unless configured against a separate compatible base, local development operates on the real Airtable data.

Run a local production build:

~~~sh
npm run build
npm start
~~~

### Vercel Deployment

The existing Vercel project is named membership. The project is a Next.js application, not a static-site export.

1. Connect the GitHub repository to the existing Vercel project, using the main branch for production.
2. Confirm the framework preset is Next.js and use the repository root.
3. Configure the three environment variables above for the relevant deployment environments.
4. Use the framework's default install and build settings unless there is a documented reason to override them.
5. Deploy, inspect the build logs and confirm the production domain assigned in the Vercel dashboard.
6. Run the smoke tests below.

With the Git integration configured, commits to main trigger production deployments. Verify the actual deployment status before assuming a change is live. Renaming the project or repository does not require changing the Airtable base ID or its contents, but verify the Git integration and domain settings following a rename.

No legacy Baserow, COMPANY_CODE or PROVISION_SECRET configuration is required.

### Using a Different Airtable Base

Changing AIRTABLE_BASE_ID alone is insufficient because the current table IDs are hardcoded in lib/data.js. For a new independent installation, recreate the four-table schema and its linked-record relationships, update USERS, SHOPS, SECTIONS and LESSONS to the new table IDs, and configure a token scoped to that base. Preserve all field names used by the application. Set a separate session secret and test account registration, access checks, content and attachments before publishing.

## Source Code Guide

~~~text
membership/
  app/
    layout.jsx                        Root layout, metadata and CSS
    style.css                         Global interface styles
    page.jsx                          Lesson dashboard
    Shortcuts.jsx                     Extensible dashboard shortcut list
    actions.js                        Authentication and mutation server actions
    login/page.jsx                    Sign-in
    register/page.jsx                 Shop-code registration
    account/
      page.jsx                        Profile and password settings
      AdminSection.jsx                Server-rendered administration section
    admin/
      page.jsx                        Redirect to Account
      MemberForm.jsx                  Client-side administrator creation form
    downloads/page.jsx                Resource library
    lessons/[id]/page.jsx             Dynamic lesson content
    api/lessons/[id]/download/route.js  Protected file streaming
  lib/
    data.js                           Airtable API, sessions and access checks
    airtable-markdown.js              Rich-text normalization
  scripts/
    hash.mjs                          Temporary password/hash generation
  .env.example                        Environment variable template
  package.json                        Dependencies and npm scripts
  README.md                           Project documentation
~~~

### Server-Side Data Layer

| Function in lib/data.js | Responsibility |
| --- | --- |
| api() | Authenticated server-only Airtable REST requests and sanitized error logging |
| list() | Paginated record retrieval, optional published/email filtering |
| validId() | Validate Airtable record ID format |
| published() | Retrieve published lessons |
| ordered() | Sort records by Order and Name |
| setSession() | Issue a signed session cookie tied to the stored password hash |
| hasMembershipAccess() | Check individual and shop access |
| member() | Verify the session, retrieve the current user and enforce access |
| administrator() | Require an active administrator |

### Server Actions

| Action in app/actions.js | Responsibility |
| --- | --- |
| login / logout | Start or end a session |
| register | Validate shop code and create a member |
| toggle | Update the current user's lesson completion |
| updateProfile | Verify password and update name/email |
| changePassword | Verify current password, hash replacement and refresh session |
| createMember | Administrator-only account creation |
| setMemberAccess | Administrator-only activation/deactivation |
| setShopAccess | Administrator-only shop suspension/reactivation |

Keep authentication, authorization, sensitive API calls and write validation on the server. Client components should only receive the minimum data they need to render or interact.

## Interface Conventions

- Display name: Membership. Technical project/package name: membership.
- Use a clean, minimal, responsive interface with restrained colors and a consistent type hierarchy.
- Use Title Case for built-in headings, page titles, buttons and navigation labels. Preserve the original text of Airtable lesson titles, section names, article content and filenames.
- Use Lucide React outline icons, generally 16px for buttons and 20px for section headings, with consistent stroke widths. Decorative icons should have aria-hidden, while icon-only controls require accessible names.
- Keep only Account in the homepage header. Sign Out belongs on the Account page.
- Keep shortcut buttons above Lessons, without a visible Quick Links heading.
- Use Back with a left-arrow icon for return navigation.
- Keep administration at the bottom of Account, visible only to authorized administrators.
- Keep the existing global CSS approach; do not introduce a UI framework for simple changes.

### Adding a Shortcut

Edit the shortcuts array in app/Shortcuts.jsx. Import the desired icon from lucide-react, then add an entry with href, label and icon.

Example entry, assuming the corresponding route has been implemented:

~~~jsx
{
  href: '/resources',
  label: 'Resources',
  icon: <Folder size={16} strokeWidth={1.8} aria-hidden="true" />
}
~~~

Import Folder before using this example. The existing flex-wrap layout automatically places new shortcuts next to each other and wraps on narrower screens. Protect the destination page with member() or administrator() as appropriate; the presence or absence of a shortcut does not enforce access.

## Security and Current Limitations

The app has basic server-side access control and password hashing, but it should not be treated as a fully hardened production identity system.

| Area | Current state / recommended work |
| --- | --- |
| Rate limiting | Distributed limits are not implemented. Add abuse protection to login, registration, password verification and account creation before broad public rollout. |
| Email ownership | Email verification is not implemented. Add verification and a secure password-reset flow if public onboarding requires them. |
| Shared codes | Anyone with a valid active shop code can self-register. Keep codes private and rotate leaked codes. |
| Email uniqueness | The app checks for duplicates, but Airtable does not enforce a unique constraint. Concurrent requests can race; login rejects ambiguous duplicate email records. |
| Concurrent completion | Completion writes replace the current linked-record array. Simultaneous changes can overwrite each other; introduce concurrency-safe storage if needed. |
| Airtable scale | Reads are uncached, and several operations list entire tables. Monitor API usage, record counts, latency and hosting cost as membership grows. |
| Sessions | Password changes and signing-key rotation invalidate old sessions. Sign Out clears the current browser cookie; there is no centralized session-revocation registry. |
| Administrator scope | Administrators are site-wide, not shop-specific. Limit assignment of Administrator and restrict Airtable collaborator permissions. |
| Content protection | Unlisted YouTube links and downloaded files can be shared after access. The app is not DRM. |
| Privacy | Keep the Airtable token, password hashes, registration codes and member records private. Never commit actual credentials or member data to GitHub. |
| Billing | There is no payment processor or automated subscription lifecycle. Shop Active is a manual access control. |
| Testing | The package defines dev, build and start scripts; no automated test suite is configured there. End-to-end regression testing is recommended. |

The root metadata requests no search indexing. This is not an authentication or privacy mechanism.

## Testing Checklist

Run these checks after meaningful code, schema or deployment changes. Use disposable accounts and test content when possible.

- [ ] Build succeeds locally or in Vercel.
- [ ] A signed-out visitor cannot access protected pages or direct attachment URLs.
- [ ] Registration with a valid active shop code creates an active member and redirects to Lessons.
- [ ] Invalid, duplicate or inactive shop codes are rejected.
- [ ] Duplicate email registration is rejected.
- [ ] Incorrect password is rejected and valid credentials sign in successfully.
- [ ] Regular users cannot view the administration section or execute administrator-only actions.
- [ ] An active administrator can create a member and activate/deactivate a non-admin.
- [ ] Shop suspension blocks regular member access; reactivation restores eligible access without losing progress.
- [ ] Individual deactivation blocks access even when the shop is active.
- [ ] Name/email changes require the current password, reject duplicate email and persist to Airtable.
- [ ] Password changes reject incorrect current credentials and invalidate old sessions.
- [ ] Section and lesson ordering matches Airtable; unpublished content is hidden and inaccessible directly.
- [ ] Articles, rich-text checklists and valid YouTube embeds render as expected.
- [ ] Completing and uncompleting lessons updates counts and survives refresh.
- [ ] Downloads appear only for published lessons with attachments and preserve filenames.
- [ ] Removed or unpublished attachments are no longer accessible through the app.
- [ ] Shortcut buttons wrap correctly on mobile and navigation uses the intended labels and icons.
- [ ] Sign Out returns to Sign In and protected requests require authentication again.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Build or server configuration error | Confirm Next.js preset, installed dependencies and required environment variables. |
| Airtable 401/403 | Verify token validity, record read/write scopes and access to the correct base. |
| Airtable 404 | Check base/table IDs and whether the referenced record still exists. |
| Airtable 422 | Check exact field names, expected field types, linked record IDs and formulas. Inspect sanitized server logs. |
| Cannot sign in | Check normalized email uniqueness, password hash, user Active and linked shop Active. |
| Cannot register | Verify shop code is exact, unique and belongs to an active shop; verify the email is unused. |
| Administrator section missing | Check Users.Administrator and Users.Active. |
| Lesson missing | Check Name, Published, linked Section and Order. |
| Video missing | Verify a supported YouTube URL/video ID and embedding availability. |
| Download missing or fails | Verify Published, the first attachment and current access; test hosting constraints for large files. |
| New changes not visible | Check Vercel's latest deployment, production branch and domain; refresh the protected page. |
| Existing account loses access after rename | Verify that the same Airtable base/table IDs and environment variables are retained and that Vercel still deploys the intended GitHub repository. |

When extending Membership, update this README alongside any change to the data model, authorization rules, routes, environment variables, or operational workflows. Keep the documentation descriptive of implemented behavior rather than planned features.
