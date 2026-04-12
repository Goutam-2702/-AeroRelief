# 🛸 AeroRelief — Intelligent Aerial Aid System

> **Hackathon MVP** | Drone-based disaster relief delivery with real-time map tracking

[![Built with React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61dafb?logo=react)](https://vitejs.dev/)
[![Backend Express](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-green?logo=node.js)](https://expressjs.com/)
[![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-black?logo=socket.io)](https://socket.io/)
[![Map](https://img.shields.io/badge/Map-Leaflet.js-199900?logo=leaflet)](https://leafletjs.com/)
live demo link- https://aero-relief.vercel.app/
---

## 🎯 What It Does

AeroRelief simulates an intelligent drone delivery system for disaster zones where roads are cut off. When aid is requested, the system automatically:

1. **Selects the nearest idle drone** using the Haversine formula (real-world distances)
2. **Assigns it by priority** — Medical emergencies first, then food, then supplies
3. **Animates the drone** moving in real-time on a live map (step-by-step, once per second)
4. **Completes delivery** and marks the drone as idle again for new requests
5. our backend is host on render and frontend is on vercel 
---

## 🗂️ Project Structure

```
aero/
├── backend/
│   ├── data/
│   │   └── mockData.js          # Drone fleet + disaster zones
│   ├── routes/
│   │   └── api.js               # All API endpoints
│   ├── utils/
│   │   ├── droneSimulator.js    # Haversine, nearest drone, ETA, simulation loop
│   │   └── priorityEngine.js   # Priority scoring and sorting
│   └── server.js                # Express + Socket.IO server
│
└── frontend/
    └── src/
        ├── components/
        │   ├── AeroMap.jsx       # Leaflet map (drones, zones, destinations)
        │   ├── DeliveryList.jsx  # Sidebar delivery cards
        │   ├── RequestForm.jsx   # Airdrop request submission form
        │   └── TopBar.jsx        # Header with system stats
        ├── context/
        │   └── ToastContext.jsx  # Global toast notifications
        ├── App.jsx               # Root: Socket.IO + state + layout
        ├── index.css             # Complete design system (dark sci-fi theme)
        └── main.jsx
```

---

## 🚀 Running Locally

### Prerequisites
- Node.js 18+
- npm 9+

### Step 1 — Start the Backend
```bash
cd backend
npm install
npm start
# Server runs on http://localhost:3001
```

### Step 2 — Start the Frontend (in a new terminal)
```bash
cd frontend
npm install
npm run dev
# App runs on http://localhost:5173
```

### Step 3 — Use the App
1. Open **http://localhost:5173**
2. **Click anywhere on the map** to pin a delivery destination
3. Choose resource type (Medical / Food / Supplies)
4. Hit **"Request Airdrop"**
5. Watch the nearest drone animate toward the destination in real-time!

---

## 🔌 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/drones` | List all drones with status |
| `GET`  | `/api/requests` | All delivery requests (sorted by priority) |
| `GET`  | `/api/zones` | Disaster zone data |
| `GET`  | `/api/stats` | System statistics |
| `POST` | `/api/request` | Create a new delivery request |
| `POST` | `/api/assign` | Manually assign a drone to a request |

### POST /api/request — Body
```json
{
  "lat": 28.6250,
  "lng": 77.1800,
  "locationName": "Flood Zone Alpha",
  "resourceType": "medical",
  "notes": "30 survivors, insulin needed"
}
```

---

## 🧠 Architecture

```
Browser (React)
  │
  ├─ HTTP (axios) ──────────► Express API ──► In-memory store
  │                                           (drones, requests)
  └─ WebSocket (Socket.IO) ◄── Server ──────► Drone simulation loop
                                              (setInterval, 1s ticks)
```

**Key flows:**
- On `POST /api/request` → finds nearest idle drone → starts simulation loop
- Simulation loop (`setInterval` 1s) → moves drone 1 step → emits `droneUpdate` via Socket.IO
- React maps drone position state → Leaflet marker re-renders → visual animation

---

## ⚙️ Priority Engine

| Resource Type | Priority | Score |
|---------------|----------|-------|
| Medical       | HIGH     | 3     |
| Food          | MEDIUM   | 2     |
| Supplies      | LOW      | 1     |

Requests are sorted by score descending, then FIFO within the same priority.

---

## ✨ Features

- [x] Dark sci-fi UI with glassmorphism + micro-animations
- [x] Interactive Leaflet map with dark CartoDB tiles
- [x] Click-to-pin delivery locations
- [x] Real-time drone movement via Socket.IO
- [x] Priority-based automatic drone assignment
- [x] Haversine distance for accurate ETA
- [x] Disaster zone overlays (flood, earthquake, fire)
- [x] Live system stats in header
- [x] Toast notifications
- [x] Custom animated drone markers with pulse effect

---

## 🏆 Hackathon Notes

- Zero database required — all in-memory for fast demo
- 5 pre-configured drones across the Delhi region
- 3 disaster zones with different severity levels
- All real-time updates via WebSocket

---

*Built for hackathon demo purposes. Data is mock/simulated.*
