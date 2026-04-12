// ─── Enhanced Drone Simulator ─────────────────────────────────────────────────
// Haversine distance + smart step simulation with battery drain + progress tracking

const EARTH_RADIUS_KM = 6371;

const haversineDistance = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const calculateETA = (drone, targetLat, targetLng) => {
  const distKm = haversineDistance(drone.lat, drone.lng, targetLat, targetLng);
  const speedKmPerSec = drone.speed * 111;
  return Math.ceil(distKm / speedKmPerSec);
};

/**
 * Enhanced simulation with:
 * - Progress tracking (0–100%)
 * - Battery drain during flight
 * - Route line support (emits startLat/Lng for polyline rendering)
 * - On completion: drone returns home
 */
const startSimulation = (drone, request, drones, requests, io) => {
  const startLat = drone.lat;
  const startLng = drone.lng;
  const totalDist = Math.sqrt(
    (request.lat - drone.lat) ** 2 + (request.lng - drone.lng) ** 2
  );
  request.startLat = startLat;
  request.startLng = startLng;
  request.progress = 0;

  const interval = setInterval(() => {
    const { lat: tLat, lng: tLng } = request;
    const dLat = tLat - drone.lat;
    const dLng = tLng - drone.lng;
    const dist = Math.sqrt(dLat ** 2 + dLng ** 2);

    // Drain battery slightly each second
    drone.battery = Math.max(0, drone.battery - 0.3);

    if (dist < drone.speed) {
      // ── Arrived ──────────────────────────────────────────────────────────
      drone.lat = tLat;
      drone.lng = tLng;
      request.progress = 100;
      clearInterval(interval);

      io.emit('droneUpdate', { drone, request });

      // Begin return-to-home
      setTimeout(() => {
        drone.status = 'returning';
        drone.assignedRequest = null;
        drone.load = Math.max(0, drone.load - 1);
        request.status = 'completed';
        request.completedAt = new Date().toISOString();

        io.emit('deliveryComplete', { droneId: drone.id, requestId: request.id });
        io.emit('droneUpdate', { drone, request });

        // Fly home
        returnHome(drone, io);
      }, 800);

      console.log(`✅ Drone ${drone.id} delivered to ${request.locationName}`);
    } else {
      // ── Move one step ─────────────────────────────────────────────────────
      const ratio = drone.speed / dist;
      drone.lat += dLat * ratio;
      drone.lng += dLng * ratio;

      // Update progress %
      const traveled = Math.sqrt(
        (drone.lat - startLat) ** 2 + (drone.lng - startLng) ** 2
      );
      request.progress = Math.min(99, Math.round((traveled / totalDist) * 100));

      io.emit('droneUpdate', { drone, request });
    }
  }, 1000);

  return interval;
};

/**
 * After delivery, drone slowly returns to home base.
 */
const returnHome = (drone, io) => {
  const homeInterval = setInterval(() => {
    const dLat = drone.homeLat - drone.lat;
    const dLng = drone.homeLng - drone.lng;
    const dist = Math.sqrt(dLat ** 2 + dLng ** 2);

    if (dist < drone.speed) {
      drone.lat = drone.homeLat;
      drone.lng = drone.homeLng;
      drone.status = 'idle';
      clearInterval(homeInterval);
      io.emit('droneUpdate', { drone, request: null });
      io.emit('droneReturned', { droneId: drone.id, droneName: drone.name });
      console.log(`🏠 Drone ${drone.name} returned home`);
    } else {
      const ratio = (drone.speed * 0.8) / dist; // return slightly slower
      drone.lat += dLat * ratio;
      drone.lng += dLng * ratio;
      io.emit('droneUpdate', { drone, request: null });
    }
  }, 1000);
};

module.exports = { haversineDistance, calculateETA, startSimulation, returnHome };
