// ─── Role Switcher ────────────────────────────────────────────────────────────
const ROLES = [
  { id: 'admin',    label: 'Admin',    icon: '👨‍✈️', desc: 'Full control + simulation' },
  { id: 'operator', label: 'Operator', icon: '🎮', desc: 'Dispatch + monitoring' },
  { id: 'citizen',  label: 'Citizen',  icon: '🙋', desc: 'Submit requests only' },
];

const RoleSwitcher = ({ activeRole, onRoleChange }) => {
  return (
    <div className="role-switcher">
      {ROLES.map((r) => (
        <button
          key={r.id}
          className={`role-btn ${activeRole === r.id ? 'active' : ''}`}
          onClick={() => onRoleChange(r.id)}
          title={r.desc}
        >
          <span>{r.icon}</span>
          <span className="role-label">{r.label}</span>
        </button>
      ))}
    </div>
  );
};

export default RoleSwitcher;
