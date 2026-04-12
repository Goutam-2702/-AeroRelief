// ─── Enhanced Delivery List with Progress Bars ────────────────────────────────
import { useState, useEffect } from 'react';

const RESOURCE_ICONS = { medical: '🚨', food: '🍱', supplies: '📦' };

const STATUS_META = {
  pending:   { cls: 'status-pending',   label: '⏳ Queued'     },
  assigned:  { cls: 'status-assigned',  label: '🚁 In Flight'  },
  completed: { cls: 'status-completed', label: '✅ Delivered'  },
};

const BATTERY_COLOR = (pct) => {
  if (pct > 60) return '#10B981';
  if (pct > 30) return '#F59E0B';
  return '#EF4444';
};

const DeliveryCard = ({ request, drones }) => {
  const { resourceType, priority, locationName, status, eta, createdAt, assignedDroneId, progress, notes, isSimulated } = request;
  const icon = RESOURCE_ICONS[resourceType] || '📦';
  const statusMeta = STATUS_META[status] || STATUS_META.pending;
  const assignedDrone = drones?.find(d => d.id === assignedDroneId);

  const timeAgo = () => {
    const diff = Math.floor((Date.now() - new Date(createdAt)) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  };

  return (
    <div className={`delivery-card priority-${priority} status-${status}`}>
      {isSimulated && <span className="sim-badge">SIM</span>}
      <div className="card-header">
        <span className="card-type">{icon} {resourceType.charAt(0).toUpperCase() + resourceType.slice(1)}</span>
        <span className={`card-priority-badge badge-${priority}`}>{priority}</span>
      </div>

      <div className="card-location">📍 {locationName}</div>

      {notes && <div className="card-notes">"{notes}"</div>}

      {/* Drone info */}
      {assignedDrone && status === 'assigned' && (
        <div className="card-drone-info">
          <span>🚁 {assignedDrone.name}</span>
          <span style={{ color: BATTERY_COLOR(assignedDrone.battery) }}>
            🔋 {Math.round(assignedDrone.battery)}%
          </span>
        </div>
      )}

      <div className="card-meta">
        <span className={`card-status ${statusMeta.cls}`}>{statusMeta.label}</span>
        {status === 'assigned' && eta && <span className="card-eta">ETA ~{eta}s</span>}
        {status !== 'assigned' && <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{timeAgo()}</span>}
      </div>

      {/* Progress bar for in-flight deliveries */}
      {status === 'assigned' && (
        <div className="progress-wrap">
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${progress || 0}%` }}
            />
          </div>
          <span className="progress-pct">{progress || 0}%</span>
        </div>
      )}
    </div>
  );
};

const DeliveryList = ({ requests, drones }) => {
  const active    = requests.filter((r) => r.status !== 'completed').slice(0, 20);
  const completed = requests.filter((r) => r.status === 'completed').slice(0, 5);
  const totalActive = requests.filter((r) => r.status !== 'completed').length;

  if (!requests.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🚁</div>
        <p>No deliveries yet</p>
        <p style={{ marginTop: 4, fontSize: 11 }}>Submit a request or launch a demo</p>
      </div>
    );
  }

  return (
    <div className="delivery-list">
      {active.map((r) => <DeliveryCard key={r.id} request={r} drones={drones} />)}
      {totalActive > 20 && (
        <div style={{ textAlign: 'center', padding: '8px', fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-card)', borderRadius: 8, border: '1px solid var(--border)' }}>
          +{totalActive - 20} more in queue
        </div>
      )}
      {completed.length > 0 && (
        <>
          <div className="section-divider">── Completed ({completed.length}) ──</div>
          {completed.map((r) => <DeliveryCard key={r.id} request={r} drones={drones} />)}
        </>
      )}
    </div>
  );
};

export default DeliveryList;
