// ─── Simulation & Demo Scenario Engine (FIXED) ───────────────────────────────
// Key fixes:
//   1. Only generate a new wave if at least 1 drone is idle
//   2. Cap pending queue at MAX_PENDING — won't add if queue is full
//   3. Auto-stop after MAX_WAVES waves
//   4. Demo scenario respects the same caps

const { v4: uuidv4 } = require('uuid');
const { getPriority } = require('./priorityEngine');
const { findBestDrone } = require('./smartAssignment');
const { startSimulation, calculateETA } = require('./droneSimulator');

let simInterval = null;
let waveCount = 0;

const MAX_PENDING  = 8;   // never queue more than 8 unserved requests
const MAX_WAVES    = 30;  // auto-stop simulation after 30 waves per run

/**
 * Run the full demo scenario: inject zones + staged requests.
 */
const runDemoScenario = (scenario, drones, requests, zones, io) => {
  // --- Inject zones ---
  const newZones = scenario.zones.filter(
    (sz) => !zones.find((z) => z.id === sz.id)
  );
  newZones.forEach((z) => zones.push({ ...z, requestCount: 0, demandScore: 0 }));
  io.emit('zonesUpdated', zones);

  io.emit('alert', {
    type: 'scenario',
    level: 'HIGH',
    message: `🌐 SCENARIO: ${scenario.name} — ${newZones.length} new crisis zones detected`,
    timestamp: new Date().toISOString(),
  });

  // --- Stage requests at intervals ---
  scenario.requests.forEach((reqData, i) => {
    setTimeout(() => {
      // Respect pending cap
      const pending = requests.filter((r) => r.status === 'pending').length;
      if (pending >= MAX_PENDING) return;

      const priority = getPriority(reqData.resourceType);
      const newRequest = {
        id: uuidv4(),
        lat: reqData.lat,
        lng: reqData.lng,
        locationName: reqData.locationName,
        resourceType: reqData.resourceType,
        notes: reqData.notes || '',
        priority: priority.level,
        priorityScore: priority.score,
        status: 'pending',
        createdAt: new Date().toISOString(),
        completedAt: null,
        assignedDroneId: null,
        eta: null,
        progress: 0,
        isSimulated: true,
      };

      requests.push(newRequest);
      io.emit('requestCreated', newRequest);
      io.emit('alert', {
        type: 'emergency',
        level: priority.level,
        message: `🚨 EMERGENCY: ${priority.icon} ${reqData.resourceType.toUpperCase()} — ${reqData.locationName}`,
        timestamp: new Date().toISOString(),
      });

      // Auto-assign best available drone
      setTimeout(() => {
        const drone = findBestDrone(drones, newRequest);
        if (drone) {
          const eta = calculateETA(drone, newRequest.lat, newRequest.lng);
          drone.status = 'delivering';
          drone.assignedRequest = newRequest.id;
          drone.load = Math.min(drone.load + 1, drone.capacity);
          newRequest.status = 'assigned';
          newRequest.assignedDroneId = drone.id;
          newRequest.eta = eta;
          startSimulation(drone, newRequest, drones, requests, io);

          io.emit('droneDispatched', { drone, request: newRequest });
          io.emit('alert', {
            type: 'deployment',
            level: 'success',
            message: `✅ ${drone.name} dispatched → ${newRequest.locationName} (ETA: ${eta}s)`,
            timestamp: new Date().toISOString(),
          });
        }
      }, 1200);
    }, i * 3000); // 3s between each staged request
  });

  return { newZones, requestCount: scenario.requests.length };
};

/**
 * Live simulation mode:
 * - Only generates a request if there is at least 1 idle drone
 * - Stops if pending queue is already full (MAX_PENDING)
 * - Auto-stops after MAX_WAVES total waves
 */
const startAutoSimulation = (drones, requests, zones, io) => {
  if (simInterval) return;
  waveCount = 0;

  const WAVE_LOCATIONS = [
    { lat: 28.6250, lng: 77.1950, name: 'Flood Sector B',    type: 'medical'  },
    { lat: 28.6100, lng: 77.2300, name: 'Collapse Zone 2',   type: 'food'     },
    { lat: 28.5980, lng: 77.2000, name: 'Riverside Camp',    type: 'supplies' },
    { lat: 28.6350, lng: 77.2080, name: 'North Relief Hub',  type: 'medical'  },
    { lat: 28.6030, lng: 77.2450, name: 'East Evac Point',   type: 'food'     },
    { lat: 28.6490, lng: 77.2200, name: 'Fire Aftermath',    type: 'supplies' },
    { lat: 28.5850, lng: 77.2150, name: 'Southern Outpost',  type: 'medical'  },
  ];

  simInterval = setInterval(() => {
    // ── Auto-stop conditions ──────────────────────────────────────────────
    if (waveCount >= MAX_WAVES) {
      stopAutoSimulation();
      io.emit('alert', {
        type: 'system',
        level: 'LOW',
        message: `⏹️ Simulation completed ${MAX_WAVES} waves — switching to standby`,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // ── Check idle drones — only generate if at least 1 is idle ──────────
    const idleDrones = drones.filter((d) => d.status === 'idle');
    if (!idleDrones.length) {
      console.log(`⏸️  Sim paused: all drones busy (wave ${waveCount} pending)`);
      return; // Skip this tick, try again next second
    }

    // ── Check pending queue cap ───────────────────────────────────────────
    const pendingCount = requests.filter((r) => r.status === 'pending').length;
    if (pendingCount >= MAX_PENDING) {
      console.log(`⏸️  Sim paused: pending queue full (${pendingCount}/${MAX_PENDING})`);
      return;
    }

    // ── Generate one request ──────────────────────────────────────────────
    waveCount++;
    const loc    = WAVE_LOCATIONS[waveCount % WAVE_LOCATIONS.length];
    const spread = (Math.random() - 0.5) * 0.012;
    const priority = getPriority(loc.type);

    const req = {
      id: uuidv4(),
      lat: loc.lat + spread,
      lng: loc.lng + spread,
      locationName: `${loc.name} (Wave ${waveCount})`,
      resourceType: loc.type,
      notes: `Auto wave ${waveCount}`,
      priority: priority.level,
      priorityScore: priority.score,
      status: 'pending',
      createdAt: new Date().toISOString(),
      completedAt: null,
      assignedDroneId: null,
      eta: null,
      progress: 0,
      isSimulated: true,
    };

    requests.push(req);
    io.emit('requestCreated', req);
    io.emit('alert', {
      type: 'emergency',
      level: priority.level,
      message: `📡 Wave ${waveCount}: ${priority.icon} ${loc.type} at ${loc.name}`,
      timestamp: new Date().toISOString(),
    });

    // Assign best drone immediately
    const drone = findBestDrone(drones, req);
    if (drone) {
      const eta = calculateETA(drone, req.lat, req.lng);
      drone.status = 'delivering';
      drone.assignedRequest = req.id;
      drone.load = Math.min(drone.load + 1, drone.capacity);
      req.status = 'assigned';
      req.assignedDroneId = drone.id;
      req.eta = eta;
      startSimulation(drone, req, drones, requests, io);
      io.emit('droneDispatched', { drone, request: req });
    }

    console.log(`🌊 Sim wave ${waveCount}/${MAX_WAVES}: ${loc.type} at ${loc.name}`);
  }, 6000); // one request every 6 seconds (drones need time to return)
};

const stopAutoSimulation = () => {
  if (simInterval) {
    clearInterval(simInterval);
    simInterval = null;
    waveCount = 0;
    console.log('⏹️  Simulation stopped');
  }
};

const isSimRunning = () => simInterval !== null;

module.exports = { runDemoScenario, startAutoSimulation, stopAutoSimulation, isSimRunning };
