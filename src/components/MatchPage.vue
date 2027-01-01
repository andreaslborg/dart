<template>
  <div class="match-page">
    <div class="wrap">
      <header class="topbar">
        <router-link :to="backLink" class="icon-link" aria-label="Tilbage til historik" title="Tilbage">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
        </router-link>
        <h1 class="page-title">KAMP</h1>
        <span v-if="isLive" class="live-tag">I GANG</span>
      </header>

      <p v-if="loading" class="empty">Henter kamp …</p>
      <div v-else-if="!m" class="empty">
        <p>Kampen findes ikke længere. Den kan være slettet.</p>
        <router-link :to="backLink" class="empty-link">Til historikken</router-link>
      </div>

      <template v-else>
        <!-- When, what, how -->
        <section class="meta">
          <div class="meta-date">{{ dateText }}</div>
          <div class="chips">
            <span class="chip">{{ m.startScore || 501 }}</span>
            <span v-if="formatText" class="chip">{{ formatText }}</span>
            <span class="chip">{{ modeText }}</span>
            <span v-if="durationText" class="chip soft">{{ durationText }}</span>
          </div>
        </section>

        <!-- Result -->
        <section v-if="sides.length === 2" class="result">
          <div v-for="(side, i) in sides" :key="side.key" class="res-side" :class="{ won: side.won, right: i === 1 }" :style="{ '--c': side.color }">
            <span class="res-name">{{ side.name }}</span>
            <span class="res-score">{{ side.shown }}</span>
            <span v-if="side.won" class="res-tag">VINDER</span>
          </div>
          <div class="res-mid">
            <span class="res-dash">–</span>
            <span class="res-unit">{{ isSets ? 'SETS' : 'LEGS' }}</span>
          </div>
        </section>
        <section v-else class="result-multi">
          <div v-for="(side, i) in ranked" :key="side.key" class="rm-row" :class="{ won: side.won }" :style="{ '--c': side.color }">
            <span class="rm-rank">{{ i + 1 }}</span>
            <span class="rm-name">{{ side.name }}</span>
            <span class="rm-score">{{ side.shown }} <small>{{ isSets ? 'sets' : 'legs' }}</small></span>
          </div>
        </section>
        <p v-if="isSets" class="legs-note">Legs i alt: {{ sides.map(s => s.legs).join('–') }}</p>

        <!-- Highlights -->
        <section v-if="highlights.length" class="block">
          <h2 class="section-title">HØJDEPUNKTER</h2>
          <div class="highs">
            <div v-for="h in highlights" :key="h.label" class="high" :style="{ '--c': h.color }">
              <div class="high-label">{{ h.label }}</div>
              <div class="high-value" :class="{ gold: h.gold }">{{ h.value }}</div>
              <div class="high-who">{{ h.who }}</div>
            </div>
          </div>
        </section>

        <!-- Side-by-side stats -->
        <section class="block">
          <h2 class="section-title">STATISTIK</h2>
          <div class="table-scroll">
            <table class="stats" :class="{ wide: players.length > 2 }">
              <thead>
                <tr>
                  <th></th>
                  <th v-for="p in players" :key="p.key" :style="{ '--c': p.color }"><span class="th-dot"></span>{{ p.name }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in statRows" :key="row.label">
                  <td class="row-label">{{ row.label }}</td>
                  <td v-for="(cell, i) in row.cells" :key="i" :class="{ best: cell.best }">
                    {{ cell.text }}<small v-if="cell.sub" class="cell-sub">{{ cell.sub }}</small>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Legs and checkouts -->
        <section v-if="players.some(p => p.legDarts.length || p.checkouts.length)" class="block">
          <h2 class="section-title">VUNDNE LEGS</h2>
          <div class="legs-list">
            <div v-for="p in players" :key="p.key" class="ll-player" :style="{ '--c': p.color }">
              <div class="ll-name">{{ p.name }}</div>
              <div v-if="p.legRows.length" class="ll-rows">
                <div v-for="(l, i) in p.legRows" :key="i" class="ll-row" :class="{ best: l.best }">
                  <span class="ll-darts">{{ l.darts !== null ? `${l.darts} darts` : 'Leg' }}</span>
                  <span v-if="l.checkout" class="ll-co">ud på <strong>{{ l.checkout }}</strong></span>
                </div>
              </div>
              <div v-else class="ll-none">Ingen vundne legs</div>
            </div>
          </div>
        </section>

        <!-- Visit scores -->
        <section v-if="hasVisits" class="block">
          <h2 class="section-title">RUNDER</h2>
          <div class="bands">
            <div class="band-head">
              <span></span>
              <span v-for="b in BANDS" :key="b.label" class="band-label">{{ b.label }}</span>
            </div>
            <div v-for="p in players" :key="p.key" class="band-row" :style="{ '--c': p.color }">
              <span class="band-name">{{ p.name }}</span>
              <span v-for="(n, i) in p.bands" :key="i" class="band-cell" :class="{ zero: !n }">
                <span class="band-bar" :style="{ height: `${p.visitScores.length ? Math.max(8, (n / maxBand) * 100) : 0}%` }"></span>
                <span class="band-n">{{ n }}</span>
              </span>
            </div>
          </div>
          <div class="curve">
            <svg :viewBox="`0 0 ${curve.w} ${curve.h}`" preserveAspectRatio="none" role="img" aria-label="Score pr. runde">
              <line v-for="y in [60, 100, 140, 180]" :key="y" :x1="0" :x2="curve.w" :y1="curve.y(y)" :y2="curve.y(y)" class="grid" />
              <polyline v-for="p in players" v-show="p.visitScores.length" :key="p.key" :points="curve.points(p.visitScores)" :style="{ stroke: p.color }" class="line" />
            </svg>
            <div class="curve-axis"><span>180</span><span>140</span><span>100</span><span>60</span></div>
          </div>
          <p class="curve-note">Score pr. runde gennem hele kampen.</p>
        </section>
        <p v-else class="old-note">Runde-for-runde data gemmes fra nu af, så nye kampe viser også en fordeling af runderne.</p>

        <button type="button" class="delete" @click="deleteMatch">Slet kamp</button>
      </template>
    </div>
  </div>
</template>

<script>
// One X01 match in detail: result, highlights and side-by-side stats.
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getDatabase, ref as firebaseRef, onValue, remove, update } from 'firebase/database';
import { allPlayers, average, formatNumber, matchPoints } from '@/matchHistory';
import { LEVELS } from '@/ai/dartBot';
import { showConfirm } from '@/dialog';

const BANDS = [
  { label: '0–59', min: 0, max: 59 },
  { label: '60+', min: 60, max: 99 },
  { label: '100+', min: 100, max: 139 },
  { label: '140+', min: 140, max: 179 },
  { label: '180', min: 180, max: 180 },
];
const COLORS = ['var(--p1)', 'var(--p2)', 'var(--p3)', 'var(--p4)', 'var(--p5)', 'var(--p6)'];

export default {
  name: 'MatchPage',
  setup() {
    const route = useRoute();
    const router = useRouter();
    const database = getDatabase();
    const m = ref(null);
    const loading = ref(true);
    const liveId = ref(null);
    const unsubs = [];

    const backQuery = computed(() => {
      const q = { ...route.query };
      delete q.from;
      return q;
    });
    const backLink = computed(() => ({ path: '/historik', query: backQuery.value }));
    const isLive = computed(() => liveId.value && liveId.value === route.params.id);

    const listen = () => {
      unsubs.splice(0).forEach(u => u());
      loading.value = true;
      unsubs.push(onValue(firebaseRef(database, `history/matches/${route.params.id}`), (snap) => {
        m.value = snap.val();
        loading.value = false;
      }, () => { loading.value = false; }));
      unsubs.push(onValue(firebaseRef(database, 'scores/currentMatchId'), (snap) => { liveId.value = snap.val(); }, () => {}));
    };
    onMounted(listen);
    watch(() => route.params.id, (id) => { if (id) listen(); });
    onUnmounted(() => unsubs.forEach(u => u()));

    const isSets = computed(() => Boolean(m.value) && allPlayers(m.value).some(p => typeof p.sets === 'number'));

    // Every player with the numbers the page needs.
    const players = computed(() => {
      if (!m.value) return [];
      return allPlayers(m.value).map((p, i) => {
        const legDarts = p.legDarts || [];
        const checkouts = p.checkouts || [];
        const visitScores = p.visitScores || [];
        const bestLeg = legDarts.length ? Math.min(...legDarts) : null;
        // Legs won in order: darts and checkout (both lists grow one per won leg).
        const n = Math.max(legDarts.length, checkouts.length);
        const legRows = Array.from({ length: n }, (x, k) => ({
          darts: legDarts[k] ?? null,
          checkout: checkouts[k] ?? null,
          best: bestLeg !== null && legDarts[k] === bestLeg,
        }));
        return {
          key: `p${i}`,
          index: i,
          name: (p.name || '').trim() || `Spiller ${i + 1}`,
          color: COLORS[i % COLORS.length],
          raw: p,
          avg: average(p.scored || 0, p.visits || 0),
          legDarts,
          checkouts,
          bestLeg,
          avgLeg: legDarts.length ? legDarts.reduce((a, b) => a + b, 0) / legDarts.length : null,
          coPct: (p.doubleDarts || 0) > 0 ? (checkouts.length / p.doubleDarts) * 100 : null,
          visitScores,
          legRows,
          bands: BANDS.map(b => visitScores.filter(v => v >= b.min && v <= b.max).length),
        };
      });
    });

    // Sides of the result: teams combined, otherwise one per player.
    const sides = computed(() => {
      if (!m.value) return [];
      const ps = players.value;
      let list;
      if (m.value.teams) {
        list = m.value.teams.map((t, i) => {
          const mem = t.map(idx => ps[idx]).filter(Boolean);
          const first = (mem[0] && mem[0].raw) || {};
          return { key: `t${i}`, name: mem.map(x => x.name).join(' & '), color: (mem[0] || {}).color, pts: matchPoints(first), legs: first.legs || 0, shown: isSets.value ? (first.sets || 0) : (first.legs || 0) };
        });
      } else {
        list = ps.map(p => ({ key: p.key, name: p.name, color: p.color, pts: matchPoints(p.raw), legs: p.raw.legs || 0, shown: isSets.value ? (p.raw.sets || 0) : (p.raw.legs || 0) }));
      }
      const top = Math.max(...list.map(x => x.pts));
      const leaders = list.filter(x => x.pts === top).length;
      return list.map(x => ({ ...x, won: x.pts === top && leaders === 1 && top > 0 }));
    });
    const ranked = computed(() => [...sides.value].sort((a, b) => b.pts - a.pts));

    const dateText = computed(() => {
      const ts = m.value && m.value.startedAt;
      if (!ts) return '';
      const d = new Date(ts);
      const day = d.toLocaleDateString('da-DK', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const time = d.toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' });
      return `${day.charAt(0).toUpperCase()}${day.slice(1)} kl. ${time}`;
    });
    const durationText = computed(() => {
      const a = m.value && m.value.startedAt;
      const b = m.value && m.value.updatedAt;
      if (!a || !b || b <= a) return '';
      const min = Math.round((b - a) / 60000);
      if (min < 1) return '';
      return min >= 60 ? `${Math.floor(min / 60)} t ${min % 60} min` : `${min} min`;
    });
    const formatText = computed(() => {
      const x = m.value || {};
      if (x.setsToWin) return `Først til ${x.setsToWin} ${x.setsToWin === 1 ? 'set' : 'sets'}`;
      if (x.legsToWin) return `Først til ${x.legsToWin} ${x.legsToWin === 1 ? 'leg' : 'legs'}`;
      return '';
    });
    const modeText = computed(() => {
      const x = m.value || {};
      if (x.mode === 'ai') return `Mod AI${x.level && LEVELS[x.level] ? ` · ${LEVELS[x.level].name}` : ''}`;
      if (x.mode === 'local') return x.room ? 'Flere telefoner' : (x.teams ? 'Lokalt · hold' : 'Lokalt');
      return 'Online';
    });

    // Best value among players → highlighted cell. `lower` flips the direction.
    const row = (label, values, { fmt = v => (v === null || v === undefined ? '–' : String(v)), lower = false, compare = true, sub = null } = {}) => {
      const real = values.filter(v => v !== null && v !== undefined && (lower || v > 0));
      const best = compare && real.length ? (lower ? Math.min(...real) : Math.max(...real)) : null;
      const unique = real.filter(v => v === best).length < values.length;
      return {
        label,
        cells: values.map((v, i) => ({ text: fmt(v), best: best !== null && unique && v === best, sub: sub ? sub(i) : null })),
      };
    };

    const statRows = computed(() => {
      const ps = players.value;
      const get = (f) => ps.map(f);
      const rows = [
        row('Gennemsnit', get(p => p.avg), { fmt: v => formatNumber(v) }),
        row('Legs vundet', get(p => p.raw.legs || 0)),
      ];
      if (isSets.value) rows.push(row('Sets vundet', get(p => p.raw.sets || 0)));
      rows.push(
        row('180', get(p => p.raw.n180 || 0)),
        row('140+', get(p => p.raw.n140 || 0)),
        row('100+', get(p => p.raw.n100 || 0)),
        row('Højeste score', get(p => p.raw.highScore || 0)),
        row('Højeste checkout', get(p => p.raw.highestCheckout || 0), { fmt: v => (v ? String(v) : '–') }),
        row('Checkout %', get(p => p.coPct), {
          fmt: v => (v === null ? '–' : `${Math.round(v)}%`),
          sub: i => ((ps[i].raw.doubleDarts || 0) > 0 ? `${ps[i].checkouts.length}/${ps[i].raw.doubleDarts}` : null),
        }),
        row('Bedste leg', get(p => p.bestLeg), { fmt: v => (v === null ? '–' : `${v} darts`), lower: true }),
        row('Darts pr. vundet leg', get(p => p.avgLeg), { fmt: v => formatNumber(v), lower: true }),
        row('Runder', get(p => p.raw.visits || 0), { compare: false }),
        row('Point i alt', get(p => p.raw.scored || 0), { compare: false }),
      );
      return rows;
    });

    const highlights = computed(() => {
      const ps = players.value;
      const out = [];
      const pick = (f, lower) => {
        let best = null;
        for (const p of ps) {
          const v = f(p);
          if (v === null || v === undefined || v === 0) continue;
          if (!best || (lower ? v < best.v : v > best.v)) best = { v, p };
        }
        return best;
      };
      const avg = pick(p => p.avg);
      if (avg) out.push({ label: 'Bedste gns.', value: formatNumber(avg.v), who: avg.p.name, color: avg.p.color });
      const co = pick(p => p.raw.highestCheckout || 0);
      if (co) out.push({ label: 'Højeste checkout', value: co.v, who: co.p.name, color: co.p.color, gold: true });
      const leg = pick(p => p.bestLeg, true);
      if (leg) out.push({ label: 'Bedste leg', value: `${leg.v} darts`, who: leg.p.name, color: leg.p.color });
      const hs = pick(p => p.raw.highScore || 0);
      if (hs) out.push({ label: 'Højeste score', value: hs.v, who: hs.p.name, color: hs.p.color });
      return out;
    });

    const hasVisits = computed(() => players.value.some(p => p.visitScores.length));
    const maxBand = computed(() => Math.max(1, ...players.value.flatMap(p => p.bands)));
    const curve = computed(() => {
      const w = 320;
      const h = 120;
      const n = Math.max(2, ...players.value.map(p => p.visitScores.length));
      const y = v => h - (Math.min(180, v) / 180) * (h - 6) - 3;
      return {
        w, h, y,
        points: (list) => list.map((v, i) => `${((i / (n - 1)) * w).toFixed(1)},${y(v).toFixed(1)}`).join(' '),
      };
    });

    const deleteMatch = async () => {
      const label = sides.value.map(s => `${s.name} ${s.shown}`).join(' – ');
      if (!(await showConfirm(`${label}, ${dateText.value}.`, { title: 'Slet kamp?', confirmText: 'Slet', danger: true }))) return;
      if (isLive.value) await update(firebaseRef(database, 'scores'), { currentMatchId: null, matchStartedAt: null });
      await remove(firebaseRef(database, `history/matches/${route.params.id}`));
      router.replace(backLink.value);
    };

    return {
      BANDS, m, loading, isLive, backLink, players, sides, ranked, isSets, dateText, durationText, formatText, modeText,
      statRows, highlights, hasVisits, maxBand, curve, deleteMatch,
    };
  },
};
</script>

<style scoped>
.match-page {
  color: var(--text);
  font-family: 'Barlow', system-ui, sans-serif;
  padding: 16px 16px 40px;
  box-sizing: border-box;
}

.match-page *,
.match-page *::before,
.match-page *::after {
  box-sizing: border-box;
}

.wrap {
  max-width: 560px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
}

.page-title {
  margin: 0;
  font-family: var(--display);
  font-weight: 800;
  font-size: 26px;
  letter-spacing: 0.04em;
}

.icon-link {
  width: 40px;
  height: 40px;
  border-radius: 999px;
  border: 1px solid var(--line);
  color: var(--muted);
  display: flex;
  align-items: center;
  justify-content: center;
}

.live-tag {
  margin-left: auto;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 4px 8px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--on-accent);
}

.empty {
  color: var(--muted);
  text-align: center;
  padding: 40px 0;
}

.empty-link {
  color: var(--accent);
  font-weight: 600;
}

.meta {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.meta-date {
  font-size: 15px;
  color: var(--soft);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  font-size: 13px;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--surface);
  color: var(--text);
}

.chip.soft {
  color: var(--muted);
}

/* Result */
.result {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.res-side {
  background: var(--surface);
  border-radius: 16px;
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  border-top: 4px solid var(--c);
  min-width: 0;
}

.res-side.right {
  align-items: flex-end;
  text-align: right;
}

.res-name {
  font-family: var(--display);
  font-weight: 800;
  font-size: 20px;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.res-score {
  font-family: var(--display);
  font-weight: 800;
  font-size: 64px;
  line-height: 1;
  color: var(--muted);
}

.res-side.won .res-score {
  color: var(--text);
}

.res-tag {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--c);
}

.res-mid {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -30%);
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: none;
}

.res-dash {
  font-family: var(--display);
  font-size: 32px;
  color: var(--muted);
  line-height: 1;
}

.res-unit {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--muted);
}

.result-multi {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.rm-row {
  display: grid;
  grid-template-columns: 28px 1fr auto;
  align-items: center;
  gap: 10px;
  background: var(--surface);
  border-radius: 12px;
  padding: 10px 14px;
  border-left: 4px solid var(--c);
}

.rm-rank {
  font-family: var(--display);
  font-weight: 800;
  color: var(--muted);
}

.rm-name {
  font-weight: 700;
  font-size: 17px;
}

.rm-row.won .rm-name::after {
  content: ' · VINDER';
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--c);
}

.rm-score {
  font-family: var(--display);
  font-weight: 800;
  font-size: 26px;
}

.rm-score small {
  font-size: 12px;
  color: var(--muted);
}

.legs-note {
  margin: -12px 0 0;
  font-size: 13px;
  color: var(--muted);
  text-align: center;
}

.block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-title {
  margin: 0;
  font-family: var(--display);
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.14em;
  color: var(--muted);
}

/* Highlights */
.highs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.high {
  background: var(--surface);
  border-radius: 14px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.high-label {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted);
  text-transform: uppercase;
}

.high-value {
  font-family: var(--display);
  font-weight: 800;
  font-size: 30px;
  line-height: 1;
}

.high-value.gold {
  color: var(--gold-text);
}

.high-who {
  font-size: 13px;
  font-weight: 600;
  color: var(--c);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Stats table */
.table-scroll {
  overflow-x: auto;
  background: var(--surface);
  border-radius: 14px;
}

.stats {
  width: 100%;
  border-collapse: collapse;
  font-size: 15px;
}

.stats th,
.stats td {
  padding: 9px 12px;
  text-align: right;
  white-space: nowrap;
}

.stats th {
  font-family: var(--display);
  font-weight: 800;
  font-size: 15px;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  border-bottom: 1px solid var(--line);
}

.th-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--c);
  margin-right: 6px;
  vertical-align: middle;
}

.stats td.row-label {
  text-align: left;
  color: var(--muted);
  font-size: 14px;
}

.stats tbody tr + tr td {
  border-top: 1px solid color-mix(in srgb, var(--line) 60%, transparent);
}

.stats td {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.stats td.best {
  color: var(--accent);
  font-weight: 800;
}

.cell-sub {
  display: block;
  font-size: 11px;
  font-weight: 500;
  color: var(--muted);
}

/* Legs list */
.legs-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
}

.ll-player {
  background: var(--surface);
  border-radius: 14px;
  padding: 12px 14px;
  border-top: 3px solid var(--c);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ll-name {
  font-family: var(--display);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.ll-rows {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ll-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 14px;
  padding: 4px 8px;
  border-radius: 8px;
  background: var(--bg);
}

.ll-row.best {
  box-shadow: inset 0 0 0 1.5px var(--c);
}

.ll-darts {
  font-weight: 700;
}

.ll-co {
  color: var(--muted);
}

.ll-co strong {
  color: var(--gold-text);
}

.ll-none {
  font-size: 13px;
  color: var(--muted);
}

/* Score bands */
.bands {
  background: var(--surface);
  border-radius: 14px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.band-head,
.band-row {
  display: grid;
  grid-template-columns: minmax(70px, 1.2fr) repeat(5, 1fr);
  gap: 6px;
  align-items: end;
}

.band-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--muted);
  text-align: center;
}

.band-name {
  font-weight: 700;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  align-self: center;
}

.band-cell {
  position: relative;
  height: 46px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.band-bar {
  position: absolute;
  left: 18%;
  right: 18%;
  bottom: 0;
  border-radius: 5px 5px 2px 2px;
  background: var(--c);
  opacity: 0.85;
}

.band-cell.zero .band-bar {
  opacity: 0.2;
}

.band-n {
  position: relative;
  font-weight: 800;
  font-size: 14px;
  color: var(--on-accent);
  padding-bottom: 2px;
}

.band-cell.zero .band-n {
  color: var(--muted);
}

.curve {
  position: relative;
  background: var(--surface);
  border-radius: 14px;
  padding: 12px 36px 12px 12px;
}

.curve svg {
  width: 100%;
  height: 140px;
  display: block;
}

.curve .grid {
  stroke: var(--line);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}

.curve .line {
  fill: none;
  stroke-width: 2;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}

.curve-axis {
  position: absolute;
  right: 8px;
  top: 12px;
  height: 140px;
  font-size: 10px;
  color: var(--muted);
}

.curve-axis span {
  position: absolute;
  right: 0;
  transform: translateY(-50%);
}

.curve-axis span:nth-child(1) { top: 2.5%; }
.curve-axis span:nth-child(2) { top: 23.6%; }
.curve-axis span:nth-child(3) { top: 44.7%; }
.curve-axis span:nth-child(4) { top: 65.8%; }

.curve-note,
.old-note {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}

.delete {
  align-self: center;
  margin-top: 8px;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--muted);
  border-radius: 999px;
  padding: 10px 18px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
</style>
