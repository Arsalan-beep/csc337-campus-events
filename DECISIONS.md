# Rendering decisions

One row per page. `evidence/build.txt` is the `next build` output that confirms each strategy (`○` static, `●` prerendered, `ƒ` dynamic).

| Page | Strategy | Reason |
|---|---|---|
| `/` | **SSG** (`dynamic = "force-static"`) | The text is the same for everyone and changes only with a deployment. It is built once and served as a file, so it is as fast as possible and works even when the API is down. |
| `/resources` | **SSR** (`dynamic = "force-dynamic"`, `cache: "no-store"`) | The result depends on `?q=` and `?page=`, and people compare the seats left here before choosing. Every combination cannot be prebuilt, and an old number would mislead, so it is rendered for each request. |
| `/resources/[id]` | **ISR** (`revalidate = 60`, `generateStaticParams`) | Many people open the same event, and its details rarely change. It is served from the cache and rebuilt at most once a minute. Making, cancelling or changing a reservation calls `revalidatePath`, so the seat count is corrected at once. If the API is down, visitors still get the last good version. |
| `/dashboard` | **Client Components** (TanStack Query) inside a small dynamic page | The list is private and changes while the user looks at it: optimistic row, rollback, cancel, refetch. That needs state in the browser. The Server Component around it only checks the login. |
| `/staff` | **SSR** (`dynamic = "force-dynamic"`) | Private data that must be current. Rendering on the server lets the role be checked in the same place where the data is read, and the access token never reaches the browser. |
| `/login` | **SSG** page with a Client Component form | The page has no data, only the form needs JavaScript. |
| `/forbidden`, 404 | **SSG** | Fixed text. |

## Other decisions

| Decision | Reason |
|---|---|
| Server Components by default | Only components that need state, events or the session in the browser have `"use client"`: the providers, the navigation links, the login form, the booking form, the booking list, the staff buttons and the error pages. |
| The navigation bar reads the session in the browser | Reading it in the root layout needs `cookies()`, which would make **every** page dynamic and remove SSG and ISR. |
| The browser calls Next.js Route Handlers, not the API | The access token and `API_BASE_URL` stay on the server, no CORS is needed, and the correlation ID passes through one place. |
| The access token is not in the session | `useSession()` exposes the session to JavaScript. It holds only the name, username and role. The token stays in the encrypted, HTTP-only cookie. |
| The role is checked three times | Middleware (fast redirect), page or Route Handler (protects the data if the middleware is bypassed), API (the final authority). |
| The API stores one JSON document in Vercel Blob | Little data, no extra account or password, and its version check (ETag) prevents overbooking. The limits are listed in the README. |
| "Too many seats" is not blocked in the form | Only the API knows the real number at that moment. Its 409 message is shown next to the form. |
| Next.js 15 | It is still maintained and uses the `middleware.ts` convention named in the exam. Next.js 16 renamed it to `proxy.ts`. |
| Middleware runs on Node.js, not Edge | The same pino logger works in the middleware and in the Route Handlers. |
