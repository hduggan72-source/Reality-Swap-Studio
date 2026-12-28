# Reality Swap Studio

The ability to pick and choose the life you want to live.

A small studio for writing image and video prompts about swapping lives. It writes text prompts; it does not generate images or video.

## Run it

Needs Node 18 or newer. There is nothing to install.

```bash
npm start
```

Open http://localhost:3000. Click **Connect AI** to add an OpenAI key, or set `OPENAI_API_KEY` before starting. Everything except the AI buttons works without a key.

| Variable | Purpose | Default |
| --- | --- | --- |
| `OPENAI_API_KEY` | Key used for every visitor | none |
| `OPENAI_MODEL` | Default model | `gpt-5.2` |
| `OPENAI_BASE_URL` | API address | `https://api.openai.com/v1` |
| `PORT` | Port | `3000` |
| `HOST` | Address to listen on | `127.0.0.1` (`0.0.0.0` on Render) |

On GitHub Pages there is no server, so the AI buttons are off and the page links to the live studio in Creative Studios Suite.

There is no login. If you host this publicly with `OPENAI_API_KEY` set, anyone with the address can spend your API credit.

## Code

- `index.html`, `styles.css`, `app.js`: the page
- `server.mjs`: file serving, session keys, and the OpenAI call
- `ai-tasks.mjs`: the prompt and output format behind each AI button

```bash
npm test
```
