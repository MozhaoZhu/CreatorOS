# CreatorOS

CreatorOS is a class booking, payment, pass-credit, and administration system
for creative teachers.

## Included

- Next.js App Router
- TypeScript
- Tailwind CSS
- PostgreSQL schema through Prisma
- Seed data
- Public upcoming class list
- Class detail page
- Read-only admin dashboard
- Stripe Checkout API routes
- Stripe webhook handler
- Single-class checkout
- 5-class and 10-class pass checkout
- Pass-credit booking

Authentication and Google Calendar are intentionally not included yet. Milestone
2 uses `DEMO_STUDENT_EMAIL` as a temporary student account so the payment and
booking logic can be tested before sign-in is added.

## Run the UI

```bash
npm install
npm run dev
```

Without `DATABASE_URL`, the pages show a small demo-data fallback. This makes it
possible to inspect the first UI milestone before installing PostgreSQL.

## Connect PostgreSQL

1. Copy `.env.example` to `.env`.
2. Update `DATABASE_URL` for your PostgreSQL database.
3. Run:

```bash
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run dev
```

Prisma then becomes the source for the homepage, class detail pages, and admin
dashboard.

## Stripe Environment Variables

Add these values to `.env`:

```bash
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_APP_URL="http://localhost:3000"
DEMO_STUDENT_EMAIL="student@stepandflow.test"
```

Use Stripe test mode locally. The webhook secret is created by the Stripe CLI
command below.

## Milestone 2 API Routes

```text
POST /api/checkout/single-class
POST /api/checkout/pass
POST /api/bookings/use-pass
POST /api/stripe/webhook
```

Example request bodies:

```json
{ "classSessionId": "class_session_id" }
```

```json
{ "passSlug": "five-class-pass" }
```

Valid pass slugs are `five-class-pass` and `ten-class-pass`.

## Local Stripe Testing

1. Install and log in to the Stripe CLI:

```bash
stripe login
```

2. Forward webhooks to the local app:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

3. Copy the `whsec_...` value printed by Stripe into `STRIPE_WEBHOOK_SECRET`.

4. Start the app:

```bash
npm run dev
```

5. Open `http://localhost:3000/passes` and buy a test pass, or open a class and
buy a single class.

6. Use Stripe's test card in Checkout:

```text
4242 4242 4242 4242
Any future expiry date
Any CVC
Any postcode
```

The browser success page does not mark anything paid. The Stripe webhook updates
`Payment.status`, confirms single-class bookings, and creates passes with
credits.

## End-to-End Booking Test Flows

Before testing, make sure these are running:

```bash
npm run dev
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

If you want a clean test account first:

```bash
npm run prisma:reset-bookings
```

### Flow 1: Buy a 5-Class Pass

1. Open `http://localhost:3000/passes`.
2. Click **Buy pass** on the 5 Class Pass.
3. Pay in Stripe Checkout with test card `4242 4242 4242 4242`.
4. Return to the app success page.
5. Wait for **Payment confirmed**.
6. Open `/account`.
7. Confirm available credits increased by 5.

### Flow 2: Book With Pass Credit

1. Open the homepage timetable.
2. Open any class detail page.
3. Click **Book with pass credit**.
4. Confirm the success message appears.
5. Open `/account`.
6. Confirm the booking appears and credits decreased by 1.

### Flow 3: Prevent Duplicate Booking

1. Open the same class detail page again.
2. Click **Book with pass credit** again.
3. Confirm the app shows a friendly duplicate-booking message.

### Flow 4: Buy a Single Class

1. Reset bookings if needed, or choose a class the demo student has not booked.
2. Open the class detail page.
3. Click **Buy single class**.
4. Pay in Stripe Checkout with test card `4242 4242 4242 4242`.
5. Return to the app success page.
6. Wait for **Payment confirmed**.
7. Open `/account`.
8. Confirm the class booking is `confirmed`.

### Flow 5: Prevent Full-Class Booking

For a manual test, temporarily set one class capacity to match its current
booked count in Supabase or Prisma Studio, then try booking that class again.
The API should return `This class is full.` and the UI should show that message.

## Booking Rules in This Milestone

- A class is full when confirmed, attended, or pending-checkout bookings reach
  capacity.
- Single-class checkout creates a `PENDING_PAYMENT` booking before redirecting
  to Stripe.
- `checkout.session.completed` marks the payment as `PAID`.
- Successful single-class payments mark the booking `CONFIRMED`.
- Successful pass payments create a `Pass` with the purchased credits.
- Booking with a pass deducts one credit and creates a confirmed booking.
- A student cannot book the same class twice.

## Admin Dashboard v1 Testing

1. Open `/admin`.
2. Confirm monthly revenue, total bookings, upcoming classes, and students show.
3. Confirm each upcoming class shows attendees or a friendly empty state.
4. Click **Create class**.
5. Create a class with title, description, level, time, price, capacity, and
   optional preview video.
6. Confirm you return to `/admin` and see a success message.
7. Open the new class from the admin list and edit one field.
8. Upload or replace a preview video if needed.
9. Save changes and confirm the public class detail page shows the preview
   video.
10. Open the class edit page again and click **Cancel class**.
11. Confirm the class status changes and it no longer appears as bookable on
   the public upcoming timetable.
