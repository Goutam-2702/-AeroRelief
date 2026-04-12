import { useState } from 'react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const RESOURCE_TYPES = [
  { id: 'medical',  label: 'Medical',  icon: '🚨', priority: 'HIGH',   cls: 'medical'  },
  { id: 'food',     label: 'Food',     icon: '🍱', priority: 'MEDIUM', cls: 'food'     },
  { id: 'supplies', label: 'Supplies', icon: '📦', priority: 'LOW',    cls: 'supplies' },
];

const RequestForm = ({ selectedLocation, onRequestCreated, role }) => {
  const { addToast } = useToast();
  const [resourceType, setResourceType] = useState('medical');
  const [locationName, setLocationName] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLocation) {
      addToast('📍 Click on the map to select a delivery location', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/request', {
        lat: selectedLocation.lat,
        lng: selectedLocation.lng,
        locationName: locationName || `Zone (${selectedLocation.lat.toFixed(3)}, ${selectedLocation.lng.toFixed(3)})`,
        resourceType,
        notes,
      });

      const { request, assignedDrone } = res.data;
      onRequestCreated(request);

      if (assignedDrone) {
        addToast(`🚁 ${assignedDrone.name} dispatched! ETA: ${request.eta}s`, 'success');
      } else {
        addToast('⏳ Request queued — all drones are busy', 'info');
      }

      setLocationName('');
      setNotes('');
    } catch (err) {
      addToast('Failed to submit. Is the backend running?', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="map-click-hint">
        📍 Click the map to pin a delivery location
      </div>

      {selectedLocation && (
        <div className="selected-location">
          <span>📌</span>
          <span>{selectedLocation.lat.toFixed(4)}°N, {selectedLocation.lng.toFixed(4)}°E</span>
        </div>
      )}

      <div className="form-group">
        <label className="form-label">Resource Type</label>
        <div className="resource-grid">
          {RESOURCE_TYPES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setResourceType(r.id)}
              className={`resource-btn ${resourceType === r.id ? 'active ' + r.cls : ''}`}
            >
              <span className="resource-icon">{r.icon}</span>
              <span>{r.label}</span>
              <span style={{ fontSize: 9, opacity: 0.6 }}>{r.priority}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="location-name">Zone / Location Name</label>
        <input
          id="location-name"
          type="text"
          className="form-input"
          value={locationName}
          onChange={(e) => setLocationName(e.target.value)}
          placeholder="e.g. Sector 4 Flood Zone"
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="req-notes">Emergency Notes</label>
        <textarea
          id="req-notes"
          className="form-textarea"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="No. of survivors, urgency, access info..."
        />
      </div>

      <button type="submit" id="submit-airdrop-btn" className="btn-submit" disabled={loading}>
        {loading ? <span className="spinner" /> : '🚀'}
        {loading ? 'Dispatching...' : 'Request Airdrop'}
      </button>
    </form>
  );
};

export default RequestForm;
