# Your center website: handover guide

This guide is for center owners taking over their own website. You do not need to code. Most edits happen in a web form, and the site updates itself a minute or two after you save.

**What you get:** a fast, simple website for your center: home page, technologies, memberships, blog, location and hours, contact, and legal pages. It is built from the same content as the old corporate site.

**What it costs**

| Item | Typical cost |
| --- | --- |
| Hosting (Cloudflare Pages or Netlify, free plan) | $0 / month |
| Editor (Pages CMS) and code storage (GitHub) | $0 / month |
| Contact form service (Formspree free plan, about 50 messages a month) | $0 (paid plans from about $10 / month) |
| Domain name | $10–20 / year |
| Email on your domain (Google Workspace or Microsoft 365, optional if you already have one) | about $6–8 per person / month |
| **Total** | **about $0–25 a month plus the domain** |

There are no plugins to update, no server to patch, and no monthly developer retainer.

---

## 1. What to update first (do this before you go live)

Open **My center** in the editor (section 3) and check, in this order:

1. **Phone and email**: use the email on your own domain (section 2, "Before you start")
2. **Hours**, plus a holiday note if you need one
3. **Booking link**: your booking page (Zenoti until mid-January 2027, then Crunchy Brain). Every "Book" button uses it. **Free first visit link**: where the Book Your Free Scan buttons go. It starts as the Upgrade Labs free-scan form; replace it with your own Crunchy Brain link when you have one.
4. **Member login / app link**
5. **Legal business name, state and mailing address.** These fill in the privacy policy, terms and health disclaimer. Until you fill them in, the site shows yellow "[TO COMPLETE: …]" markers.
6. **Have a lawyer review the four legal pages** (Privacy, Terms, Health Disclaimer, Accessibility). Then switch on "A lawyer has reviewed the legal pages". That removes the template notice.
7. **Brand mode**: you keep the rights to the Upgrade Labs name and marks, so your copy is in `branded` mode. If you plan to rebrand, ask for an unbranded copy **before** you start editing (see section 4).
8. **Technologies you offer**: remove anything you do not offer. Its page disappears and old links go to the technologies overview.
9. **Memberships and prices** (optional): list your tiers, or leave the list empty and the page sends people to your booking system.
10. Read the content review list (`docs/flags.md`; in a public repository it's sent to you separately instead) and remove or reword any health claims, testimonials or offers you cannot stand behind.

---

## 2. One-time setup (about an hour)

You need: your domain and an email address on it (do these first, below), then a GitHub account (free) and a Cloudflare account (free).

### Before you start: your domain and email
Set these up **before you open any account**. Every account in this guide (GitHub, Cloudflare, Pages CMS, Formspree, Twilio and your booking system) sends password resets and sign-in codes to the email you sign up with. If that is an address you will lose, such as an `@center.upgradelabs.com` address, you get locked out of your own website the day it stops working, and moving each account to a new address later is slow.
1. **Your domain.** If you already own one, use it. You don't have to move it anywhere (see 2c). If not, buy one (about $10–15 a year); buying it in Cloudflare (**Domains → Register domains**) keeps it next to your website. That makes Cloudflare the one account you open before the new email exists: open it with any address you control, then change its login email to the new one (**My Profile**) once step 2 works.
2. **An email address on that domain** for the business, such as `hello@yourdomain.com`. Google Workspace or Microsoft 365 Business Basic costs about $6–8 per person a month. If your domain already has email, keep using it.
3. **Open every account with that address** and turn on two-step sign-in. The person who owns the business should own the accounts, or at least be able to get into them.
4. **Put the new address on the site** (**My center → Phone and email**) once it receives mail. If you were using an Upgrade Labs address, ask Upgrade Labs whether it can forward to the new one for a while.

**If the center might be sold,** give it its own domain and accounts that hold nothing else of the owner's (no shared Cloudflare, Google or GitHub account with other businesses), even if the owner already has some. Then a sale means handing over the logins (2h), not rebuilding the site.

If someone else holds the login for your domain (for example the owner, while a manager does the setup), only they can do the domain step in 2c. Ask them to do it, or to add you to the domain account.

### 2a. Get your own copy of the code
You receive your center's **own copy** of the website: a folder with your center already set up, in your brand mode, with all the text written out in plain words.
1. Sign in to GitHub and create a new repository in your organization (for example `my-center-website`). **Public is fine and recommended on GitHub's free plan**: the site has no server code, keys or passwords, everything in it is already on your public website, and on the free plan GitHub only enforces the rule that protects your site's history (step 4 below) on public repositories. Private works too, but that rule then needs a paid GitHub Team plan.
   - For a public repository, make the copy with `--public` (it leaves out the internal review list `docs/flags.md`), and start from **one fresh commit**, never by making an old test repository public: old commits carry people's personal email addresses. Make that commit with your GitHub "noreply" address (GitHub → **Settings → Emails** shows it; tick **Keep my email addresses private**).
   - Never put a key, password or tracking code in a file. If one ever lands in a commit, treat it as leaked: cancel it and make a new one, because deleting the file doesn't remove it from history.
2. Upload the folder you were given (on the new repository's page: **uploading an existing file**, then drag the folder's contents in), or ask whoever gave you the folder to push it for you.
3. Check that your repository contains `data/handover.json`. That file tells the site which center it is, so there is nothing to configure.
4. Protect the site's history: in the repository, **Settings → Rules → Rulesets → New ruleset → New branch ruleset**. Name it `Protect live site history (main)`, set **Enforcement status** to **Active**, under **Target branches** choose **Add target → Include default branch**, keep **Restrict deletions** and **Block force pushes** ticked, and click **Create**. Don't add an approval rule: saves from the editor go live without one.

### 2b. Put the site online (Cloudflare Pages)
1. In Cloudflare, go to **Workers & Pages → Create → Pages → Connect to Git**, and pick your repository.
2. Build settings:
   - Framework preset: **None**
   - Build command: `npm run build:site`
   - Build output directory: `dist/site`
3. **Environment variables** (Production):
   - `NODE_VERSION` = `22`
   - `SITE_URL` = your final address, e.g. `https://www.parkcityrecovery.com` (add it once your domain is ready)
4. Click **Save and Deploy**. After a minute you get a free address such as `your-project.pages.dev`. Check it.

*Cloudflare shows "Create an app" with a **Deploy command** (`npx wrangler deploy`) instead?* That is Cloudflare's newer Workers screen, and it works too:
- **Project name:** the name in your repository's `wrangler.jsonc` (for example `riverton-website-test`). If you type a different name, change `"name"` in that file to match.
- **Build command:** `npm run build:site`. **Deploy command:** `npx wrangler deploy`. In **Settings → Build**, set the **Preview command** (older screens: "non-production branch deploy command") to `npx wrangler preview` (Cloudflare's default, `npx wrangler versions upload`, fails with "The name in your wrangler.jsonc file … must match").
- Click **Deploy**. Your address ends in `.workers.dev`.

*Netlify instead?* The repository includes `netlify.toml`. Import the repo in Netlify; it picks up the settings by itself.

### 2c. Point your domain
- **Workers (the `.workers.dev` setup):** the domain must be on Cloudflare in the same account first (buy it under **Domains → Register domains**, or **Domains → Onboard a domain** and switch your registrar's nameservers to the two Cloudflare gives you; turn off DNSSEC at the old registrar first, and check your email's MX/TXT records came across). Then add the domain to `wrangler.jsonc` and deploy, rather than only in the dashboard, because Cloudflare treats that file as the source of truth:
  ```jsonc
  "routes": [
    { "pattern": "www.yourdomain.com", "custom_domain": true },
    { "pattern": "yourdomain.com", "custom_domain": true }
  ]
  ```
  Remove any existing CNAME record for those names first, or the custom domain fails. Cloudflare creates the DNS records and certificate itself.
- **Pages project:** **Custom domains → Set up a custom domain**, and enter `www.yourdomain.com`, then the bare `yourdomain.com`. For a domain bought elsewhere, Cloudflare shows a **CNAME** record (`www` → `your-project.pages.dev`) to add at your registrar, or move the nameservers to Cloudflare.
- **Keeping your domain where it is.** You don't have to transfer the domain to Cloudflare, and your email keeps working either way:
  - *Move only the DNS:* **Domains → Onboard a domain** in Cloudflare, then change the nameservers at your registrar. The domain stays registered where it is. Before you switch, check that Cloudflare copied your email's MX and TXT records. This works for both setups above.
  - *Change nothing but one record:* with a **Pages** project, add the `www` CNAME at your current DNS provider (above) and use your registrar's forwarding to send `yourdomain.com` to `www.yourdomain.com`. A `.workers.dev` project can't do this; it needs the DNS on Cloudflare, so use the first option or set the site up as a Pages project (2b, steps 1–4).
- Then set `site_url` in your center file (or the `SITE_URL` build variable in Cloudflare) to the new address so the sitemap and links use it.
- HTTPS is automatic. DNS changes can take a few minutes to a few hours.

### 2d. Turn on the editor (Pages CMS)
1. **Owner, once:** go to **app.pagescms.org**, sign in with the GitHub account that owns the website, and allow access to your repository.
2. Open your repository. You see **My center**, **Pages**, **Technologies**, **Blog**, **Location page text** and **Legal pages**. The editor is already set up for your center; there is nothing to configure.
3. **Invite your editors by email:** in the project, open **Collaborators**, choose **Invite collaborator** and enter their work email addresses. They get an email with a link and sign in with that address. **They don't need a GitHub account**, and they never see GitHub.
4. Every save goes live in 1 to 2 minutes, with no approval step. The site's history records who saved what, and any change can be undone (section 5).

**Why there's no approval step:** a save that would break the site never goes live. The build stops with a plain-English message and the live site keeps its last good version. Bigger changes made with Claude get a preview link first (see `CLAUDE.md` in the repository).

### 2e. Contact form (optional)
1. Create a free form at formspree.io (or a similar service). It gives you an address like `https://formspree.io/f/abcd1234`.
2. Paste it into **Contact form endpoint** in your center settings. The form appears on `/contact/`. Messages go to your email.
Without an endpoint, the contact page shows your phone and email only. Nothing breaks.

The form has two checkboxes: an optional one for marketing texts and a required one for the Terms of Service and Privacy Policy. When a message arrives with "sms_marketing_consent: yes", add that person in Crunchy Brain with text-marketing consent ticked. The Formspree email and its submission log are your record of that consent.

### 2f. Text messaging registration (Twilio A2P 10DLC)
Before carriers let your center send texts, Twilio reviews your brand (registered under your EIN, exactly as it appears on IRS form CP 575) and two campaigns, one transactional and one marketing. Reviewers open your website as proof, so get it ready **before** you submit:

1. **Your site is live on your own domain**, and your legal business name appears on it. The footer of every page shows it once you fill in **Legal business name**. It must match the name on your EIN.
2. **The legal pages are finished.** No yellow "[TO COMPLETE: …]" markers, no square-bracket notes such as "[LIST PROVIDERS]", and **A lawyer has reviewed the legal pages** switched on so the template notice is gone. A reviewer who sees a template will reject the campaign.
3. **Terms of Service** has the "Text messages (SMS)" section: program name, what you send, "Message frequency varies", "Msg & data rates may apply", **HELP** and **STOP**, your phone and email for support, the carrier sentence and a link to the privacy policy. It is already written; keep it when you edit the page.
4. **Privacy Policy** keeps Twilio's sentence word for word: "We do not sell or share your SMS opt-in data or personal information with third parties for marketing purposes." Reviewers match on the exact wording.
5. **Every form that asks for a mobile number has two checkboxes**: an optional, unticked one for marketing texts with the frequency, rates, STOP and HELP wording, and a required one agreeing to the Terms of Service and Privacy Policy. Booking texts need no box of their own, as long as the form says underneath the button that the guest will get texts about their booking. The contact form already does this. Use the same wording on your Crunchy Brain booking and lead forms.
6. **Nothing reviewers visit is hidden from search.** The privacy policy, terms, contact page and free first visit page must not be set to "noindex". The kit never sets them that way, and the build stops if one is.

What to enter in the campaign form: your privacy policy and terms addresses (`https://yourdomain.com/privacy-policy/` and `/terms-of-service/`), and as the opt-in proof, the page where people tick the box: your contact page, or your Crunchy Brain booking page once it shows the same two checkboxes.

### 2g. Tracking and ads (optional)
In Pages CMS, **My center → Tracking and ads** has a box for each tool. Paste only the ID (never a password or key); an empty box means that tool is off. The build stops with a plain-English message if an ID doesn't look right.

| Tool | Where to find the ID | Looks like |
| --- | --- | --- |
| Google Analytics | Google Analytics → **Admin** → **Data streams** → your stream → **Measurement ID** | `G-AB12CD34EF` |
| Google Tag Manager | tagmanager.google.com → your container; the ID is at the top of the **Workspace** tab | `GTM-AB12CDE` |
| Google Ads | **Goals** → **Conversions** → **Summary** → your conversion action (create one with **Create conversion action** → **Manually using code**) → **Tag setup** → **Use Google Tag Manager** → **Conversion ID** and **Conversion label** | `123456789` and `AbC-dEf_123` |
| Meta Pixel (Facebook, Instagram) | Meta Events Manager → your dataset (Meta now calls pixels "datasets") → **Settings** | a long number |
| TikTok Pixel | TikTok Ads Manager → **Tools** → **Events** → **Data sources** → your pixel | about 20 capital letters and numbers |
| Microsoft Advertising (Bing) | **Conversions** → **UET** → the **Tag ID** column | a number |

How it behaves:
- **Cookie banner.** With any ID filled in, visitors see a banner. "Ask visitors first" (the default) loads nothing until they click **Accept**; "Load straight away" loads the tools and lets visitors say no. A browser's Global Privacy Control signal counts as no. "Cookie settings" in the footer reopens the banner. Ask your lawyer which setting suits your state.
- **Privacy policy.** Its "Cookies, analytics and advertising" section lists the tools you've turned on, automatically. Have your lawyer read it once you add any.
- **Conversions.** Every tool on receives three events: a click on a booking, free-first-visit or membership button (`book_click`; Meta and TikTok `Schedule`), a tap on the phone number (`call_click`; `Contact`), and a contact-form message (`generate_lead`; Meta `Lead`, TikTok `SubmitForm`). With a Google Ads conversion label, booking clicks and messages also count as Google Ads conversions. In Tag Manager, use these event names as triggers.
- Microsoft warns that a UET tag set to the HealthWellness industry may not be usable for audience targeting; pick the industry that fits your ads.
- Keep tracking IDs in this box only, never in page text. They're visible in every page's code anyway, so they aren't secret, but keeping them in one place is how the cookie banner and privacy policy stay correct.
---

### 2h. If the center is sold
When every account belongs to the center alone and signs in with the shared business email, the buyer takes over the website, domain and email without anything being rebuilt. Do this with the buyer when the sale closes:
1. **Email account first** (Google Workspace or Microsoft 365): make the buyer an administrator, then remove the seller's. Whoever controls the shared mailbox controls every password reset.
2. **Every other login** (Cloudflare, GitHub, Pages CMS through GitHub, Formspree, Google, ad accounts, Twilio): change each password together, move two-step sign-in to the buyer's phone, and make new backup codes.
3. **Billing:** the buyer's card on Cloudflare (domain renewal), the email account and any paid plan.
4. **Domain contact details:** Cloudflare → **Domains** → the domain → change the contacts to the buyer's business.
5. **Editors:** in Pages CMS, remove anyone leaving with the seller.
6. **The site's details:** legal business name, address, phone and email in **My center**, and a lawyer review of the legal pages for the new owner.
7. **Text messages:** Twilio's registration belongs to the business and its EIN. A buyer with a different EIN registers again (2f) before sending marketing texts.
8. **The Upgrade Labs name:** check the sale agreement covers it. If not, the buyer needs an unbranded copy (section 4) before relaunching under their own name.

## 3. Editing text and photos

Everything is edited in **Pages CMS** (app.pagescms.org). Each form field has a short explanation under it.

| To… | Go to | Then |
| --- | --- | --- |
| Change hours, phone, address, booking link | **My center** | Edit, **Save** |
| Add a holiday closure | **My center → Holiday or hours note** | e.g. "Closed Dec 25", **Save** |
| Change prices or memberships | **My center → Memberships and packages** | Edit a row, or add/remove one |
| Stop offering a technology | **My center → Technologies you offer** | Remove it. Its page disappears; links to it go to the overview. |
| Edit a page's text | **Pages**, **Technologies** or **Blog** | Pick the page, edit the text, **Save** |
| Swap a photo | Open the page, click the photo, replace it | Always fill in the photo description |
| Write a blog post | **Blog → Add entry** | Title, date, summary, text. The web address is made from the title. |
| Hide a page or post | Open it, switch off **Published** | **Save** |

Each save appears on the live site in 1–2 minutes.

**Buttons:** put a link on a line of its own and it shows as a button. A link inside a sentence stays a normal link.

**"Book" buttons** all link to `/book/`, which sends visitors to the booking link in **My center**. Change the booking link once and every button follows. **"Book Your Free Scan" buttons** link to `/start/`, which uses the Free first visit link (or the booking link if that is empty).

**Switching booking systems (Zenoti to Crunchy Brain, mid-January 2027):** in **My center**, replace the Online booking link, Free first visit link, Member login / app link, Gift card link, and the Buy link of each membership. Leave a Buy link empty if there is no matching item yet; that membership then shows the general booking button. Until you finish, every update's build log lists the links that still go to Zenoti.

**Yellow "[TO COMPLETE: …]" notes** mark something only you can fill in, mostly your legal business name. Fill in the matching field in **My center** (Legal business name, state, mailing address, effective date) and every note across the site is replaced automatically. You can also edit the note directly in the page text.

**Photos:** use the image button to upload. Photos are resized and compressed automatically. Always fill in the description: it is read aloud to blind visitors and helps Google.

## 4. Where things live

| What | File |
| --- | --- |
| Your center's details, hours, links, brand mode, technologies, memberships | `data/centers/<your-center>.json` |
| Brand names, colors, logo, footer legal line, generic technology names | `data/brand.json` |
| Menus | `data/navigation.json` |
| Page text | `content/pages/`, `content/technologies/`, `content/blog/` |
| Text on your location page | `content/centers/<your-center>.md` |
| Privacy, terms, health disclaimer, accessibility | `content/legal/` |
| Photos | `media/` |
| Testimonials (off by default, names removed) | `data/testimonials.json` |

**Brand mode:** your copy was made in one brand mode (it is named in `data/handover.json`). To rebrand later, for example under your own name and logo, ask for a fresh copy made in unbranded mode, or have a developer run `npm run export -- <center> --mode unbranded` from the original kit. Your own edits since then need to be carried over by hand, so decide this before you start editing heavily.

---

## 5. What can break, and how to fix it

| Problem | Likely cause | Fix |
| --- | --- | --- |
| Site did not update after a save | The save had a mistake, so the build stopped and the live site kept its previous version | Cloudflare → your project → **Deployments** → open the failed one. Near the end, under **"The site was NOT updated"**, each problem is listed with the file, what is wrong, and how to fix it (for example a link without https://, or a date that is not a date). Fix it in Pages CMS and save again, or undo the change from the file's History on GitHub. |
| "Unexpected token" in the build log | Broken JSON in a center file | Check commas and quotes near the line it names. Paste the file into jsonlint.com to find it. |
| Build log says the Terms of Service or Privacy Policy "is missing text messaging wording Twilio checks for" | The SMS wording was edited or deleted | Put the sentence back as the message shows it. Twilio reviewers check for it. |
| A "Book" button goes nowhere | `booking_url` empty | Fill in the booking link. |
| Free-scan button opens the Upgrade Labs form, or a page that no longer works | Free first visit link still points to the old form | Paste your own free-scan booking link into **Free first visit link**, or empty it to use your booking link. |
| A technology page disappeared | It was removed from **Technologies you offer** | Add it back in **My center**. |
| Yellow "[TO COMPLETE …]" text | Blank field in your center file | Fill it in. |
| Domain shows an error | DNS not set or not finished | Recheck the CNAME record. Wait up to a few hours. |
| Booking or login stops working | Your Zenoti or Crunchy Brain account changed | Get the new links from your booking provider and update them. |
| Contact form gives an error | Form service endpoint wrong or over its free limit | Check the endpoint in Formspree; upgrade or switch services. |

Rule of thumb: every change is saved in GitHub history, so you can always go back.

---

## 6. For a developer (if you hire one later)

- Eleventy 3 static site. `npm install`, then `npm run dev` for live editing, `npm run build` to build and check, `npm run preview` to view it at `http://<center>-<mode>.localhost:8080/`. (In the shared kit, `npm run build` builds every center in both modes; set `CENTER=<slug>` for `npm run dev`.)
- The site is plain HTML, CSS and Markdown. Moving to another host (Netlify, GitHub Pages, S3, any web server) means uploading `dist/site/`. Moving to another CMS (WordPress, Squarespace, Webflow) means importing the Markdown in `content/`.
- `scripts/validate.mjs` runs before every build and stops it with plain-English messages on editor mistakes (broken JSON or front matter, bad dates, links without https, unknown technologies, duplicate URLs).
- `npm run export -- <center> --name <cloudflare-project-name>` writes `wrangler.jsonc` with that name. Export replaces the whole output folder, including any `.git` folder in it, so export somewhere new and copy changes into an existing repository by hand.
- `scripts/check-links.mjs` (part of `npm run build`) fails on dead internal links, unresolved tokens, and booking links that point at another center's Zenoti account.
- A center's copy is made from the shared kit with `scripts/handover-export.mjs`, which turns every placeholder into plain text. The kit itself also keeps the one-time crawl tools in `scripts/extract/`.

---

## 7. For the test deployment (before franchisee rollout)

### 7a. Set it up
1. From the kit, make each test center's copy, for example `npm run export -- riverton` (also `coeur-dalene`, `park-city`). Each lands in `handover/<center>/`.
2. Push each copy to its own private repository in a **test** GitHub account or organization.
3. Create one Cloudflare Pages project per repository (section 2b). Leave `SITE_URL` unset.
4. Connect Pages CMS to each test repository (section 2d).
5. Do not attach a real domain and do not touch production DNS during testing.

### 7b. The editing test (the real proof that it is turnkey)
Ask someone who has never seen the site and is not technical (ideally a center manager) to do these tasks alone, using only this guide. Watch, but don't help. Note where they hesitate.

| # | Task | Passes if |
| --- | --- | --- |
| 1 | Sign in to Pages CMS and find the hours | Done in under 5 minutes |
| 2 | Change Saturday's closing time and add "Closed Dec 25" | Live site shows both within 5 minutes |
| 3 | Change a sentence on the About page | Live page shows the new sentence; nothing else changed |
| 4 | Replace the photo on one technology page, with a description | New photo shows, with the description as alt text |
| 5 | Write and publish a short blog post with a "Book" button | Post appears in the blog list; the button works |
| 6 | Change the booking link | Every "Book" button goes to the new link |
| 7 | Fill in the legal business name | No "[TO COMPLETE: your legal business name]" left on the site |
| 8 | Make a deliberate mistake (remove "https://" from the booking link), then find and fix it from the build log | They find the plain-English message and fix it without help |

**Pass:** every task completed without help, each in under 10 minutes, and nothing on the site broke. **If a task fails:** note why. A wording problem gets fixed in this guide or the editor labels; a deeper problem (for example the person cannot get through GitHub sign-in) is the signal to consider managed WordPress instead.

## 8. Old corporate URLs and the 301 plan

ULF keeps ownership of **upgradelabs.com for the 12 months following the transition**. All redirects run from that domain during that window.

1. **Until a center's franchise agreement ends:** its corporate location page stays live, as the agreement requires. Add a clear link from it to the center's new site.
2. **When the agreement ends:** 301-redirect everything under `upgradelabs.com/<center>/` to the center's new domain, **path preserved** (e.g. `/park-city/technologies/pemf/` → `https://new-domain/technologies/pemf/`). The center site's own `_redirects` file catches paths that changed (`/intro-offer/` → `/free-first-visit/`, quiz and press pages, technologies the center no longer offers). With Cloudflare Bulk Redirects this is one rule per center; the list is generated in `data/redirects-cloudflare-phase2.csv`.
3. **Shared corporate pages** (`/about/`, `/technologies/…`, `/blog/…`) have no single owner. The old home page becomes a simple "find your center" directory linking to each center's site, and the shared pages 301 to it.
4. **St. Johns** will not open: its two URLs 301 to the directory page now, and it should come off the corporate menus and footer.
5. **Franchise pages and the agency test subsite** return 410 Gone.
6. **Timing:** the 12-month window is counted from the transition. A center whose redirects start later than the transition gets correspondingly less than 12 months unless ULF extends the domain. Plan each center's switch as early in the window as possible.

`data/redirects.csv` lists every crawled URL with its handling before and after the agreement ends. Fill in each center's new domain and agreement end date in `data/center-domains.csv`, then run `python3 -I scripts/make-redirects.py` to regenerate.

**SEO checklist for each new site:** submit `https://your-domain/sitemap.xml` in Google Search Console; claim or update your Google Business Profile with the new website address; update the website link on Facebook, Instagram, Yelp and your booking provider's listing.
