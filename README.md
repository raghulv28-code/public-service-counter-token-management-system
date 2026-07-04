# Public Service Counter Token Management System

A highly polished, responsive, and secure **Public Service Counter Token Management System** designed for high-traffic government departments (such as Driving License Renewal and Aadhaar Card Biometric Verification). This system features a real-time LED queue display board, instant sound/verbal announcements, automated SMS updates, and custom analytical administration portals.

## 🛠️ Architectural Design & Tech Stack

This application is built as a unified **Full-Stack Application** conforming to modern development standards:

-   **Frontend**: React.js, Vite, Tailwind CSS 4, Lucide Icons, and Framer Motion (`motion`).
-   **Backend**: Node.js, Express, Socket.IO (for instant multi-user synchronization), JSON Web Tokens (JWT), and BcryptJS.
-   **Database (NoSQL MongoDB compatibility)**: Utilizes a robust Local File-Based Document DB (`/data/db.json`) modeling standard MongoDB schemas. It connects seamlessly to an external MongoDB Atlas cluster out-of-the-box by setting the optional `MONGO_URI` environment variable, ensuring immediate reliability in sandboxed local environments.
-   **Services & Integration**:
    -   **Vocal Announcement Engine**: Built directly on top of the browser's native `SpeechSynthesis` API to verbally announce tickets (e.g., *"Token DL-M-003, please proceed to Counter 2."*).
    -   **Printable Receipt Engine**: Generates high-fidelity PDF counter receipts matching receipt printer form factors (80mm x 150mm) containing citizen details, wait positions, time stamps, and verification QR Codes using `jsPDF`.
    -   **Offline QR Generation**: Native offline high-resolution QR codes generated via the `qrcode` package.
    -   **Simulated SMS Gateway**: Real-time mock dispatch system that logs outbound Twilio/Fast2SMS SMS bodies to the system's compliance audit trails and displays visual terminal feedback.

---

## 📁 Repository Layout & File Structure

```text
├── data/
│   └── db.json               # Seeded / persistent file-based document DB
├── src/
│   ├── components/
│   │   ├── Header.tsx        # Navigation and system online status
│   │   ├── LedDashboard.tsx  # Live LED display monitor and vocal popups
│   │   ├── CitizenPortal.tsx # Citizen ticket bookings & QR printable tickets
│   │   ├── OfficerDashboard.tsx # Officer stations, Calling FIFO list, and settings
│   │   └── ReportsView.tsx   # Admin traffic analytics and secure audit trails
│   ├── services/
│   │   ├── api.ts            # Client network API handlers
│   │   └── pdf.ts            # jsPDF thermal receipt layouts generator
│   ├── types.ts              # Global typescript declarations
│   ├── App.tsx               # Client state engine & socket listeners
│   ├── index.css             # Tailwind 4 global styles & custom LED glow classes
│   └── main.tsx              # Main React renderer
├── server.ts                 # Full-stack Express & Socket.IO server entrypoint
├── server/
│   └── db.ts                 # Local DB engine & dynamic seeding
├── package.json              # System scripts & core dependencies
├── tsconfig.json             # TypeScript parameters
└── vite.config.ts            # Vite proxy & watch configurations
```

---

## ⚡ Quick Start & Local Installation

### Prerequisites

-   **Node.js**: v18.0.0 or higher
-   **NPM**: v9.0.0 or higher

### Steps to Run Locally

1.  **Clone the project** to your local workspace directory.
2.  **Install dependencies**:
    ```bash
    npm install
    ```
3.  **Create your local `.env` configuration**:
    ```env
    # .env
    PORT=3000
    JWT_SECRET=supersecretcounterkey_2026
    # (Optional) Connect to actual MongoDB Atlas if desired
    MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/token_db
    ```
4.  **Launch the development servers** (boots up both Express server and Vite on Port `3000` simultaneously):
    ```bash
    npm run dev
    ```
5.  **Access the application**: Open your web browser and navigate to `http://localhost:3000`.

---

## 🔑 Demo Access Credentials

The database is pre-seeded with highly realistic historic and active daily records. You can immediately access the protected dashboards using the following credentials:

### 💼 Officer Counter Terminals
-   **Officer Station 1 (Counter 1)**:
    -   **Username**: `officer1`
    -   **Password**: `officer123`
-   **Officer Station 2 (Counter 2)**:
    -   **Username**: `officer2`
    -   **Password**: `officer123`

### 📊 Admin Analytics & System Audit Trail (Full Access)
-   **Admin Station (Counter 3)**:
    -   **Username**: `admin`
    -   **Password**: `admin123`

---

## 🌐 Production Deployment Guide

This full-stack application is designed for rapid containerization and can be deployed to modern cloud hosting platforms:

### 1. Frontend (Vercel / Netlify)
Since the app features custom Express and Socket.IO servers, a **unified full-stack host** (such as Render, Railway, Heroku, or Google Cloud Run) is recommended. However, to host client-side separately:
1.  Configure the build output directory to `/dist` of the compiled bundle (`npm run build`).
2.  Point the client API endpoints to the hosted server instance's URL.

### 2. Full-Stack Containers (Railway / Render / Google Cloud Run)
1.  Configure the service to listen on host `0.0.0.0` and port `3000`.
2.  Set the start script inside `package.json` to trigger `node dist/server.cjs` (standard standalone container execution).
3.  Ensure your environment variables (`JWT_SECRET`, `MONGO_URI`) are declared inside your cloud provider's console.
