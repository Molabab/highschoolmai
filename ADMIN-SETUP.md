# Admin login setup (Vercel + Google Sheet)

This adds a separate admin login to the existing static HTML/CSS/JS site. Public student pages are not changed.

## 1. Create the private Google Sheet

Create a Google Sheet and a tab named `Admins`. Add this exact first row:

`Username | Salt | PasswordHash | Status`

Do not put plaintext passwords in the sheet. Keep the sheet private; do not publish it or share it publicly.

## 2. Generate the password hash

On a computer with Node.js installed, from the project folder run:

```bash
node scripts/make-admin-hash.js "Use-A-Long-Unique-Password"
```

Copy the generated `salt` and `passwordHash` into the `Admins` sheet, with your chosen username and status `Active`.

To change the password later, run the command again with the new password and replace both Salt and PasswordHash cells in the sheet. The next login uses the new values; no redeployment is needed. Existing login cookies remain valid until they expire (up to 8 hours); use a new session secret to invalidate all sessions immediately.

## 3. Deploy the Google Apps Script

1. In the Google Sheet, open **Extensions → Apps Script**.
2. Replace the editor contents with `google-apps-script-admin.gs`.
3. In **Project Settings → Script Properties**, add `ADMIN_API_SECRET` with a long random secret (at least 32 characters).
4. Deploy → New deployment → Web app. Execute as **Me**. Set access to **Anyone** so Vercel can call it. The endpoint rejects requests without the shared secret. Keep that secret private.
5. Copy the deployed Web App URL.

## 4. Configure Vercel Environment Variables

In Vercel → Project → Settings → Environment Variables, add:

- `ADMIN_SHEET_API_URL` = deployed Apps Script Web App URL
- `ADMIN_SHEET_API_SECRET` = exactly the same secret as Apps Script `ADMIN_API_SECRET`
- `ADMIN_SESSION_SECRET` = a different, random secret of at least 32 characters

Use a password manager or secure random generator for both secrets. Never add them to HTML, browser JavaScript, GitHub, or this document. Redeploy once after adding/changing Vercel environment variables.

## 5. Deploy and test

Push the project to GitHub; Vercel deploys it. Open `/admin/login.html`.

- Correct active credentials → `/admin/dashboard.html`
- Wrong credentials → login error
- Direct dashboard URL without a valid cookie → redirect to login
- `/api/admin/me` verifies the server-side signed HttpOnly cookie
- Logout clears the cookie

## Important security notes

- Browser F12 can show the public login JavaScript and API route names, but not the Vercel function source, sheet secret, session secret, or stored password hash.
- Never rely only on the dashboard page redirect. Every future admin data/API endpoint must call `requireSession()` from `api/admin/_lib.js` before returning protected data or performing an action.
- This starter dashboard contains no school/student management features yet; those must be added as authenticated server-side APIs.
- Add rate limiting / CAPTCHA before exposing this login broadly. Vercel function-level rate limiting is not included in this starter.
- Google Apps Script Web App is technically publicly reachable, but it only returns admin data when the private shared secret is correct. Protect both secrets and rotate them if exposed.

## 6. Bonafide application management (new)

The protected Admin Dashboard now includes total Bonafide applications, pending/other counts, search, View/Edit, and Certificate opening.

1. In the same Google Spreadsheet, keep the admin credentials tab named `Admins`.
2. Rename the student application data tab to `Bonafide` (or change `APPLICATION_SHEET_NAME` at the top of `google-apps-script-admin.gs` to the exact existing tab name).
3. Replace the Apps Script project code with the updated `google-apps-script-admin.gs` in this ZIP. Keep the `ADMIN_API_SECRET` Script Property unchanged.
4. Deploy the Apps Script as a **new version** of the existing Web App deployment (Deploy → Manage deployments → Edit → New version → Deploy). The Web App URL can remain the same.
5. Push the updated website files to GitHub so Vercel deploys the new Admin Dashboard and authenticated APIs.
6. Sign in at `/admin/login.html`. Use Refresh to reload the live list. View opens editable fields; Update writes changes into the same Google Sheet row. Certificate opens the existing certificate page for that Application Number; use its print control to print.

The Total count on this dashboard means the number of Bonafide application records in the `Bonafide` tab, not the total enrollment of the school. The application number is used as the record key and should remain unique. Do not rename/reorder the existing data columns: A timestamp, B application number, C student name, D father name, E mother name, F DOB, G gender, H session, I stream, J roll, K BSEB registration, L category, M class, N admission date, O completion year, P mobile, Q email, R address, S purpose, T verification status.
