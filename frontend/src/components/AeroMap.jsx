import { useMemo, useEffect, useRef } from 'react';
import {
  MapContainer, TileLayer, Marker, Popup, Circle,
  Polyline, useMapEvents, Tooltip, useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// ─── Icon Factories ───────────────────────────────────────────────────────────

const makeDroneIcon = (status, battery) => {
  const isActive   = status === 'delivering';
  const isReturn   = status === 'returning';
  const battColor  = battery > 60 ? '#10B981' : battery > 30 ? '#F59E0B' : '#EF4444';
  const ringColor  = isActive ? '#3B82F6' : isReturn ? '#F59E0B' : 'transparent';

  return L.divIcon({
    className: '',
    html: `
      <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center">
        ${isActive ? `<div style="position:absolute;width:44px;height:44px;border-radius:50%;background:rgba(59,130,246,0.2);animation:drone-pulse 1.4s ease-out infinite"></div>` : ''}
        <div style="
          width:32px;height:32px;border-radius:50%;
          background:${isActive ? 'linear-gradient(135deg,#3B82F6,#06B6D4)' : isReturn ? 'linear-gradient(135deg,#F59E0B,#EF4444)' : 'linear-gradient(135deg,#2D3748,#4A5568)'};
          border:2px solid ${ringColor || 'rgba(255,255,255,0.2)'};
          box-shadow:${isActive ? '0 0 14px rgba(59,130,246,0.8)' : 'none'};
          display:flex;align-items:center;justify-content:center;
          font-size:15px;z-index:2;position:relative;
        ">🚁</div>
        <div style="
          position:absolute;bottom:-4px;right:-2px;
          width:10px;height:10px;border-radius:50%;
          background:${battColor};border:1px solid #000;
        "></div>
      </div>
    `,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -22],
  });
};

const makeDestIcon = (resourceType, priority) => {
  const icons  = { medical: '🚨', food: '🍱', supplies: '📦' };
  const colors = { HIGH: '#FF4444', MEDIUM: '#FF8800', LOW: '#00CC88' };
  const icon   = icons[resourceType] || '📦';
  const color  = colors[priority] || '#64B4FF';

  return L.divIcon({
    className: '',
    html: `
      <div style="position:relative">
        <div style="
          width:34px;height:34px;border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          background:${color};border:2px solid rgba(255,255,255,0.8);
          box-shadow:0 0 16px ${color}99;
          display:flex;align-items:center;justify-content:center;
        ">
          <span style="transform:rotate(45deg);font-size:14px">${icon}</span>
        </div>
        <div style="
          position:absolute;top:-2px;right:-2px;width:10px;height:10px;
          border-radius:50%;background:${color};
          animation:drone-pulse 1s ease-out infinite;
        "></div>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -34],
  });
};

const makeClickIcon = () => L.divIcon({
  className: '',
  html: `
    <div style="position:relative;width:20px;height:20px">
      <div style="width:20px;height:20px;border-radius:50%;background:rgba(59,130,246,0.2);animation:drone-pulse 1s ease-out infinite;position:absolute"></div>
      <div style="width:12px;height:12px;border-radius:50%;background:#3B82F6;border:2px solid #fff;box-shadow:0 0 10px rgba(59,130,246,0.9);position:absolute;top:4px;left:4px"></div>
    </div>
  `,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

// ─── Map Click Handler ────────────────────────────────────────────────────────
const MapClickHandler = ({ onMapClick }) => {
  useMapEvents({ click: (e) => onMapClick(e.latlng) });
  return null;
};

// ─── Zone severity styling ────────────────────────────────────────────────────
const ZONE_STYLE = {
  critical: { color: '#FF2222', fillOpacity: 0.14, pulseColor: '#FF4444' },
  high:     { color: '#FF8800', fillOpacity: 0.11, pulseColor: '#FF8800' },
  medium:   { color: '#F59E0B', fillOpacity: 0.09, pulseColor: '#FFCC00' },
  low:      { color: '#3B82F6', fillOpacity: 0.07, pulseColor: '#64B4FF' },
};

const TYPE_COLOR = {
  flood:      '#3B82F6',
  earthquake: '#EF4444',
  fire:       '#F59E0B',
  default:    '#8B5CF6',
};

// ─── Heatmap layer — capped to 15 most recent active requests ─────────────────
const HeatmapLayer = ({ requests }) => {
  const hotspots = useMemo(() => {
    const active = requests.filter((r) => r.status !== 'completed');
    // Sort newest first, take at most 15 so the map doesn't get overwhelmed
    return [...active]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 15);
  }, [requests]);

  const HEAT_COLORS = { HIGH: '#FF2222', MEDIUM: '#FF8800', LOW: '#3B82F6' };

  return (
    <>
      {hotspots.map((r) => (
        <Circle
          key={`heat-${r.id}`}
          center={[r.lat, r.lng]}
          radius={300 + (r.priorityScore || 1) * 80}
          pathOptions={{
            color: 'transparent',
            fillColor: HEAT_COLORS[r.priority] || '#3B82F6',
            fillOpacity: 0.12,
          }}
        />
      ))}
    </>
  );
};

// ─── Route polylines from drone to destination ────────────────────────────────
const RouteLine = ({ drone, request }) => {
  if (!request || request.status !== 'assigned') return null;

  const ROUTE_COLORS = { HIGH: '#FF4444', MEDIUM: '#FF8800', LOW: '#00CC88' };
  const color = ROUTE_COLORS[request.priority] || '#64B4FF';

  return (
    <Polyline
      positions={[[drone.lat, drone.lng], [request.lat, request.lng]]}
      pathOptions={{
        color,
        weight: 1.8,
        opacity: 0.55,
        dashArray: '6 5',
      }}
    />
  );
};

// ─── Main Map Component ───────────────────────────────────────────────────────
const AeroMap = ({ drones, requests, zones, selectedLocation, onMapClick }) => {
  const activeRequests = useMemo(
    () => requests.filter((r) => r.status !== 'completed'),
    [requests]
  );

  const activeDroneCount = drones.filter((d) => d.status === 'delivering').length;

  return (
    <div className="map-container">
      <MapContainer
        center={[28.6139, 77.2090]}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          maxZoom={19}
        />

        <MapClickHandler onMapClick={onMapClick} />

        {/* ── Heatmap: demand heat rings ── */}
        <HeatmapLayer requests={requests} />

        {/* ── Disaster Zones ── */}
        {zones.map((zone) => {
          const sev   = ZONE_STYLE[zone.severity] || ZONE_STYLE.low;
          const color = TYPE_COLOR[zone.type] || TYPE_COLOR.default;
          return (
            <Circle
              key={zone.id}
              center={[zone.lat, zone.lng]}
              radius={zone.radius}
              pathOptions={{
                color,
                fillColor: color,
                fillOpacity: sev.fillOpacity,
                weight: zone.severity === 'critical' ? 2 : 1.5,
                dashArray: zone.severity === 'critical' ? '4 3' : '7 5',
              }}
            >
              <Tooltip direction="center" permanent={zone.demandScore > 3}>
                <div style={{ textAlign: 'center', minWidth: 120 }}>
                  <strong>{zone.name}</strong><br />
                  ⚠️ Severity: <b>{zone.severity}</b><br />
                  {zone.demandScore > 0 && <>📊 Demand: <b>{zone.demandScore}</b></>}
                </div>
              </Tooltip>
            </Circle>
          );
        })}

        {/* ── Route lines: drone → destination ── */}
        {drones.map((drone) => {
          if (drone.status !== 'delivering') return null;
          const req = requests.find((r) => r.id === drone.assignedRequest);
          return <RouteLine key={`route-${drone.id}`} drone={drone} request={req} />;
        })}

        {/* ── Drones ── */}
        {drones.map((drone) => (
          <Marker
            key={drone.id}
            position={[drone.lat, drone.lng]}
            icon={makeDroneIcon(drone.status, drone.battery)}
          >
            <Popup>
              <div style={{ padding: '2px 0', minWidth: 160 }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                  🚁 {drone.name} <span style={{ fontWeight: 400, color: '#888' }}>({drone.model})</span>
                </div>
                <div>Status: <b style={{ color: drone.status === 'delivering' ? '#3B82F6' : drone.status === 'returning' ? '#F59E0B' : '#10B981' }}>{drone.status}</b></div>
                <div>🔋 Battery: <b>{Math.round(drone.battery)}%</b></div>
                <div>📦 Load: {drone.load}/{drone.capacity}</div>
                <div style={{ fontSize: 10, color: '#888', marginTop: 4 }}>
                  📍 {drone.lat.toFixed(4)}, {drone.lng.toFixed(4)}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* ── Active Destinations ── */}
        {activeRequests.map((req) => (
          <Marker
            key={`dest-${req.id}`}
            position={[req.lat, req.lng]}
            icon={makeDestIcon(req.resourceType, req.priority)}
          >
            <Popup>
              <div style={{ padding: '2px 0', minWidth: 160 }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                  {req.resourceType === 'medical' ? '🚨' : req.resourceType === 'food' ? '🍱' : '📦'}{' '}
                  {req.resourceType.toUpperCase()}
                </div>
                <div>📍 {req.locationName}</div>
                <div>Priority: <b>{req.priority}</b></div>
                {req.notes && <div style={{ fontSize: 10, color: '#888', marginTop: 2 }}>"{req.notes}"</div>}
                {req.eta && <div>ETA: <b>{req.eta}s</b></div>}
                {req.progress > 0 && <div>Progress: <b>{req.progress}%</b></div>}
                <div>Status: {req.status}</div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* ── Selected Location Pin ── */}
        {selectedLocation && (
          <Marker
            position={[selectedLocation.lat, selectedLocation.lng]}
            icon={makeClickIcon()}
          />
        )}
      </MapContainer>

      {/* ── Map overlays ── */}
      <div className="map-overlay-tl">
        <div className="map-pill"><span className="dot red" /> Earthquake</div>
        <div className="map-pill"><span className="dot amber" /> Fire</div>
        <div className="map-pill"><span className="dot blue" /> Flood</div>
        <div className="map-pill" style={{ marginTop: 6, borderColor: 'rgba(255,100,100,0.3)' }}>
          <span style={{ fontSize: 9, color: '#FF8888' }}>■</span> Heatmap: Request Density
        </div>
      </div>

      <div className="map-overlay-tr">
        <div className="map-pill">
          <span className="dot blue" />
          {activeDroneCount} drone(s) in flight
        </div>
        <div className="map-pill">
          <span style={{ fontSize: 9 }}>---</span>
          Route Lines
        </div>
        <div className="map-pill">
          <span className="dot green" />
          Click map → set target
        </div>
      </div>
    </div>
  );
};

export default AeroMap;
