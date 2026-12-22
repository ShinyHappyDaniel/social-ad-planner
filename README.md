# SoMe Planner

Weekly planner for organic posts and ads on Meta's platforms, with a private client link for approvals.

**Live:** https://shinyhappydaniel.github.io/social-ad-planner/
**Demo with sample data:** https://shinyhappydaniel.github.io/social-ad-planner/?demo

- Static app, no build step. `index.html`, `app.css`, `app.js`.
- Data, login and images in Supabase (tables `smp_*`, bucket `smp-media`).
- Agency logs in with an emailed link. Access is the list in `smp_users`.
- Clients open `?c=<token>`: view, approve, comment. Drafts and internal notes never leave the database that way.
- Image checks (size, aspect ratio, file size, colour profile) and text limits follow Meta's Ads Guide, see `SPEC` in `app.js`.
- Bump `?v=` in `index.html` when `app.css` or `app.js` change.

The first version (JSON files saved through the GitHub API) is kept on the branch `archive-v1`.
