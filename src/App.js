// ClemsonParkingPrototype.jsx
import React, { useEffect, useState } from 'react';

// --- Mock data: lots with quick availability counts and per-spot maps ---
const MOCK_LOTS = [
  { id: 'lotA', name: 'Lot A (Clemson Hall)', free: 6, capacity: 20 },
  { id: 'lotB', name: 'Lot B (Library)', free: 2, capacity: 15 },
  { id: 'lotC', name: 'Lot C (West)', free: 12, capacity: 30 },
];

// Create mock spot map: grid of spots (row, col)
function generateSpots(lotId, capacity) {
  return Array.from({ length: capacity }).map((_, i) => ({
    id: `${lotId}-${i + 1}`,
    label: `#${i + 1}`,
    status: Math.random() > 0.6 ? 'occupied' : 'free',
  }));
}

// Converts milliseconds remaining into "mm:ss" format
function formatRemaining(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds
    .toString()
    .padStart(2, '0')}`;
}

// Use localStorage key for reservations
const LS_KEY = 'clemson-parking-reservations-v1';

export default function ClemsonParkingPrototype() {
  const [screen, setScreen] = useState('dashboard'); // dashboard | lot | reservations
  const [lots] = useState(MOCK_LOTS);
  const [selectedLot, setSelectedLot] = useState(null);
  const [spotMaps, setSpotMaps] = useState(() => {
    const map = {};
    MOCK_LOTS.forEach((l) => (map[l.id] = generateSpots(l.id, l.capacity)));
    return map;
  });

  const [reservations, setReservations] = useState(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  });

  const [now, setNow] = useState(Date.now());

  // Tick for countdowns
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(reservations));
  }, [reservations]);

  function openLot(lot) {
    setSelectedLot(lot);
    setScreen('lot');
  }

  function reserveSpot(lotId, spotId) {
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
    setReservations((r) => ({ ...r, [spotId]: { lotId, expiresAt } }));
  }

  function cancelReservation(spotId) {
    setReservations((r) => {
      const out = { ...r };
      delete out[spotId];
      return out;
    });
  }

  function spotIsReserved(spotId) {
    const res = reservations[spotId];
    if (!res) return false;
    if (res.expiresAt < Date.now()) {
      cancelReservation(spotId);
      return false;
    }
    return true;
  }

  return (
    <div className="min-h-screen p-6 bg-gray-50 font-sans">
      {/* Header */}
      <header className="max-w-4xl mx-auto mb-6 bg-white p-6 rounded-lg shadow">
        <h1 className="text-3xl font-bold text-center text-blue-800">Clemson Campus Parking — Prototype</h1>
        <p className="text-sm text-gray-600 text-center">Dashboard, per-lot map, and 10-minute reservations</p>
        <nav className="mt-4 flex gap-2 justify-center">
          <button onClick={() => setScreen('dashboard')} className="px-3 py-1 rounded bg-white shadow hover:bg-gray-100 transition">Dashboard</button>
          <button onClick={() => setScreen('reservations')} className="px-3 py-1 rounded bg-white shadow hover:bg-gray-100 transition">My Reservations</button>
        </nav>
      </header>

      {/* Main content */}
      <main className="max-w-5xl mx-auto space-y-6">
        {screen === 'dashboard' && (
          <div>
            <h2 className="text-xl mb-3 font-semibold">Lots availability</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {lots.map((l) => (
                <div key={l.id} className="p-4 rounded-lg shadow-lg bg-white hover:shadow-xl transition-shadow">
                  <h3 className="font-semibold text-lg">{l.name}</h3>
                  <p className="text-sm text-gray-600">Available: {l.free} / {l.capacity}</p>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => openLot(l)} className="px-3 py-1 rounded bg-indigo-600 text-white hover:bg-indigo-700 transition-colors">View map</button>
                    <button onClick={() => { setSelectedLot(l); setScreen('lot'); }} className="px-3 py-1 rounded bg-green-600 text-white hover:bg-green-700 transition-colors">Quick open</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {screen === 'lot' && selectedLot && (
          <LotMap
            lot={selectedLot}
            spots={spotMaps[selectedLot.id]}
            onReserve={(spotId) => reserveSpot(selectedLot.id, spotId)}
            reservations={reservations}
            now={now}
            onBack={() => setScreen('dashboard')}
            onCancel={cancelReservation}
            spotIsReserved={spotIsReserved}
          />
        )}

        {screen === 'reservations' && (
          <MyReservations
            reservations={reservations}
            now={now}
            onCancel={cancelReservation}
          />
        )}
      </main>
    </div>
  );
}

// Lot Map Component
function LotMap({ lot, spots, onReserve, reservations, now, onBack, onCancel }) {
  const columns = 6;
  return (
    <div className="p-4 bg-white rounded-lg shadow">
      <div className="flex items-center gap-4 mb-4">
        <button onClick={onBack} className="px-2 py-1 border rounded hover:bg-gray-100 transition">Back</button>
        <h2 className="text-lg font-medium">{lot.name} — Map</h2>
        <div className="ml-auto text-sm text-gray-600">Capacity: {spots.length}</div>
      </div>

      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))` }}>
        {spots.map((s) => {
          const reserved = reservations[s.id];
          const isReserved = reserved && reserved.expiresAt > now;
          return (
            <div key={s.id} className="p-2 rounded border flex flex-col items-center justify-center bg-gray-50">
              <div className="text-xs font-semibold">{s.label}</div>
              <div className={`text-sm mt-1 ${s.status === 'occupied' ? 'text-red-600' : 'text-green-600'}`}>
                {s.status === 'occupied' ? 'Occupied' : 'Free'}
              </div>
              {isReserved && <div className="text-xs mt-1 text-yellow-800 font-medium">Reserved — {formatRemaining(reserved.expiresAt - now)}</div>}
              <div className="mt-2 flex gap-1">
                <button
                  onClick={() => onReserve(s.id)}
                  className="px-2 py-1 text-xs rounded bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                  disabled={s.status === 'occupied' || isReserved}
                >
                  Reserve 10m
                </button>
                {isReserved && <button onClick={() => onCancel(s.id)} className="px-2 py-1 text-xs rounded border hover:bg-gray-100 transition-colors">Cancel</button>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// My Reservations Component
function MyReservations({ reservations, now, onCancel }) {
  const ids = Object.keys(reservations);
  return (
    <div className="p-4 bg-white rounded-lg shadow">
      <h2 className="text-lg font-medium mb-2">My Reservations</h2>
      {ids.length === 0 && <p className="text-sm text-gray-600">You have no active reservations.</p>}
      <ul className="space-y-2">
        {ids.map((sid) => {
          const r = reservations[sid];
          const remaining = r.expiresAt - now;
          if (remaining <= 0) {
            onCancel(sid);
            return null;
          }
          return (
            <li key={sid} className="p-3 border rounded-lg shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
              <div>
                <div className="font-medium">{sid}</div>
                <div className="text-xs text-gray-600">Lot: {r.lotId}</div>
              </div>
              <div className="text-sm text-gray-700 flex items-center gap-2">
                <div>{formatRemaining(remaining)}</div>
                <button onClick={() => onCancel(sid)} className="px-2 py-1 text-xs border rounded hover:bg-gray-100 transition-colors">Cancel</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
