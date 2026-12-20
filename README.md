# RoomIQ – Study Space Reservation System

## 1. Project Overview

RoomIQ is a responsive study-space reservation app for an AUI student-use scenario. Students can browse generated demo rooms, describe the kind of space they need, get ranked suggestions, and create and manage reservations. The room list and bookings are local demo data; the app is not connected to AUI's official room systems.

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
- Profile view and administrator tools for adding/removing rooms and viewing reservations.
- Explore view with a schematic map grouped by the demo room building labels, plus a local photographic hero image.

Room sharing, QR check-in, live AUI availability, and official AUI authentication are not implemented.

## 5. Technology Stack

- **Frontend:** HTML, CSS, and browser JavaScript in `app.html`.
- **Backend:** Node.js HTTP server in `server.js`.
- **Database:** SQLite, stored locally at `data/roomiq-app.sqlite`.
- **Recommendation logic:** Client-side, rule-based matching. It does not call an AI model or external AI service.
- **Version control:** Git and GitHub.
- **Deployment:** No public deployment is configured yet; the app currently runs locally.

## 6. Software Architecture

RoomIQ uses a client-server architecture with a small layered separation:

1. The browser frontend renders the views and sends JSON requests to the backend.
2. The Node.js HTTP API handles account sessions, authorization, room data, reservations, and conflict checks.
3. SQLite stores user accounts, room inventory, sessions, and bookings on the server.

The room matcher runs in the browser and ranks the rooms returned by the API. The API checks booking availability and returns alternate rooms/times after a conflict. The backend serves the frontend and its local assets. See [`architecture.mmd`](architecture.mmd) for the implementation diagram.

This architecture suits a small standalone app because the browser handles presentation while the server centralizes authentication, permissions, and reservation rules. SQLite provides persistent local storage without a separate database service.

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

The app creates its SQLite database under `data/` when it starts. The preloaded room inventory is generated demo content, not official AUI data.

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

- The 12 rooms are generated demo inventory; availability is not connected to AUI systems.
- The recommendation matcher is rule-based and does not use a machine-learning model or generative AI service.
- The Explore map is schematic, not an official campus map.
- Room sharing, QR check-in, and AUI single sign-on are not implemented.
- A future version could connect to authorized live room data, add a real campus map, provide verified university authentication, and evaluate or extend recommendations with an AI service.

## 12. Deployment

No public deployment URL is available yet. The application currently runs locally at `http://localhost:3000` by default. A production deployment needs a Node.js-capable host and persistent storage for SQLite.

## 13. Repository

**GitHub:** [razanesouane/RoomIQ-Complete-Project](https://github.com/razanesouane/RoomIQ-Complete-Project)
