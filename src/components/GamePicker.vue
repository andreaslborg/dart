<template>
  <div class="game-picker">
    <div class="gp-scores" role="group" aria-label="X01">
      <button
        v-for="s in scores" :key="'s' + s" type="button"
        :class="{ selected: game === 'x01' && score === s }"
        :aria-pressed="game === 'x01' && score === s ? 'true' : 'false'"
        @click="pickScore(s)"
      >{{ s }}</button>
    </div>

    <span class="gp-label">ANDRE SPIL</span>
    <div class="gp-modes">
      <button
        v-for="m in modes" :key="m.key" type="button" class="gp-mode" :class="{ selected: game === m.key }"
        :aria-pressed="game === m.key ? 'true' : 'false'"
        @click="pickMode(m.key)"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <template v-if="m.key === 'cricket'"><path d="M5 5l14 14M19 5L5 19" /><circle cx="12" cy="12" r="9" /></template>
          <template v-else-if="m.key === 'cutthroat'"><path d="M5 5l14 14M19 5L5 19" /><path d="M3 12h3M18 12h3" /></template>
          <template v-else-if="m.key === 'shanghai'"><path d="M6 20V8M12 20V4M18 20v-8" /></template>
          <template v-else-if="m.key === 'bobs'"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="6" /><path d="M12 3v3" /></template>
          <template v-else-if="m.key === 'atc'"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></template>
          <template v-else><path d="M3 17a9 9 0 0 1 18 0" /><path d="M7 17a5 5 0 0 1 10 0" /><circle cx="12" cy="17" r="1.5" /></template>
        </svg>
        <span class="gp-text">
          <span class="gp-name">{{ m.name }}</span>
          <span class="gp-desc">{{ m.desc }}</span>
        </span>
      </button>
    </div>

    <div v-if="options" class="gp-sub">
      <span class="gp-label">{{ options.label }}</span>
      <div class="gp-scores two" role="group" :aria-label="options.label">
        <button
          v-for="o in options.values" :key="o.key" type="button"
          :class="{ selected: currentOption === o.key }" @click="$emit('update:order', o.key)"
        >{{ o.label }}</button>
      </div>
    </div>
  </div>
</template>

<script>
import { computed } from 'vue';

// Pick the game: an X01 start score, or another game ('cricket', 'cutthroat',
// 'shanghai', 'atc'). Each other game has one option, carried in `order`.
const OPTIONS = {
  cricket: { label: 'RÆKKEFØLGE', values: [{ key: 'free', label: 'Fri' }, { key: 'strict', label: '20 → 15 → Bull' }] },
  shanghai: { label: 'RUNDER', values: [{ key: '7', label: '7 runder' }, { key: '20', label: '20 runder' }] },
  atc: { label: 'VERSION', values: [{ key: 'plain', label: 'Tæller 1' }, { key: 'skip', label: 'Springer 2/3' }, { key: 'doubles', label: 'Kun doubles' }] },
};
OPTIONS.walk = { label: 'VERSION', values: [{ key: 'fwd', label: '11 → 6' }, { key: 'rev', label: '6 → 11' }, { key: 'arc', label: 'Rundt (44)' }] };
OPTIONS.bobs = { label: 'SVÆRHED', values: [{ key: 'normal', label: 'Normal' }, { key: 'noout', label: 'Ingen udslagning' }, { key: 'half', label: 'Halv straf' }] };
OPTIONS.cutthroat = OPTIONS.cricket;
export default {
  name: 'GamePicker',
  props: {
    game: { type: String, default: 'x01' },
    score: { type: Number, default: 501 },
    order: { type: String, default: 'free' },
    scores: { type: Array, default: () => [201, 301, 501, 701, 1000] },
  },
  emits: ['update:game', 'update:score', 'update:order'],
  setup(props, { emit }) {
    const pickScore = (s) => {
      emit('update:score', s);
      emit('update:game', 'x01');
    };
    const modes = [
      { key: 'cricket', name: 'Cricket', desc: 'Luk 20–15 og bull, scor selv' },
      { key: 'cutthroat', name: 'Cut-throat', desc: 'Giv point væk, færrest vinder' },
      { key: 'shanghai', name: 'Shanghai', desc: 'Runde 1 på 1, runde 2 på 2 …' },
      { key: 'atc', name: 'Around the Clock', desc: '1 til 20 i rækkefølge, slut på bull' },
      { key: 'bobs', name: "Bob's 27", desc: 'Doubletræning: D1 til D20 og bull' },
      { key: 'walk', name: '11 til 6', desc: 'D11 → bull → D6 lige over skiven' },
    ];
    const options = computed(() => OPTIONS[props.game] || null);
    const currentOption = computed(() => {
      const o = options.value;
      if (!o) return null;
      return o.values.some(v => v.key === props.order) ? props.order : o.values[0].key;
    });
    // Picking a game resets its option when the old one doesn't apply (e.g. 'strict' for Shanghai).
    const pickMode = (key) => {
      emit('update:game', key);
      const o = OPTIONS[key];
      if (o && !o.values.some(v => v.key === props.order)) emit('update:order', o.values[0].key);
    };
    return { pickScore, modes, options, currentOption, pickMode };
  },
};
</script>

<style scoped>
.game-picker {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-self: stretch;
  text-align: left;
}

.gp-scores {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 4px;
  background: var(--gp-bg, var(--surface));
  border-radius: 12px;
  padding: 4px;
}

.gp-scores button {
  height: 44px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--muted);
  font-family: var(--display);
  font-size: 18px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 0 6px;
  cursor: pointer;
}

.gp-scores button:hover {
  color: var(--text);
}

.gp-scores button.selected {
  background: var(--accent);
  color: var(--on-accent);
}

.gp-label {
  margin-top: 4px;
  font-family: var(--display);
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.14em;
  color: var(--muted);
}

.gp-modes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.gp-mode {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 9px 10px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--gp-bg, var(--surface));
  color: var(--muted);
  text-align: left;
  cursor: pointer;
  font: inherit;
}

.gp-mode.selected {
  border-color: var(--accent);
  box-shadow: inset 0 0 0 1px var(--accent);
  color: var(--accent);
}

.gp-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.gp-mode svg {
  flex: 0 0 auto;
  margin-top: 1px;
}

.gp-name {
  font-family: var(--display);
  font-weight: 800;
  font-size: 17px;
  line-height: 1.1;
  text-transform: uppercase;
  color: var(--text);
}

.gp-desc {
  font-size: 12px;
  line-height: 1.25;
  color: var(--muted);
}

.gp-sub {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
