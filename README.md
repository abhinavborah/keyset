# Keyset

A prototype of an API key request process for Kestrel, a fictional company. A requester asks for a key in plain words. Rules set the risk tier. A named person decides within a time limit. Every key gets an owner, a purpose and an end date.

Built for the Oleria Product Intern assignment.

**Live:** https://keyset-snowy.vercel.app
**Video:** https://youtu.be/areXDXi88_U (48 s walkthrough)

| | |
|---|---|
| [![Landing page, click to watch the video](docs/screenshots/landing.webp)](https://youtu.be/areXDXi88_U) | ![Home with four sample requests](docs/screenshots/home.webp) |
| ![Request form with tier and deciders](docs/screenshots/request.webp) | ![Key inventory](docs/screenshots/keys.webp) |

## Run it

```sh
cd web
npm ci
npm run dev      # http://localhost:3000
npm test
npm run build    # static site in web/out
```

All data is made up and stays in the browser.

## What is where

- `web/`: the prototype (Next.js, static export).
- `deliverables/brief.typ`, `brief.pdf`: the two-page brief. To rebuild it, put Switzer and Gambarino from fontshare.com in `deliverables/fonts/`, then run `python3 deliverables/check_brief.py --build`.
- `data/`: the mock key and request data.
- `docs/`: decisions and research notes.

## Credits

Paintings are in the public domain (Wikimedia Commons). Switzer and Gambarino by Indian Type Foundry load from the Fontshare API. Newsreader and Fragment Mono use the SIL Open Font License. Tool marks from Simple Icons (CC0).

AI use: I used Claude for research, mock data, drafting and the prototype code; the decisions are mine.
