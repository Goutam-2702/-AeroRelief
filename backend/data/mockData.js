// ─── Enhanced Mock Drone Fleet ────────────────────────────────────────────────
// Each drone now has: battery, speed, capacity, load, homeBase
const drones = [
  {
    id: 'drone-1', name: 'Alpha-1', model: 'MedEvac X1',
    lat: 28.6139, lng: 77.2090,
    homeLat: 28.6139, homeLng: 77.2090,
    status: 'idle', battery: 95, speed: 0.0009, capacity: 10, load: 0,
  },
  {
    id: 'drone-2', name: 'Alpha-2', model: 'MedEvac X1',
    lat: 28.6200, lng: 77.2200,
    homeLat: 28.6200, homeLng: 77.2200,
    status: 'idle', battery: 88, speed: 0.0008, capacity: 10, load: 0,
  },
  {
    id: 'drone-3', name: 'Beta-1', model: 'CargoHawk',
    lat: 28.6050, lng: 77.1950,
    homeLat: 28.6050, homeLng: 77.1950,
    status: 'idle', battery: 100, speed: 0.0010, capacity: 20, load: 0,
  },
  {
    id: 'drone-4', name: 'Beta-2', model: 'CargoHawk',
    lat: 28.6300, lng: 77.2300,
    homeLat: 28.6300, homeLng: 77.2300,
    status: 'idle', battery: 72, speed: 0.0007, capacity: 20, load: 0,
  },
  {
    id: 'drone-5', name: 'Gamma-1', model: 'Scout-S',
    lat: 28.5980, lng: 77.2100,
    homeLat: 28.5980, homeLng: 77.2100,
    status: 'idle', battery: 91, speed: 0.0011, capacity: 5, load: 0,
  },
  {
    id: 'drone-6', name: 'Gamma-2', model: 'Scout-S',
    lat: 28.6450, lng: 77.1850,
    homeLat: 28.6450, homeLng: 77.1850,
    status: 'idle', battery: 85, speed: 0.0010, capacity: 5, load: 0,
  },
  {
    id: 'drone-7', name: 'Delta-1', model: 'HeavyLift Pro',
    lat: 28.6100, lng: 77.2350,
    homeLat: 28.6100, homeLng: 77.2350,
    status: 'idle', battery: 98, speed: 0.0006, capacity: 30, load: 0,
  },
];

// ─── Base Disaster Zones (user-facing starting zones) ─────────────────────────
const disasterZones = [
  {
    id: 'zone-1', name: 'Flood Zone Alpha',
    lat: 28.6250, lng: 77.1800, radius: 1200,
    type: 'flood', severity: 'critical',
    requestCount: 0, demandScore: 0,
  },
  {
    id: 'zone-2', name: 'Earthquake Epicenter',
    lat: 28.5900, lng: 77.2400, radius: 900,
    type: 'earthquake', severity: 'high',
    requestCount: 0, demandScore: 0,
  },
  {
    id: 'zone-3', name: 'Fire Zone Charlie',
    lat: 28.6400, lng: 77.2150, radius: 600,
    type: 'fire', severity: 'medium',
    requestCount: 0, demandScore: 0,
  },
];

// ─── Simulation scenario templates ────────────────────────────────────────────
const DEMO_SCENARIOS = {
  flood: {
    name: 'Delhi Flash Flood',
    zones: [
      { id: 'sim-z1', name: 'ITO Flood Zone', lat: 28.6280, lng: 77.2410, radius: 1500, type: 'flood', severity: 'critical' },
      { id: 'sim-z2', name: 'Yamuna Banks', lat: 28.6400, lng: 77.2500, radius: 1000, type: 'flood', severity: 'high' },
      { id: 'sim-z3', name: 'Nizamuddin East', lat: 28.5950, lng: 77.2550, radius: 700, type: 'flood', severity: 'medium' },
    ],
    requests: [
      { lat: 28.6290, lng: 77.2420, locationName: 'ITO Bridge Survivors', resourceType: 'medical', notes: '12 trapped, insulin urgently needed' },
      { lat: 28.6310, lng: 77.2390, locationName: 'Vikas Marg Relief Camp', resourceType: 'food', notes: '80 displaced civilians' },
      { lat: 28.6410, lng: 77.2490, locationName: 'Yamuna Khadar Colony', resourceType: 'medical', notes: 'Cholera outbreak suspected' },
      { lat: 28.5960, lng: 77.2560, locationName: 'Nizamuddin Relief Point', resourceType: 'supplies', notes: 'Blankets and water purifiers' },
      { lat: 28.6270, lng: 77.2460, locationName: 'Akshardham Outpost', resourceType: 'food', notes: '200+ civilians' },
    ],
  },
  earthquake: {
    name: 'Seismic Event Response',
    zones: [
      { id: 'sim-z4', name: 'Epicenter Zone', lat: 28.5870, lng: 77.2350, radius: 1800, type: 'earthquake', severity: 'critical' },
      { id: 'sim-z5', name: 'Structural Collapse Belt', lat: 28.5750, lng: 77.2200, radius: 900, type: 'earthquake', severity: 'high' },
    ],
    requests: [
      { lat: 28.5880, lng: 77.2360, locationName: 'Collapsed Building Sector 7', resourceType: 'medical', notes: 'Rescue team needs supplies' },
      { lat: 28.5760, lng: 77.2210, locationName: 'AIIMS South Gate', resourceType: 'medical', notes: 'Mass casualty event' },
      { lat: 28.5900, lng: 77.2300, locationName: 'Safdurjung Area', resourceType: 'supplies', notes: 'Tents and first aid' },
    ],
  },
};

module.exports = { drones, disasterZones, DEMO_SCENARIOS };
