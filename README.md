# Test Membership
Airtable-only Next.js membership site. Configure AIRTABLE_BASE_ID, AIRTABLE_TOKEN (data.records:read and data.records:write, scoped to Test Membership), SESSION_SECRET (32+ random characters), and COMPANY_CODE (16+ random characters) in Vercel. Never use NEXT_PUBLIC for secrets. Baserow variables are no longer used.
## Members
Airtable Users Administrator checkbox grants admin access only to active authenticated members. /admin creates accounts with random temporary passwords shown once and approves/deactivates non-admin users. /register accepts a shared company code and member-selected password; new records are inactive until approved in /admin or Airtable. /account changes passwords. No automation or script needed. Keep company code private and rotate it if leaked. Existing accounts are unaffected by code rotation.
## Security and limits
Configure distributed login and registration rate limiting before public rollout. Email ownership is not verified; administrators must verify identity before approval. Airtable lacks a unique constraint, so simultaneous registration of the same email can produce duplicates; login rejects duplicate emails. Restrict Airtable collaborator access to password hashes and Administrator fields. No live build or integration test performed.
## Content
Sections and Lessons managed in Airtable. Published lessons appear automatically; Article is Markdown, Video is YouTube URL. Completion is linked on Users.
