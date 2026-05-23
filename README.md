# 🎯 Mini Lead Distribution System

An enterprise-grade, full-stack lead distribution platform designed to allocate customer service requests to exactly **three** active, qualified providers. Built with **Next.js (App Router)**, **Tailwind CSS**, and **MongoDB (Mongoose)**, this system guarantees strict quota limits, round-robin fairness, concurrency safety under heavy loads, and payment webhook idempotency.

---

## 🚀 Key Features

* **Concurrency-Safe Allocation:** Uses atomic conditional document updates (`findOneAndUpdate`) at the database layer to eliminate race conditions, preventing quota overflows even under massive simultaneous requests.
* **Persistent Round-Robin Fairness:** Implements service-specific allocation counters saved in MongoDB to maintain round-robin sequence integrity across server restarts.
* **Idempotent Webhook Processing:** Leverages a `WebhookEvent` table with compound unique indexes to guarantee that duplicate gateway notifications (e.g., subscription renewal triggers) are processed exactly once.
* **Real-time Dashboard Live Syncing:** Auto-synchronizing provider metrics and recent lead assignments via background polling (every 3 seconds), optimizing for serverless/Vercel compatibility.
* **Stress Test Suite:** Integrated developer console to trigger multiple concurrent enquiries and simulate triple-webhook race scenarios directly in the browser.

---

## 🛠️ Tech Stack

* **Frontend & Backend:** Next.js (App Router + React Server Pages & API Routes)
* **Database:** MongoDB (using Mongoose schemas & indexes)
* **Styling:** Tailwind CSS (Modern Slate & Indigo Glassmorphic theme)
* **Configuration:** Dotenv & ESModules compilation

---

## 📁 Project Architecture

```
/
├── app/
│   ├── layout.js                # Core layout & top navigation bar
│   ├── page.js                  # Welcome landing page
│   ├── dashboard/
│   │   └── page.js              # Live syncing provider panel (3s polling)
│   ├── request-service/
│   │   └── page.js              # Customer service request form
│   ├── test-tools/
│   │   └── page.js              # Concurrency & idempotency test console
│   └── api/
│       ├── providers/
│       │   └── route.js         # GET - Fetch all providers with active leads count & list
│       ├── leads/
│       │   └── route.js         # POST - Create lead & trigger atomic 3-provider assignment
│       ├── services/
│       │   └── route.js         # GET - Return seeded service categories
│       ├── test/
│       │   ├── reset-quota/
│       │   │   └── route.js     # POST - Development-only database flush & quota reset
│       │   └── generate-leads/
│       │       └── route.js     # POST - Launch 10 simultaneous enquiries (stress test)
│       └── webhook/
│           └── reset-quota/
│               └── route.js     # POST - Idempotent provider quota renewer webhook
├── lib/
│   ├── db.js                    # Serverless cached MongoDB connector
│   ├── seed.js                  # Database seeder (seeds 3 services & 8 providers)
│   ├── models/                  # Mongoose Schema Definitions
│   │   ├── Service.js
│   │   ├── Provider.js
│   │   ├── Lead.js
│   │   ├── LeadAssignment.js
│   │   ├── AllocationState.js
│   │   └── WebhookEvent.js
│   └── services/
│       └── allocationEngine.js  # Core allocation & rollback coordination
├── .env.example                 # Example configuration
└── .env.local                   # Local configuration (created during setup)
```

---

## ⚙️ Setup & Installation

### 1. Prerequisites
* **Node.js:** v18.x or above
* **MongoDB:** A running local MongoDB community instance (`mongodb://localhost:27017`) or a MongoDB Atlas URI connection string.

### 2. Install Dependencies
Clone/navigate to the project directory and run:
```bash
npm install
```

### 3. Environment Variables
Create a `.env.local` file at the root folder and configure the following variables (or copy from `.env.example`):
```env
MONGODB_URI=mongodb://localhost:27017/minileaddistribution
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Seed the Database
Seed the 3 services (**Service 1, Service 2, Service 3**) and 8 providers (**Provider 1** through **Provider 8**) by executing:
```bash
node lib/seed.js
```
*Note: You can also reset and re-seed the system at any time from the "Test Tools" interface.*

### 5. Run Local Development Server
Start the development server:
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🧠 Core System Design & Algorithms

### 1. Concurrency-Safe Quota Reservations
To avoid double-allocating quotas under high concurrent volumes (multiple requests executing within milliseconds), we do **NOT** perform separate "read-then-write" transactions, which are vulnerable to race conditions. Instead, we use an **Atomic Conditional Update** in MongoDB:
```javascript
const updatedProvider = await Provider.findOneAndUpdate(
  {
    _id: providerId,
    active: true,
    $expr: { $lt: ["$usedQuota", "$monthlyQuota"] }
  },
  { $inc: { usedQuota: 1 } },
  { new: true }
);
```
**Why this is safe:**
MongoDB processes `findOneAndUpdate` operations on a single document atomically. If a provider has `usedQuota = 9` and `monthlyQuota = 10` (1 slot left), and two requests hit the backend at the same time:
1. The database grabs a write lock on the document for Request A, verifies `usedQuota < monthlyQuota` (9 < 10), increments `usedQuota` to 10, and returns the document.
2. The database then processes Request B. It evaluates `$expr: { $lt: ["$usedQuota", "$monthlyQuota"] }` (now 10 < 10), which fails. It returns `null`.
3. The system catches the `null` for Request B, skips that provider safely, and rolls over to the next candidate in rotation. Zero over-allocation is guaranteed.

### 2. Transactional Rollback
If the allocation engine fails to assign exactly **3 eligible providers** (due to severe concurrent quota exhaustion), the entire request fails. The engine automatically rolls back by decrementing the quota for any providers successfully reserved during that request, and deletes the created lead document to prevent corrupted/half-assigned entries.

### 3. Persistent Round-Robin Scheduling
Remaining slots after mandatory assignments are distributed via a round-robin pool.
* **Pool definitions:**
  * **Service 1:** Providers 2, 3, 4
  * **Service 2:** Providers 6, 7, 8
  * **Service 3:** Providers 2, 3, 5, 6, 7, 8
* **Persistence:** The `lastAssignedIndex` is saved in the `AllocationState` collection under `serviceId` so that rotation continuity survives system crashes and server restarts.

### 4. Idempotent Webhook Renewals
Payment confirm hooks can fire repeatedly (e.g. gateway retries). The `/api/webhook/reset-quota` route ensures idempotency using the `WebhookEvent` model:
1. When a webhook hits, we atomically perform a `WebhookEvent.create({ eventId, processed: true })`.
2. If the `eventId` is unique, it inserts successfully, and provider quotas are reset.
3. If it is a duplicate event, it throws error `11000` (Duplicate Key), prompting the API to immediately return an HTTP `200 OK` showing that the invoice was already processed, eliminating duplicate resets.

---

## ☁️ Deployment Instructions

### 1. Database (MongoDB Atlas)
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and spin up a free Shared Cluster.
2. Under "Database Access", create a user with read/write privileges.
3. Under "Network Access", allow access from `0.0.0.0/0` (required for Vercel/Render serverless functions).
4. Copy the MONGODB URI connection string.

### 2. Frontend & Backend (Vercel)
This Next.js application is fully compatible with serverless execution.
1. Deploy to [Vercel](https://vercel.com) by connecting your Github repository.
2. Configure your Environment Variables in the project settings:
   * `MONGODB_URI` = `your_atlas_connection_string`
   * `NEXT_PUBLIC_APP_URL` = `your_deployed_vercel_url`
3. Click Deploy!
4. Run seeding against your production database using `MONGODB_URI=your_atlas_connection_string node lib/seed.js` locally.
