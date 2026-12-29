# Upgrade Labs Riverton website: notes for Claude Code

The people working here are usually not developers (for example, the center's marketing manager). Explain things in plain English, one step at a time. Ask before installing software or doing anything that is hard to undo.

## What this is

- A static website built with Eleventy (Node.js 22, see `.nvmrc`), for one center: `riverton`. `data/handover.json` names the center.
- Cloudflare builds and hosts it as the Worker `riverton-website`. It runs `npm run build:site`, then `npx wrangler deploy` for `main`. Other branches get `npx wrangler preview`.
- `main` is the **live site**. Anything that lands on `main` goes live in 1 to 2 minutes, with no approval step. Pages CMS saves go straight to `main`. Changes made here go through a short pull request so Cloudflare can build a preview first, then you merge it yourself once the build passes and the person has seen the preview.
- A save that would break the site doesn't go live: Cloudflare's build stops and the live site keeps its last good version. Every version is kept in GitHub, so anything can be undone.
- `docs/HANDOVER.md` explains the project in detail. `docs/flags.md`, if present, lists content still under review (health claims, photos, testimonials); public copies leave it out.

## Commands

- `npm install`: one time, after cloning.
- `npm run dev`: local preview at http://localhost:8080 that updates as files change. Run it in the background.
- `npm run build:site`: the same check and build Cloudflare runs. It explains problems in plain English. Run it before every commit.

## Where things live

- Page text: `content/pages/` (the home page is `home.md`). Technology pages: `content/technologies/`. Blog posts: `content/blog/`. The center's "about" text: `content/centers/riverton.md`.
- Center details (address, phone, email, hours, services, memberships, booking and free-visit links): `data/centers/riverton.json`.
- Photos: `media/`. Use lowercase file names with hyphens. Every image needs alt text that describes it.
- Design: `src/assets/site.css` and `templates/`. Only change these when asked about design. Brand colours, fonts, sizes, spacing, corners and shadows come only from `data/design-tokens.json`, which mirrors the Upgrade Labs Design System. Use its CSS variables (`var(--…)`); never type a colour code or font name into the CSS. The build stops if one appears that isn't in the tokens file. To add or change a brand value, change the tokens file, and only when the owner asks.
- Text-only edits can also be made in the Pages CMS editor (app.pagescms.org), set up by `.pages.yml`.

## How to make a change

1. `git switch main && git pull`
2. `git switch -c <short-name-for-the-change>`. Never commit on `main` directly.
3. Make the change, run `npm run build:site`, fix anything it reports, and show the result on the local preview.
4. When the person is happy: `git add -A`, `git commit -m "<short description>"`, `git push -u origin <branch>`, then `gh pr create --fill`.
5. Wait for Cloudflare's check ("Workers Builds: riverton-website") with `gh pr checks --watch`. It takes about 2 minutes.
   - If it passes, give the person the preview link from the pull request's Cloudflare comment and ask them to look at it, on a phone too.
   - If it fails, tell them in plain words, and that the live site is unchanged. Run `npm run build:site` again to find the problem; if it builds here, the failure is a Cloudflare setting, so write a short note for the owner.
6. When the person says to publish: `gh pr merge --squash --delete-branch`. The live site updates in 1 to 2 minutes. Open the live page and confirm the change is there.
7. To undo a published change: `gh pr list --state merged` to find it, then make a new branch that reverts its commit (`git revert <commit>`) and publish that the same way.

## Rules

- Never push straight to `main`, force-push, rewrite history or delete `main`. Only merge a pull request you opened in this session, after its Cloudflare check has passed and the person has said to publish. Never merge anyone else's pull request.
- Never ask for passwords or tokens. To sign in to GitHub, the person types `! gh auth login` themselves.
- If the person is about to open an account for the website (GitHub, Cloudflare, Pages CMS, Formspree, Twilio, booking), check that they are using an email on the center's own domain, not an `@center.upgradelabs.com` or other address they could lose. `docs/HANDOVER.md` section 2, "Before you start", explains why.
- Leave these alone unless the owner asks: `wrangler.jsonc` (its name must match the Cloudflare project), `data/handover.json`, `.pages.yml`, `package.json`, `package-lock.json`, `scripts/`.
- Don't change the text-message (SMS) wording in `content/legal/terms-of-service.md` and `content/legal/privacy-policy.md`, or the consent checkboxes on the contact page (`routes/contact.njk`). That wording is required for the center's Twilio text-message registration (A2P 10DLC). Never add `noindex` to the privacy, terms, contact or free-first-visit pages.
- This repository may be public: anything committed is readable by anyone, forever. No passwords, API keys or other secrets in the code. Tracking IDs go only in My center → Tracking and ads (`tracking` in the center file), never in templates or page text; the owner supplies them. Form keys need the owner too: stop and say so.
- No franchise sales content ("own a franchise", FDD, franchise development). Franchise sales have ended.
- No personal details about members or staff beyond what is already public on the site. Names and photos of staff or members need their permission: ask the person to confirm it.
- Photos, logos and other brand material are the marketing team's call: add or change them when asked, without asking about their source or licence.
- If something breaks that you can't fix, stop and write a short note the person can send to the owner.
