# WedPlan — Backend API

WedPlan is a full-stack wedding planning platform. This repository contains the backend REST API, authentication, database operations, booking management, vendor subscriptions, and payment processing.

## Features

### Authentication & Authorization
- Email and password authentication using Better Auth.
- Google authentication.
- Role-based access control for Customer, Vendor, and Admin.
- Protected API routes.
- Blocked-user access restrictions.
- Session verification and ownership validation.

### Service Management
- Create, update, and delete vendor services.
- Retrieve vendor-specific services.
- Public service browsing with search and filtering.
- Admin service approval and rejection.
- Activate or deactivate approved services.
- Free plan supports up to 3 active services.
- Premium plan supports unlimited active services.

### Booking Management
- Customers can submit booking requests.
- Customers can view their bookings.
- Customers can cancel pending bookings.
- Vendors can view booking requests.
- Vendors can accept or reject pending requests.
- Prevent duplicate active booking requests.
- Validate service availability and ownership.

### Admin Management
- Dashboard statistics.
- User management.
- Block and unblock users.
- Service approval and management.
- Transaction records.
- Contact message management.
- Read/unread contact message status.

### Subscription & Payment
- Stripe Checkout integration.
- Premium vendor subscription.
- Stripe webhook signature verification.
- Payment verification before Premium activation.
- Transaction records stored in MongoDB.
- Subscription expiration management.

### Contact Management
- Receive contact form submissions.
- Validate submitted information.
- Store messages in MongoDB.
- Admin can search, filter, update status, and delete messages.

### Image Upload
- Image upload using ImgBB.
- Server-side file upload handling.

## Technology Stack

- Node.js
- Express.js
- TypeScript
- MongoDB
- Better Auth
- Stripe
- ImgBB
- CORS
- Multer

## Project Structure

```text
wedplan-server/
├── src/
│   ├── config/
│   │   ├── auth.ts
│   │   └── db.ts
│   ├── controllers/
│   │   ├── admin.controller.ts
│   │   ├── booking.controller.ts
│   │   ├── contact.controller.ts
│   │   ├── service.controller.ts
│   │   └── subscription.controller.ts
│   ├── middleware/
│   ├── routes/
│   │   ├── admin.route.ts
│   │   ├── booking.route.ts
│   │   ├── contact.route.ts
│   │   ├── service.route.ts
│   │   ├── subscription.route.ts
│   │   └── upload.route.ts
│   ├── app.ts
│   └── server.ts
├── .env
├── package.json
├── tsconfig.json
└── README.md
```

## Getting Started

### Prerequisites

Install the following:

- Node.js
- npm
- MongoDB
- Git
- Stripe CLI (for local webhook testing)

### 1. Clone the Repository

```bash
git clone YOUR_SERVER_REPOSITORY_URL
```

### 2. Navigate to the Project

```bash
cd wedplan-server
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

```env
PORT=5000

CLIENT_URL=http://localhost:3000

MONGODB_URI=your_mongodb_connection_string

BETTER_AUTH_SECRET=your_better_auth_secret
BETTER_AUTH_URL=http://localhost:5000

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

IMGBB_API_KEY=your_imgbb_api_key

STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
```

Replace the placeholder values with your own credentials.

**Important:** Never commit `.env` or expose private API keys.

### 5. Run the Development Server

```bash
npm run dev
```

The backend will run at:

```text
http://localhost:5000
```

### 6. Check Server Health

Open:

```text
http://localhost:5000/api/health
```

Expected response:

```json
{
  "success": true,
  "message": "WedPlan Server is running!"
}
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Compiles TypeScript |
| `npm start` | Starts the production server |
| `npm run typecheck` | Runs TypeScript type checking |

Run only the scripts that are available in `package.json`.

## API Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Server health check |
| ALL | `/api/auth/*` | Better Auth endpoints |
| GET/POST | `/api/services` | Browse and create services |
| GET | `/api/services/my-services` | Get vendor services |
| GET | `/api/services/:id` | Get service details |
| POST | `/api/uploads` | Upload images |
| GET | `/api/bookings/my-bookings` | Customer bookings |
| POST | `/api/bookings` | Create booking |
| PATCH | `/api/bookings/:id/cancel` | Cancel pending booking |
| GET | `/api/bookings/vendor-requests` | Vendor booking requests |
| GET | `/api/subscriptions/me` | Get current subscription |
| POST | `/api/subscriptions/checkout` | Create Stripe Checkout session |
| POST | `/api/subscriptions/webhook` | Handle Stripe webhook |
| POST | `/api/contact` | Submit contact message |
| GET | `/api/admin/statistics` | Admin dashboard statistics |
| GET | `/api/admin/users` | Get users |
| GET | `/api/admin/transactions` | Get transactions |
| GET | `/api/admin/contact-messages` | Get contact messages |

Additional protected routes are available for service management, booking decisions, user blocking, service approval, and contact message management.

## Database Collections

WedPlan uses MongoDB.

Main collections include:

- `user`
- `session`
- `account`
- `verification`
- `services`
- `bookings`
- `transactions`
- `contact_messages`

Better Auth manages its authentication-related collections.

## Stripe Webhook Testing

For local testing, install and authenticate Stripe CLI.

Forward the completed Checkout event to the backend:

```bash
stripe listen --events checkout.session.completed --forward-to localhost:5000/api/subscriptions/webhook
```

Use the webhook signing secret provided by Stripe CLI in your local `.env` file.

Premium activation is handled by the backend after webhook verification.

## Security

- Protected routes require valid authentication.
- Role-based middleware restricts access.
- Resource ownership is checked before sensitive operations.
- Blocked users cannot access protected features.
- Stripe webhook signatures are verified.
- Private environment variables are not exposed to the frontend.

## Frontend Repository

**Frontend:** `wedplan-client`

Add the actual frontend repository URL here.

## Author

Developed as a full-stack web development project.

**Project Name:** WedPlan — Wedding Planning Platform
