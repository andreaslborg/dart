<template>
  <div class="history">
    <div class="wrap">
      <header class="topbar">
        <router-link :to="backLink" class="icon-link" aria-label="Tilbage til scoreboard" title="Tilbage">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
        </router-link>
        <div class="brand">
          <svg width="30" height="30" viewBox="0 0 48 48" aria-hidden="true">
            <rect x="0" y="0" width="48" height="48" rx="12" fill="#5B95FF" />
            <path d="M15 10v28M15 10h10a7 7 0 0 1 0 14H15M15 24h12a7 7 0 0 1 0 14H15" fill="none" stroke="#0E0F12" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="25" cy="17" r="2.6" fill="#0E0F12" />
          </svg>
          <h1 class="page-title">HISTORIK</h1>
        </div>
        <div class="spacer"></div>
      </header>

      <p v-if="loading" class="empty">Henter kampe…</p>

      <div v-else-if="matches.length === 0 && cricketMatches.length === 0" class="empty-card">
        <h2>Ingen kampe endnu</h2>
        <p>En kamp gemmes automatisk, så snart det første leg er vundet. Tryk "Ny kamp" for at afslutte en kamp og starte en ny.</p>
      </div>

      <template v-else>
        <div class="tabs" role="tablist" aria-label="Visning">
          <button v-if="matches.length" type="button" role="tab" :aria-selected="tab === 'overview' ? 'true' : 'false'" :class="{ selected: tab === 'overview' }" @click="tab = 'overview'">Overblik</button>
          <button v-if="matches.length" type="button" role="tab" :aria-selected="tab === 'player' ? 'true' : 'false'" :class="{ selected: tab === 'player' }" @click="tab = 'player'">Spiller</button>
          <button v-if="cricketMatches.length" type="button" role="tab" :aria-selected="tab === 'cricket' ? 'true' : 'false'" :class="{ selected: tab === 'cricket' }" @click="tab = 'cricket'">Andre spil</button>
        </div>

        <!-- ================= CRICKET ================= -->
        <template v-if="tab === 'cricket'">
          <div v-if="otherFamilies.length > 1" class="tabs games-filter" role="tablist" aria-label="Spil">
            <button
              v-for="f in otherFamilies" :key="f" type="button" role="tab"
              :aria-selected="otherFamily === f ? 'true' : 'false'" :class="{ selected: otherFamily === f }" @click="otherGame = f"
            >{{ familyNames[f] }}</button>
          </div>
          <section class="block">
            <h2 class="section-title">{{ familyNames[otherFamily].toUpperCase() }} · STILLING</h2>
            <div class="c-table">
              <div class="c-row c-head">
                <span>Spiller</span><span>Kampe</span><span>Sejre</span><span>{{ familyStat[otherFamily] }}</span>
              </div>
              <div v-for="r in cricketTable" :key="r.name" class="c-row">
                <span class="c-name">{{ r.name }}</span><span>{{ r.matches }}</span><span>{{ r.wins }}</span><span>{{ r.mpr }}</span>
              </div>
            </div>
          </section>
          <section class="block">
            <h2 class="section-title">{{ familyNames[otherFamily].toUpperCase() }} · KAMPE</h2>
            <ul class="matches">
              <li v-for="m in familyMatches" :key="m.id" class="match">
                <div class="match-head">
                  <span class="match-date">{{ formatDate(m.startedAt) }} · {{ cricketModeLabel(m) }}</span>
                  <span class="match-tools">
                    <button type="button" class="delete" :aria-label="'Slet cricket-kamp ' + formatDate(m.startedAt)" @click="deleteCricket(m)">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /></svg>
                      Slet
                    </button>
                  </span>
                </div>
                <ul class="multi-body">
                  <li v-for="p in m.list" :key="p.key" :class="{ won: p.won }">
                    <span class="ms-name">{{ p.name }}</span>
                    <span class="ms-avg">{{ familyStat[otherFamily] }} {{ p.mpr }}</span>
                    <span class="ms-legs">{{ p.legs }}</span>
                  </li>
                </ul>
              </li>
            </ul>
          </section>
        </template>

        <!-- ================= PLAYER ================= -->
        <template v-else-if="tab === 'player'">
          <section class="block">
            <label class="picker-field">
              <span class="sr-only">Vælg spiller</span>
              <select v-model="profileName" @change="onProfilePick">
                <option v-for="n in names" :key="'p-' + n" :value="n">{{ n }}</option>
              </select>
            </label>
            <div class="tiles">
              <component :is="t.id ? 'router-link' : 'div'" v-for="t in tiles" :key="t.label" class="tile" :class="{ linked: t.id }" :to="t.id ? matchLink(t.id) : undefined">
                <span class="tile-value" :class="{ gold: t.gold }">{{ t.value }}</span>
                <span class="tile-label">{{ t.label }}<span v-if="t.id" class="go" aria-hidden="true">›</span></span>
              </component>
            </div>
          </section>

          <section class="block">
            <div class="chart-head">
              <h2 class="section-title">UDVIKLING</h2>
              <div class="seg-small" role="group" aria-label="Vis">
                <button type="button" :class="{ selected: metric === 'avg' }" :aria-pressed="metric === 'avg' ? 'true' : 'false'" @click="metric = 'avg'">Gennemsnit</button>
                <button type="button" :class="{ selected: metric === 'co' }" :aria-pressed="metric === 'co' ? 'true' : 'false'" @click="metric = 'co'">Checkout %</button>
              </div>
            </div>
            <div class="card chart-card">
              <PlayerChart v-if="chartPoints.length >= 2" :points="chartPoints" :title="metric === 'avg' ? 'Gennemsnit pr. kamp' : 'Checkout % pr. kamp'" :suffix="metric === 'co' ? '%' : ''" />
              <p v-else class="chart-empty">{{ metric === 'co' ? 'Checkout % kræver mindst 2 kampe, hvor der er svaret på darts på double.' : 'Spil mindst 2 kampe for at se en graf.' }}</p>
            </div>
          </section>

          <section class="block">
            <h2 class="section-title">BADGES <span class="count">{{ earnedCount }}/{{ badges.length }}</span></h2>
            <div class="badges">
              <div v-for="b in badges" :key="b.id" class="badge" :class="{ earned: b.earned }">
                <span class="badge-icon">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="iconPaths[b.icon]" /></svg>
                </span>
                <span class="badge-text">
                  <span class="badge-name">{{ b.name }}</span>
                  <span class="badge-desc">{{ b.desc }}</span>
                  <span v-if="b.earned && b.date" class="badge-date">Opnået {{ formatDate(b.date) }}</span>
                  <span v-else-if="b.progress" class="badge-progress">
                    <span class="bar"><span :style="{ width: (b.progress.have / b.progress.need * 100) + '%' }"></span></span>
                    {{ b.progress.have }}/{{ b.progress.need }}
                  </span>
                </span>
              </div>
            </div>
          </section>

          <section class="block">
            <h2 class="section-title">KAMPE</h2>
            <ul class="matches">
              <li v-for="e in profileListNewest" :key="'pm-' + e.id" class="match linked" role="link" tabindex="0" @click="openMatch(e.id)" @keydown.enter="openMatch(e.id)">
                <div class="match-head">
                  <span class="match-date">{{ formatDate(e.date) }} · {{ e.startScore }}</span>
                  <span class="result-tag" :class="e.result">{{ e.result === 'win' ? 'SEJR' : (e.result === 'loss' ? 'TAB' : 'UAFGJORT') }}</span>
                </div>
                <div class="match-body">
                  <div class="match-player won">
                    <span class="mp-name">{{ e.me.name }}</span>
                    <span class="mp-avg">AVG {{ formatNumber(e.avg) }}</span>
                  </div>
                  <div class="match-legs">
                    <span :class="{ lead: e.result === 'win' }">{{ e.sets ? e.sets[0] : e.myLegs }}</span>
                    <span class="dash">–</span>
                    <span :class="{ lead: e.result === 'loss' }">{{ e.sets ? e.sets[1] : e.oppLegs }}</span>
                    <small v-if="e.sets" class="sets-tag">SETS</small>
                  </div>
                  <div class="match-player right">
                    <span class="mp-name">{{ e.oppName }}</span>
                    <span class="mp-avg">AVG {{ formatNumber(average(e.opp.scored, e.opp.visits)) }}</span>
                  </div>
                </div>
              </li>
            </ul>
          </section>
        </template>

        <!-- ================= OVERVIEW ================= -->
        <template v-else>
        <!-- Head-to-head -->
        <section class="block">
          <h2 class="section-title">HEAD-TO-HEAD</h2>
          <div class="h2h-pickers">
            <label class="picker-field">
              <span class="sr-only">Spiller A</span>
              <select v-model="playerA">
                <option v-for="n in names" :key="'a-' + n" :value="n">{{ n }}</option>
              </select>
            </label>
            <span class="vs">VS</span>
            <label class="picker-field">
              <span class="sr-only">Spiller B</span>
              <select v-model="playerB">
                <option v-for="n in names" :key="'b-' + n" :value="n">{{ n }}</option>
              </select>
            </label>
          </div>

          <div v-if="h2h.matches.length === 0" class="empty-card small">
            <p>{{ playerA }} og {{ playerB }} har ikke spillet mod hinanden endnu.</p>
          </div>

          <div v-else class="card">
            <div class="h2h-score">
              <div class="h2h-side">
                <div class="h2h-name">{{ playerA }}</div>
                <div class="h2h-big" :class="{ lead: h2h.a.matchWins > h2h.b.matchWins }">{{ h2h.a.matchWins }}</div>
              </div>
              <div class="h2h-mid">
                <div class="h2h-label">KAMPE</div>
                <div class="h2h-dash">–</div>
                <div v-if="h2h.draws" class="h2h-draws">{{ h2h.draws }} uafgjort</div>
              </div>
              <div class="h2h-side right">
                <div class="h2h-name">{{ playerB }}</div>
                <div class="h2h-big" :class="{ lead: h2h.b.matchWins > h2h.a.matchWins }">{{ h2h.b.matchWins }}</div>
              </div>
            </div>

            <div class="rows">
              <div v-for="row in h2hRows" :key="row.label" class="row">
                <span :class="{ win: row.winner === 'a' }">{{ row.a }}</span>
                <span class="row-label">{{ row.label }}</span>
                <span :class="{ win: row.winner === 'b' }">{{ row.b }}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Records -->
        <section class="block">
          <h2 class="section-title">REKORDER</h2>
          <div class="records">
            <component :is="r.id ? 'router-link' : 'div'" v-for="r in recordCards" :key="r.label" class="record" :class="{ linked: r.id }" :to="r.id ? matchLink(r.id) : undefined">
              <div class="record-label">{{ r.label }}</div>
              <div class="record-value" :class="{ gold: r.gold }">{{ r.value }}</div>
              <div class="record-who">{{ r.who }}<span v-if="r.id" class="go" aria-hidden="true"> ›</span></div>
            </component>
          </div>
        </section>

        <!-- Match list -->
        <section class="block">
          <h2 class="section-title">KAMPE</h2>
          <ul class="matches">
            <li v-for="m in matches" :key="m.id" class="match linked" role="link" tabindex="0" @click="openMatch(m.id)" @keydown.enter="openMatch(m.id)">
              <div class="match-head">
                <span class="match-date">{{ formatDate(m.startedAt) }} · {{ m.startScore || 501 }}<template v-if="m.mode === 'local'"> · {{ m.teams ? 'Hold' : 'Lokalt' }}</template></span>
                <span class="match-tools">
                  <span v-if="m.id === currentMatchId" class="live-tag">I GANG</span>
                  <button type="button" class="delete" :aria-label="'Slet kamp ' + formatDate(m.startedAt)" @click.stop="deleteMatch(m)">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /></svg>
                    Slet
                  </button>
                </span>
              </div>
              <!-- 3-4 players or teams: one row per side, most legs first -->
              <ul v-if="!isOneVsOne(m)" class="multi-body">
                <li v-for="side in matchSides(m)" :key="side.key" :class="{ won: side.won }">
                  <span class="ms-name">{{ side.name }}</span>
                  <span class="ms-avg">AVG {{ formatNumber(side.avg) }}</span>
                  <span class="ms-legs">{{ side.shown }}<small v-if="side.isSets" class="sets-tag">S</small></span>
                </li>
              </ul>
              <div v-else class="match-body">
                <div class="match-player" :class="{ won: matchPoints(m.players.p1) > matchPoints(m.players.p2) }">
                  <span class="mp-name">{{ m.players.p1.name }}</span>
                  <span class="mp-avg">AVG {{ formatNumber(average(m.players.p1.scored, m.players.p1.visits)) }}</span>
                </div>
                <div class="match-legs">
                  <span :class="{ lead: matchPoints(m.players.p1) > matchPoints(m.players.p2) }">{{ shownScore(m.players.p1) }}</span>
                  <span class="dash">–</span>
                  <span :class="{ lead: matchPoints(m.players.p2) > matchPoints(m.players.p1) }">{{ shownScore(m.players.p2) }}</span>
                  <small v-if="typeof m.players.p1.sets === 'number'" class="sets-tag">SETS</small>
                </div>
                <div class="match-player right" :class="{ won: matchPoints(m.players.p2) > matchPoints(m.players.p1) }">
                  <span class="mp-name">{{ m.players.p2.name }}</span>
                  <span class="mp-avg">AVG {{ formatNumber(average(m.players.p2.scored, m.players.p2.visits)) }}</span>
                </div>
              </div>
            </li>
          </ul>
          <button type="button" class="delete-all" @click="deleteAll">Slet alle kampe</button>
        </section>
        </template>
      </template>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getDatabase, ref as firebaseRef, onValue, remove, update } from 'firebase/database';
import {
  matchList, playerNames, headToHead, records, average, formatNumber, formatPct, formatDate, normalizeName,
  playerMatches, playerSummary, computeBadges, allPlayers, isOneVsOne, matchPoints,
} from '@/matchHistory';

// The number shown for a player: sets in a sets match, otherwise legs.
const shownScore = (p) => (typeof (p && p.sets) === 'number' ? p.sets : ((p && p.legs) || 0));
import { showConfirm } from '@/dialog';
import { local } from '@/settings';
import PlayerChart from '@/components/PlayerChart.vue';

const ICON_PATHS = {
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z',
  flame: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 2 3 0-3 1-5 1-7z',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
  chart: 'M4 20V10M10 20V4M16 20v-7M2 20h20',
  target: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
  crown: 'M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8z',
  clock: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 2',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9L12 3z',
  bot: 'M5 8h14v11H5zM12 4v4M9 13h.01M15 13h.01M10 16h4',
  calendar: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
  medal: 'M8 3l2.5 6M16 3l-2.5 6M6 15a6 6 0 1 0 12 0a6 6 0 1 0-12 0M12 13v4',
};

export default {
  components: { PlayerChart },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const database = getDatabase();
    const tab = ref('overview');
    const metric = ref('avg');
    const profileName = ref('');
    const loading = ref(true);
    const raw = ref(null);
    const currentMatchId = ref(null);
    const scoreboardNames = ref([]);
    const playerA = ref('');
    const playerB = ref('');
    const unsubscribers = [];

    const backLink = computed(() => ({ path: '/', query: route.query }));
    const matches = computed(() => matchList(raw.value));

    // ---- cricket (stored separately under history/cricket)
    const rawCricket = ref(null);
    const fmtMpr = (marks, visits) => (visits ? (marks / visits).toFixed(2) : '–');
    // Shanghai and Around the Clock are stored here too (field `game`).
    const familyOf = (m) => (['shanghai', 'atc', 'walk', 'bobs'].includes(m.game) ? m.game : 'cricket');
    const familyNames = { cricket: 'Cricket', shanghai: 'Shanghai', atc: 'Around the Clock', walk: '11 til 6', bobs: "Bob's 27" };
    const familyStat = { cricket: 'MPR', shanghai: 'Pr. runde', atc: 'Træf', walk: 'Træf', bobs: 'Double-%' };
    const statFor = (fam, r) => {
      if (fam === 'shanghai') return r.visits ? (r.given / r.visits).toFixed(1) : '–';
      if (fam === 'atc' || fam === 'walk' || fam === 'bobs') return r.darts ? `${Math.round((r.marks / r.darts) * 100)}%` : '–';
      return fmtMpr(r.marks, r.visits);
    };
    const cricketMatches = computed(() => Object.entries(rawCricket.value || {})
      .map(([id, m]) => {
        const ps = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'].map(k => (m.players || {})[k]).filter(Boolean);
        const top = Math.max(0, ...ps.map(p => p.legs || 0));
        const leaders = ps.filter(p => (p.legs || 0) === top).length;
        const list = ps.map((p, i) => ({
          key: `p${i}`, name: p.name, legs: p.legs || 0, marks: p.marks || 0, visits: p.visits || 0,
          given: p.given || 0, darts: p.darts || 0,
          mpr: statFor(familyOf(m), { marks: p.marks || 0, visits: p.visits || 0, given: p.given || 0, darts: p.darts || 0 }), won: top > 0 && (p.legs || 0) === top && leaders === 1,
        })).sort((a, b) => b.legs - a.legs);
        return { ...m, id, list };
      })
      .filter(m => m.list.length)
      .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0)));
    const otherGame = ref('cricket');
    const otherFamilies = computed(() => ['cricket', 'shanghai', 'atc', 'walk', 'bobs'].filter(f => cricketMatches.value.some(m => familyOf(m) === f)));
    const otherFamily = computed(() => (otherFamilies.value.includes(otherGame.value) ? otherGame.value : (otherFamilies.value[0] || 'cricket')));
    const familyMatches = computed(() => cricketMatches.value.filter(m => familyOf(m) === otherFamily.value));
    const cricketTable = computed(() => {
      const by = new Map();
      familyMatches.value.forEach((m) => {
        m.list.forEach((p) => {
          const k = normalizeName(p.name);
          const r = by.get(k) || { name: p.name, matches: 0, wins: 0, marks: 0, visits: 0, given: 0, darts: 0 };
          r.matches += 1;
          if (p.won) r.wins += 1;
          r.marks += p.marks;
          r.visits += p.visits;
          r.given += p.given;
          r.darts += p.darts;
          by.set(k, r);
        });
      });
      return [...by.values()]
        .map(r => ({ ...r, mpr: statFor(otherFamily.value, r) }))
        .sort((a, b) => (b.wins - a.wins) || (b.matches - a.matches));
    });
    const cricketModeLabel = (m) => {
      const mode = { local: 'Lokalt', ai: 'Mod AI', online: 'Online', room: 'Flere telefoner' }[m.mode] || 'Cricket';
      if (m.game === 'shanghai') return `Shanghai · ${mode} · ${m.rounds || 7} runder`;
      if (m.game === 'bobs') return `Bob's 27 · ${mode}${{ noout: ' · alle runder', half: ' · halv straf' }[m.bobsMode] || ''}`;
      if (m.game === 'walk') return `${m.arc ? '11 til 6 rundt' : (m.reverse ? '6 til 11' : '11 til 6')} · ${mode}`;
      if (m.game === 'atc') return `Around the Clock · ${mode}${m.doubles ? ' · kun doubles' : (m.skip ? ' · springer' : '')}`;
      const kind = m.variant === 'standard' ? 'Cricket' : 'Cut-throat';
      return `${kind} · ${mode}${m.order === 'strict' ? ' · 20→15' : ''}`;
    };
    const deleteCricket = async (m) => {
      const label = m.list.map(p => `${p.name} ${p.legs}`).join(', ');
      if (await showConfirm(`${label}, ${formatDate(m.startedAt)}.`, { title: 'Slet kamp?', confirmText: 'Slet', danger: true })) {
        remove(firebaseRef(database, `history/cricket/${m.id}`));
      }
    };
    watch([matches, cricketMatches], () => {
      if (!matches.value.length && cricketMatches.value.length) tab.value = 'cricket';
    });
    const names = computed(() => playerNames(matches.value));

    // Default the head-to-head to the two players on the scoreboard, else the
    // pair from the most recent match.
    const pickDefaults = () => {
      if (playerA.value && playerB.value) return;
      const list = names.value;
      const find = (n) => list.find(x => normalizeName(x) === normalizeName(n));
      const [s1, s2] = scoreboardNames.value.map(find);
      if (s1 && s2 && s1 !== s2) {
        playerA.value = s1;
        playerB.value = s2;
      } else if (matches.value.length) {
        playerA.value = find(matches.value[0].players.p1.name) || list[0] || '';
        playerB.value = find(matches.value[0].players.p2.name) || list[1] || '';
      }
    };
    watch([names, scoreboardNames], pickDefaults);

    const h2h = computed(() => headToHead(matches.value, playerA.value, playerB.value));

    // ---- player profile
    // Keep re-picking the default until the user chooses a player themselves,
    // because history and scoreboard names can arrive in either order.
    let profilePickedByUser = false;
    watch([names, scoreboardNames], () => {
      if (profilePickedByUser && names.value.includes(profileName.value)) return;
      const find = (n) => names.value.find(x => normalizeName(x) === normalizeName(n));
      const seatName = local.seat ? scoreboardNames.value[local.seat - 1] : '';
      profileName.value = find(local.name) || find(seatName) || find(scoreboardNames.value[0]) || names.value[0] || '';
    }, { immediate: true });

    const onProfilePick = () => { profilePickedByUser = true; };
    const profileList = computed(() => playerMatches(matches.value, profileName.value));
    const profileListNewest = computed(() => [...profileList.value].reverse());
    const summary = computed(() => playerSummary(profileList.value));
    const badges = computed(() => computeBadges(profileList.value));
    const earnedCount = computed(() => badges.value.filter(b => b.earned).length);

    const tiles = computed(() => {
      const s = summary.value;
      return [
        { label: 'Kampe', value: s.matches },
        { label: 'Sejre', value: s.matches ? `${s.wins} (${s.winPct}%)` : '–' },
        { label: 'Gennemsnit', value: formatNumber(s.average) },
        { label: 'Bedste kamp', value: formatNumber(s.bestAverage), id: s.ids.bestAverage },
        { label: '180', value: s.n180 },
        { label: 'Checkout %', value: formatPct(s.checkouts, s.doubleDarts) },
        { label: 'Højeste checkout', value: s.highestCheckout || '–', gold: true, id: s.ids.highestCheckout },
        { label: 'Bedste leg (501)', value: s.bestLeg !== null ? `${s.bestLeg} darts` : '–', id: s.ids.bestLeg },
      ];
    });

    const chartPoints = computed(() => profileList.value
      .map(e => ({
        y: metric.value === 'avg' ? e.avg : e.checkoutPct,
        label: formatDate(e.date),
        sub: `${e.result === 'win' ? 'Sejr' : (e.result === 'loss' ? 'Tab' : 'Uafgjort')} ${e.sets ? `${e.sets[0]}–${e.sets[1]} i sets` : `${e.myLegs}–${e.oppLegs}`} mod ${e.oppName}`,
      }))
      .filter(p => p.y !== null && p.y !== undefined && !Number.isNaN(p.y))
      .map(p => ({ ...p, y: Math.round(p.y * 10) / 10 })));

    const h2hRows = computed(() => {
      const { a, b } = h2h.value;
      const avgA = average(a.scored, a.visits);
      const avgB = average(b.scored, b.visits);
      const pctA = a.doubleDarts > 0 ? a.checkouts / a.doubleDarts : null;
      const pctB = b.doubleDarts > 0 ? b.checkouts / b.doubleDarts : null;
      const higher = (x, y) => (x === null || y === null || x === y ? null : (x > y ? 'a' : 'b'));
      const lower = (x, y) => (x === null || y === null || x === y ? null : (x < y ? 'a' : 'b'));
      return [
        { label: 'Legs vundet', a: a.legs, b: b.legs, winner: higher(a.legs, b.legs) },
        { label: 'Gennemsnit', a: formatNumber(avgA), b: formatNumber(avgB), winner: higher(avgA, avgB) },
        { label: '180', a: a.n180, b: b.n180, winner: higher(a.n180, b.n180) },
        { label: '140+', a: a.n140, b: b.n140, winner: higher(a.n140, b.n140) },
        { label: '100+', a: a.n100, b: b.n100, winner: higher(a.n100, b.n100) },
        { label: 'Højeste score', a: a.highScore || '–', b: b.highScore || '–', winner: higher(a.highScore, b.highScore) },
        { label: 'Højeste checkout', a: a.highestCheckout || '–', b: b.highestCheckout || '–', winner: higher(a.highestCheckout, b.highestCheckout) },
        { label: 'Checkout %', a: formatPct(a.checkouts, a.doubleDarts), b: formatPct(b.checkouts, b.doubleDarts), winner: higher(pctA, pctB) },
        { label: 'Bedste leg (501)', a: a.bestLeg !== null ? `${a.bestLeg} darts` : '–', b: b.bestLeg !== null ? `${b.bestLeg} darts` : '–', winner: lower(a.bestLeg, b.bestLeg) },
      ];
    });

    const recordCards = computed(() => {
      const r = records(matches.value);
      const who = (rec) => (rec ? `${rec.name} · ${formatDate(rec.date)}` : 'Ingen endnu');
      return [
        { label: 'Højeste checkout', value: r.highestCheckout ? r.highestCheckout.value : '–', who: who(r.highestCheckout), gold: true, id: r.highestCheckout && r.highestCheckout.id },
        { label: 'Bedste leg (501)', value: r.bestLeg ? `${r.bestLeg.value} darts` : '–', who: who(r.bestLeg), id: r.bestLeg && r.bestLeg.id },
        { label: 'Højeste kampgns.', value: r.bestAverage ? formatNumber(r.bestAverage.value) : '–', who: who(r.bestAverage), id: r.bestAverage && r.bestAverage.id },
        { label: 'Flest 180 i en kamp', value: r.most180 ? r.most180.value : '–', who: who(r.most180), id: r.most180 && r.most180.id },
      ];
    });

    // Forget the running match id so the scoreboard doesn't write it back.
    const detachCurrentMatch = () => update(firebaseRef(database, 'scores'), { currentMatchId: null, matchStartedAt: null });

    // Sides of a multi-player match for the list: teams are combined.
    const matchSides = (m) => {
      const players = allPlayers(m);
      let sides;
      if (m.teams) {
        sides = m.teams.map((t, i) => {
          const ps = t.map(idx => players[idx]).filter(Boolean);
          const scored = ps.reduce((a, p) => a + (p.scored || 0), 0);
          const visits = ps.reduce((a, p) => a + (p.visits || 0), 0);
          return { key: `t${i}`, name: ps.map(p => p.name).join(' & '), legs: (ps[0] && ps[0].legs) || 0, pts: matchPoints(ps[0]), shown: shownScore(ps[0] || {}), isSets: typeof (ps[0] || {}).sets === 'number', avg: average(scored, visits) };
        });
      } else {
        sides = players.map((p, i) => ({ key: `p${i}`, name: p.name, legs: p.legs || 0, pts: matchPoints(p), shown: shownScore(p), isSets: typeof p.sets === 'number', avg: average(p.scored || 0, p.visits || 0) }));
      }
      const top = Math.max(...sides.map(x => x.pts));
      const leaders = sides.filter(x => x.pts === top).length;
      return sides.map(x => ({ ...x, won: x.pts === top && leaders === 1 })).sort((a, b) => b.pts - a.pts);
    };

    // The match page keeps the query (seat etc.) so "back" lands here again.
    const matchLink = (id) => ({ path: `/kamp/${id}`, query: route.query });
    const openMatch = (id) => { if (id) router.push(matchLink(id)); };

    const deleteMatch = async (m) => {
      const label = isOneVsOne(m)
        ? `${m.players.p1.name} ${shownScore(m.players.p1)}–${shownScore(m.players.p2)} ${m.players.p2.name}`
        : matchSides(m).map(x => `${x.name} ${x.shown}`).join(', ');
      const live = m.id === currentMatchId.value;
      const extra = live ? '\n\nKampen er i gang. Den bliver gemt igen som en ny kamp, når næste leg er vundet.' : '';
      if (await showConfirm(`${label}, ${formatDate(m.startedAt)}.${extra}`, { title: 'Slet kamp?', confirmText: 'Slet', danger: true })) {
        if (live) detachCurrentMatch();
        remove(firebaseRef(database, `history/matches/${m.id}`));
      }
    };

    const deleteAll = async () => {
      const n = matches.value.length;
      if (await showConfirm(`Alle ${n} kampe i historikken bliver slettet. Det kan ikke fortrydes.`, { title: 'Slet alle kampe?', confirmText: 'Slet alle', danger: true })) {
        if (currentMatchId.value) detachCurrentMatch();
        remove(firebaseRef(database, 'history/matches'));
      }
    };

    onMounted(() => {
      unsubscribers.push(onValue(firebaseRef(database, 'history/matches'), (snap) => {
        raw.value = snap.val();
        loading.value = false;
      }, () => { loading.value = false; }));
      unsubscribers.push(onValue(firebaseRef(database, 'history/cricket'), (snap) => {
        rawCricket.value = snap.val();
      }, () => {}));
      unsubscribers.push(onValue(firebaseRef(database, 'scores'), (snap) => {
        const d = snap.val() || {};
        currentMatchId.value = d.currentMatchId || null;
        scoreboardNames.value = [d.player1Name || '', d.player2Name || ''];
      }));
    });
    onUnmounted(() => unsubscribers.forEach(u => u()));

    return {
      loading, matches, names, playerA, playerB, h2h, h2hRows, recordCards,
      currentMatchId, backLink, matchLink, openMatch, deleteMatch, deleteAll, formatDate, formatNumber, average, matchPoints, shownScore,
      cricketMatches, cricketTable, cricketModeLabel, deleteCricket,
      otherGame, otherFamilies, otherFamily, familyMatches, familyNames, familyStat,
      tab, metric, profileName, onProfilePick, isOneVsOne, matchSides, profileListNewest, tiles, chartPoints, badges, earnedCount, iconPaths: ICON_PATHS,
    };
  },
};
</script>

<style scoped>
.history {

  color: var(--text);
  font-family: 'Barlow', system-ui, sans-serif;
  padding: 16px 16px 40px;
  box-sizing: border-box;
}

.history *,
.history *::before,
.history *::after {
  box-sizing: border-box;
}

button,
select {
  font: inherit;
}

.wrap {
  max-width: 560px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.page-title {
  margin: 0;
  font-family: var(--display);
  font-weight: 800;
  font-size: 26px;
  letter-spacing: 0.04em;
}

.spacer {
  flex: 1;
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

.icon-link:hover {
  color: var(--text);
  border-color: var(--accent);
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

.empty {
  color: var(--muted);
}

.empty-card {
  background: var(--surface);
  border-radius: 16px;
  padding: 24px 20px;
  text-align: center;
}

.empty-card h2 {
  margin: 0 0 8px;
  font-family: var(--display);
  font-size: 24px;
  text-transform: uppercase;
}

.empty-card p {
  margin: 0;
  color: var(--muted);
  line-height: 1.5;
}

.empty-card.small {
  padding: 16px;
}

.card {
  background: var(--surface);
  border-radius: 16px;
  padding: 18px 16px 8px;
}

/* Head-to-head */
.h2h-pickers {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 8px;
}

.picker-field select {
  width: 100%;
  height: 48px;
  padding: 0 36px 0 14px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--key) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%239AA0AD' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat right 14px center;
  color: var(--text);
  font-family: var(--display);
  font-weight: 700;
  font-size: 18px;
  text-transform: uppercase;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}

.picker-field select:focus {
  outline: none;
  border-color: var(--accent);
}

.vs {
  font-family: var(--display);
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.1em;
  color: var(--muted);
}

.h2h-score {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: end;
  gap: 8px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line2);
}

.h2h-side {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.h2h-side.right {
  align-items: flex-end;
  text-align: right;
}

.h2h-name {
  font-family: var(--display);
  font-weight: 700;
  font-size: 18px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.h2h-big {
  font-family: var(--display);
  font-weight: 800;
  font-size: 72px;
  line-height: 0.9;
}

.h2h-big.lead {
  color: var(--accent);
}

.h2h-mid {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding-bottom: 6px;
}

.h2h-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--muted);
}

.h2h-dash {
  font-family: var(--display);
  font-size: 30px;
  font-weight: 700;
  color: var(--line);
  line-height: 1;
}

.h2h-draws {
  font-size: 12px;
  color: var(--muted);
}

.rows {
  font-variant-numeric: tabular-nums;
}

.row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 8px;
  padding: 11px 0;
  border-bottom: 1px solid var(--line2);
  font-size: 16px;
  font-weight: 600;
}

.row:last-child {
  border-bottom: 0;
}

.row span:last-child {
  text-align: right;
}

.row .row-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--muted);
  text-align: center;
}

.row .win {
  color: var(--accent);
}

/* Multi-player match rows */
.multi-body {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.multi-body li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 32px;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--bg);
  color: var(--soft);
}

.multi-body li.won {
  color: var(--text);
  box-shadow: inset 3px 0 0 var(--accent);
}

.ms-name {
  font-family: var(--display);
  font-weight: 700;
  font-size: 17px;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ms-avg {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.ms-legs {
  font-family: var(--display);
  font-weight: 800;
  font-size: 22px;
  text-align: right;
}

.multi-body li.won .ms-legs {
  color: var(--accent);
}

/* Tabs */
.tabs {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 4px;
  background: var(--surface);
  border-radius: 12px;
  padding: 4px;
}

.tabs button {
  height: 44px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--muted);
  font-family: var(--display);
  font-weight: 700;
  font-size: 18px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  cursor: pointer;
}

.tabs button.selected {
  background: var(--accent);
  color: var(--on-accent);
}

/* Player profile */
.tiles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.tile {
  background: var(--surface);
  border-radius: 12px;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.tile-value {
  font-family: var(--display);
  font-weight: 800;
  font-size: 24px;
  line-height: 1.05;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tile-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--muted);
  text-transform: uppercase;
}

@media (max-width: 420px) {
  .tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.chart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.seg-small {
  display: flex;
  gap: 2px;
  background: var(--surface);
  border-radius: 999px;
  padding: 3px;
}

.seg-small button {
  height: 32px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.seg-small button.selected {
  background: var(--key);
  color: var(--text);
}

.chart-card {
  padding: 28px 14px 10px;
}

.chart-empty {
  margin: 0 0 18px;
  color: var(--muted);
  font-size: 14px;
  text-align: center;
}

.count {
  color: var(--accent);
  margin-left: 6px;
}

.badges {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 420px) {
  .badges {
    grid-template-columns: minmax(0, 1fr);
  }
}

.badge {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  background: var(--surface);
  border-radius: 14px;
  padding: 12px;
  opacity: 0.55;
}

.badge.earned {
  opacity: 1;
  box-shadow: inset 0 0 0 1px var(--gold);
}

.badge-icon {
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  border-radius: 12px;
  background: var(--key);
  color: var(--faint);
  display: flex;
  align-items: center;
  justify-content: center;
}

.badge.earned .badge-icon {
  background: var(--gold);
  color: var(--on-gold);
}

.badge-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.badge-name {
  font-family: var(--display);
  font-weight: 800;
  font-size: 18px;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  line-height: 1.1;
}

.badge-desc {
  font-size: 13px;
  color: var(--muted);
  line-height: 1.35;
}

.badge-date {
  font-size: 12px;
  font-weight: 600;
  color: var(--gold-text);
  margin-top: 2px;
}

.badge-progress {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
  margin-top: 4px;
}

.badge-progress .bar {
  flex: 1;
  height: 6px;
  border-radius: 3px;
  background: var(--key);
  overflow: hidden;
}

.badge-progress .bar span {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: var(--accent);
}

.result-tag {
  font-family: var(--display);
  font-weight: 800;
  font-size: 12px;
  letter-spacing: 0.1em;
  border-radius: 999px;
  padding: 3px 8px;
  background: var(--key);
  color: var(--muted);
}

.result-tag.win {
  background: var(--accent);
  color: var(--on-accent);
}

.result-tag.loss {
  color: var(--danger);
}

/* Records */
.records {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.record {
  background: var(--surface);
  border-radius: 14px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.record-label {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted);
  text-transform: uppercase;
}

.record-value {
  font-family: var(--display);
  font-weight: 800;
  font-size: 34px;
  line-height: 1;
}

.linked {
  cursor: pointer;
  text-decoration: none;
  color: inherit;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s;
}

.linked:hover,
.linked:focus-visible {
  background: var(--key2);
}

.go {
  color: var(--accent);
  font-weight: 700;
  margin-left: 4px;
}

.record-value.gold {
  color: var(--gold-text);
}

.record-who {
  font-size: 13px;
  color: var(--soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Match list */
.matches {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.match {
  background: var(--surface);
  border-radius: 14px;
  padding: 12px 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.match-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 28px;
}

.match-date {
  font-size: 13px;
  color: var(--muted);
  font-weight: 600;
}

.live-tag {
  font-family: var(--display);
  font-weight: 800;
  font-size: 12px;
  letter-spacing: 0.1em;
  background: var(--accent);
  color: var(--on-accent);
  border-radius: 999px;
  padding: 3px 8px;
}

.match-tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.delete {
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: transparent;
  color: var(--danger);
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.delete:hover {
  background: var(--key);
  border-color: var(--danger);
}

.delete-all {
  align-self: center;
  margin-top: 8px;
  height: 44px;
  padding: 0 18px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: transparent;
  color: var(--danger);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.delete-all:hover {
  background: var(--surface);
  border-color: var(--danger);
}

.match-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 10px;
}

.match-player {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  color: var(--soft);
}

.match-player.right {
  align-items: flex-end;
  text-align: right;
}

.match-player.won {
  color: var(--text);
}

.mp-name {
  font-family: var(--display);
  font-weight: 700;
  font-size: 19px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.mp-avg {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
  letter-spacing: 0.04em;
}

.match-legs {
  font-family: var(--display);
  font-weight: 800;
  font-size: 30px;
  display: flex;
  gap: 6px;
  align-items: center;
}

.sets-tag {
  font-family: var(--display);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin-left: 2px;
}

.match-legs .lead {
  color: var(--accent);
}

.match-legs .dash {
  color: var(--line);
}

.gold {
  color: var(--gold-text);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* ---------- cricket */
.c-table {
  background: var(--surface);
  border-radius: 14px;
  padding: 4px 12px;
  font-variant-numeric: tabular-nums;
}

.c-row {
  display: grid;
  grid-template-columns: minmax(0, 2fr) repeat(3, minmax(0, 1fr));
  gap: 6px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line2);
  font-size: 15px;
}

.c-row:last-child {
  border-bottom: 0;
}

.c-row span:not(:first-child) {
  text-align: right;
}

.c-head {
  font-family: var(--display);
  font-weight: 700;
  font-size: 13px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

.c-name {
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.games-filter {
  margin-bottom: 4px;
}
</style>
