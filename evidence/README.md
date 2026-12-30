# Evidence

| File | What it shows | How it was made |
|---|---|---|
| `tests.png` | `npm test`: 17 Jest, 23 API and 6 Playwright tests passing | the real output of one run, saved with its colours and drawn as an image |
| `logs.txt` | five log lines from two services with the ID `exam-FA23-BCS-019` | copied from both logs after the `curl` command shown in the file |
| `health.txt` | `/api/health` with the API running (200) and stopped (503) | `curl` |
| `build.txt` | rendering strategy of every route | `npm run build` |
| `screenshots/` | every page and state, light, dark and mobile | the production build, run locally |
| `live/` | the deployed site on Vercel: pages with footer, a 409, a ticket that changed by itself after staff confirmed it, the staff pages, the health check, and the logs of one request | browser and `curl` against the live address |
