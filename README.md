# Placement Training

A full‑stack project with a React (Vite) client and an Express + MongoDB server, using JWT authentication.

## Tech Stack
- **Client**: React 18, Vite 5, React Router, Axios
- **Server**: Node.js (ESM), Express, Mongoose, JWT, bcryptjs, multer, helmet, cors, dotenv
- **Database**: MongoDB

## Prerequisites
- Node.js 18+ and npm
- MongoDB running locally or a remote MongoDB URI

## Project Structure
```
.
├─ client/              # React app (Vite)
│  ├─ src/
│  ├─ index.html
│  ├─ package.json
│  └─ vite.config.js
├─ server/              # Express API
│  ├─ src/
│  │  └─ server.js
│  ├─ uploads/
│  └─ package.json
├─ .env.example         # Server env template (copy into server/.env)
└─ README.md
```

## Environment Variables
Copy the root `.env.example` and create a `.env` file inside the `server/` directory.

Example (`server/.env`):
```
PORT=4000
MONGODB_URI=mongodb://localhost:27017/placement_training
JWT_ACCESS_SECRET=change_me_access
JWT_REFRESH_SECRET=change_me_refresh
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe!234
```

Notes:
- Ensure your MongoDB instance is reachable at `MONGODB_URI`.
- Use strong secrets in production and never commit real secrets.

## Install Dependencies
Run these commands from the project root:

```
# Client deps
npm install --prefix client

# Server deps
npm install --prefix server
```

## Development
Run client and server in separate terminals from the project root:

```
# Terminal 1: API (defaults to http://localhost:4000)
npm run dev --prefix server

# Terminal 2: Web (http://localhost:5173)
npm run dev --prefix client
```

- The client dev server runs on port 5173 by default.
- The API listens on `PORT` from `server/.env` (4000 by default).
- If you enable CORS on the server, ensure it allows the client origin (e.g., http://localhost:5173).

## Production Build
```
# Build client
npm run build --prefix client

# Start server (ensure server/.env is set)
npm run start --prefix server
```
- The built client output is in `client/dist/`. You can serve it via a static host or configure the server to serve static assets if desired.

## Useful Scripts
- Server
  - `npm run dev --prefix server` — start API with nodemon
  - `npm run start --prefix server` — start API with node
  - `npm run lint --prefix server` — lint server sources
- Client
  - `npm run dev --prefix client` — start Vite dev server
  - `npm run build --prefix client` — build for production
  - `npm run preview --prefix client` — preview production build on port 5173

## Troubleshooting
- If the server fails to start, verify `server/.env` exists and `MONGODB_URI` is correct.
- Ensure MongoDB is running and accessible.
- Port conflicts: change client port using `vite --port <port>` or update `PORT` in `server/.env`.
- On Windows PowerShell, you can prefix commands with `npm --prefix <dir> run <script>` as shown above.

## License
Add your preferred license here.
