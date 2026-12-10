# MediCare

A full-stack online pharmacy and prescription management platform built with React, Vite, Node.js, Express, and MongoDB.

## Tech Stack

- **Frontend:** React 19, Vite, React Router, Axios, Lucide React
- **Backend:** Node.js, Express 5, MongoDB (Mongoose), JWT, Bcrypt, Multer, Razorpay

## Features

- **Customer:** Browse medicines, manage cart, upload prescriptions, checkout with Razorpay or COD, and track order history/details.
- **Pharmacist:** Review and verify uploaded prescriptions and manage order fulfillment.
- **Admin:** Manage medicines, inventory batches, pharmacists, users, orders, and view dashboard analytics.

## Project Structure

```text
medicare/
├── backend/          # Express API, Mongoose models, controllers, routes, and stock worker
├── frontend/         # React + Vite client application
├── package.json      # Root scripts to run backend & frontend together
└── render.yaml       # Render deployment blueprint
```

## Local Development

1. Install dependencies for root, backend, and frontend:

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

2. Create `backend/.env` with the required environment variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
ADMIN_PASSWORD=your_admin_seed_password
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

3. Run both backend and frontend together from the root directory:

```bash
npm run dev
```

- Frontend runs on `http://localhost:5173`
- Backend runs on `http://localhost:5000`

## Deployment (Render)

The repository includes `render.yaml` configured to deploy as a single full-stack Node.js Web Service (`medicare7`):

- **Build Command:** `npm install --prefix backend && npm install --prefix frontend && npm run build --prefix frontend`
- **Start Command:** `npm run start --prefix backend`
- **Health Check Path:** `/api/health`

### Required Render Environment Variables

- `NODE_ENV=production`
- `MONGO_URI`
- `JWT_SECRET`
- `ADMIN_PASSWORD`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
