# Secret Menorah

A small gift swap page. People sign up on the shared page, the organizer draws names, and each person gets a private link that shows who they give a gift to. Sign-ups live in a Google Sheet.

## 1. Set up the Google Sheet and Apps Script

1. Create a new Google Sheet.
2. Open Extensions > Apps Script. Delete the starter code and paste in everything from `apps-script/Code.gs`.
3. At the top, change `ORGANIZER_KEY` from `"change-me"` to a secret phrase. Only the organizer needs it. Change it only in your Apps Script copy, never in the public GitHub repo. Organizer actions stay locked until you change it.
4. Save the project.
5. Click Deploy > New deployment. Choose the type Web app.
6. Set Execute as to Me and Who has access to Anyone. Click Deploy.
7. Authorize the script when Google asks. If you see "Google hasn't verified this app", click Advanced, then Go to (your project name). This is normal for your own scripts.
8. Copy the Web app URL. It ends in `/exec`.

The script creates a sheet tab named Signups on first use.

If you edit `Code.gs` later, use Deploy > Manage deployments, edit the deployment, and pick New version. The URL stays the same.

## 2. Connect the page

Open `index.html` and replace `__API_URL__` with the `/exec` URL you copied:

```js
const API_URL = "https://script.google.com/macros/s/.../exec";
```

## 3. Publish on GitHub Pages

1. Push this folder to a GitHub repository, with `index.html` at the root.
2. Open the repository Settings > Pages.
3. Under Build and deployment, choose Deploy from a branch, then branch `main` and folder `/ (root)`. Save.
4. After a minute the site is live at the address shown on that page.

## 4. Run the swap

- Share the site address. Everyone adds their name.
- The organizer opens the same address with `#organizer` at the end and enters the organizer key.
- Close sign-ups, then draw names and copy each person's link to send to them privately.
- If the list changes after a draw, the organizer view asks for a new draw.
- The draw is saved in the Google Sheet (Draw tab) and stays the same on any device until you press Draw again. The Draw tab holds scrambled link codes, so a glance at it does not spoil the matches. Drawing again makes links you already sent wrong, so send the links from one draw.
