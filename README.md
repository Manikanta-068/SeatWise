## 🚀 Live Project

[Click here to open SeatWise](https://manikanta-068.github.io/SeatWise/)
# SeatWise – Smart Examination Seating & Hall Allocation System

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application for managing examination halls, detecting timetable conflicts, automating department-separated seat allocation, visually reviewing/swapping seats, and issuing student hall tickets.

## Project Structure

- `server/` — Node.js + Express.js + Mongoose REST API
  - `src/config/db.js` — Connects to `MONGODB_URI` or automatically spins up an in-memory MongoDB instance via `mongodb-memory-server` for zero-config local execution.
  - `src/models/` — Mongoose schemas (`User`, `Building`, `Hall`, `Department`, `Subject`, `Student`, `Exam`, `SeatAllocation`).
  - `src/utils/conflictDetector.js` — MongoDB Aggregation Framework timetable overlap & capacity checker.
  - `src/utils/seatAllocator.js` — Automated seat allocation engine enforcing horizontal & vertical department separation.
  - `src/routes/` — `auth`, `infrastructure`, `students`, `exams`, `public`, `studentPortal`.
  - `src/seed.js` — Seeds 4 departments, 2 buildings, 4 halls, 48 students, 3 demo accounts, and 2 exams.
- `client/` — React + Vite + Axios + Lucide Icons frontend
  - Public Landing Page with Roll Number Seat Lookup
  - Admin & Officer Dashboard (Visual Seat Planner with swap & publish-lock, Exam Scheduler & Conflict Detector, Infrastructure & Student Manager)
  - Student Portal with Timetable & Printable Hall Ticket

## Quick Start

### 1. Start the Backend API
```bash
cd server
npm start
```
Runs on `http://localhost:5000`.

### 2. Start the React Frontend
```bash
cd client
npm run dev
```
Runs on `http://localhost:5173`.

## Demo Credentials
- **Admin:** `admin@seatwise.edu` / `Password123!`
- **Officer:** `officer@seatwise.edu` / `Password123!`
- **Student (`24CSE001`):** `student@seatwise.edu` / `Password123!`
