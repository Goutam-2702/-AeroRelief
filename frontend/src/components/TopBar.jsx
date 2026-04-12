import RoleSwitcher from './RoleSwitcher';

const TopBar = ({ stats, isSimRunning, role, onRoleChange }) => {
  return (
    <header className="topbar">
      <div className="topbar-logo">
        <div className="logo-icon">🛸</div>
        <span>Aero<span>Relief</span></span>
        <span className="topbar-version">v2 · AI</span>
      </div>

      <div className="topbar-live">
        <span className={`dot ${isSimRunning ? 'sim-active' : ''}`} />
        {isSimRunning ? 'AI AUTO MODE' : 'LIVE SYSTEM'}
      </div>

      <div className="topbar-stats">
        <div className="stat-chip alert">
          <span>🚁</span>
          <span>Active</span>
          <span className="stat-value">{stats.activeDrones ?? '—'}</span>
        </div>
        <div className="stat-chip">
          <span>↩️</span>
          <span>Returning</span>
          <span className="stat-value">{stats.returningDrones ?? 0}</span>
        </div>
        <div className="stat-chip">
          <span>🔋</span>
          <span>Idle</span>
          <span className="stat-value">{stats.idleDrones ?? '—'}</span>
        </div>
        <div className="stat-chip success">
          <span>✅</span>
          <span>Delivered</span>
          <span className="stat-value">{stats.completedRequests ?? '—'}</span>
        </div>
        <div className="stat-chip warning">
          <span>⏳</span>
          <span>Pending</span>
          <span className="stat-value">{stats.pendingRequests ?? '—'}</span>
        </div>
        <div className="stat-chip">
          <span>⚡</span>
          <span>Avg Battery</span>
          <span className="stat-value">{stats.avgBattery ?? '—'}%</span>
        </div>
      </div>

      <RoleSwitcher activeRole={role} onRoleChange={onRoleChange} />
    </header>
  );
};

export default TopBar;
