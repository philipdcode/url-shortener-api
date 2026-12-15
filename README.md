# URL Shortener API

A backend API that turns long web addresses into short links and tracks how many times each link is clicked.

## Problem being solved
Long links are hard to share and you cannot tell whether anyone opened them. This API gives each user short links plus simple click statistics.

## Target users
- **Users** – anyone who wants to create and manage short links and see their clicks.
- **Admins** – staff who can see all users and links and disable abusive links.

## MVP features
- Register, log in (JWT), view profile
- Create a short link (random code or your own custom code, optional expiry date)
- List my links with search, filter and pagination
- View, update, disable/enable and delete my links
- Public redirect: `GET /:code` sends the visitor to the original URL and records the click
- Click statistics: total clicks, clicks per day (last 7 days), 10 most recent clicks
- Admin: list users, list all links, disable or re-enable any link

## Business rules
- You cannot shorten a link that points to this service (prevents redirect loops).
- Only `http` and `https` addresses are accepted.
- Custom codes are 4-20 letters/numbers/`-`/`_`, must be unique, and cannot be `api`, `api-docs`, `health` or `admin`.
- Expiry dates must be in the future. Expired or disabled links return `410 Gone`.
- Users can only see and change their own links. Admins can view, delete and disable any link.
- A link disabled by an admin cannot be re-enabled by its owner.
- Nobody can register as an admin through the API (see "Create an admin").

## Technology stack
Node.js, Express 5, MongoDB with Mongoose, JWT, bcryptjs, Joi, Helmet, CORS, express-rate-limit, Swagger UI, Jest + Supertest.

## Folder structure
```
server.js                 starts the server
src/
  app.js                  builds the Express app (middleware + routes)
  config/                 env, database connection, Swagger docs
  routes/                 URL paths -> controllers
  controllers/            read the request, call a service, send the response
  services/               business logic and database work
  models/                 Mongoose schemas (User, Url, Click)
  middleware/             auth, validation, rate limit, error handler
  validations/            Joi schemas
  utils/                  AppError, response helper, pagination helper
scripts/makeAdmin.js      promotes a user to admin
tests/api.test.js         automated tests
```
Request flow: Route -> Middleware (auth, validation) -> Controller -> Service -> Database -> Response.

## Database
| Collection | Important fields | Relationship |
|---|---|---|
| users | name, email (unique), password (hashed), role (`user`/`admin`) | |
| urls | originalUrl, shortCode (unique), clicks, isActive, disabledByAdmin, expiresAt | `owner` -> users |
| clicks | referrer, userAgent, createdAt | `url` -> urls |

All collections have timestamps. Indexes: unique email, unique shortCode, `urls(owner, createdAt)` and `clicks(url, createdAt)`.

## Installation
```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
```
Then open `.env` and fill in the values.

## Environment variables
| Name | Description |
|---|---|
| `PORT` | Port to run on (default 5000) |
| `MONGO_URI` | MongoDB connection string (local or MongoDB Atlas) |
| `JWT_SECRET` | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |
| `BASE_URL` | Public address of the API, used to build short links (e.g. `https://your-app.onrender.com`) |
| `NODE_ENV` | `development` or `production` |

Never commit `.env`. It is listed in `.gitignore`.

## Run the application
```bash
npm run dev      # restarts when files change
npm start        # normal start
```
- API: http://localhost:5000
- API documentation (Swagger): http://localhost:5000/api-docs

## Create an admin
Register normally, then run:
```bash
npm run make-admin -- you@example.com
```
Log in again to receive a token for the admin account.

## API documentation
Open `/api-docs`. Register or log in, copy `data.token`, click **Authorize** and paste it.

All responses use the same shape:
```json
{ "success": true, "message": "Short link created", "data": { } }
{ "success": false, "message": "Link not found", "data": null }
```

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| POST | /api/auth/register | Create account (`name`, `email`, `password` min 8) | No |
| POST | /api/auth/login | Log in, returns token | No |
| GET | /api/auth/me | My profile | User |
| POST | /api/urls | Create short link (`originalUrl`, optional `customCode`, `expiresAt`) | User |
| GET | /api/urls?search=&isActive=&page=1&limit=10 | List my links | User |
| GET | /api/urls/:id | One of my links | User |
| PATCH | /api/urls/:id | Update `originalUrl`, `isActive`, `expiresAt` | Owner |
| DELETE | /api/urls/:id | Delete link and its clicks | Owner/Admin |
| GET | /api/urls/:id/stats | Click statistics | Owner/Admin |
| GET | /api/admin/users?page=&limit= | All users | Admin |
| GET | /api/admin/urls?search=&isActive=&page=&limit= | All links | Admin |
| PATCH | /api/admin/urls/:id/status | Disable/enable a link (`isActive`) | Admin |
| GET | /:code | Redirect to the original URL | No |

Send the token as the header `Authorization: Bearer <token>`.

Status codes used: 200, 201, 302, 400 (invalid input), 401 (not logged in), 403 (not allowed), 404, 409 (duplicate), 410 (disabled/expired), 413, 429 (rate limit), 500.

## Demo flow
Register -> Login -> Create link -> open the short link in a browser tab -> view stats -> (admin) disable the link -> open it again and see `410`.

## Testing
```bash
npm test
```
The tests start a temporary in-memory MongoDB. The first run downloads a MongoDB binary, so it needs internet and may take a few minutes. They cover registration, login, protected routes, roles, CRUD, validation, error handling, redirects, click counting and the business rules.

## Deployment (Render + MongoDB Atlas)
1. Create a free cluster on MongoDB Atlas, create a database user, and allow network access (`0.0.0.0/0` for a simple demo). Copy the connection string.
2. Push this project to GitHub (make sure `.env` is not included).
3. On Render, create a **Web Service** from the repo. Build command `npm install`, start command `npm start`.
4. Add the environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, and `BASE_URL` set to your Render URL.
5. Open `<your-url>/health` and `<your-url>/api-docs` to check it works.

GitHub repository: https://github.com/philipdcode/url-shortener-api

Deployed API URL: https://url-shortener-api-7f83.onrender.com

Browser UI: https://url-shortener-api-7f83.onrender.com
