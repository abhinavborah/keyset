---
type: Research Note
title: Prototype and brief tooling options
description: Fastest ways for one person to ship a clickable prototype behind a public no-sign-in link and a 2 page PDF brief, with current behaviour checked on 2026-12-21.
tags: [research, tooling, prototype, pdf, hosting]
generated: { by: claude-code/sonnet, at: 2026-12-20T22:24:00Z }
sources:
  - resource: https://docs.netlify.com/deploy/create-deploys/
    title: Create deploys, Netlify Docs
  - resource: https://convika.com/guides/netlify-drop-how-to/
    title: Netlify Drop guide, Convika (third party, 2026-11-16)
  - resource: https://help.figma.com/hc/en-us/articles/360040531773-Share-files-and-prototypes
    title: Share files and prototypes, Figma Help Center
  - resource: https://forum.figma.com/ask-the-community-7/sharing-a-prototype-without-having-user-required-to-sign-in-to-figma-4274
    title: Sharing a prototype without requiring sign in, Figma Community forum (2023 thread)
  - resource: https://slack.green/en/blog/how-to-use-slack-block-kit-builder
    title: Slack Block Kit Builder, third party write-up (2026-09-28)
  - resource: https://github.com/unblocklabs-ai/slack-block-kit-builder
    title: slack-block-kit-builder, third party repo (2026-11-30)
  - resource: https://vercel.com/docs/deployment-protection
    title: Deployment Protection on Vercel
  - resource: https://vercel.com/academy/optimize-your-vercel-account/deployment-protection
    title: Deployment Protection, Vercel Academy
  - resource: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
    title: GitHub Pages limits, GitHub Docs
  - resource: https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan
    title: Protect production deployments for free on every plan, Vercel changelog (2026-09-09)
  - resource: https://formsubmit.app/blog/github-pages-limits
    title: GitHub Pages Limits in 2026, third party summary (2026-10-14)
  - resource: https://wpdean.com/how-to-share-figma-prototype-without-account/
    title: How to Share a Figma Prototype Without an Account, wpdean.com (2026-08-26, search snippet only)
  - resource: https://tinidrop.com/blog/how-to-host-figma-prototype-live-link
    title: How to Make a Figma Prototype Link Public, TiniDrop (2026-04-21, search snippet only)
  - resource: https://developers.cloudflare.com/pages/get-started/direct-upload/
    title: Direct Upload, Cloudflare Pages docs (2026-11-30)
  - resource: https://letaiworkforme.com/blog/framer-free-plan-2026
    title: Framer Free Plan 2026, third party (2026-03-25)
  - resource: https://www.shadcn.io/blocks/chat-slack-style
    title: Slack style chat block, shadcn.io (seen in search result only)
  - resource: https://markdowntofile.com/blog/pandoc-vs-browser-markdown-to-pdf/
    title: Pandoc vs browser based Markdown to PDF, third party (2026-07-30)
---

# Prototype and brief tooling options

Checked: 2026-12-21

Revised: 2026-12-21 after review

Scope: one person, using AI tools, ships (a) a clickable prototype at a public link with no sign-in and (b) a brief of at most 2 pages as a PDF. Search queries were generic. No assignment text was sent to any tool.

## Summary

- Prototype: write one `index.html` with inline CSS and JS. No build step. Host it on Netlify (claimed free account). Do not use a public GitHub repo: it would expose the answers.
- Figma links are a risk. Figma Help says the "Anyone" audience works outside your organization. A 2023 forum thread reports a login prompt anyway. Unverified for today. Test in a private window before relying on it.
- Slack Block Kit Builder needs a Slack sign-in, per third party sources only. Do not use it as the public prototype. Use it only to copy block layouts.
- PDF: Typst 0.15.1 is installed and compiled a test file. Chrome headless print also worked. Pandoc, WeasyPrint and wkhtmltopdf are not installed.
- Netlify Drop anonymous sites have a 1 hour claim window. Sources disagree on whether an unclaimed link has a password. Claim the site and test the link in a private window.
- Fallback: a screen recording of 3 minutes or less, linked or attached.

## Findings

### Local tools (checked 2026-12-21 on this machine)

| Tool | Result |
|---|---|
| typst | `/opt/homebrew/bin/typst`, version 0.15.1. Compiled a test file to PDF. |
| Google Chrome | In `/Applications`. `--headless=new --print-to-pdf` wrote a PDF. A display link error was logged but harmless. |
| pandoc | Not found. |
| weasyprint | Not found. |
| wkhtmltopdf | Not found. |

Nothing was installed.

### Prototype hosting

Netlify Drop and CLI
- Netlify docs (fetched in search result, 2026-12-21): `netlify deploy --allow-anonymous` makes a temporary project with a live URL that you can claim within one hour.
- Drop accepts a folder, a zip or a single HTML file. No account is needed to start.
- Third party guide (Convika, last modified 2026-11-16) quotes the Netlify quickstart: an unclaimed drop is protected by a temporary password until you claim it. It also says the Drop page FAQ says drops are public by default. The two statements conflict.
- Same guide: on teams created on or after 2026-07-28, new projects start private. Use "Make public" after one successful production deploy. Then open the link in a private window. If no password or "no access" screen shows, the link is good.
- Free plan: the guide states 300 credits a month and 15 credits per production deploy. This is third party and not checked against Netlify pricing.

GitHub Pages
- GitHub Docs: on GitHub Free, Pages works only for public repositories. Private repositories need a paid plan.
- Third party summary (formsubmit.app, 2026-10-14): 1 GB site size, 100 GB soft bandwidth, 10 builds an hour. Unverified against GitHub Docs.
- Not used: the assignment is confidential, and a public repo would expose the answers.

Vercel
- Vercel docs (2026-11-24): Deployment Protection controls access to preview and production URLs. Scope can be All Deployments, Standard Protection or None.
- Vercel Academy: Standard Protection protects previews and leaves production domains public. The generated production deployment URL becomes restricted under Standard Protection.
- Vercel changelog (2026-09-09): protecting production is now free on every plan. So a project can be locked by default settings. Check the team default and the link in a private window.
- Needs a Vercel account and CLI login. No benefit over Netlify for one HTML file.

Cloudflare Pages
- Cloudflare docs (2026-11-30): Direct Upload works with Wrangler or drag and drop. The same page says new static asset deployments should use Workers Static Assets.
- Needs a Cloudflare account. Public by default is not confirmed in this session. Unverified.

Figma prototype links
- Figma Help: the Share dialog has an audience setting. "Anyone" means anyone outside your organization can access the file. Viewer permission can be view or edit.
- Figma forum thread (2023-03 to 2023-07): users report that an "Anyone" link still asks viewers to log in, at least on mobile. One reply says a different browser or an incognito window gave access. Not resolved in the thread. Nothing newer was found. Treat as unverified.
- Third party posts (wpdean 2026-08-26, tinidrop 2026-04-21) claim you can share without an account or export to HTML. Not read in full. Unverified.
- Figma needs design time. It does not suit a solo build in a short window.

Framer
- Third party (2026-03-25): the free plan publishes to a `.framer.website` subdomain with a permanent "Made in Framer" badge and no custom domain. Needs a Framer account and design time. Not checked against Framer docs.

Slack Block Kit Builder
- Third party write-up (2026-09-28): the official builder at `app.slack.com/block-kit-builder` is used while signed in to Slack. The page address holds the JSON after `#`. Anyone signed in to Slack sees the same message.
- Third party repo (2026-11-30): states the official builder requires workspace authentication.
- Conclusion: a reviewer without Slack sign-in cannot rely on a builder link. Slack's own docs page was not read, so this stays unverified.
- Use it to learn block layouts (header, section, context, buttons). Rebuild them in HTML.

Walkthrough video fallback
- Record the finished HTML with the built-in macOS screen recorder. Keep it at 3 minutes or less. Not researched further. Hosting of the video is a user choice and was not checked.

### Mocking Slack and email in HTML

- No maintained open-source Slack UI mock kit was verified. Search showed full Slack clone apps (Next.js, Radix, Tailwind) and a React chat block on shadcn.io. These are heavy for a single file. Not evaluated.
- Faster path: hand-write CSS. A Slack message needs five parts: 36px square avatar, bold name with grey time, message body, a left-bordered attachment block, and a row of buttons. Approve and Deny buttons are enough.
- An email mock needs a header row (From, To, Subject), a white card on a grey page, and one button link.
- Use one font stack (`system-ui`), one accent colour per app, and a fake window frame. Mark every screen as a mock in small text.
- Click flow: keep state in a JS object and swap `hidden` on sections. No router needed. A hash in the URL (`#approve`) lets a reviewer link to one step.

### Brief to PDF

| Option | Installed | Notes |
|---|---|---|
| Typst | Yes, 0.15.1 | One file, fast, sharp page control. Tested here. |
| Chrome headless | Yes | Prints HTML with CSS. Page size set in `@page`. Tested here. |
| Pandoc | No | Needs a LaTeX or other engine too. Skip. |
| WeasyPrint | No | Good CSS print support. Would need an install. Skip. |

- A third party comparison (2026-07-30) lists Pandoc, WeasyPrint, wkhtmltopdf and browser print. It was not used to pick, because two options already work locally.
- Typst gives the cleanest 2 page limit check: `typst compile` reports pages, and the PDF can be counted.

## Implications for the assignment

Recommended prototype stack: one `index.html` (inline CSS and JS), hosted on Netlify with a claimed free account.

Why: no build, drag and drop or one CLI call, and a link that works without viewer sign-in once set to public. If Netlify shows a password or private screen, fix the site setting and retest. If that fails, use a walkthrough video.

Commands (the user runs the public steps; the project rules say the user makes links public):

```shell
mkdir -p proto && cp index.html proto/
npx netlify-cli deploy --allow-anonymous --dir proto
```

Then claim the site within 1 hour in the Netlify dashboard. Set it to public, redeploy to production, and open the URL in a private window. Not run here, so the exact output is unverified.

Fallback: Netlify with a neutral, unguessable site name (random letters, no assignment or company words) and `<meta name="robots" content="noindex">` in the page head. The other fallback is a walkthrough video.

Recommended PDF stack: Typst, with Chrome headless as backup.

```shell
typst compile brief.typ brief.pdf
```

```shell
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new --no-pdf-header-footer --print-to-pdf=brief.pdf file://$PWD/brief.html
```

Set `#set page(paper: "a4", margin: 18mm)` and `#set text(size: 10pt)` in Typst. Check the page count before sending. The brief must state where AI tools were used.

Risks
- Link state: a "public" link can still show a password or login. Always test in a private window on desktop and on a phone.
- Netlify claim window: an unclaimed site is gone after 1 hour. Claim it the same session.
- Do not put the prototype in a public repo. It would expose the answers.
- Figma: unverified sign-in behaviour. Do not use it as the only link.
- Slack Builder link needs sign-in. Do not put it in the submission.
- Typst and Chrome output differ in fonts. Preview the PDF, not only the source.

## Open questions

- Does a Figma "Anyone" prototype link open with no sign-in today? Needs a private window test on a real link.
- Does an unclaimed Netlify Drop link show a password today? Sources conflict.
- Does a new Cloudflare Pages Direct Upload project start public? Not confirmed.
- Does the submission allow a link plus an attached video, or one link only?
