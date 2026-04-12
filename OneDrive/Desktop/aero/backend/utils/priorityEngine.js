// ─── Priority Engine ──────────────────────────────────────────────────────────
// Maps resource types to numeric priority scores (higher = more urgent)
const PRIORITY_MAP = {
  medical:   { level: 'HIGH',   score: 3, color: '#FF4444', icon: '🚨' },
  food:      { level: 'MEDIUM', score: 2, color: '#FF8800', icon: '🍱' },
  supplies:  { level: 'LOW',    score: 1, color: '#00CC88', icon: '📦' },
};

/**
 * Returns priority metadata for a given resource type.
 */
const getPriority = (resourceType) => {
  return PRIORITY_MAP[resourceType] || PRIORITY_MAP['supplies'];
};

/**
 * Sorts a list of requests by priority score descending, then by creation time.
 */
const sortByPriority = (requests) => {
  return [...requests].sort((a, b) => {
    const scoreA = PRIORITY_MAP[a.resourceType]?.score ?? 1;
    const scoreB = PRIORITY_MAP[b.resourceType]?.score ?? 1;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return new Date(a.createdAt) - new Date(b.createdAt);
  });
};

module.exports = { getPriority, sortByPriority, PRIORITY_MAP };
