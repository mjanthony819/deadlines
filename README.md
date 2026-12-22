# Deadlines

The list is encrypted. The page asks for a passcode, downloads `deadlines.enc.json`, and decrypts it in the browser. Nothing readable sits on the site: no plaintext JSON, no calendar feed.

- Page: https://mjanthony819.github.io/deadlines/
- App (home-screen bookmark): https://mjanthony819.github.io/deadlines/app/
- Encrypted data: `deadlines.enc.json`

The passcode is the one you chose; it is also saved in the Instinct vault as **Deadlines page passcode**. It is not in this repo and not in any message. Every open of the page or the app starts locked and needs it again; nothing is stored on the device.

## How it works

- Key: PBKDF2-HMAC-SHA256, 2,000,000 iterations, 16-byte random salt.
- Cipher: AES-256-GCM, 12-byte random IV, auth tag appended to the ciphertext.
- The browser derives the key in memory and drops it. A short numeric passcode can be brute-forced offline by anyone who downloads the encrypted file, so this keeps the list out of casual view rather than making it unbreakable. No localStorage, no cookies, no sessionStorage. A reload, a new tab, or leaving the page locks it again.

## Changing the list

`deadlines.src.json` is the plaintext list. It is gitignored on purpose: committing it would publish exactly what the passcode protects.

1. Edit `deadlines.src.json` (copy `deadlines.src.example.json` if it is not there).
2. One command, from this folder:

   ```sh
   DEADLINES_PASS='<the passcode>' node build.mjs
   ```

   Or plain `node build.mjs` and type the passcode at the hidden prompt. Node 18+ only, no install step.
3. Commit `deadlines.enc.json` only. GitHub Pages redeploys in about a minute.

If you would rather not run anything, ask Instinct to change the list: it re-encrypts with a fresh passcode and sends a new copy link.

## Item shape

```json
{ "title": "…", "due": "2026-12-26T23:59:00+05:30", "note": "", "state": "open", "doneOn": null, "group": "hackathons" }
```

- `due`: IST timestamp, or `null` for the "No date" tab.
- `state`: `open` or `done`; `doneOn` is `YYYY-MM-DD`.
- `group`: `hackathons`, `internships`, `research`, `college`, `career`, `personal`.

## Not working now

`deadlines.shortcut` and `expo-app/` read the old plaintext `deadlines.json`, which is gone. Neither can decrypt, so neither updates any more. The calendar feed `deadlines.ics` was removed for the same reason: a public feed would have published the list in the clear.
