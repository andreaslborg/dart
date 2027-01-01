<template>
  <div class="match-format">
    <div class="segmented mf-kind">
      <button type="button" :class="{ selected: !sets }" @click="$emit('update:sets', 0)">Legs</button>
      <button type="button" :class="{ selected: sets > 0 }" @click="$emit('update:sets', sets || 2)">Sets</button>
    </div>
    <div v-if="sets > 0" class="segmented">
      <button v-for="n in setOptions" :key="n" type="button" :class="{ selected: sets === n }" @click="$emit('update:sets', n)">{{ n }} {{ n === 1 ? 'set' : 'sets' }}</button>
    </div>
    <div v-else class="segmented">
      <button v-for="n in legOptions" :key="n" type="button" :class="{ selected: legs === n }" @click="$emit('update:legs', n)">{{ n === 0 ? 'Fri' : `${n} ${n === 1 ? 'leg' : 'legs'}` }}</button>
    </div>
    <p v-if="help" class="mf-help">{{ sets > 0 ? `Et set vindes af den første til ${perSet} legs.` : (legs ? '' : 'Ingen grænse. I spiller, til I afslutter kampen.') }}</p>
  </div>
</template>

<script>
// "Først til": legs or sets. sets = 0 means the legs format.
import { LEGS_PER_SET } from '@/sets';

export default {
  name: 'MatchFormat',
  props: {
    legs: { type: Number, default: 2 },
    sets: { type: Number, default: 0 },
    legOptions: { type: Array, default: () => [1, 2, 3, 5] },
    setOptions: { type: Array, default: () => [1, 2, 3, 4] },
    help: { type: Boolean, default: true },
  },
  emits: ['update:legs', 'update:sets'],
  data: () => ({ perSet: LEGS_PER_SET }),
};
</script>

<style scoped>
.match-format {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.segmented {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 4px;
  background: var(--mf-bg, var(--surface));
  border-radius: 12px;
  padding: 4px;
}

.segmented button {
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
}

.segmented button:hover:not(.selected) {
  color: var(--text);
}

.segmented button.selected {
  background: var(--accent);
  color: var(--on-accent);
}

.mf-help {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}
</style>
