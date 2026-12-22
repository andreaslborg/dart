<template>
  <div class="rp-backdrop" @click.self="$emit('close')">
    <div class="rp" role="dialog" aria-modal="true" aria-labelledby="rp-title">
      <h2 id="rp-title" class="rp-title">{{ joining ? 'Deltag i fælles kamp' : 'Mine spillere' }}</h2>
      <p class="rp-help">Vælg de spillere, der kaster på denne telefon. Spillere ingen har valgt, tastes på telefonen der startede kampen.</p>
      <ul class="rp-list">
        <li v-for="(n, i) in names" :key="'rp' + i">
          <button type="button" class="rp-row" :class="{ on: picked[i] }" :aria-pressed="picked[i] ? 'true' : 'false'" :style="{ '--c': colors[i] }" @click="toggle(i)">
            <span class="rp-dot" aria-hidden="true"></span>
            <span class="rp-name">{{ n }}</span>
            <span class="rp-owner">{{ picked[i] ? 'Denne telefon' : ownerLabel(i) }}</span>
            <span class="rp-check" aria-hidden="true">
              <svg v-if="picked[i]" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7" /></svg>
            </span>
          </button>
        </li>
      </ul>
      <button type="button" class="rp-primary" @click="save">{{ joining ? 'Deltag' : 'Gem' }}</button>
      <button type="button" class="rp-cancel" @click="$emit('close')">Annuller</button>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import { isMine, ownerLabel, claimPlayers } from '@/room';

export default {
  name: 'RoomPlayers',
  props: {
    names: { type: Array, required: true },
    colors: { type: Array, required: true },
    joining: { type: Boolean, default: false },
  },
  emits: ['close', 'saved'],
  setup(props, { emit }) {
    const picked = ref(props.names.map((n, i) => isMine(i) && !props.joining));
    const toggle = (i) => {
      const next = picked.value.slice();
      next[i] = !next[i];
      picked.value = next;
    };
    const save = async () => {
      const indices = picked.value.map((p, i) => (p ? i : -1)).filter(i => i >= 0);
      await claimPlayers(indices);
      emit('saved');
    };
    return { picked, toggle, save, ownerLabel };
  },
};
</script>

<style scoped>
.rp-backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: var(--backdrop);
}

.rp {
  width: 100%;
  max-width: 400px;
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 20px;
  border-radius: 20px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 24px 60px var(--shadow);
}

.rp-title {
  margin: 0;
  font-family: var(--display);
  font-weight: 800;
  font-size: 26px;
  text-transform: uppercase;
}

.rp-help {
  margin: 0;
  font-size: 14px;
  color: var(--soft);
  line-height: 1.4;
}

.rp-list {
  list-style: none;
  margin: 4px 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.rp-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 0 12px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--bg);
  color: var(--text);
  box-shadow: inset 4px 0 0 var(--c);
  cursor: pointer;
  text-align: left;
  font: inherit;
}

.rp-row.on {
  border-color: var(--c);
  background: color-mix(in srgb, var(--c) 14%, var(--bg));
}

.rp-dot {
  width: 10px;
  height: 10px;
  flex: 0 0 10px;
  border-radius: 50%;
  background: var(--c);
}

.rp-name {
  flex: 1;
  min-width: 0;
  font-family: var(--display);
  font-weight: 700;
  font-size: 20px;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rp-owner {
  font-size: 12px;
  color: var(--muted);
  white-space: nowrap;
}

.rp-check {
  width: 26px;
  height: 26px;
  flex: 0 0 26px;
  border-radius: 8px;
  border: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--on-accent);
}

.rp-row.on .rp-check {
  background: var(--c);
  border-color: var(--c);
}

.rp-primary {
  height: 54px;
  border: 0;
  border-radius: 12px;
  background: var(--accent);
  color: var(--on-accent);
  font-family: var(--display);
  font-weight: 800;
  font-size: 21px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
}

.rp-cancel {
  height: 44px;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}
</style>
