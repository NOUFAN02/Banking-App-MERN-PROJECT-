# Aura Bank

A banking application with a React frontend and an Express/MongoDB API. The project is organized as two independent apps: `frontend` and `backend`.

> This is a demonstration project, not a real banking service. Do not use real customer, banking, or payment information.

## Features

- Account registration, login, and profile setup
- Account dashboard, deposits, withdrawals, and fund transfers
- Bill payments and interest features
- Admin dashboard for user and request management

## Project structure

```text
.
├── backend/
│   ├── controllers/
│   ├── helpers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env.example
│   └── server.js
├── frontend/
│   ├── public/
│   └── src/
│       ├── image/
│       ├── lib/
│       ├── pages/
│       └── styles/
├── Screenshots/
├── .gitignore
└── README.md
```

## Requirements

- Node.js 20 or later and npm
- A MongoDB instance: local MongoDB or MongoDB Atlas

## Configure the backend

From the project root, create a local environment file if you do not already have one:

```powershell
if (-not (Test-Path backend\.env)) {
  Copy-Item backend\.env.example backend\.env
}
```

Edit `backend/.env`:

- Set `MONGO_URI` to your local MongoDB URI or Atlas connection string. For Atlas, use a **database user** and URL-encode reserved characters in its password.
- Replace `JWT_SECRET` with a private random value. You can generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- Keep `backend/.env` private. It is ignored by Git; only `.env.example` is intended to be shared.

In Atlas, allow your current IP address in **Network Access** and ensure the database user has access to the database.

## Install and run

Open two PowerShell terminals from the project root. Use `npm.cmd` to avoid PowerShell's script execution policy blocking `npm.ps1`.

In the first terminal, install and start the API:

```powershell
cd backend
npm.cmd install
npm.cmd run dev
```

The API listens on port `5000` by default. For a start without file watching, run `npm.cmd start` from `backend`.

In the second terminal, install and start the frontend:

```powershell
cd frontend
npm.cmd install
npm.cmd start
```

The frontend opens at [http://localhost:3000](http://localhost:3000) and currently sends API requests to `http://localhost:5000/api`.

## Screenshots

The gallery shows the sign-in, profile setup, and deposit screens. Click any image to view it at full size. Other local captures contain personal or account information and are excluded from Git; redact them before sharing or committing.

<p align="center">
  <a href="Screenshots/Sign%20In.png">
    <img src="Screenshots/Sign%20In.png" alt="Aura Bank sign-in screen" width="32%" />
  </a>
  <a href="Screenshots/Account%20Setup.png">
    <img src="Screenshots/Account%20Setup.png" alt="Aura Bank account setup screen" width="32%" />
  </a>
  <a href="Screenshots/Deposite%20page.png">
    <img src="Screenshots/Deposite%20page.png" alt="Aura Bank deposit screen" width="32%" />
  </a>
</p>

<p align="center">
  <em>Sign in</em>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <em>Account setup</em>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <em>Deposit</em>
</p>

## Build and test the frontend

From `frontend`:

```powershell
npm.cmd run build
npm.cmd test -- --watchAll=false
```
