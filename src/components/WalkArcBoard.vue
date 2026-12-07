<template>
  <figure class="walk-board" :aria-label="summary">
    <svg viewBox="-200 -204 400 244" role="img" :aria-label="summary">
      <!-- board -->
      <g class="board-base">
        <template v-for="(n, k) in segments" :key="'seg' + n">
          <path
            v-for="ring in rings" :key="'f' + n + ring.key"
            :d="sector(ring.r1, ring.r2, k)"
            class="field" :class="[ring.cls, (k % 2 ? 'odd' : 'even'), { off: !onPath(n) }]"
          />
        </template>
        <circle r="30" class="bull-outer" />
        <circle r="14" class="bull-inner" />
      </g>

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

      <!-- numbers -->
      <text
        v-for="(n, k) in segments" :key="'num' + n"
        :x="pt(188, k).x" :y="pt(188, k).y + 5"
        class="num" :class="{ on: onPath(n), start: n === 11, end: n === 6 }"
        text-anchor="middle"
      >{{ n }}</text>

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
import { WALK_ARC_FIELDS } from '@/games';

// Display radii: the thin double and treble rings are drawn wider than on a real
// board so the fields are easy to see and to tell apart.
const RINGS = [
  { key: 'D', r1: 152, r2: 172, cls: 'ring-d' },
  { key: 'SO', r1: 112, r2: 152, cls: 'ring-s' },
  { key: 'T', r1: 92, r2: 112, cls: 'ring-t' },
  { key: 'SI', r1: 30, r2: 92, cls: 'ring-s' },
];
const R = Object.fromEntries(RINGS.map(r => [r.key, r]));
const rad = (deg) => (deg * Math.PI) / 180;
// SVG angle of a segment's centre: 20 at the top, clockwise.
const centre = (k) => -90 + k * 18;

export default {
  name: 'WalkArcBoard',
  props: {
    players: { type: Array, required: true },
    progress: { type: Array, required: true },
    colors: { type: Array, required: true },
    fields: { type: Array, default: () => WALK_ARC_FIELDS },
    turn: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  setup(props) {
    const pt = (r, k, off = 0) => {
      const a = rad(centre(k) + off);
      return { x: +(r * Math.cos(a)).toFixed(2), y: +(r * Math.sin(a)).toFixed(2) };
    };
    const sector = (r1, r2, k) => {
      const a1 = centre(k) - 9;
      const a2 = centre(k) + 9;
      const p = (r, a) => `${(r * Math.cos(rad(a))).toFixed(2)} ${(r * Math.sin(rad(a))).toFixed(2)}`;
      return `M ${p(r2, a1)} A ${r2} ${r2} 0 0 1 ${p(r2, a2)} L ${p(r1, a2)} A ${r1} ${r1} 0 0 0 ${p(r1, a1)} Z`;
    };
    const fieldPath = (f) => sector(R[f.ring].r1, R[f.ring].r2, SEGMENTS.indexOf(f.n));
    const onPath = (n) => props.fields.some(f => f.n === n);
    const finished = (i) => (props.progress[i] || 0) >= props.fields.length;
    const fieldOf = (i) => props.fields[Math.min(props.progress[i] || 0, props.fields.length - 1)];
    const trail = computed(() => props.fields.slice(0, Math.min(props.progress[props.turn] || 0, props.fields.length)));
    const initial = (i) => ((props.players[i] && props.players[i].name) || '?').trim().charAt(0).toUpperCase() || '?';

    // One marker per player in the middle of their field; players on the same field sit side by side.
    const markers = computed(() => {
      const groups = new Map();
      props.players.forEach((p, i) => {
        const key = finished(i) ? 'done' : String(Math.min(props.progress[i] || 0, props.fields.length - 1));
        groups.set(key, [...(groups.get(key) || []), i]);
      });
      const out = [];
      groups.forEach((list, key) => {
        list.forEach((i, j) => {
          const off = (j - (list.length - 1) / 2);
          if (key === 'done') {
            out.push({ i, x: off * 24, y: 0 }); // finished: on the bull
            return;
          }
          const f = props.fields[Number(key)];
          const ring = R[f.ring];
          const mid = (ring.r1 + ring.r2) / 2;
          const k = SEGMENTS.indexOf(f.n);
          // Spread along the ring for wide fields, outwards for the narrow ones.
          const p = f.ring === 'SI' || f.ring === 'SO' ? pt(mid + off * 22, k) : pt(mid, k, off * 7);
          out.push({ i, ...p });
        });
      });
      return out;
    });

    const summary = computed(() => props.players.map((p, i) => (finished(i)
      ? `${p.name} er i mål`
      : `${p.name} er på ${fieldOf(i).label}`)).join(', '));

    return { segments: SEGMENTS, rings: RINGS, sector, fieldPath, onPath, finished, fieldOf, trail, markers, initial, pt, summary };
  },
};
</script>

<style scoped>
.walk-board {
  margin: 0;
  padding: 6px 4px 2px;
  border-radius: 14px;
  background: var(--surface);
}

svg {
  display: block;
  width: 100%;
  height: auto;
  max-height: 46vh;
  margin: 0 auto;
}

.field {
  stroke: var(--bg);
  stroke-width: 1;
}

.field.ring-s.even { fill: var(--key); }
.field.ring-s.odd { fill: var(--key2); }
.field.ring-d.even,
.field.ring-t.even { fill: color-mix(in srgb, var(--danger) 45%, var(--key)); }
.field.ring-d.odd,
.field.ring-t.odd { fill: color-mix(in srgb, #2e9c5a 45%, var(--key)); }

.field.off {
  opacity: 0.28;
}

.bull-outer {
  fill: color-mix(in srgb, #2e9c5a 45%, var(--key));
  stroke: var(--bg);
  opacity: 0.5;
}

.bull-inner {
  fill: color-mix(in srgb, var(--danger) 45%, var(--key));
  stroke: var(--bg);
  opacity: 0.5;
}

.trail {
  opacity: 0.38;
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
  font-weight: 700;
  font-size: 15px;
  fill: var(--faint);
}

.num.on {
  fill: var(--text);
  font-size: 17px;
}

.num.start,
.num.end {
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
