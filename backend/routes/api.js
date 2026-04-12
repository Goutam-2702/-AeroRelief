const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { drones, disasterZones, DEMO_SCENARIOS } = require('../data/mockData');
const { getPriority, sortByPriority } = require('../utils/priorityEngine');
const { calculateETA, startSimulation } = require('../utils/droneSimulator');
const { findBestDrone, runAutoDecision, updateZoneDemand } = require('../utils/smartAssignment');
const { runDemoScenario, startAutoSimulation, stopAutoSimulation, isSimRunning } = require('../utils/simulationEngine');

// ─── Shared state (in-memory, hackathon-friendly) ─────────────────────────────
let requests = [];
let zones = [...disasterZones];
let alerts = [];
let io;

const setIo = (socketIo) => { io = socketIo; };
const getRequests = () => requests;
const getDrones = () => drones;
const getZones = () => zones;

// ─── Helper: push alert ────────────────────────────────────────────────────────
const pushAlert = (type, level, message) => {
  const alert = { id: uuidv4(), type, level, message, timestamp: new Date().toISOString() };
  alerts.unshift(alert);
  if (alerts.length > 50) alerts.pop();
  io.emit('alert', alert);
  return alert;
};

// ─── POST /api/request ────────────────────────────────────────────────────────
router.post('/request', (req, res) => {
  const { lat, lng, locationName, resourceType, notes, severity } = req.body;
  if (!lat || !lng || !resourceType)
    return res.status(400).json({ error: 'lat, lng, and resourceType are required.' });

  const priority = getPriority(resourceType);

  const newRequest = {
    id: uuidv4(),
    lat: parseFloat(lat),
    lng: parseFloat(lng),
    locationName: locationName || `Zone (${parseFloat(lat).toFixed(3)}, ${parseFloat(lng).toFixed(3)})`,
    resourceType,
    notes: notes || '',
    severity: severity || priority.level,
    priority: priority.level,
    priorityScore: priority.score,
    status: 'pending',
    createdAt: new Date().toISOString(),
    completedAt: null,
    assignedDroneId: null,
    eta: null,
    progress: 0,
    isSimulated: false,
  };

  requests.push(newRequest);
  updateZoneDemand(zones, requests);
  io.emit('requestCreated', newRequest);
  io.emit('zonesUpdated', zones);

  pushAlert('emergency', priority.level,
    `${priority.icon} New ${priority.level} request: ${resourceType.toUpperCase()} at ${newRequest.locationName}`
  );

  // Smart drone assignment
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
    pushAlert('deployment', 'success',
      `🚁 ${drone.name} dispatched → ${newRequest.locationName} (ETA: ${eta}s)`
    );
    console.log(`🚁 ${drone.name} → ${newRequest.locationName} [${priority.level}] ETA:${eta}s`);
  } else {
    pushAlert('warning', 'MEDIUM', `⚠️ No available drones for ${newRequest.locationName}. Request queued.`);
  }

  res.status(201).json({ request: newRequest, assignedDrone: drone || null });
});

// ─── GET /api/requests ────────────────────────────────────────────────────────
router.get('/requests', (req, res) => res.json(sortByPriority(requests)));

// ─── GET /api/drones ─────────────────────────────────────────────────────────
router.get('/drones', (req, res) => res.json(drones));

// ─── GET /api/zones ──────────────────────────────────────────────────────────
router.get('/zones', (req, res) => res.json(zones));

// ─── GET /api/alerts ─────────────────────────────────────────────────────────
router.get('/alerts', (req, res) => res.json(alerts.slice(0, 20)));

// ─── GET /api/stats ──────────────────────────────────────────────────────────
router.get('/stats', (req, res) => {
  res.json({
    totalDrones: drones.length,
    activeDrones: drones.filter((d) => d.status === 'delivering').length,
    returningDrones: drones.filter((d) => d.status === 'returning').length,
    idleDrones: drones.filter((d) => d.status === 'idle').length,
    totalRequests: requests.length,
    pendingRequests: requests.filter((r) => r.status === 'pending').length,
    completedRequests: requests.filter((r) => r.status === 'completed').length,
    activeDeliveries: requests.filter((r) => r.status === 'assigned').length,
    simulationRunning: isSimRunning(),
    avgBattery: Math.round(drones.reduce((s, d) => s + d.battery, 0) / drones.length),
  });
});

// ─── POST /api/assign (manual override) ──────────────────────────────────────
router.post('/assign', (req, res) => {
  const { requestId, droneId } = req.body;
  const request = requests.find((r) => r.id === requestId);
  const drone = drones.find((d) => d.id === droneId);

  if (!request) return res.status(404).json({ error: 'Request not found' });
  if (!drone)   return res.status(404).json({ error: 'Drone not found' });
  if (drone.status !== 'idle') return res.status(400).json({ error: 'Drone not idle' });
  if (request.status !== 'pending') return res.status(400).json({ error: 'Request already assigned' });

  drone.status = 'delivering';
  drone.assignedRequest = request.id;
  request.status = 'assigned';
  request.assignedDroneId = drone.id;
  request.eta = calculateETA(drone, request.lat, request.lng);

  startSimulation(drone, request, drones, requests, io);
  res.json({ drone, request });
});

// ─── POST /api/simulate/start ─────────────────────────────────────────────────
router.post('/simulate/start', (req, res) => {
  if (isSimRunning()) return res.status(400).json({ error: 'Simulation already running' });
  startAutoSimulation(drones, requests, zones, io);
  pushAlert('system', 'HIGH', '🌐 SIMULATION MODE ACTIVE — AI system now autonomous');
  res.json({ status: 'started' });
});

// ─── POST /api/simulate/stop ──────────────────────────────────────────────────
router.post('/simulate/stop', (req, res) => {
  stopAutoSimulation();
  pushAlert('system', 'LOW', '⏹️ Simulation stopped — returning to manual mode');
  res.json({ status: 'stopped' });
});

// ─── POST /api/simulate/demo ──────────────────────────────────────────────────
// Body: { scenario: 'flood' | 'earthquake' }
router.post('/simulate/demo', (req, res) => {
  const { scenario: scenarioKey } = req.body;
  const scenario = DEMO_SCENARIOS[scenarioKey || 'flood'];
  if (!scenario) return res.status(400).json({ error: 'Unknown scenario' });

  const result = runDemoScenario(scenario, drones, requests, zones, io);
  res.json({ status: 'demo started', scenario: scenario.name, ...result });
});

// ─── POST /api/simulate/reset ─────────────────────────────────────────────────
router.post('/simulate/reset', (req, res) => {
  stopAutoSimulation();
  requests.length = 0;
  alerts.length = 0;
  zones.length = 0;
  disasterZones.forEach((z) => zones.push({ ...z, requestCount: 0, demandScore: 0 }));
  drones.forEach((d) => {
    d.status = 'idle';
    d.lat = d.homeLat;
    d.lng = d.homeLng;
    d.battery = 90 + Math.floor(Math.random() * 10);
    d.load = 0;
    d.assignedRequest = null;
  });
  io.emit('systemReset', { drones, zones });
  pushAlert('system', 'LOW', '🔄 System reset — all drones returned to base');
  res.json({ status: 'reset complete' });
});

// ─── GET /api/heatmap ─────────────────────────────────────────────────────────
router.get('/heatmap', (req, res) => {
  // Return aggregated demand points for heatmap rendering
  const points = requests
    .filter((r) => r.status !== 'completed')
    .map((r) => ({
      lat: r.lat,
      lng: r.lng,
      weight: r.priorityScore || 1,
      priority: r.priority,
    }));
  res.json(points);
});

module.exports = { router, setIo, getRequests, getDrones, getZones };
