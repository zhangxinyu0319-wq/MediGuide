MEDIGUIDE FULL CLOUDFLARE PACKAGE

This archive contains the complete previous full-language MediGuide release,
with the syntax-checked chat.js replacement.

CLOUDFLARE CONFIGURATION
- Git repository: zhangxinyu0319-wq/MediGuide
- Pages project: mediguide-7pb
- Root directory: MediGuide-GitHub-Ready 2
- Build command: blank
- Build output directory: blank / . as currently configured

MANUAL REPLACEMENT
1. Extract this ZIP.
2. Open the folder "MediGuide-GitHub-Ready 2".
3. Replace the contents of your existing GitHub root folder with these files.
4. Preserve the functions/ directory and all its contents.
5. Commit to main and wait for Cloudflare Production deployment.
6. Confirm the new deployment commit SHA before testing both domains.

IMPORTANT
- Keep functions/api/chat.js at exactly this path. It serves /api/chat.
- Keep functions/api/translate.js and functions/api/policy-data.json.
- Preserve existing Cloudflare secrets/environment variables, including
  GEMINI_API_KEY, GEMINI_MODEL and CLERK_ISSUER.
- This is the previous full-language package plus the verified chat.js repair.
- It does not include the later MOH catalogue / Plan Better edits that were pushed
  to GitHub after this archive was assembled.
- Insurance premiums and benefits are not all independently verified contracts.
