<template>
  <div class="bull-tap" :class="{ readonly }" :style="{ '--c': color || 'var(--accent)' }">
    <p v-if="name && !readonly" class="bt-who"><span class="dot" aria-hidden="true"></span>{{ name }}: tryk hvor pilen ramte</p>
    <svg
      ref="svg" class="bt-board" :viewBox="`${-VR} ${-VR} ${VR * 2} ${VR * 2}`"
      role="img" :aria-label="point ? `Markeret ${resultText}` : 'Dartskive omkring bull. Tryk hvor pilen ramte.'"
      @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up"
    >
      <defs>
        <clipPath :id="clipId"><circle :r="VR" /></clipPath>
      </defs>
      <circle :r="VR" class="bt-bg" />
      <!-- the inner singles round the bull, with the numbers -->
      <g :clip-path="`url(#${clipId})`">
        <path v-for="(n, k) in segments" :key="'s' + n" :d="wedge(k)" class="bt-seg" :class="{ odd: k % 2 }" />
      </g>
      <text
        v-for="(n, k) in segments" :key="'t' + n"
        :x="labelPos(k).x" :y="labelPos(k).y" class="bt-num" text-anchor="middle" dominant-baseline="central"
      >{{ n }}</text>
      <circle :r="R25" class="bt-25" />
      <circle :r="R50" class="bt-50" />
      <!-- distance rings, 10 mm apart -->
      <circle v-for="r in [10, 20, 30, 40]" :key="'g' + r" :r="r" class="bt-grid" />

      <!-- other players' darts (after everyone has thrown) -->
      <g v-for="(m, i) in markLabels" :key="'m' + i" :transform="`translate(${m.x} ${-m.y})`" class="bt-other">
        <circle r="2.6" :style="{ fill: m.color }" />
        <text y="-4.2" text-anchor="middle" :style="{ fill: m.color }">{{ m.label }}</text>
      </g>

      <!-- this player's dart -->
      <g v-if="point" :transform="`translate(${point.x} ${-point.y})`" class="bt-dart">
        <line x1="-6" y1="0" x2="6" y2="0" />
        <line x1="0" y1="-6" x2="0" y2="6" />
        <circle r="2.8" />
      </g>
    </svg>

    <template v-if="!readonly">
    <p class="bt-result" aria-live="polite">
      <template v-if="point">{{ resultText }} <span class="bt-tip">· træk for at flytte</span></template>
      <template v-else>Tryk på skiven, eller vælg nedenfor</template>
    </p>
    <div class="bt-actions">
      <button type="button" class="bt-submit" :disabled="!point || disabled" @click="submit">Indsend</button>
      <button v-for="opt in ['bull', '25', 'out']" :key="opt" type="button" class="bt-quick" :disabled="disabled" @click="quick(opt)">{{ quickLabel[opt] }}</button>
    </div>
    </template>
  </div>
</template>

<script>
import { ref, computed } from 'vue';
import { SEGMENTS } from '@/ai/dartBot';
import { spotResult, bullText, R_BULL_MM, R_OUTER_BULL_MM } from '@/bullsUp';
import { buzz } from '@/settings';

// Bulls up on a zoomed board (50 mm round the centre, real proportions): tap
// where the dart landed, drag the mark to fine-tune it, then Indsend. The
// quick picks (50, 25, outside) stay for when that's all you need.
const VR = 50;

export default {
  name: 'BullTap',
  props: {
    name: { type: String, default: '' },
    color: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
    // Only show the darts (no tapping, no buttons).
    readonly: { type: Boolean, default: false },
    // [{ x, y, color, name }] other darts to show (mm, y up)
    marks: { type: Array, default: () => [] },
  },
  emits: ['submit'],
  setup(props, { emit }) {
    const svg = ref(null);
    const point = ref(null);
    let dragging = false;
    let offset = { x: 0, y: 0 };

    const rad = (deg) => (deg * Math.PI) / 180;
    // SVG angle of segment k's centre (20 at the top, clockwise).
    const centre = (k) => -90 + k * 18;
    const wedge = (k) => {
      const a1 = rad(centre(k) - 9);
      const a2 = rad(centre(k) + 9);
      const r = VR * 1.5;
      return `M 0 0 L ${(r * Math.cos(a1)).toFixed(2)} ${(r * Math.sin(a1)).toFixed(2)} L ${(r * Math.cos(a2)).toFixed(2)} ${(r * Math.sin(a2)).toFixed(2)} Z`;
    };
    const labelPos = (k) => ({ x: +(44 * Math.cos(rad(centre(k)))).toFixed(2), y: +(44 * Math.sin(rad(centre(k)))).toFixed(2) });

    // Screen point -> board mm (y up).
    const toBoard = (e) => {
      const el = svg.value;
      const pt = el.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const p = pt.matrixTransform(el.getScreenCTM().inverse());
      return { x: p.x, y: -p.y };
    };
    const clamp = (p) => {
      const r = Math.hypot(p.x, p.y);
      if (r <= VR) return p;
      return { x: (p.x / r) * VR, y: (p.y / r) * VR };
    };
    const down = (e) => {
      if (props.disabled || props.readonly) return;
      const p = toBoard(e);
      // Grab the mark you already have (keeping the gap, so your finger doesn't cover it), or place it here.
      if (point.value && Math.hypot(p.x - point.value.x, p.y - point.value.y) < 9) {
        offset = { x: point.value.x - p.x, y: point.value.y - p.y };
      } else {
        offset = { x: 0, y: 0 };
        point.value = clamp(p);
        buzz();
      }
      dragging = true;
      try { svg.value.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    };
    const move = (e) => {
      if (!dragging) return;
      const p = toBoard(e);
      point.value = clamp({ x: p.x + offset.x, y: p.y + offset.y });
    };
    const up = () => { dragging = false; };

    const clipId = `bt-clip-${Math.random().toString(36).slice(2, 9)}`;
    // Initials on the marks; two letters when initials would clash (Andreas / Alexander).
    const markLabels = computed(() => {
      const first = props.marks.map(m => (m.name || '?').trim().charAt(0).toUpperCase());
      return props.marks.map((m, i) => ({
        ...m,
        label: first.filter(f => f === first[i]).length > 1 ? (m.name || '?').trim().slice(0, 2).toUpperCase() : first[i],
      }));
    });
    const result = computed(() => (point.value ? spotResult(point.value.x, point.value.y) : null));
    const resultText = computed(() => (result.value ? bullText(result.value) : ''));
    const submit = () => {
      if (!result.value || props.disabled) return;
      buzz();
      emit('submit', result.value);
      point.value = null;
    };
    const quick = (opt) => {
      if (props.disabled) return;
      buzz();
      emit('submit', opt);
      point.value = null;
    };

    return {
      svg, point, VR, clipId, markLabels, R25: R_OUTER_BULL_MM, R50: R_BULL_MM, segments: SEGMENTS, wedge, labelPos,
      down, move, up, resultText, submit, quick, quickLabel: { bull: '50', 25: '25', out: 'Udenfor' },
    };
  },
};
</script>

<style scoped>
.bull-tap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bt-who {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-family: var(--display);
  font-weight: 700;
  font-size: 17px;
  text-transform: uppercase;
}

.bt-who .dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--c);
}

.bt-board {
  display: block;
  width: 100%;
  max-width: 340px;
  max-height: 44vh;
  margin: 0 auto;
  touch-action: none;
  cursor: crosshair;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
}

.bull-tap.readonly .bt-board {
  max-width: 220px;
  cursor: default;
}

.bt-bg {
  fill: var(--key);
}

.bt-seg {
  fill: var(--key);
  stroke: var(--bg);
  stroke-width: 0.3;
}

.bt-seg.odd {
  fill: var(--key2);
}

.bt-board text {
  -webkit-user-select: none;
  user-select: none;
}

.bt-num {
  font-family: var(--display);
  font-weight: 700;
  font-size: 4.2px;
  fill: var(--muted);
  pointer-events: none;
}

.bt-25 {
  fill: color-mix(in srgb, #2e9c5a 55%, var(--key));
  stroke: var(--bg);
  stroke-width: 0.4;
}

.bt-50 {
  fill: color-mix(in srgb, var(--danger) 60%, var(--key));
  stroke: var(--bg);
  stroke-width: 0.4;
}

.bt-grid {
  fill: none;
  stroke: var(--text);
  stroke-width: 0.25;
  stroke-dasharray: 1 1.5;
  opacity: 0.25;
  pointer-events: none;
}

.bt-other {
  pointer-events: none;
}

.bt-other circle {
  stroke: var(--bg);
  stroke-width: 0.8;
}

.bt-other text {
  font-family: var(--display);
  font-weight: 800;
  font-size: 4px;
}

.bt-dart {
  pointer-events: none;
}

.bt-dart line {
  stroke: var(--text);
  stroke-width: 0.6;
}

.bt-dart circle {
  fill: var(--c);
  stroke: var(--text);
  stroke-width: 0.8;
}

.bt-result {
  margin: 0;
  text-align: center;
  font-family: var(--display);
  font-weight: 700;
  font-size: 18px;
}

.bt-tip {
  font-family: inherit;
  font-weight: 500;
  font-size: 13px;
  color: var(--muted);
}

.bt-actions {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1.3fr;
  gap: 6px;
}

.bt-actions button {
  height: 46px;
  border: 0;
  border-radius: 10px;
  font-family: var(--display);
  font-weight: 700;
  font-size: 17px;
  cursor: pointer;
}

.bt-submit {
  background: var(--c);
  color: var(--on-accent);
}

.bt-submit:disabled {
  background: var(--key);
  color: var(--muted);
  cursor: default;
}

.bt-quick {
  background: var(--key);
  color: var(--text);
}
</style>
