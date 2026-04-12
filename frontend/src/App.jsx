import { useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import TopBar from './components/TopBar';
import AeroMap from './components/AeroMap';
import RequestForm from './components/RequestForm';
import DeliveryList from './components/DeliveryList';
import AlertPanel from './components/AlertPanel';
import SimulationControls from './components/SimulationControls';
import { ToastProvider, useToast } from './context/ToastContext';
import './index.css';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'https://aerorelief-backend.onrender.com';
const SOCKET_URL = BACKEND_URL;

// Point all axios calls to the Render backend in production
if (import.meta.env.PROD) {
  axios.defaults.baseURL = BACKEND_URL;
}

// ─── Inner App ────────────────────────────────────────────────────────────────
const InnerApp = () => {
  const { addToast } = useToast();
  const socketRef = useRef(null);

  // ── State ──────────────────────────────────────────────────────────────────
  const [drones, setDrones]               = useState([]);
  const [requests, setRequests]           = useState([]);
  const [zones, setZones]                 = useState([]);
  const [stats, setStats]                 = useState({});
  const [alerts, setAlerts]               = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isSimRunning, setIsSimRunning]   = useState(false);
  const [role, setRole]                   = useState('admin');
  const [sidebarTab, setSidebarTab]       = useState('request'); // 'request' | 'deliveries' | 'alerts'

  // ── Initial fetch ──────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    try {
      const [dr, rq, zo, st, al] = await Promise.all([
        axios.get('/api/drones'),
        axios.get('/api/requests'),
        axios.get('/api/zones'),
        axios.get('/api/stats'),
        axios.get('/api/alerts'),
      ]);
      setDrones(dr.data);
      setRequests(rq.data);
      setZones(zo.data);
      setStats(st.data);
      setAlerts(al.data);
      setIsSimRunning(st.data.simulationRunning);
    } catch {
      addToast('⚠️ Backend unreachable — is the server running?', 'error');
    }
  }, [addToast]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Periodic stats refresh ─────────────────────────────────────────────────
  useEffect(() => {
    const t = setInterval(() => {
      axios.get('/api/stats').then((r) => {
        setStats(r.data);
        setIsSimRunning(r.data.simulationRunning);
      }).catch(() => {});
    }, 3000);
    return () => clearInterval(t);
  }, []);

  // ── Socket.IO real-time events ────────────────────────────────────────────
  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => addToast('📡 Connected to live feed', 'success'));
    socket.on('disconnect', () => addToast('📡 Connection lost', 'error'));

    // Drone position + progress update
    socket.on('droneUpdate', ({ drone, request }) => {
      setDrones((prev) => prev.map((d) => d.id === drone.id ? { ...d, ...drone } : d));
      if (request) {
        setRequests((prev) => prev.map((r) => r.id === request.id ? { ...r, ...request } : r));
      }
    });

    // Delivery completed
    socket.on('deliveryComplete', ({ droneId, requestId }) => {
      setRequests((prev) => prev.map((r) =>
        r.id === requestId ? { ...r, status: 'completed', progress: 100 } : r
      ));
      addToast('🎯 Delivery complete!', 'success');
      axios.get('/api/stats').then((r) => setStats(r.data)).catch(() => {});
    });

    // Drone returned home
    socket.on('droneReturned', ({ droneName }) => {
      addToast(`🏠 ${droneName} returned to base`, 'info');
      axios.get('/api/drones').then((r) => setDrones(r.data)).catch(() => {});
    });

    // New request (from sim or another user)
    socket.on('requestCreated', (request) => {
      setRequests((prev) => {
        if (prev.find((r) => r.id === request.id)) return prev;
        return [request, ...prev];
      });
    });

    // Drone dispatched (from simulation)
    socket.on('droneDispatched', ({ drone, request }) => {
      setDrones((prev) => prev.map((d) => d.id === drone.id ? { ...d, ...drone } : d));
      setRequests((prev) => prev.map((r) => r.id === request.id ? { ...r, ...request } : r));
    });

    // Zones updated (from demo scenario)
    socket.on('zonesUpdated', (updatedZones) => {
      setZones(updatedZones);
    });

    // Real-time alert
    socket.on('alert', (alert) => {
      setAlerts((prev) => [alert, ...prev].slice(0, 30));
      // Show HIGH priority alerts as toasts too
      if (alert.level === 'HIGH' || alert.type === 'deployment') {
        addToast(alert.message, alert.type === 'deployment' ? 'success' : 'error', null);
      }
      // Auto-switch to alerts tab on emergency
      if (alert.type === 'emergency') {
        setSidebarTab('alerts');
      }
    });

    // System reset
    socket.on('systemReset', ({ drones: d, zones: z }) => {
      setDrones(d);
      setZones(z);
      setRequests([]);
      setAlerts([]);
    });

    return () => socket.disconnect();
  }, [addToast]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleMapClick = useCallback((latlng) => {
    if (role === 'operator' || role === 'admin' || role === 'citizen') {
      setSelectedLocation({ lat: latlng.lat, lng: latlng.lng });
      setSidebarTab('request');
    }
  }, [role]);

  const handleRequestCreated = useCallback((newRequest) => {
    setRequests((prev) => {
      if (prev.find((r) => r.id === newRequest.id)) return prev;
      return [newRequest, ...prev];
    });
    setSelectedLocation(null);
    setSidebarTab('deliveries');
    Promise.all([axios.get('/api/drones'), axios.get('/api/stats')])
      .then(([d, s]) => { setDrones(d.data); setStats(s.data); })
      .catch(() => {});
  }, []);

  const activeCount = requests.filter((r) => r.status !== 'completed').length;
  const alertCount  = alerts.filter((a) => a.level === 'HIGH').length;

  // ── Sidebar tab content ─────────────────────────────────────────────────────
  const renderSidebarContent = () => {
    switch (sidebarTab) {
      case 'request':
        return (
          <>
            {(role === 'admin') && (
              <div className="sidebar-section" style={{ paddingBottom: 14 }}>
                <div className="section-title">Simulation Controls</div>
                <SimulationControls
                  isSimRunning={isSimRunning}
                  onSimUpdate={setIsSimRunning}
                  role={role}
                />
              </div>
            )}
            <div className="sidebar-section">
              <div className="section-title">🆘 New Airdrop Request</div>
              <RequestForm
                selectedLocation={selectedLocation}
                onRequestCreated={handleRequestCreated}
                role={role}
              />
            </div>
          </>
        );
      case 'deliveries':
        return (
          <div style={{ padding: '14px 16px' }}>
            <div className="section-title" style={{ marginBottom: 12 }}>
              Active Deliveries ({activeCount})
            </div>
            <DeliveryList requests={requests} drones={drones} />
          </div>
        );
      case 'alerts':
        return (
          <div style={{ padding: '14px 16px' }}>
            <AlertPanel alerts={alerts} onClear={() => setAlerts([])} />
          </div>
        );
      default:
        return null;
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="app-shell">
      <TopBar
        stats={stats}
        isSimRunning={isSimRunning}
        role={role}
        onRoleChange={setRole}
      />

      <aside className="sidebar">
        {/* Tab navigation */}
        <div className="sidebar-tabs">
          <button
            className={`sidebar-tab ${sidebarTab === 'request' ? 'active' : ''}`}
            onClick={() => setSidebarTab('request')}
          >
            🆘 Request
          </button>
          <button
            className={`sidebar-tab ${sidebarTab === 'deliveries' ? 'active' : ''}`}
            onClick={() => setSidebarTab('deliveries')}
          >
            🚁 Flights {activeCount > 0 && <span className="tab-badge">{activeCount}</span>}
          </button>
          <button
            className={`sidebar-tab ${sidebarTab === 'alerts' ? 'active' : ''}`}
            onClick={() => setSidebarTab('alerts')}
          >
            🔔 Alerts {alertCount > 0 && <span className="tab-badge alert">{alertCount}</span>}
          </button>
        </div>

        <div className="sidebar-content">
          {renderSidebarContent()}
        </div>
      </aside>

      <AeroMap
        drones={drones}
        requests={requests}
        zones={zones}
        selectedLocation={selectedLocation}
        onMapClick={handleMapClick}
      />
    </div>
  );
};

// ─── Root ─────────────────────────────────────────────────────────────────────
const App = () => (
  <ToastProvider>
    <InnerApp />
  </ToastProvider>
);

export default App;
