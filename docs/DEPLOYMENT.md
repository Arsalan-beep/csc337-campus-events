# Deployment

Two Vercel projects are created from the same GitHub repository: the booking API first, then the website.

## 1. Database: MongoDB Atlas (free)

1. Create a free cluster at https://www.mongodb.com/atlas.
2. **Database Access**: add a user with a generated password.
3. **Network Access**: allow `0.0.0.0/0`, because Vercel has no fixed IP address.
4. **Connect > Drivers**: copy the connection string and put the password into it.

Shorter way: after step 3 below, open the API project in Vercel, then **Storage > Create Database > MongoDB Atlas**, and connect it to the project. Vercel then adds the connection string itself, as `MONGODB_URI`.

The API fills the empty database with the test users and events on its first request.

## 2. GitHub

Create an empty repository, then run this in the project folder:

```bash
git init -b main
git add .
git status
git commit -m "Campus event booking: Next.js frontend and booking API"
git remote add origin https://github.com/<user>/<repository>.git
git push -u origin main
```

`git status` must not list `.env.local` or `backend/.env`.

## 3. Vercel project 1: booking API

**Add New > Project**, import the repository, then:

| Setting | Value |
|---|---|
| Project Name | `campus-events-api-fa23-bcs-019` |
| Root Directory | `backend` |
| Environment variable `MONGO_URI` | the Atlas connection string (not needed with the Vercel integration) |
| Environment variable `JWT_SECRET` | long random text |

Random text can be made with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

After the deployment, `https://<api-project>.vercel.app/api/v1/resources` must show the events.

## 4. Vercel project 2: website

Import the same repository a second time:

| Setting | Value |
|---|---|
| Project Name | `campus-events-fa23-bcs-019` |
| Root Directory | the repository root (leave it as it is) |
| Environment variable `API_BASE_URL` | `https://<api-project>.vercel.app` |
| Environment variable `NEXTAUTH_SECRET` | another long random text |

Do not set `NEXTAUTH_URL`. NextAuth reads the address from Vercel.

## 5. Check the live site

```bash
curl -i -H "x-correlation-id: exam-FA23-BCS-019" https://<website>.vercel.app/api/health
```

- The answer is 200, shows `"api":"up"` and returns the same correlation ID.
- The footer shows the name and registration number.
- `student1` can log in and reserve a seat.
- **Vercel > website project > Logs**, searched for `exam-FA23-BCS-019`, shows the log lines of the request.

Then write both URLs into `README.md` and push again.

| Problem | Reason |
|---|---|
| Health check says `"api":"down"` | `API_BASE_URL` is wrong, or the API project has a problem. Open its `/api/v1/resources`. |
| API returns 503 | `MONGO_URI` is missing or wrong, or Atlas does not allow `0.0.0.0/0`. |
| Login fails with a server error | `NEXTAUTH_SECRET` or `JWT_SECRET` is missing. |
| A changed variable has no effect | Redeploy. Vercel reads variables at deployment. |
