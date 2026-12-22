# EYEFINITY — Canadian Optical Atelier E-Commerce Platform

Complete full-stack eyewear e-commerce platform built directly inside `D:\EYEFINITY`, following the approved `EYEFINITY.pdf` Figma reference design.

## Architecture Overview

- **Frontend (`client/`)**: React 18 + Vite 6 + React Router 6 + Lucide Icons + `@mediapipe/tasks-vision` (client-side Face Landmarker).
- **Backend (`server/`)**: Node.js + Express.js + native SQLite (`node:sqlite` `DatabaseSync` with WAL mode, foreign keys, prepared statements, and idempotent migrations).
- **Private Prescription Storage**: Customer-uploaded prescriptions (PDF, JPG, PNG) are validated by file magic bytes and stored outside any static web folder (`server/private_storage/prescriptions/`), accessible only via authenticated owner/admin download endpoints.

## Quick Start (Local Development)

1. **Copy environment configuration**:
   ```powershell
   Copy-Item .env.example .env
   ```
   Edit `.env` to configure `JWT_SECRET`, `WHATSAPP_NUMBER`, and other settings as needed.

2. **Install dependencies** (already installed if built here):
   ```powershell
   npm run install:all
   ```

3. **Run database migrations & seed initial placeholder catalog**:
   ```powershell
   npm run migrate
   npm run seed
   ```

4. **Start development servers** (Backend on `http://localhost:5000`, Frontend Vite HMR on `http://localhost:5173`):
   ```powershell
   npm run dev
   ```

5. **Run automated backend API & SQLite verification tests**:
   ```powershell
   npm run test:api
   ```

## Production Build & Deployment

1. **Build the React frontend** (outputs code-split production bundle to `client/dist/`):
   ```powershell
   npm run build
   ```
2. **Start the Express server in production mode** (serves both `/api/*` and the compiled SPA from `client/dist/`):
   ```powershell
   $env:NODE_ENV="production"
   npm start
   ```
3. **Production Deployment Checklist**:
   - Serve behind HTTPS (required for browser front-camera access on non-localhost domains for Virtual Try-On).
   - Set strong random `JWT_SECRET` and `CSRF_COOKIE_SECRET` values in environment variables.
   - Change the seeded administrator password immediately upon first sign-in.
   - Ensure `PRIVATE_PRESCRIPTIONS_DIR` remains on encrypted persistent disk outside any reverse-proxy static root.
   - Back up `DATABASE_PATH` (`server/data/eyefinity.sqlite`) regularly.

## Default Seed Accounts (Development / QA Only)

- **Admin Dashboard (`/admin`)**: `admin@eyefinity.ca` / `EyefinityAdmin!2026` (configurable via `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` before seeding).
- **Demo Customer (`/login`)**: `claire.demo@eyefinity.ca` / `CustomerDemo!2026`.

## Items Pending Client Confirmation / Commercial Assets

1. **Payment Gateway Credentials**: Checkout and order recording are complete, with `PAYMENT_GATEWAY_ENABLED=false` by default. Live card/Apple Pay/Interac capture should be wired once the client supplies merchant keys (Stripe, Moneris, or chosen Canadian gateway).
2. **Confirmed WhatsApp Number**: Configure in **Admin Dashboard → Store Settings → `whatsapp_number`** (or `.env` `WHATSAPP_NUMBER`) to activate instant click-to-chat.
3. **Confirmed Product Inventory, Pricing & Transparent Try-On PNGs**: Current products, prices, testimonials, and try-on frame overlays are clearly marked configurable placeholders editable in the Admin Dashboard.
4. **SMTP Email Service**: Configure `SMTP_*` environment variables for live password-reset and order-notification emails.
