// "Flere telefoner": one shared game at a time that several phones take part in.
//
// The room lives in scores/room:
//   { kind: 'x01' | 'cricket', host, startedAt, updatedAt,
//     state: '<the game state as JSON>',
//     claims: { <deviceId>: { label, joined: true, players: { <index>: true } } } }
// The phone that starts it is the host. A phone that joins picks which players
// are its own; it can only enter darts for those. Players nobody has picked are
// entered on the host. The state is stored as one JSON string so Firebase can't
// drop empty lists or nulls from it.
import { ref, computed } from 'vue';
import { getDatabase, ref as firebaseRef, onValue, set, update, remove } from 'firebase/database';
import { local } from '@/settings';

export const ROOM_PATH = 'scores/room';
const DEVICE_KEY = 'borgdart_device_id';

export const deviceId = (() => {
  try {
    let v = localStorage.getItem(DEVICE_KEY);
    if (!v) {
      v = `d${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(DEVICE_KEY, v);
    }
    return v;
  } catch (e) {
    return `d${Math.random().toString(36).slice(2, 10)}`;
  }
})();
// "Andreas' telefon", "Bos telefon".
const deviceLabel = () => (local.name ? `${local.name}${/[sxz]$/i.test(local.name) ? "'" : 's'} telefon` : 'En telefon');

export const room = ref(null);
// False until the first answer from the database (so "no room" isn't assumed too early).
export const roomLoaded = ref(false);
let listening = false;
const roomRef = () => firebaseRef(getDatabase(), ROOM_PATH);
// Start following the room (once, after sign-in).
export function watchRoom() {
  if (listening) return;
  listening = true;
  onValue(roomRef(), (snap) => {
    room.value = snap.val();
    roomLoaded.value = true;
  }, () => { listening = false; });
}

export const roomActive = computed(() => Boolean(room.value && room.value.state));
const claimsOf = (r) => (r && r.claims ? r.claims : {});
export const inRoom = computed(() => roomActive.value
  && (room.value.host === deviceId || Boolean(claimsOf(room.value)[deviceId])));
export const isHost = computed(() => Boolean(room.value && room.value.host === deviceId));

// Which phone enters for player i.
export function controllerOf(r, i) {
  const found = Object.entries(claimsOf(r)).find(([, c]) => c && c.players && c.players[i]);
  return found ? found[0] : (r ? r.host : null);
}
export const isMine = (i) => controllerOf(room.value, i) === deviceId;
export const ownerLabel = (i) => {
  const dev = controllerOf(room.value, i);
  if (dev === deviceId) return 'Denne telefon';
  const c = claimsOf(room.value)[dev];
  return (c && c.label) || 'Værtens telefon';
};
export const roomState = () => {
  try { return room.value && room.value.state ? JSON.parse(room.value.state) : null; } catch (e) { return null; }
};

export async function createRoom(kind, stateJson, playerCount) {
  const players = {};
  for (let i = 0; i < playerCount; i++) players[i] = true;
  const value = {
    kind,
    host: deviceId,
    startedAt: Date.now(),
    updatedAt: Date.now(),
    state: stateJson,
    claims: { [deviceId]: { label: deviceLabel(), joined: true, players } },
  };
  // Known here at once, before the database answers (the game screen opens right away).
  room.value = value;
  roomLoaded.value = true;
  await set(roomRef(), value);
}

export const writeRoomState = (stateJson) => update(roomRef(), { state: stateJson, updatedAt: Date.now() })
  .catch(err => console.error('Kunne ikke gemme fælles kamp:', err));

// Take these players for this phone (taking them away from other phones).
export async function claimPlayers(indices) {
  const r = room.value;
  if (!r) return;
  const updates = {};
  Object.entries(claimsOf(r)).forEach(([dev, c]) => {
    if (dev === deviceId) return;
    const ps = { ...((c && c.players) || {}) };
    let changed = false;
    indices.forEach((i) => {
      if (ps[i]) { delete ps[i]; changed = true; }
    });
    if (changed) updates[`claims/${dev}/players`] = Object.keys(ps).length ? ps : null;
  });
  const mine = {};
  indices.forEach((i) => { mine[i] = true; });
  updates[`claims/${deviceId}`] = { label: deviceLabel(), joined: true, players: Object.keys(mine).length ? mine : null };
  await update(roomRef(), updates);
}

export const leaveRoom = () => update(roomRef(), { [`claims/${deviceId}`]: null });
export const clearRoom = () => remove(roomRef());
