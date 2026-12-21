<template>
  <div class="entry-toggle" role="group" aria-label="Indtastning">
    <button type="button" :class="{ selected: local.x01Entry !== 'darts' }" :aria-pressed="local.x01Entry !== 'darts' ? 'true' : 'false'" @click="local.x01Entry = 'total'">Samlet score</button>
    <button type="button" :class="{ selected: local.x01Entry === 'darts' }" :aria-pressed="local.x01Entry === 'darts' ? 'true' : 'false'" @click="local.x01Entry = 'darts'">Pil for pil</button>
  </div>
</template>

<script>
import { local } from '@/settings';

// Switch X01 input between one total per visit and dart by dart (remembered on this phone).
export default {
  name: 'EntryToggle',
  setup() {
    return { local };
  },
};
</script>

<style scoped>
.entry-toggle {
  display: flex;
  align-self: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: var(--surface);
}

.entry-toggle button {
  height: 30px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.entry-toggle button.selected {
  background: var(--key);
  color: var(--text);
}
</style>
