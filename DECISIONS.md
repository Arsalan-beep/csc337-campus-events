# Rendering decisions

One row per page. `evidence/build.txt` is the `next build` output that confirms each strategy (`○` static, `●` prerendered, `ƒ` dynamic).

| Page | Strategy | Reason |
|---|---|---|
| `/` | **SSG** (`dynamic = "force-static"`) | The text is the same for everyone and changes only with a deployment. It is built once and served as a file, so it is as fast as possible and works even when the API is down. Only the "Up next" part loads live events, in the browser, after the page is shown. |
| `/resources` | **SSR** (`dynamic = "force-dynamic"`, `cache: "no-store"`) | The result depends on the search, the filters and the page in the URL, and people compare the seats left here before choosing. Every combination cannot be prebuilt, and an old number would mislead, so it is rendered for each request. The search box is a Client Component that only changes the URL, the server renders the list. |
| `/resources/[id]` | **ISR** (`revalidate = 60`, `generateStaticParams`) | Many people open the same event, and its details rarely change. It is served from the cache and rebuilt at most once a minute. Making, cancelling or changing a reservation calls `revalidatePath`, so the seat count is corrected at once. If the API is down, visitors still get the last good version. The page is the same for everyone, so the booking form (which depends on the login) and the live seat number are Client Components inside it. |
| `/dashboard` | **Client Components** (TanStack Query) inside a small dynamic page | The list is private and changes while the user looks at it: optimistic row, rollback, cancel, refetch. That needs state in the browser. The Server Component around it only checks the login. |
| `/staff` | **SSR** (`dynamic = "force-dynamic"`) | Private data that must be current. Rendering on the server lets the role be checked in the same place where the data is read, and the access token never reaches the browser. The tabs, filters and dialogs are Client Components that receive the data from the page. |
| `/login` | **SSG** page with a Client Component form | The page has no data, only the form needs JavaScript. |
| `/forbidden`, 404 | **SSG** | Fixed text. |

## Other decisions

| Decision | Reason |
|---|---|
| Server Components by default | Only components that need state, events or the session in the browser have `"use client"`: forms, filters, dialogs, countdowns, lists with live data, and the error pages. The pages, cards and posters are Server Components. |
| The navigation bar reads the session in the browser | Reading it in the root layout needs `cookies()`, which would make **every** page dynamic and remove SSG and ISR. |
| The browser calls Next.js Route Handlers, not the API | The access token and `API_BASE_URL` stay on the server, no CORS is needed, and the correlation ID passes through one place. |
| The access token is not in the session | `useSession()` exposes the session to JavaScript. It holds only the name, username and role. The token stays in the encrypted, HTTP-only cookie. |
| The role is checked three times | Middleware (fast redirect), page or Route Handler (protects the data if the middleware is bypassed), API (the final authority). |
| The API stores one JSON document in Vercel Blob | Little data, no extra account or password, and its version check (ETag) prevents overbooking. The limits are listed in the README. |
| Open pages ask for changes every 20 to 30 seconds | Vercel functions cannot keep a socket open. TanStack Query pauses this while the tab is hidden. |
| The seat map is hidden from screen readers | It is a faster way to fill the number field next to it. That field and its buttons work with a keyboard and a screen reader. |
| Posters are drawn from the event's name | Every event looks different without image files, also the ones staff create later. |
| Each build starts without the old API answers (`prebuild`) | Next.js keeps them between builds and would put old data into the new pages. |
| "Too many seats" is not blocked in the form | Only the API knows the real number at that moment. Its 409 message is shown next to the form. |
| Next.js 15 | It is still maintained and uses the `middleware.ts` convention named in the exam. Next.js 16 renamed it to `proxy.ts`. |
| Middleware runs on Node.js, not Edge | The same pino logger works in the middleware and in the Route Handlers. |
