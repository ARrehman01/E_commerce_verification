# GadgetHub - Simple UI + Backend API

A modern e-commerce style project built with React + Vite (frontend) and Node.js + Express + MongoDB (backend).

This project includes:
- Product catalog UI
- Search and category filtering
- Cart and checkout flow
- Customer registration/login
- Admin login and product management
- Orders and profile management APIs
- MongoDB mode with automatic memory fallback

## Tech Stack

- Frontend: React, Vite, lucide-react
- Backend: Node.js, Express, Mongoose, CORS
- Database: MongoDB Atlas (optional but recommended)

## Project Structure

```text
.
├── GadgetHub.tsx          # Main React app
├── src/main.jsx           # React entry point
├── server/
│   ├── index.js           # Express API server
│   └── package.json       # Backend dependencies
├── package.json           # Frontend scripts and deps
├── vite.config.js         # Vite config + API proxy
└── .env.example           # Environment variable template
```

## Prerequisites

- Node.js 18+
- npm
- MongoDB Atlas connection string (optional; app can run in memory mode without DB)

## Environment Variables

Create `.env.local` in the project root (or copy from `.env.example`):

```env
MONGO_URI=mongodb+srv://233600_db_user:<db_password>@cluster0.bzn5lzu.mongodb.net/?appName=Cluster0
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-me-now
ADMIN_NAME=Administrator
VITE_API_URL=/api
```

Notes:
- If `MONGO_URI` is missing/invalid, the backend runs in in-memory mode.
- Replace `<db_password>` with the actual password for `233600_db_user` in `.env.local`.
- `VITE_API_URL=/api` works locally because Vite proxy forwards `/api` to `http://localhost:5000`.

## Installation

1. Install frontend dependencies:

```bash
npm install
```

2. Install backend dependencies:

```bash
cd server
npm install
cd ..
```

## Run Locally

Open two terminals in the project root.

1. Start backend:

```bash
npm run dev:server
```

2. Start frontend:

```bash
npm run dev
```

App URL: `http://localhost:3000`

## Available Scripts

From project root:

- `npm run dev` - start Vite dev server
- `npm run dev:server` - start Express backend server
- `npm run build` - build frontend for production
- `npm run preview` - preview production build

From `server` folder:

- `npm start` - run backend server

## API Highlights

Base URL (local): `http://localhost:5000/api`

- `GET /health`
- `GET /products`
- `POST /register`
- `POST /login`
- `POST /admin/login`
- `GET /profile/:email`
- `PUT /profile/:email`
- `POST /orders`
- `GET /orders/:email`
- `GET /admin/orders`
- `POST /admin/products`

## Build and Deploy

```bash
npm run build
```

The frontend output is generated in `dist/`.

## Upload to GitHub

If your repo is not connected yet, run:

```bash
git init
git add .
git commit -m "Initial commit: GadgetHub project"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

If remote already exists:

```bash
git add README.md
git commit -m "Add project README"
git push
```

## License

For learning/demo use. Add your preferred license (MIT recommended) if publishing publicly.
