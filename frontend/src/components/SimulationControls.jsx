// ─── Simulation Control Panel ─────────────────────────────────────────────────
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const SimulationControls = ({ isSimRunning, onSimUpdate, role }) => {
  const { addToast } = useToast();

  const startSim = async () => {
    try {
      await axios.post('/api/simulate/start');
      onSimUpdate(true);
      addToast('🤖 AI Simulation started — watch the system work autonomously!', 'success', '🌐');
    } catch (e) {
      addToast(e?.response?.data?.error || 'Cannot start simulation', 'error');
    }
  };

  const stopSim = async () => {
    try {
      await axios.post('/api/simulate/stop');
      onSimUpdate(false);
      addToast('⏹️ Simulation stopped', 'info');
    } catch {
      addToast('Cannot stop simulation', 'error');
    }
  };

  const runDemo = async (scenario) => {
    try {
      const res = await axios.post('/api/simulate/demo', { scenario });
      addToast(`🎬 Demo "${res.data.scenario}" launched — ${res.data.requestCount} requests staged!`, 'success', '🚁');
    } catch {
      addToast('Demo failed to start', 'error');
    }
  };

  const reset = async () => {
    try {
      await axios.post('/api/simulate/reset');
      onSimUpdate(false);
      addToast('🔄 System reset — all drones back to base', 'info', '🏠');
      setTimeout(() => window.location.reload(), 600);
    } catch {
      addToast('Reset failed', 'error');
    }
  };

  if (role === 'citizen') return null; // Citizens don't see controls

  return (
    <div className="sim-controls">
      <div className="sim-header">
        <span className="sim-label">
          {isSimRunning
            ? <><span className="sim-dot running" /> AI MODE ACTIVE</>
            : <><span className="sim-dot idle" /> MANUAL MODE</>}
        </span>
      </div>

      <div className="sim-btn-grid">
        {!isSimRunning ? (
          <button className="sim-btn sim-btn-start" onClick={startSim} title="Auto-generate requests and assign drones">
            🤖 Start AI Sim
          </button>
        ) : (
          <button className="sim-btn sim-btn-stop" onClick={stopSim}>
            ⏹️ Stop Sim
          </button>
        )}

        <button className="sim-btn sim-btn-flood" onClick={() => runDemo('flood')}>
          🌊 Flood Demo
        </button>
        <button className="sim-btn sim-btn-quake" onClick={() => runDemo('earthquake')}>
          🏚️ Quake Demo
        </button>
        <button className="sim-btn sim-btn-reset" onClick={reset}>
          🔄 Reset
        </button>
      </div>
    </div>
  );
};

export default SimulationControls;
