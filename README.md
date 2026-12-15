# PayPal Sandbox Demo App

> **SANDBOX DEMO — NO REAL PAYMENTS ARE MADE**
>
> **PayPal Sandbox Demo App** is a full-stack proof-of-concept built with React, TypeScript, Vite, Tailwind CSS, and FastAPI that demonstrates two distinct **PayPal Sandbox** payment flows from a single **Payment Requests** interface.
> All company profiles, employee names, software subscriptions, and training records are fictional, and all Sandbox transaction amounts are fixed at **$10.00 USD** on the backend.

## Payment Flows

1. **Payroll → PayPal Payouts**
   - Sends a fixed `$10.00 USD` payout directly from the company's Sandbox Business account to a configured Sandbox Personal recipient (`PAYPAL_SANDBOX_RECIPIENT_EMAIL`).
   - No buyer checkout approval step is required.
   - Displays live Sandbox payout status (`submitted`, `pending`, `completed`, or `failed`) with a **Refresh Payout Status** action (`GET /api/payments/paypal/payouts/{payout_batch_id}`).

2. **Business Software & Training & Certifications → PayPal Checkout**
   - Creates a fixed `$10.00 USD` order on the backend (`POST /api/payments/paypal/orders`).
   - Redirects the Sandbox buyer to PayPal Checkout for approval.
   - Captures the order through the backend (`POST /api/payments/paypal/orders/{order_id}/capture`) after approval and confirms success only when PayPal returns `COMPLETED`, while handling buyer cancellation and failures distinctly.

## Pages

1. **Demo Account**: Shows the fictional **Northstar Demo Company** profile, live backend connection status (`/api/health`), and category cards for **Payroll**, **Business Software**, and **Training & Certifications**.
2. **Payment Requests**: Lists all 6 fictional requests (2 per category) with category filters and search.
3. **Review Payment**: Displays request details and triggers either **Send Sandbox Payout** (Payroll) or **Continue to PayPal Checkout** (Business Software / Training & Certifications).
4. **Sandbox Result**: Displays the live PayPal Sandbox Payout status (with refresh) or Checkout capture/cancel/failure outcome.

## Project Structure

```text
backend/
├── main.py                    # FastAPI backend (Payouts, Checkout Orders & Capture, fixed $10.00 USD)
└── .env.example               # Template for PayPal Sandbox credentials & recipient email
src/
├── components/
│   ├── DemoBanner.tsx         # Persistent "SANDBOX DEMO — No real payments are made." banner
│   ├── MobileBottomNav.tsx    # Compact mobile bottom navigation bar
│   ├── Sidebar.tsx            # Fixed desktop sidebar & accessible mobile menu drawer
│   └── TopBar.tsx             # Responsive breadcrumb header
├── data/
│   └── demoRequests.ts        # Fictional company profile and 6 sample payment requests
├── pages/
│   ├── DemoAccountPage.tsx    # Demo Account & backend status page
│   ├── PaymentRequestsPage.tsx# Categorized fictional Payment Requests
│   ├── ReviewPaymentPage.tsx  # Selected payment review screen
│   └── DemoResultPage.tsx     # Live PayPal Sandbox Payout & Checkout result screen
├── types/
│   └── payments.ts            # Shared TypeScript types
├── App.tsx                    # Root layout, PayPal return/cancel handling, and page navigation
├── index.css                  # Deep Teal (#012A23), Bone (#F9EFDB), Magenta (#C12589) tokens
└── main.tsx                   # React entry point
```

## Running Locally

### Prerequisites

- Node.js 18+ and npm
- Python 3.11+ (with FastAPI, Uvicorn, httpx, and python-dotenv in `backend/.venv`)
- A PayPal Developer Sandbox account & Merchant REST app (with **Payouts** enabled)

### 1. Configure Backend Environment

Copy `backend/.env.example` to `backend/.env` and fill in your PayPal Sandbox values:

```env
PAYPAL_CLIENT_ID=your_paypal_sandbox_client_id
PAYPAL_CLIENT_SECRET=your_paypal_sandbox_client_secret
PAYPAL_BASE_URL=https://api-m.sandbox.paypal.com
PAYPAL_SANDBOX_RECIPIENT_EMAIL=sb-recipient@personal.example.com
```

### 2. Start the FastAPI Backend (Port `8010`)

```powershell
cd backend
.\.venv\Scripts\uvicorn.exe main:app --reload --host 127.0.0.1 --port 8010
```

### 3. Start the Frontend (Port `3000`)

In a second terminal from the project root:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000` (Vite proxies `/api` requests to `http://127.0.0.1:8010`).

### Production Build

```bash
npm run build
```

## Safety Notice

- No PayPal SDK, secret keys, credentials, or backend endpoints exist in this codebase.
- All payment results are strictly simulated client-side UI previews.
