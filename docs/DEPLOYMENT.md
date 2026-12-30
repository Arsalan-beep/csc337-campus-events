# Deployment

The live version is two Vercel projects made from this one repository.

| | Website | Booking API |
|---|---|---|
| Address | https://campus-events-fa23-bcs-019.vercel.app | https://campus-events-api-fa23-bcs-019.vercel.app |
| Root Directory | the repository root | `backend` |
| Framework | Next.js | Other |
| Environment variables | `API_BASE_URL`, `NEXTAUTH_SECRET` | `JWT_SECRET` |
| Storage | none | private Blob store `campus-events-data` |

No value of these variables is in the repository. `API_BASE_URL` is the address of the booking API.

## Set it up again

1. **Booking API.** In Vercel, **Add New > Project**, import the repository, set Root Directory to `backend`, and add `JWT_SECRET`.
2. **Storage.** In that project, **Storage > Create Database > Blob**, access **Private**, and connect it to the project. Vercel adds the variables for it. Redeploy the project. The first request creates the sample events.
3. **Website.** Import the same repository again, keep the root directory, and add `API_BASE_URL` and `NEXTAUTH_SECRET`. Do not set `NEXTAUTH_URL`: NextAuth reads the address from Vercel.
4. In both projects, **Settings > Deployment Protection** must leave the production address public.

Random text for the two secrets:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Check the live site

```bash
curl -i -H "x-correlation-id: exam-FA23-BCS-019" https://campus-events-fa23-bcs-019.vercel.app/api/health
```

- The answer is 200, shows `"api":"up"` and returns the same correlation ID.
- The footer shows the name and registration number.
- `student1` can log in and reserve a seat.
- **Vercel > website project > Logs**, searched for `exam-FA23-BCS-019`, shows the log lines of the request.

| Problem | Reason |
|---|---|
| Health check says `"api":"down"` | `API_BASE_URL` is wrong, or the API project has a problem. Open its `/api/v1/resources`. |
| The API returns an error for the events | The Blob store is not connected, or the project was not redeployed afterwards. |
| Login fails with a server error | `NEXTAUTH_SECRET` or `JWT_SECRET` is missing. |
| A changed variable has no effect | Redeploy. Vercel reads variables at deployment. |
