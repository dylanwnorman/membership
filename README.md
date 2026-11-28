# Test Membership
Next.js membership site. Baserow manages Users (1349276), Sections (1349274), Lessons (1349275). Database 638489.
## Cutover
Create a Baserow database token with read access to all three tables and update access to Users. Add BASEROW_TOKEN and MEMBERSHIP_BACKEND=baserow to Vercel, preserve SESSION_SECRET and PROVISION_SECRET, redeploy. BASEROW_API_URL defaults to https://api.baserow.io. Never expose secrets as NEXT_PUBLIC variables. Until the backend flag is set, the app uses the existing Airtable configuration as a migration fallback. Stop Airtable edits before cutover; changes after the migration snapshot are not synchronized. Test login, account password change, published lesson and completion tracking before removing old Airtable credentials.
## Provisioning
POST /api/admin/provision with Authorization: Bearer <PROVISION_SECRET> and JSON {"recordId": 1} (replace with the Baserow Users row ID). Requires Status Deploy, unique email and empty Password Hash; activates the member and returns temporaryPassword. Configure a Baserow automation or external workflow to call it and deliver credentials; do not persist plaintext passwords. Existing accounts are not overwritten. Configure login rate limiting before public use. Temporary password delivery can expose credentials in automation logs; prefer single-use invite links for production.
## Content
Create sections and lessons, use plain Markdown in Article and YouTube URL in Video, set Published. Completed Lessons is a linked field on Users. Unlisted videos can be shared outside the site.
