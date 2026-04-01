# Golf Charity Subscription Platform

React + Supabase application for golf score tracking, charity contributions, monthly prize draws, and admin operations.

## Frontend Setup

The frontend uses Vite and reads these values from `frontend/.env`:

```env
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Run the frontend:

```bash
cd frontend
npm install
npm run dev
```

## Stripe Subscription Flow

The subscription page now uses Stripe Checkout instead of the old demo insert flow.

Implemented pieces:

- `create-checkout-session` Edge Function creates a secure Stripe Checkout session
- `confirm-stripe-subscription` Edge Function verifies the paid Stripe session and inserts the active subscription into Supabase
- `cancel-stripe-subscription` Edge Function cancels the Stripe subscription and updates Supabase

## Required Supabase Migrations

Run these migrations in order:

- `backend/supabase/migrations/001_initial_schema.sql`
- `backend/supabase/migrations/002_policy_and_function_hardening.sql`
- `backend/supabase/migrations/003_stripe_subscriptions.sql`

## Required Supabase Edge Functions

Deploy these functions:

- `run-draw`
- `create-checkout-session`
- `confirm-stripe-subscription`
- `cancel-stripe-subscription`

Example deploy commands:

```bash
supabase functions deploy create-checkout-session
supabase functions deploy confirm-stripe-subscription
supabase functions deploy cancel-stripe-subscription
supabase functions deploy run-draw
```

## Required Supabase Secrets

Set these secrets for the Edge Functions:

```bash
supabase secrets set SUPABASE_URL=your-supabase-url
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
supabase secrets set STRIPE_SECRET_KEY=sk_test_xxx
supabase secrets set STRIPE_MONTHLY_PRICE_ID=price_xxx
supabase secrets set STRIPE_YEARLY_PRICE_ID=price_xxx
supabase secrets set SITE_URL=http://localhost:5173
```

For production, set `SITE_URL` to your deployed frontend URL.

## Stripe Product Setup

Create two recurring Stripe Prices:

- Monthly price for the monthly subscription
- Yearly price for the yearly subscription

Then copy those price IDs into:

- `STRIPE_MONTHLY_PRICE_ID`
- `STRIPE_YEARLY_PRICE_ID`

## Current Subscription Behavior

- User selects monthly or yearly plan in the subscription page
- App redirects to Stripe Checkout
- After successful payment, user returns to `/subscribe`
- App confirms the Stripe session through Supabase Edge Function
- Active subscription row is stored in `public.subscriptions`
- Cancellation updates both Stripe and Supabase

## Notes

- Stripe webhook handling is not yet implemented in this repo
- The current flow confirms payment on the success redirect using the authenticated user session
- If you want full billing lifecycle sync for failed renewals, disputes, and asynchronous Stripe events, add webhook processing next