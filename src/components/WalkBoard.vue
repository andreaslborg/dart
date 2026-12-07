<template>
  <figure class="walk-board" :aria-label="summary">
    <svg viewBox="-200 -78 400 156" role="img" :aria-label="summary">
      <!-- board (a band across the middle) -->
      <g class="board-base">
        <template v-for="(n, k) in segments" :key="'seg' + n">
          <path
            v-for="ring in rings" :key="'f' + n + ring.key"
            :d="sector(ring.r1, ring.r2, k)"
            class="field" :class="[ring.cls, (k % 2 ? 'odd' : 'even'), { off: !onPath(n) }]"
          />
        </template>
        <path :d="halfRing('L')" class="field ring-ob" />
        <path :d="halfRing('R')" class="field ring-ob" />
        <circle :r="rBull" class="field ring-bull" />
      </g>

      <!-- the line from 11 to 6 -->
      <line x1="-172" y1="0" x2="172" y2="0" class="route" />

      <!-- the trail of the player whose turn it is -->
      <path
        v-for="(f, idx) in trail" :key="'tr' + idx"
        :d="fieldPath(f)" class="trail" :style="{ fill: colors[turn] }"
      />

      <!-- where every player is -->
      <path
        v-for="(p, i) in players" :key="'cur' + i"
        v-show="!finished(i)"
        :d="fieldPath(fieldOf(i))"
        class="current" :class="{ active: i === turn && active }"
        :style="{ '--c': colors[i] }"
      />

      <!-- the two ends -->
      <text x="-188" y="-58" class="num" text-anchor="middle">11</text>
      <text x="188" y="-58" class="num" text-anchor="middle">6</text>

      <!-- markers -->
      <g
        v-for="m in markers" :key="'mk' + m.i"
        class="marker" :class="{ active: m.i === turn && active }"
        :transform="`translate(${m.x} ${m.y})`"
      >
        <circle r="11" :style="{ fill: colors[m.i] }" />
        <text y="4.5" text-anchor="middle">{{ initial(m.i) }}</text>
      </g>
    </svg>
  </figure>
</template>

<script>
import { computed } from 'vue';
import { SEGMENTS } from '@/ai/dartBot';
import { WALK_FIELDS } from '@/games';

// Display radii: the thin double and treble rings and the bull are drawn wider
// than on a real board so the fields are easy to see and to tell apart.
const R_BULL = 13;
const R_OUTER_BULL = 32;
const RINGS = [
  { key: 'D', r1: 152, r2: 172, cls: 'ring-d' },
  { key: 'SO', r1: 112, r2: 152, cls: 'ring-s' },
  { key: 'T', r1: 92, r2: 112, cls: 'ring-t' },
  { key: 'SI', r1: R_OUTER_BULL, r2: 92, cls: 'ring-s' },
];
const R = Object.fromEntries(RINGS.map(r => [r.key, r]));
const rad = (deg) => (deg * Math.PI) / 180;
// SVG angle of a segment's centre: 20 at the top, clockwise (11 on the left, 6 on the right).
const centre = (k) => -90 + k * 18;
const p2 = (r, a) => `${(r * Math.cos(rad(a))).toFixed(2)} ${(r * Math.sin(rad(a))).toFixed(2)}`;
const arcBand = (r1, r2, a1, a2) => {
  const large = a2 - a1 > 180 ? 1 : 0;
  return `M ${p2(r2, a1)} A ${r2} ${r2} 0 ${large} 1 ${p2(r2, a2)} L ${p2(r1, a2)} A ${r1} ${r1} 0 ${large} 0 ${p2(r1, a1)} Z`;
};

export default {
  name: 'WalkBoard',
  props: {
    players: { type: Array, required: true },
    progress: { type: Array, required: true },
    colors: { type: Array, required: true },
    fields: { type: Array, default: () => WALK_FIELDS },
    turn: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  setup(props) {
    const sector = (r1, r2, k) => arcBand(r1, r2, centre(k) - 9, centre(k) + 9);
    // The outer bull in two halves: L faces 11, R faces 6.
    const halfRing = (side) => (side === 'L' ? arcBand(R_BULL, R_OUTER_BULL, 90, 270) : arcBand(R_BULL, R_OUTER_BULL, -90, 90));
    const bullPath = `M ${-R_BULL} 0 A ${R_BULL} ${R_BULL} 0 1 1 ${R_BULL} 0 A ${R_BULL} ${R_BULL} 0 1 1 ${-R_BULL} 0 Z`;
    const fieldPath = (f) => {
      if (f.ring === 'OB') return halfRing(f.side);
      if (f.ring === 'BULL') return bullPath;
      return sector(R[f.ring].r1, R[f.ring].r2, SEGMENTS.indexOf(f.n));
    };
    // The middle of a field, on the line across the board.
    const fieldX = (f) => {
      if (f.ring === 'BULL') return 0;
      const sign = f.n === 11 || (f.ring === 'OB' && f.side === 'L') ? -1 : 1;
      if (f.ring === 'OB') return sign * ((R_BULL + R_OUTER_BULL) / 2);
      return sign * ((R[f.ring].r1 + R[f.ring].r2) / 2);
    };
    const onPath = (n) => n === 11 || n === 6;
    const finished = (i) => (props.progress[i] || 0) >= props.fields.length;
    const fieldOf = (i) => props.fields[Math.min(props.progress[i] || 0, props.fields.length - 1)];
    const trail = computed(() => props.fields.slice(0, Math.min(props.progress[props.turn] || 0, props.fields.length)));
    const initial = (i) => ((props.players[i] && props.players[i].name) || '?').trim().charAt(0).toUpperCase() || '?';

    // One marker per player in the middle of their field; players on the same field stack up and down.
    const markers = computed(() => {
      const groups = new Map();
      props.players.forEach((p, i) => {
        const key = finished(i) ? 'done' : String(Math.min(props.progress[i] || 0, props.fields.length - 1));
        groups.set(key, [...(groups.get(key) || []), i]);
      });
      const out = [];
      groups.forEach((list, key) => {
        list.forEach((i, j) => {
          const y = (j - (list.length - 1) / 2) * 24;
          // Finished players stand just past the end of the line.
          const f = key === 'done' ? props.fields[props.fields.length - 1] : props.fields[Number(key)];
          const x = key === 'done' ? Math.sign(fieldX(f)) * 186 : fieldX(f);
          out.push({ i, x, y });
        });
      });
      return out;
    });

    const summary = computed(() => props.players.map((p, i) => (finished(i)
      ? `${p.name} er i mål`
      : `${p.name} er på ${fieldOf(i).label}`)).join(', '));

    return {
      segments: SEGMENTS, rings: RINGS, rBull: R_BULL, sector, halfRing, fieldPath, onPath, finished, fieldOf, trail, markers, initial, summary,
    };
  },
};
</script>

<style scoped>
.walk-board {
  margin: 0;
  padding: 6px 4px;
  border-radius: 14px;
  background: var(--surface);
}

svg {
  display: block;
  width: 100%;
  height: auto;
  margin: 0 auto;
}

.field {
  stroke: var(--bg);
  stroke-width: 1;
}

.field.ring-s.even { fill: var(--key); }
.field.ring-s.odd { fill: var(--key2); }
.field.ring-d.even,
.field.ring-t.even,
.field.ring-bull { fill: color-mix(in srgb, var(--danger) 45%, var(--key)); }
.field.ring-d.odd,
.field.ring-t.odd,
.field.ring-ob { fill: color-mix(in srgb, #2e9c5a 45%, var(--key)); }

.field.off {
  opacity: 0.25;
}

.route {
  stroke: var(--text);
  stroke-width: 1.5;
  stroke-dasharray: 3 5;
  opacity: 0.35;
}

.trail {
  opacity: 0.4;
  pointer-events: none;
}

.current {
  fill: color-mix(in srgb, var(--c) 45%, transparent);
  stroke: var(--c);
  stroke-width: 3;
  stroke-linejoin: round;
}

.current.active {
  fill: var(--c);
  animation: field-pulse 1.6s ease-in-out infinite;
}

@keyframes field-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}

.num {
  font-family: var(--display);
  font-weight: 800;
  font-size: 18px;
  fill: var(--accent);
}

.marker circle {
  stroke: var(--bg);
  stroke-width: 2.5;
}

.marker text {
  font-family: var(--display);
  font-weight: 800;
  font-size: 13px;
  fill: var(--on-accent);
}

.marker.active circle {
  stroke: var(--text);
}

@media (prefers-reduced-motion: reduce) {
  .current.active {
    animation: none;
  }
}
</style>
