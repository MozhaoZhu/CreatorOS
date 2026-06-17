# Dance Class Admin System: MVP Blueprint

## 1. Scope and Decisions

This MVP covers:

- Public class discovery
- Student accounts
- Single-class purchases
- Multi-pass purchases and credit redemption
- Capacity-controlled booking
- Booking confirmations
- Admin class, booking, attendance, and revenue views
- Google Calendar synchronization
- `.ics` downloads for students and future Apple Calendar support

It deliberately excludes:

- Curriculum recommendations and RAG
- Canva and Google Sites automation
- Waitlists
- Recurring subscriptions
- Automated room booking
- Partial refunds and complex cancellation policies
- Multiple organizations or dance schools

### Recommended MVP Decisions

- Use the Next.js App Router.
- Use Auth.js with email magic links or Google sign-in.
- Require an account before checkout so purchases and credits always have an owner.
- Treat PostgreSQL as the source of truth.
- Treat Stripe as the source of truth for payment settlement.
- Treat Google Calendar as a synchronized projection of class sessions.
- Store all credit changes in an immutable ledger.
- Create booking confirmations asynchronously from a small database-backed job/outbox table.

## 2. Project Architecture

```text
dance-admin/
├── app/
│   ├── (public)/
│   │   ├── page.tsx
│   │   ├── classes/
│   │   │   ├── page.tsx
│   │   │   └── [sessionId]/page.tsx
│   │   ├── passes/page.tsx
│   │   └── checkout/
│   │       ├── success/page.tsx
│   │       └── cancel/page.tsx
│   ├── (student)/
│   │   ├── account/
│   │   │   ├── bookings/page.tsx
│   │   │   └── credits/page.tsx
│   │   └── layout.tsx
│   ├── admin/
│   │   ├── page.tsx
│   │   ├── classes/
│   │   │   ├── page.tsx
│   │   │   ├── new/page.tsx
│   │   │   └── [sessionId]/page.tsx
│   │   ├── bookings/page.tsx
│   │   ├── attendance/page.tsx
│   │   ├── revenue/page.tsx
│   │   └── settings/calendar/page.tsx
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts
│   │   ├── classes/route.ts
│   │   ├── classes/[sessionId]/route.ts
│   │   ├── passes/route.ts
│   │   ├── bookings/route.ts
│   │   ├── bookings/[bookingId]/cancel/route.ts
│   │   ├── bookings/[bookingId]/calendar.ics/route.ts
│   │   ├── checkout/single-class/route.ts
│   │   ├── checkout/pass/route.ts
│   │   ├── stripe/webhook/route.ts
│   │   ├── calendar/google/connect/route.ts
│   │   ├── calendar/google/callback/route.ts
│   │   └── admin/
│   │       ├── classes/route.ts
│   │       ├── classes/[sessionId]/route.ts
│   │       ├── classes/[sessionId]/cancel/route.ts
│   │       ├── bookings/route.ts
│   │       ├── attendance/route.ts
│   │       └── revenue/route.ts
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── classes/
│   ├── booking/
│   ├── admin/
│   └── ui/
├── lib/
│   ├── auth/
│   │   ├── config.ts
│   │   └── permissions.ts
│   ├── booking/
│   │   ├── create-booking.ts
│   │   ├── redeem-credit.ts
│   │   └── capacity.ts
│   ├── calendar/
│   │   ├── google.ts
│   │   └── ics.ts
│   ├── email/
│   │   ├── client.ts
│   │   └── templates/
│   ├── stripe/
│   │   ├── client.ts
│   │   └── webhook-handlers.ts
│   ├── db.ts
│   ├── env.ts
│   └── validators.ts
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── jobs/
│   └── process-outbox.ts
├── tests/
│   ├── integration/
│   └── unit/
├── middleware.ts
├── next.config.ts
└── package.json
```

### Application Boundaries

**Pages and route handlers**

Authenticate requests, validate input, call domain services, and format responses. They should not contain payment, credit, or capacity logic.

**Domain services**

Own booking transactions, credit redemption, cancellation, attendance, and revenue calculations.

**Integration adapters**

Wrap Stripe, Google Calendar, email, and `.ics` generation. External provider types should not leak throughout the application.

**Database**

Stores the authoritative schedule, bookings, pass balances, credit movements, and payment records.

## 3. Prisma Database Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  STUDENT
  ADMIN
}

enum SessionStatus {
  DRAFT
  PUBLISHED
  CANCELLED
  COMPLETED
}

enum BookingStatus {
  PENDING_PAYMENT
  CONFIRMED
  CANCELLED
  REFUNDED
  EXPIRED
}

enum BookingPaymentMethod {
  SINGLE_CLASS
  PASS_CREDIT
}

enum AttendanceStatus {
  NOT_MARKED
  PRESENT
  ABSENT
}

enum OrderType {
  SINGLE_CLASS
  PASS
}

enum PaymentStatus {
  PENDING
  PAID
  FAILED
  REFUNDED
}

enum PassStatus {
  ACTIVE
  EXHAUSTED
  EXPIRED
  CANCELLED
}

enum CreditEntryType {
  PURCHASE
  REDEMPTION
  BOOKING_CANCELLED
  ADMIN_ADJUSTMENT
  EXPIRY
}

enum OutboxType {
  BOOKING_CONFIRMED
  BOOKING_CANCELLED
  CLASS_CANCELLED
}

enum OutboxStatus {
  PENDING
  PROCESSING
  SENT
  FAILED
}

model User {
  id               String   @id @default(cuid())
  name             String?
  email            String   @unique
  emailVerified    DateTime?
  image            String?
  role             UserRole @default(STUDENT)
  stripeCustomerId String?  @unique
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  accounts     Account[]
  sessions     Session[]
  bookings     Booking[]
  orders       Order[]
  passes       StudentPass[]
  creditEntries CreditLedgerEntry[]
}

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
}

model ClassType {
  id               String   @id @default(cuid())
  name             String
  description      String?  @db.Text
  level            String
  defaultDurationMins Int
  defaultPricePence Int
  isActive         Boolean  @default(true)
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  sessions ClassSession[]
}

model Venue {
  id           String   @id @default(cuid())
  name         String
  room         String?
  address      String
  timezone     String   @default("Europe/London")
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  sessions ClassSession[]
}

model ClassSession {
  id                    String        @id @default(cuid())
  classTypeId           String
  venueId               String
  title                 String
  description           String?       @db.Text
  level                 String
  startsAt              DateTime
  endsAt                DateTime
  timezone              String        @default("Europe/London")
  capacity              Int
  singlePricePence      Int
  currency              String        @default("gbp")
  status                SessionStatus @default(DRAFT)
  googleCalendarEventId String?       @unique
  calendarSyncError     String?       @db.Text
  publishedAt           DateTime?
  cancelledAt           DateTime?
  createdAt             DateTime      @default(now())
  updatedAt             DateTime      @updatedAt

  classType ClassType @relation(fields: [classTypeId], references: [id])
  venue     Venue     @relation(fields: [venueId], references: [id])
  bookings Booking[]

  @@index([status, startsAt])
  @@index([venueId, startsAt])
}

model Booking {
  id                  String               @id @default(cuid())
  userId              String
  classSessionId      String
  orderId             String?              @unique
  paymentMethod       BookingPaymentMethod
  status              BookingStatus
  attendanceStatus    AttendanceStatus     @default(NOT_MARKED)
  amountPaidPence     Int                  @default(0)
  currency            String               @default("gbp")
  paymentExpiresAt    DateTime?
  confirmedAt         DateTime?
  cancelledAt         DateTime?
  createdAt           DateTime             @default(now())
  updatedAt           DateTime             @updatedAt

  user         User         @relation(fields: [userId], references: [id])
  classSession ClassSession @relation(fields: [classSessionId], references: [id])
  order        Order?       @relation(fields: [orderId], references: [id])
  creditEntries CreditLedgerEntry[]

  @@unique([userId, classSessionId])
  @@index([classSessionId, status])
  @@index([userId, status])
}

model PassProduct {
  id               String   @id @default(cuid())
  name             String
  description      String?  @db.Text
  creditCount      Int
  pricePence       Int
  currency         String   @default("gbp")
  validityDays     Int?
  stripeProductId  String?  @unique
  stripePriceId    String?  @unique
  isActive         Boolean  @default(true)
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  orders Order[]
  passes StudentPass[]
}

model StudentPass {
  id               String     @id @default(cuid())
  userId           String
  passProductId    String
  orderId          String     @unique
  initialCredits   Int
  remainingCredits Int
  status           PassStatus @default(ACTIVE)
  expiresAt        DateTime?
  purchasedAt      DateTime   @default(now())
  createdAt        DateTime   @default(now())
  updatedAt        DateTime   @updatedAt

  user        User        @relation(fields: [userId], references: [id])
  passProduct PassProduct @relation(fields: [passProductId], references: [id])
  order       Order       @relation(fields: [orderId], references: [id])
  creditEntries CreditLedgerEntry[]

  @@index([userId, status, expiresAt])
}

model CreditLedgerEntry {
  id            String          @id @default(cuid())
  userId        String
  studentPassId String
  bookingId     String?
  type          CreditEntryType
  quantity      Int
  note          String?
  createdAt     DateTime        @default(now())

  user        User        @relation(fields: [userId], references: [id])
  studentPass StudentPass @relation(fields: [studentPassId], references: [id])
  booking     Booking?    @relation(fields: [bookingId], references: [id])

  @@index([userId, createdAt])
  @@index([studentPassId, createdAt])
}

model Order {
  id                      String        @id @default(cuid())
  userId                  String
  passProductId           String?
  type                    OrderType
  status                  PaymentStatus @default(PENDING)
  amountPence             Int
  currency                String        @default("gbp")
  stripeCheckoutSessionId String?       @unique
  stripePaymentIntentId   String?       @unique
  paidAt                  DateTime?
  refundedAt              DateTime?
  createdAt               DateTime      @default(now())
  updatedAt               DateTime      @updatedAt

  user        User         @relation(fields: [userId], references: [id])
  passProduct PassProduct? @relation(fields: [passProductId], references: [id])
  booking     Booking?
  studentPass StudentPass?

  @@index([userId, status])
  @@index([status, createdAt])
}

model CalendarConnection {
  id                    String   @id @default(cuid())
  provider              String   @default("google")
  calendarId            String
  encryptedRefreshToken String   @db.Text
  scope                 String
  expiresAt             DateTime?
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt

  @@unique([provider, calendarId])
}

model OutboxEvent {
  id            String       @id @default(cuid())
  type          OutboxType
  status        OutboxStatus @default(PENDING)
  aggregateId   String
  recipientEmail String
  payload       Json
  attempts      Int          @default(0)
  lastError     String?      @db.Text
  processedAt   DateTime?
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt

  @@index([status, createdAt])
}
```

### Schema Invariants

Enforce these in domain services and database transactions:

1. A student has at most one booking per class session.
2. Only `CONFIRMED` and unexpired `PENDING_PAYMENT` bookings consume capacity.
3. A pass booking and its `-1` ledger entry are created in one transaction.
4. Pass cancellation credit restoration and its `+1` ledger entry occur in one transaction.
5. `remainingCredits` can never fall below zero.
6. Stripe webhooks are idempotent using unique Stripe IDs.
7. Money is stored in the currency's smallest unit, such as pence.
8. Revenue is calculated from paid orders, not from booking count.
9. A cancelled class cannot accept new bookings.
10. Google Calendar errors do not roll back a successfully saved class. They are recorded and retried.

For stronger concurrency protection, the pass-redemption service should use a conditional SQL update or a serializable transaction. Capacity checks should lock or atomically update the session during booking creation.

## 4. User Flows

### Student: Buy a Single Class

1. Student browses published future classes.
2. Student opens a class and selects **Book single class**.
3. System requires sign-in.
4. Server checks class status, time, capacity, and existing booking.
5. Server creates a `PENDING_PAYMENT` booking and order with a short expiry.
6. Server creates a Stripe Checkout Session.
7. Student pays in Stripe Checkout.
8. Stripe sends `checkout.session.completed`.
9. Webhook marks the order paid and booking confirmed.
10. Webhook writes a confirmation event to the outbox.
11. Student receives a confirmation email with class details and `.ics` link.

If checkout is abandoned, a scheduled cleanup marks the booking `EXPIRED` and releases the held place.

### Student: Buy a Multi-Pass

1. Student opens the passes page and selects a pass.
2. Server creates a pending pass order and Stripe Checkout Session.
3. Student completes payment.
4. Stripe webhook marks the order paid.
5. System creates one `StudentPass`.
6. System adds a positive `PURCHASE` credit ledger entry.
7. Student sees the new credit balance.

### Student: Book with Credit

1. Student selects **Use one credit**.
2. Server checks capacity, duplicate booking, and active unexpired passes.
3. In one transaction, the server:
   - chooses the pass expiring soonest;
   - decrements `remainingCredits`;
   - creates a confirmed booking;
   - creates a `REDEMPTION` ledger entry with quantity `-1`;
   - adds a confirmation event to the outbox.
4. Student immediately sees the confirmed booking and receives an email.

### Student: View Account

1. Student signs in.
2. Student sees upcoming and past bookings.
3. Student sees total credits and each pass's expiry.
4. Student can download an `.ics` event for a booking.

### Admin: Create a Class

1. Admin selects a class type, venue, date, time, capacity, and price.
2. Server validates permissions and prevents invalid times.
3. Server saves a draft or published class session.
4. Calendar adapter creates the Google Calendar event.
5. Server stores the Google event ID.
6. If calendar creation fails, the class remains saved with a sync error for retry.

### Admin: Edit or Cancel a Class

1. Admin edits the session.
2. Server updates the database and then updates the Google event.
3. On cancellation, server marks the class cancelled and cancels the Google event.
4. Confirmed students receive cancellation notices.
5. Pass credits are restored according to the MVP cancellation policy.
6. Single-class refunds can initially be an explicit admin action in Stripe.

### Admin: Attendance and Revenue

1. Admin opens a completed or current class.
2. Admin marks each confirmed student present or absent.
3. Revenue view aggregates paid single-class orders and paid pass orders.
4. Class-level recognized revenue must be clearly labelled:
   - MVP option: show direct single-class revenue and redeemed-credit count separately.
   - Do not pretend a pass credit has exact class revenue until an allocation rule is chosen.

## 5. API Routes

All inputs should be validated with Zod. All admin routes require `UserRole.ADMIN`.

### Public and Student Routes

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/classes` | List published future sessions with remaining availability |
| `GET` | `/api/classes/:sessionId` | Get one published session |
| `GET` | `/api/passes` | List active pass products |
| `GET` | `/api/bookings` | List the signed-in student's bookings |
| `POST` | `/api/bookings` | Book a class using one pass credit |
| `POST` | `/api/bookings/:bookingId/cancel` | Cancel an eligible booking |
| `GET` | `/api/bookings/:bookingId/calendar.ics` | Download the student's calendar event |
| `POST` | `/api/checkout/single-class` | Create pending booking/order and Stripe Checkout Session |
| `POST` | `/api/checkout/pass` | Create pass order and Stripe Checkout Session |
| `POST` | `/api/stripe/webhook` | Process signed Stripe webhook events |

Suggested `POST /api/bookings` body:

```json
{
  "classSessionId": "cm..."
}
```

Suggested checkout response:

```json
{
  "checkoutUrl": "https://checkout.stripe.com/..."
}
```

### Admin Routes

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/admin/classes` | List all sessions, including drafts and cancelled sessions |
| `POST` | `/api/admin/classes` | Create a session and trigger calendar sync |
| `GET` | `/api/admin/classes/:sessionId` | Get session details and bookings |
| `PATCH` | `/api/admin/classes/:sessionId` | Edit a session and synchronize its calendar event |
| `POST` | `/api/admin/classes/:sessionId/cancel` | Cancel session, restore credits, and notify students |
| `GET` | `/api/admin/bookings` | Filter bookings by class, student, date, or status |
| `PATCH` | `/api/admin/attendance` | Mark one or more bookings present or absent |
| `GET` | `/api/admin/revenue` | Return paid revenue totals grouped by date/product |

### Calendar Routes

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/calendar/google/connect` | Start admin OAuth consent |
| `GET` | `/api/calendar/google/callback` | Store encrypted refresh token and calendar selection |

Calendar event creation should remain an internal service called by admin class routes. It should not be exposed as a general public endpoint.

### Stripe Webhook Events

Handle only the events needed for the MVP:

- `checkout.session.completed`
- `checkout.session.expired`
- `payment_intent.payment_failed`
- `charge.refunded`

The webhook must verify the raw request body with the Stripe signing secret. Never confirm bookings from the browser success page.

## 6. Step-by-Step Implementation Plan

### Phase 0: Confirm Product Rules

Before coding, decide:

- Currency and timezone
- Pass sizes, prices, and expiry
- Booking cutoff
- Student cancellation cutoff
- Whether late cancellations restore credit
- Class cancellation and refund policy
- Email provider
- Authentication method

Recommended MVP defaults: GBP, `Europe/London`, magic-link login, 24-hour student cancellation cutoff, and full credit restoration when the admin cancels.

### Phase 1: Foundation

1. Scaffold Next.js with TypeScript, Tailwind, ESLint, and App Router.
2. Configure environment validation.
3. Create PostgreSQL database and Prisma setup.
4. Add the schema and first migration.
5. Seed an admin, venues, class types, and pass products.
6. Add Auth.js and admin authorization.
7. Add basic public, student, and admin layouts.

Deliverable: users can sign in and admins can access protected pages.

### Phase 2: Class Catalogue and Admin Scheduling

1. Build class type and venue seed data.
2. Build admin create/edit/publish/cancel class forms.
3. Build public class list and class detail pages.
4. Add server-side validation and timezone-safe date handling.
5. Add capacity display based on confirmed and active pending bookings.

Deliverable: admin publishes classes and students can browse them.

### Phase 3: Stripe Single-Class Booking

1. Create Stripe products/prices or use server-calculated Checkout line items.
2. Add Stripe customer creation.
3. Implement pending booking holds with expiry.
4. Implement single-class Checkout Session creation.
5. Implement signed, idempotent Stripe webhooks.
6. Confirm bookings only from the webhook.
7. Add cleanup for expired pending bookings.
8. Build checkout success and account booking pages.

Deliverable: students can pay for and confirm a single class without overselling capacity.

### Phase 4: Multi-Passes and Credits

1. Build the passes catalogue and pass Checkout flow.
2. Create passes and purchase ledger entries from Stripe webhooks.
3. Display balances and expiry dates.
4. Implement atomic credit redemption.
5. Implement eligible cancellation and credit restoration.
6. Add concurrency tests for the last class place and last pass credit.

Deliverable: students can buy passes and book using credits.

### Phase 5: Confirmations

1. Add the outbox table and worker endpoint/job.
2. Add booking confirmation and cancellation email templates.
3. Add `.ics` generation.
4. Retry failed notifications with capped attempts.

Deliverable: confirmed students receive reliable email and calendar details.

### Phase 6: Google Calendar

1. Create a Google Cloud project and OAuth credentials.
2. Implement admin consent and encrypted token storage.
3. Create events when sessions are created.
4. Update and cancel events when sessions change.
5. Add sync status, error display, and manual retry.
6. Ensure database writes remain successful if Google is unavailable.

Deliverable: the admin's Google Calendar mirrors the class schedule.

### Phase 7: Admin Operations

1. Build booking search and class rosters.
2. Build attendance marking.
3. Build revenue totals from paid orders.
4. Show pass sales, single-class sales, refunds, and redeemed credits separately.
5. Add CSV export only if needed for accounting.

Deliverable: admin can run classes and review cash revenue from one dashboard.

### Phase 8: Hardening and Launch

1. Add unit tests for cancellation, pass selection, and revenue.
2. Add integration tests for Stripe webhook idempotency.
3. Add end-to-end tests for single purchase and pass redemption.
4. Add rate limiting to checkout and booking routes.
5. Add structured logs and error monitoring.
6. Review accessibility, mobile layouts, privacy copy, and terms.
7. Run a Stripe test-mode pilot before accepting live payments.

## 7. MVP Acceptance Criteria

- A published future class appears on the public website.
- A student cannot book the same class twice.
- A class cannot exceed capacity under concurrent booking attempts.
- A single-class booking is confirmed only after a valid Stripe webhook.
- A pass purchase adds the correct number of credits exactly once.
- A pass booking deducts exactly one credit.
- An eligible cancellation restores exactly one credit.
- Admins can create, edit, publish, and cancel sessions.
- Google event IDs are stored and later updates target the same event.
- Students receive a confirmation and can download an `.ics` file.
- Attendance can be recorded for confirmed bookings.
- Revenue matches paid Stripe-backed orders and excludes failed payments.

## 8. Recommended Build Order

The first coding milestone should be only:

1. Project scaffold
2. Prisma schema and migration
3. Authentication and roles
4. Admin class creation
5. Public class listing

Stripe, passes, email, and calendar synchronization should begin only after that vertical slice is working.
