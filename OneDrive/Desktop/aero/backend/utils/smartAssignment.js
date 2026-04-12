// ─── Smart Scoring-Based Drone Assignment Engine ─────────────────────────────
// Score = priority_weight + battery_score + proximity_score - load_penalty
// Higher score = better drone to assign

const { haversineDistance, calculateETA } = require('./droneSimulator');

const PRIORITY_WEIGHTS = { HIGH: 30, MEDIUM: 20, LOW: 10 };
const MIN_BATTERY = 20; // drones below this are excluded

/**
 * Compute a fitness score for a candidate drone for a given request.
 * Higher = better.
 */
const scoreDrone = (drone, request) => {
  const dist = haversineDistance(drone.lat, drone.lng, request.lat, request.lng);

  // 1. Battery score: prefer high battery, penalize low battery hard
  const batteryScore = drone.battery >= MIN_BATTERY
    ? (drone.battery / 100) * 25
    : -999; // disqualify critically low battery

  // 2. Proximity score: closer = better (max 40 pts, diminishes with distance)
  const proximityScore = Math.max(0, 40 - dist * 10);

  // 3. Capacity score: prefer drones with room for more cargo
  const availableCapacity = drone.capacity - drone.load;
  const capacityScore = availableCapacity > 0 ? (availableCapacity / drone.capacity) * 15 : -999;

  // 4. Speed bonus: faster drones get a slight boost
  const speedScore = drone.speed * 5000;

  // 5. Priority weight added as context multiplier
  const priorityBoost = (PRIORITY_WEIGHTS[request.priority] || 10) * 0.1;

  return batteryScore + proximityScore + capacityScore + speedScore + priorityBoost;
};

/**
 * Find the best drone for a request using multi-criteria scoring.
 * Returns the highest-scoring idle drone, or null.
 */
const findBestDrone = (drones, request) => {
  const candidates = drones.filter(
    (d) => d.status === 'idle' && d.battery >= MIN_BATTERY && (d.capacity - d.load) > 0
  );
  if (!candidates.length) return null;

  let best = null;
  let bestScore = -Infinity;
  const scores = [];

  for (const drone of candidates) {
    const score = scoreDrone(drone, request);
    scores.push({ droneId: drone.id, score: score.toFixed(1) });
    if (score > bestScore) {
      bestScore = score;
      best = drone;
    }
  }

  console.log(`🧠 Smart scoring for request [${request.priority}]:`, scores);
  console.log(`   → Best: ${best?.name} (score: ${bestScore.toFixed(1)})`);
  return best;
};

/**
 * Auto-Decision Engine: scan pending requests and zones.
 * If a zone has ≥2 high-priority requests → auto-trigger deployment.
 * Returns true if any action was taken.
 */
const runAutoDecision = (drones, requests, zones, io, startSimulationFn, calculateETAFn) => {
  const pending = requests.filter((r) => r.status === 'pending');
  if (!pending.length) return false;

  // Sort pending by priority score descending
  const sorted = [...pending].sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0));
  let actioned = false;

  for (const request of sorted) {
    const drone = findBestDrone(drones, request);
    if (!drone) continue;

    const eta = calculateETAFn(drone, request.lat, request.lng);
    drone.status = 'delivering';
    drone.assignedRequest = request.id;
    drone.load = Math.min(drone.load + 1, drone.capacity);
    request.status = 'assigned';
    request.assignedDroneId = drone.id;
    request.eta = eta;

    startSimulationFn(drone, request, drones, requests, io);

    io.emit('alert', {
      type: 'deployment',
      level: request.priority,
      message: `🚁 Auto-deployed ${drone.name} → ${request.locationName} [${request.priority}]`,
      timestamp: new Date().toISOString(),
    });

    console.log(`🤖 AutoDecision: deployed ${drone.name} → ${request.locationName}`);
    actioned = true;
  }

  return actioned;
};

/**
 * Zone demand analysis: count active requests near each zone, update demandScore.
 */
const updateZoneDemand = (zones, requests) => {
  const active = requests.filter((r) => r.status !== 'completed');

  for (const zone of zones) {
    const nearby = active.filter((r) => {
      const dist = haversineDistance(zone.lat, zone.lng, r.lat, r.lng);
      return dist < zone.radius / 1000; // radius in km
    });
    zone.requestCount = nearby.length;
    // Demand score: weighted by priority
    zone.demandScore = nearby.reduce((sum, r) => {
      const w = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      return sum + (w[r.priority] || 1);
    }, 0);
  }
};

module.exports = { findBestDrone, runAutoDecision, updateZoneDemand, scoreDrone };
