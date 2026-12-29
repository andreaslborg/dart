<template>
  <div class="queue-banner" role="status" aria-live="polite">
    <span class="qb-text">
      <template v-if="countdown > 0">Indtaster <strong>{{ item.value }}</strong>{{ item.label ? ` for ${item.label}` : '' }} om {{ countdown }} …</template>
      <template v-else>I kø: <strong>{{ item.value }}</strong>{{ item.label ? ` for ${item.label}` : '' }} · tastes ind på din tur</template>
    </span>
    <button type="button" class="qb-btn" @click="$emit('clear')">{{ countdown > 0 ? 'Fortryd' : 'Fjern' }}</button>
  </div>
</template>

<script>
// Shows a score that's waiting for this phone's turn (and the 3 s countdown).
export default {
  name: 'QueueBanner',
  props: {
    item: { type: Object, required: true },
    countdown: { type: Number, default: 0 },
  },
  emits: ['clear'],
};
</script>

<style scoped>
.queue-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 8px 8px 14px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--gold) 22%, var(--surface));
  border: 1px solid var(--gold);
  color: var(--text);
  font-size: 14px;
}

.qb-text strong {
  font-family: var(--display);
  font-size: 20px;
  color: var(--gold-text);
}

.qb-btn {
  flex: 0 0 auto;
  height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: 9px;
  background: var(--gold);
  color: var(--on-gold);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.qb-text {
  line-height: 1.2;
}

</style>
