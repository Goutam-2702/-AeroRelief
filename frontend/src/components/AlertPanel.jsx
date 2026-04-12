// ─── Alert Panel Component ────────────────────────────────────────────────────
// Real-time notification panel with priority-colored alerts

const ALERT_ICONS = {
  emergency:  { icon: '🚨', cls: 'alert-emergency' },
  deployment: { icon: '🚁', cls: 'alert-deployment' },
  system:     { icon: '⚙️', cls: 'alert-system' },
  scenario:   { icon: '🌐', cls: 'alert-scenario' },
  warning:    { icon: '⚠️', cls: 'alert-warning' },
};

const LEVEL_COLORS = {
  HIGH:    '#FF4444',
  MEDIUM:  '#FF8800',
  LOW:     '#00CC88',
  success: '#10B981',
};

const AlertPanel = ({ alerts, onClear }) => {
  if (!alerts.length) {
    return (
      <div className="alert-panel-empty">
        <span style={{ fontSize: 22 }}>🛡️</span>
        <span>No active alerts</span>
      </div>
    );
  }

  return (
    <div className="alert-panel">
      <div className="alert-panel-header">
        <span>🔔 LIVE ALERTS</span>
        <button className="alert-clear-btn" onClick={onClear}>Clear</button>
      </div>
      <div className="alert-list">
        {alerts.map((a) => {
          const style = ALERT_ICONS[a.type] || ALERT_ICONS.system;
          const color = LEVEL_COLORS[a.level] || '#8BA7C7';
          return (
            <div
              key={a.id || a.timestamp}
              className={`alert-item ${style.cls}`}
              style={{ borderLeftColor: color }}
            >
              <span className="alert-icon">{style.icon}</span>
              <div className="alert-body">
                <span className="alert-msg">{a.message}</span>
                <span className="alert-time">
                  {new Date(a.timestamp).toLocaleTimeString()}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AlertPanel;
