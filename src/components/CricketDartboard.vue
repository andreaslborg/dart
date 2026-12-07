<template>
  <figure class="cricket-dartboard" :aria-label="summary">
    <svg viewBox="-200 -200 400 400" role="img" :aria-label="summary">
      <!-- the board: numbers not in play are dimmed -->
      <path
        v-for="(n, k) in segments" :key="'bg' + n"
        :d="sector(R_IN, R_OUT, k)"
        class="wedge" :class="{ even: k % 2 === 0, inplay: inPlay(n), dead: inPlay(n) && isDead(n) }"
      />

      <!-- one lane per player in every cricket number: filled by marks -->
      <template v-for="t in numbers" :key="'t' + t">
        <path
          v-for="(p, i) in players" :key="'ln' + t + i"
          :d="sector(lane(i).r1, lane(i).r2, segIndex(t))"
          class="lane" :class="['m' + markOf(i, t), { recent: recentHit(i, t), dead: isDead(t) }]"
          :style="{ '--c': colors[i] }"
        />
        <g
          v-for="(p, i) in players" :key="'mk' + t + i"
          :transform="glyphAt(lane(i), segIndex(t))"
          class="glyph" :class="{ closed: markOf(i, t) >= 3 }"
          :style="{ '--c': colors[i] }"
        >
          <path v-if="markOf(i, t) >= 1" d="M-6 6L6 -6" />
          <path v-if="markOf(i, t) >= 2" d="M-6 -6L6 6" />
          <circle v-if="markOf(i, t) >= 3" r="9" />
        </g>
        <!-- strict order: the thrower's next number -->
        <path v-if="nextTarget === t" :d="sector(R_IN, R_OUT, segIndex(t))" class="next-ring" />
      </template>

      <!-- bull: one ring per player -->
      <circle r="38" class="bull-base" :class="{ dead: isDead(25) }" />
      <template v-for="(p, i) in players" :key="'b' + i">
        <circle
          :r="bullLane(i).r" class="bull-lane" :class="['m' + markOf(i, 25), { recent: recentHit(i, 25), dead: isDead(25) }]"
          :style="{ '--c': colors[i], strokeWidth: bullLane(i).w + 'px' }"
        />
      </template>
      <circle v-if="nextTarget === 25" r="38" class="next-ring" />
      <text y="5" class="bull-label" text-anchor="middle">{{ bullText }}</text>

      <!-- numbers round the edge -->
      <text
        v-for="(n, k) in segments" :key="'num' + n"
        :x="pt(186, k).x" :y="pt(186, k).y + 6"
        class="num" :class="{ on: inPlay(n), dead: inPlay(n) && isDead(n) }"
        text-anchor="middle"
      >{{ n }}</text>
    </svg>
  </figure>
</template>

<script>
import { computed } from 'vue';
import { SEGMENTS } from '@/ai/dartBot';
import { TARGETS } from '@/cricket';

const R_IN = 44;
const R_OUT = 170;
const rad = (deg) => (deg * Math.PI) / 180;
const centre = (k) => -90 + k * 18;

export default {
  name: 'CricketDartboard',
  props: {
    players: { type: Array, required: true },
    marks: { type: Array, required: true },
    colors: { type: Array, required: true },
    turn: { type: Number, default: 0 },
    nextTarget: { type: Number, default: null },
    // (i, t) => true when player i hit t in the latest visit
    recent: { type: Function, default: () => false },
  },
  setup(props) {
    const numbers = TARGETS.filter(t => t !== 25);
    const segIndex = (n) => SEGMENTS.indexOf(n);
    const inPlay = (n) => numbers.includes(n);
    const markOf = (i, t) => Math.min(3, ((props.marks[i] || [])[TARGETS.indexOf(t)]) || 0);
    const isDead = (t) => props.marks.length > 0 && props.marks.every((row, i) => markOf(i, t) >= 3);
    const recentHit = (i, t) => props.recent(i, t);

    const pt = (r, k) => {
      const a = rad(centre(k));
      return { x: +(r * Math.cos(a)).toFixed(2), y: +(r * Math.sin(a)).toFixed(2) };
    };
    const sector = (r1, r2, k) => {
      const a1 = centre(k) - 8.6;
      const a2 = centre(k) + 8.6;
      const p = (r, a) => `${(r * Math.cos(rad(a))).toFixed(2)} ${(r * Math.sin(rad(a))).toFixed(2)}`;
      return `M ${p(r2, a1)} A ${r2} ${r2} 0 0 1 ${p(r2, a2)} L ${p(r1, a2)} A ${r1} ${r1} 0 0 0 ${p(r1, a1)} Z`;
    };
    // Player 1 has the outer lane, the next players further in.
    const lane = (i) => {
      const n = Math.max(1, props.players.length);
      const w = (R_OUT - R_IN) / n;
      return { r1: R_OUT - (i + 1) * w + 2, r2: R_OUT - i * w - 2 };
    };
    const glyphAt = (ln, k) => {
      const p = pt((ln.r1 + ln.r2) / 2, k);
      const scale = props.players.length > 2 ? 0.8 : 1;
      return `translate(${p.x} ${p.y}) scale(${scale})`;
    };
    // Bull: rings inside the 38 radius, player 1 outermost.
    const bullLane = (i) => {
      const n = Math.max(1, props.players.length);
      const w = 30 / n;
      return { r: 36 - (i + 0.5) * w, w: w - 2 };
    };
    const bullText = computed(() => (isDead(25) ? '' : 'B'));

    const summary = computed(() => {
      const txt = (m) => (m >= 3 ? 'lukket' : `${m}`);
      return props.players.map((p, i) => `${p.name}: ${TARGETS.map(t => `${t === 25 ? 'bull' : t} ${txt(markOf(i, t))}`).join(', ')}`).join('. ');
    });

    return {
      segments: SEGMENTS, numbers, R_IN, R_OUT, segIndex, inPlay, markOf, isDead, recentHit, pt, sector, lane, glyphAt, bullLane, bullText, summary,
    };
  },
};
</script>

<style scoped>
.cricket-dartboard {
  margin: 0;
  padding: 6px;
  border-radius: 14px;
  background: var(--surface);
}

svg {
  display: block;
  width: 100%;
  height: auto;
  max-height: 44vh;
  margin: 0 auto;
}

.wedge {
  fill: var(--key);
  opacity: 0.22;
  stroke: var(--bg);
  stroke-width: 1;
}

.wedge.even {
  fill: var(--key2);
}

.wedge.inplay {
  opacity: 1;
}

.wedge.dead {
  opacity: 0.35;
}

.lane {
  fill: var(--c);
  fill-opacity: 0;
  stroke: color-mix(in srgb, var(--c) 35%, transparent);
  stroke-width: 1;
}

.lane.m1 { fill-opacity: 0.22; }
.lane.m2 { fill-opacity: 0.45; }
.lane.m3 { fill-opacity: 0.85; }

.lane.dead {
  fill-opacity: 0.18;
  stroke-opacity: 0.2;
}

.lane.recent {
  stroke: var(--c);
  stroke-width: 3;
  stroke-opacity: 1;
}

.glyph path,
.glyph circle {
  fill: none;
  stroke: var(--text);
  stroke-width: 2.6;
  stroke-linecap: round;
}

.glyph.closed path,
.glyph.closed circle {
  stroke: var(--on-accent);
}

.next-ring {
  fill: none;
  stroke: var(--accent);
  stroke-width: 3;
  stroke-dasharray: 6 4;
}

.bull-base {
  fill: var(--key);
}

.bull-base.dead {
  opacity: 0.35;
}

.bull-lane {
  fill: none;
  stroke: var(--c);
  stroke-opacity: 0.12;
}

.bull-lane.m1 { stroke-opacity: 0.3; }
.bull-lane.m2 { stroke-opacity: 0.55; }
.bull-lane.m3 { stroke-opacity: 0.95; }

.bull-lane.recent {
  stroke-opacity: 1;
}

.bull-label {
  font-family: var(--display);
  font-weight: 800;
  font-size: 15px;
  fill: var(--text);
}

.num {
  font-family: var(--display);
  font-weight: 700;
  font-size: 15px;
  fill: var(--faint);
}

.num.on {
  fill: var(--text);
  font-size: 20px;
}

.num.dead {
  fill: var(--faint);
  text-decoration: line-through;
}
</style>
