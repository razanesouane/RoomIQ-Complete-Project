# RoomIQ – Study Space Reservation System

## 1. Project Overview

RoomIQ is a responsive study-space reservation app for an AUI student-use scenario. Students can browse 12 sample rooms, describe the kind of space they need, get ranked suggestions, and create and manage reservations.

## 2. Problem Statement

Students may have difficulty finding study spaces that fit their group size, preferred atmosphere, location, and equipment needs. Booking a suitable space can also be frustrating when another reservation already occupies the requested time. RoomIQ demonstrates a way to browse spaces, reserve a time, and see alternatives when a conflict occurs.

## 3. Objectives

- Make it easier to browse and compare study spaces.
- Recommend suitable rooms using the student's stated needs and room attributes.
- Let registered users create, review, and cancel their own reservations.
- Prevent overlapping reservations for the same room.
- Offer other rooms or times after a booking conflict.

## 4. Main Features

- Account registration and sign-in with hashed passwords.
- Search and browse 12 generated demo rooms by name, building, floor, and features.
- Rule-based room recommendations from a free-text study-space description, group size, room type, quiet level, and listed equipment.
- Reservation creation with date, time, duration, and group size.
- Booking conflict validation, with alternative rooms and times when available.
- My Bookings view and cancellation of upcoming reservations.
- Profile view. The local Node mode has optional administrator room tools; the Cloudflare deployment uses student accounts only.
- Explore view with a schematic map grouped by the demo room building labels, plus a local photographic hero image.

## 5. Technology Stack

- **Frontend:** HTML, CSS, and browser JavaScript in `app.html`.
- **Local backend:** Node.js HTTP server in `server.js`.
- **Local database:** SQLite at `data/roomiq-app.sqlite`.
- **Cloud deployment backend:** Cloudflare Worker in `worker.js`.
- **Cloud deployment database:** Cloudflare D1, initialized by `migrations/0001_init.sql`.
- **Recommendation logic:** Client-side, rule-based matching. It does not call an AI model or external AI service.
- **Version control:** Git and GitHub.
- **Deployment:** Cloudflare Workers and D1 configuration is included; the public service still needs to be deployed.

## 6. Software Architecture

RoomIQ uses a client-server architecture with a small layered separation. It has two runtime targets that share the same frontend and API behavior:

1. The browser frontend renders the views and sends JSON requests to the backend.
2. For local use, the Node.js HTTP API in `server.js` handles accounts and reservations and stores data in a local SQLite file.
3. For Cloudflare deployment, `worker.js` handles the same student account and booking API and stores records in the D1 database.
4. Cloudflare Assets serves `app.html` and the image assets; D1 stores accounts, room inventory, sessions, and bookings. In this mode, passwords use Web Crypto PBKDF2; local Node mode uses scrypt, so local accounts are not portable between databases.

The room matcher runs in the browser and ranks the rooms returned by the API. The API checks booking availability and returns alternate rooms/times after a conflict. See [`architecture.mmd`](architecture.mmd) for the implementation diagram.

This architecture suits a small app because the browser handles presentation while the backend centralizes authentication and reservation rules. SQLite supports local use; D1 provides hosted storage for the Worker deployment. Local accounts and reservations are not copied automatically to D1.

## 7. Installation and Setup

### Prerequisites

- Node.js 22.5 or newer.
- Git, if cloning the repository.

### Steps

1. Clone the repository:

   ```bash
   git clone https://github.com/razanesouane/RoomIQ-Complete-Project.git
   cd RoomIQ-Complete-Project
   ```

2. Start the app. No third-party packages need to be installed:

   ```bash
   npm start
   ```

   On Windows PowerShell, use `npm.cmd start` if PowerShell blocks the npm script.

3. Open [http://localhost:3000](http://localhost:3000).

To enable the administrator role, set `ROOMIQ_ADMIN_EMAIL` to the email that will be used to register **before** starting the server. PowerShell:

```powershell
$env:ROOMIQ_ADMIN_EMAIL = "admin@example.com"
npm.cmd start
```

macOS/Linux:

```bash
ROOMIQ_ADMIN_EMAIL="admin@example.com" npm start
```

If port 3000 is already in use, set `PORT` to another unused port, such as 3001, and open that port in the browser. In PowerShell, run `$env:PORT = "3001"` before `npm.cmd start`; on macOS/Linux, run `PORT=3001 npm start`.

The local Node app creates its SQLite database under `data/` when it starts. Both local and D1 databases start with 12 sample rooms so the booking flow can be explored immediately.

## 8. How to Use

1. Create an account or sign in.
2. On Home, describe the space you need and review the best match and alternatives.
3. Explore rooms and their listed capacity, building, floor, and features.
4. Choose a room and submit a reservation with a date, time, duration, and group size.
5. If the requested room/time conflicts with an existing booking, choose an offered alternative room or time and confirm again.
6. Open My Bookings to review or cancel an upcoming reservation.

## 9. Usability Testing

No validated usability study results are currently recorded. Before submission, the team should test tasks such as account creation, finding a quiet room for a group, creating a booking, handling a booking conflict, and cancelling a reservation. Record participant feedback and the changes made; do not report planned tests as completed tests.

## 10. Team Members and Contributions

Only contributions that have been confirmed are listed here. Team members should fill in or correct their own work before submission.

| Team member | Contribution |
|---|---|
| Razane | Repository ownership and RoomIQ application integration. Confirm any additional implementation work. |
| Malak | Product feedback on Home/Explore/Profile/My Bookings navigation, space matching, and booking-conflict alternatives. |
| Kenza | Add confirmed contribution before submission. |
| Rim | Add confirmed contribution before submission. |
| Meryem | Add confirmed contribution before submission. |

## 11. Limitations and Future Improvements

- The recommendation matcher is rule-based and does not use a machine-learning model or generative AI service.
- The Explore map is schematic, not an official campus map.
- A future version could evaluate recommendations with students, connect to authorized campus data, and improve the map and recommendation experience.

## 12. Cloudflare Deployment

The Cloudflare version uses Workers and D1. It does not use the local `server.js` SQLite database. A new D1 database starts with the sample rooms; accounts and reservations from a local database are not migrated.

1. Install Node.js 22.5 or newer and Wrangler:

   ```bash
   npm install --save-dev wrangler
   ```

2. Sign in to Cloudflare:

   ```bash
   npx wrangler login
   ```

3. Create the D1 database:

   ```bash
   npx wrangler d1 create roomiq-db
   ```

   Copy the `database_id` from the command output into `wrangler.jsonc`, replacing `PASTE_D1_DATABASE_ID_HERE`.

4. Apply the database schema and sample room records:

   ```bash
   npx wrangler d1 migrations apply roomiq-db --remote
   ```

5. Deploy the Worker and frontend assets (the asset filter uploads only `app.html` and `assets/`):

   ```bash
   npx wrangler deploy
   ```

6. Open the `workers.dev` URL shown by Wrangler. The Cloudflare version registers student accounts and does not enable an administrator account.

Cloudflare D1 free-plan allowances and limits are listed in [Cloudflare's D1 pricing documentation](https://developers.cloudflare.com/d1/platform/pricing/).

## 13. Repository

**GitHub:** [razanesouane/RoomIQ-Complete-Project](https://github.com/razanesouane/RoomIQ-Complete-Project)
