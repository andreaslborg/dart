<template>
  <div class="cricket game-screen" :class="{ crowd: g.players.length > 4 }">
    <div class="wrap lock-col">
      <header class="topbar">
        <router-link :to="backLink" class="icon-link" aria-label="Tilbage" title="Tilbage" @click="leave">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
        </router-link>
        <h1 class="page-title" :class="{ long: pageTitle.length > 8, xlong: pageTitle.length > 12 }">{{ pageTitle }}</h1>
        <div v-if="inGame && pageTitle.length <= 12" class="pill">{{ modeLabel }}</div>
        <LockButton :available="inGame" />
      </header>

      <div v-if="g.mode === 'room' && inGame" class="room-bar lock-hide">
        <span>Fælles kamp på flere telefoner</span>
        <button type="button" class="link-btn small" @click="pickerOpen = true">Mine spillere</button>
      </div>
      <p v-if="g.phase === 'setup'" class="wait-text">Henter kamp…</p>

      <!-- ===================== BULLS UP ===================== -->
      <div v-else-if="g.phase === 'bull'" class="bull">
        <div class="bull-head">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg>
          <div>
            <h2 class="bull-title">Bull om start</h2>
            <p class="bull-round">Runde {{ g.bull.round }}{{ g.bull.round > 1 ? ' · kun dem der stod lige' : '' }}</p>
          </div>
        </div>
        <div v-for="(p, i) in g.players" :key="'b' + i" class="bull-row" :class="{ out: !g.bull.active[i] }" :style="{ '--c': colors[i] }">
          <span class="bull-name"><span class="dot" aria-hidden="true"></span>{{ p.name }}</span>
          <span v-if="g.bull.results[i] && bullVisible(i)" class="bull-result" :class="'r-' + ringOf(g.bull.results[i])">{{ bullText(g.bull.results[i]) }}</span>
          <span v-else-if="i === bullNext" class="bull-wait now">Kaster nu</span>
          <span v-else-if="g.bull.results[i]" class="bull-wait">Har kastet · vælg dit eget først</span>
          <span v-else-if="g.bull.active[i]" class="bull-wait">{{ p.bot ? 'Kaster…' : 'Venter' }}</span>
        </div>
        <BullTap
          v-if="bullNext >= 0" :key="'bt' + bullNext + '-' + g.bull.round"
          :name="g.players[bullNext].name" :color="colors[bullNext]"
          @submit="v => setBull(bullNext, v)"
        />
        <BullTap v-else-if="bullSpots.length && bullRes.status !== 'waiting'" readonly :marks="bullSpots" />
        <div class="bull-status" aria-live="polite">
          <p v-if="bullRes.status === 'waiting'">Kast én pil hver mod bull, og tryk hvor den landede.</p>
          <template v-else-if="bullRes.status === 'rethrow'">
            <p>Lige mellem {{ bullRes.tied.map(i => g.players[i].name).join(' og ') }}. De kaster om!</p>
            <button type="button" class="primary-btn" @click="bullRethrow">Kast om</button>
          </template>
          <template v-else>
            <p class="bull-winner">{{ g.players[bullRes.winner].name }} starter!</p>
            <button type="button" class="primary-btn" @click="beginPlay(bullRes.winner)">Start kamp</button>
          </template>
        </div>
        <button type="button" class="ghost-btn" @click="quitMatch(true)">Annuller</button>
      </div>

      <!-- ===================== GAME ===================== -->
      <template v-else>
        <!-- Match score in legs -->
        <section class="scoreline" :class="{ duo: g.players.length === 2 }" aria-label="Stilling i legs">
          <div class="sl-sides">
            <template v-for="(p, i) in g.players" :key="'sl' + i">
              <span v-if="i > 0 && g.players.length === 2" class="sl-sep" aria-hidden="true">–</span>
              <div class="sl-side" :class="{ lead: legLeaders.includes(i) }" :style="{ '--c': colors[i] }">
                <span class="sl-name"><span class="dot" aria-hidden="true"></span>{{ p.name }}</span>
                <span class="sl-legs">{{ g.legs[i] }}</span>
              </div>
            </template>
          </div>
          <span class="sl-target">{{ g.legsToWin ? `Først til ${g.legsToWin} ${g.legsToWin === 1 ? 'leg' : 'legs'}` : 'Spiller videre · ingen grænse' }} · Leg {{ g.legNo }}</span>
        </section>

        <div v-if="g.phase === 'done'" class="banner" :style="{ '--c': colors[g.lastLegWinner] }">
          <span>{{ g.players[g.lastLegWinner].name }} vandt {{ g.legs.join('–') }}!</span>
          <button type="button" class="next-leg" @click="continueMatch">
            Spil videre
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </div>
        <div v-else-if="g.legOver" class="banner" :style="{ '--c': colors[g.lastLegWinner] }">
          <span>{{ g.players[g.lastLegWinner].name }} vandt leg {{ g.legNo }}</span>
          <button type="button" class="next-leg" @click="nextLeg">
            Næste leg
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </div>

        <!-- Whose turn + this visit's darts -->
        <section v-if="g.phase === 'play' && !g.legOver" class="turn-card" :style="{ '--c': colors[g.turn] }" aria-live="polite">
          <div class="turn-left">
            <span class="turn-tag">{{ turnTag }}</span>
            <span class="turn-name">{{ g.players[g.turn].name }}</span>
            <span v-if="aimText" class="turn-aim">{{ aimText }}</span>
          </div>
          <div class="visit" aria-label="Pile i denne runde">
            <span v-for="k in 3" :key="'v' + k" class="visit-dart" :class="{ empty: !g.visit[k - 1], hit: g.visit[k - 1] && g.visit[k - 1].marked }">
              {{ g.visit[k - 1] ? dartLabel(g.visit[k - 1]) : '' }}
            </span>
          </div>
        </section>
        <section v-if="g.phase !== 'bull' && g.players.length" class="last-visits" :class="{ many: g.players.length > 2 }" aria-label="Seneste kast">
          <div
            v-for="(p, i) in g.players" :key="'lv' + i" class="lv"
            :class="{ latest: lastShown && lastShown.p === i }" :style="{ '--c': colors[i] }"
          >
            <span class="lv-name"><span class="dot" aria-hidden="true"></span>{{ p.name }}<span v-if="isMe(i)" class="lv-me">DIG</span></span>
            <span class="lv-row">
              <span class="lv-darts">
                <span v-for="(d, k) in (g.lastVisits[i] || [])" :key="'lvd' + i + k" class="lv-dart" :class="{ miss: !d.marked }">{{ dartLabel(d) }}</span>
                <span v-if="!(g.lastVisits[i] || []).length" class="lv-none">Ingen kast endnu</span>
              </span>
            </span>
          </div>
        </section>

        <!-- Marks board -->
        <div v-if="g.game === 'cricket'" class="board" :style="{ '--cols': g.players.length }" role="table" aria-label="Cricket-tavle">
          <div class="b-row b-head" role="row">
            <span class="b-num" role="columnheader"></span>
            <span
              v-for="(p, i) in g.players" :key="'h' + i" role="columnheader"
              class="b-player" :class="{ active: i === g.turn && g.phase === 'play' && !g.legOver }" :style="{ '--c': colors[i] }"
            >
              <span class="b-pname"><span class="dot" aria-hidden="true"></span>{{ p.name }}</span>
              <span class="b-points"><span :key="'pv' + i + (riseShown[i] ? riseShown[i].key : '')" class="b-val" :class="{ bump: riseShown[i] }">{{ g.points[i] }}</span><transition name="rise"><span v-if="riseShown[i]" :key="riseShown[i].key" class="b-rise" :aria-label="`plus ${riseShown[i].amount}`">+{{ riseShown[i].amount }}</span></transition></span>
              <span class="b-legs">{{ ranks[i] }}. plads</span>
            </span>
          </div>
          <template v-if="!skiveView">
            <div v-for="(t, ti) in targets" :key="'r' + t" class="b-row" :class="{ dead: isDead(t), next: isNextForTurn(t) }" role="row">
              <span class="b-num" role="rowheader">{{ targetName(t) }}</span>
              <span
                v-for="(p, i) in g.players" :key="'c' + t + i" role="cell"
                class="b-cell" :class="{ active: i === g.turn && g.phase === 'play' && !g.legOver, recent: recentHit(i, t) }" :style="{ '--c': colors[i] }"
                :aria-label="`${p.name}: ${markText(g.marks[i][ti])}`"
              >
                <svg v-if="g.marks[i][ti] >= 1" class="mark" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 18L18 6" />
                  <path v-if="g.marks[i][ti] >= 2" d="M6 6l12 12" />
                  <circle v-if="g.marks[i][ti] >= 3" cx="12" cy="12" r="10" />
                </svg>
              </span>
            </div>
          </template>
        </div>
        <CricketDartboard
          v-if="g.game === 'cricket' && skiveView"
          :players="g.players" :marks="g.marks" :colors="colors" :turn="g.turn"
          :next-target="strictNext" :recent="recentHit"
        />
        <div v-if="g.game === 'cricket'" class="view-toggle lock-hide" role="group" aria-label="Visning">
          <button type="button" :class="{ selected: !skiveView }" @click="local.cricketView = 'table'">Tabel</button>
          <button type="button" :class="{ selected: skiveView }" @click="local.cricketView = 'board'">Skive</button>
        </div>

        <!-- Shanghai: points per round -->
        <div v-else-if="g.game === 'shanghai' || g.game === 'bobs'" class="board" :style="{ '--cols': g.players.length }" role="table" :aria-label="g.game === 'bobs' ? 'Bob\'s 27-tavle' : 'Shanghai-tavle'">
          <div class="b-row b-head" role="row">
            <span class="b-num" role="columnheader"></span>
            <span
              v-for="(p, i) in g.players" :key="'sh' + i" role="columnheader"
              class="b-player" :class="{ active: i === g.turn && g.phase === 'play' && !g.legOver }" :style="{ '--c': colors[i] }"
            >
              <span class="b-pname"><span class="dot" aria-hidden="true"></span>{{ p.name }}</span>
              <span class="b-points"><span :key="'spv' + i + (riseShown[i] ? riseShown[i].key : '')" class="b-val" :class="{ bump: riseShown[i] }">{{ g.points[i] }}</span><transition name="rise"><span v-if="riseShown[i]" :key="riseShown[i].key" class="b-rise" :aria-label="`plus ${riseShown[i].amount}`">+{{ riseShown[i].amount }}</span></transition></span>
              <span class="b-legs">{{ g.game === 'bobs' && g.out[i] ? 'UDE' : `${ranks[i]}. plads` }}</span>
            </span>
          </div>
          <div v-for="r in shanghaiRows" :key="'sr' + r" class="b-row" :class="{ next: r === g.round && !g.legOver }" role="row">
            <span class="b-num" role="rowheader">{{ g.game === 'bobs' ? bobsLabel(r) : numLabel(shanghaiNumber(r)) }}</span>
            <span
              v-for="(p, i) in g.players" :key="'sc' + r + i" role="cell"
              class="b-cell sh-cell" :class="{ active: i === g.turn && g.phase === 'play' && !g.legOver, zero: roundScore(i, r) === 0, minus: roundScore(i, r) < 0, out: g.game === 'bobs' && g.out[i] }" :style="{ '--c': colors[i] }"
            >{{ cellText(i, r) }}</span>
          </div>
          <p class="sh-note">{{ shNote }}</p>
        </div>

        <!-- 11 til 6: the board with every player's field -->
        <template v-else-if="g.game === 'walk'">
          <WalkArcBoard v-if="g.arc" :fields="walkFields(g)" :players="g.players" :progress="g.progress" :colors="colors" :turn="g.turn" :active="g.phase === 'play' && !g.legOver" />
          <WalkBoard v-else :fields="walkFields(g)" :players="g.players" :progress="g.progress" :colors="colors" :turn="g.turn" :active="g.phase === 'play' && !g.legOver" />
          <div class="walk-legend" :class="{ many: g.players.length > 2 }">
            <span v-for="(p, i) in g.players" :key="'wl' + i" class="wl" :class="{ active: i === g.turn && g.phase === 'play' && !g.legOver }" :style="{ '--c': colors[i] }">
              <span class="dot" aria-hidden="true"></span>
              <span class="wl-name">{{ p.name }}</span>
              <span class="wl-field">{{ g.progress[i] >= walkTotal ? 'I MÅL' : walkLabelOf(i) }}</span>
              <span class="wl-count">{{ g.progress[i] }}/{{ walkTotal }}</span>
            </span>
          </div>
        </template>

        <!-- Around the Clock: progress per player -->
        <div v-else class="atc-board" :class="{ many: g.players.length > 2 }" aria-label="Around the Clock">
          <div
            v-for="(p, i) in g.players" :key="'at' + i" class="atc-row"
            :class="{ active: i === g.turn && g.phase === 'play' && !g.legOver }" :style="{ '--c': colors[i] }"
          >
            <div class="atc-head">
              <span class="b-pname"><span class="dot" aria-hidden="true"></span>{{ p.name }}</span>
              <span class="atc-next">{{ atcStatus(g, i).toUpperCase() }}</span>
            </div>
            <div class="atc-track" :aria-label="`${p.name} er nået til ${g.progress[i] >= atcSeq.length ? 'mål' : numLabel(atcSeq[g.progress[i]])}`">
              <span
                v-for="(n, k) in atcSeq" :key="'tr' + i + k"
                class="atc-step" :class="{ done: k < g.progress[i], cur: k === g.progress[i], half: n === 25 && k === g.progress[i] && g.bullHits[i] >= 1 }"
              >{{ n === 25 ? 'B' : n }}</span>
            </div>
          </div>
          <p v-if="g.doubles" class="sh-note">Kun doubles: D1 til D20 og slut på bullseye</p>
          <p v-else class="sh-note">Ram 1 til 20 og slut på bull (2× 25 eller 1 bullseye){{ g.skip ? ' · double springer 2 frem, triple 3' : '' }}</p>
        </div>

        <!-- Dart input -->
        <template v-if="g.phase === 'play'">
          <p v-if="waitText" class="wait-text" aria-live="polite">{{ waitText }}</p>
          <div v-if="g.game !== 'cricket'" class="keypad targets-pad quick-pad" :class="{ two: hitMissOnly }">
            <button
              v-for="k in quick" :key="'q' + k.label" type="button" class="key" :class="{ ['m' + k.m]: true }"
              :disabled="!canInput" @click="enterQuick(k)"
            >{{ k.label }}</button>
            <button type="button" class="key miss" :disabled="!canInput" @click="enterQuick(null)">MISS</button>
          </div>
          <div v-if="g.game === 'cricket'" class="mult" role="group" aria-label="Ring">
            <button v-for="m in [1, 2, 3]" :key="'m' + m" type="button" :class="{ selected: mult === m }" :disabled="!canInput" @click="mult = m">{{ ['Single', 'Double', 'Triple'][m - 1] }}</button>
          </div>
          <div v-if="g.game === 'cricket'" class="keypad targets-pad">
            <button
              v-for="t in targets" :key="'k' + t" type="button" class="key"
              :class="{ next: isNextForTurn(t) }"
              :disabled="!canInput || !allowed(t) || (t === 25 && mult === 3)"
              @click="enter(t)"
            >{{ t === 25 ? (mult === 2 ? 'BULL' : '25') : (mult === 3 ? 'T' : mult === 2 ? 'D' : '') + t }}</button>
            <button type="button" class="key miss" :disabled="!canInput" @click="enter(0)">MISS</button>
          </div>
          <div class="actions">
            <button type="button" :disabled="!canUndo" @click="undoDart">Fortryd pil</button>
            <button type="button" :disabled="!canInput || !g.visit.length" @click="endVisitEarly">Skift tur</button>
            <button type="button" class="danger lock-hide" @click="quitMatch(false)">Afslut kamp</button>
          </div>
        </template>

        <section class="stats-block lock-hide">
          <h2 class="section-title">STATS</h2>
          <div class="stats" :style="{ '--cols': g.players.length }">
            <div class="stats-row head">
              <span></span>
              <span v-for="(p, i) in g.players" :key="'sh' + i" :style="{ '--c': colors[i] }"><span class="dot" aria-hidden="true"></span>{{ p.name }}</span>
            </div>
            <div v-for="row in statRows" :key="row.label" class="stats-row">
              <span>{{ row.label }}</span>
              <span v-for="(v, i) in row.values" :key="row.label + i">{{ v }}</span>
            </div>
          </div>
        </section>

        <div v-if="g.phase === 'done'" class="end-actions">
          <button type="button" class="primary-btn" @click="continueMatch">Spil videre</button>
          <p class="help">Fortsæt med de samme spillere og stillingen {{ g.legs.join('–') }}, uden grænse for legs.</p>
          <button type="button" class="ghost-btn" @click="rematch">Omkamp (start forfra)</button>
          <button type="button" class="ghost-btn" @click="quitMatch(true)">Ny opsætning</button>
        </div>
      </template>
    </div>

    <RoomPlayers v-if="pickerOpen" :names="playerNames" :colors="colors" @close="pickerOpen = false" @saved="pickerOpen = false" />

    <!-- Turn change flash (local games on one phone) -->
    <transition name="flash">
      <button v-if="flash" type="button" class="turn-flash" :style="{ '--c': flash.color }" @click="flash = null">
        <span class="tf-name">{{ flash.label }}</span>
        <span class="tf-score">{{ flash.sub }}</span>
      </button>
    </transition>
  </div>
</template>

<script>
import { reactive, ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getDatabase, ref as firebaseRef, set, onValue } from 'firebase/database';
import confetti from 'canvas-confetti';
import { LEVELS, throwDart, throwBull, R_TREBLE_IN } from '@/ai/dartBot';
import { BULL_LABEL, dartToBull, bullText, ringOf } from '@/bullsUp';
import BullTap from '@/components/BullTap.vue';
import { resolveBullMulti, turnLabel, SIDE_COLORS } from '@/localGame';
import { showConfirm } from '@/dialog';
import { local, buzz } from '@/settings';
import LockButton from '@/components/LockButton.vue';
import WalkBoard from '@/components/WalkBoard.vue';
import WalkArcBoard from '@/components/WalkArcBoard.vue';
import CricketDartboard from '@/components/CricketDartboard.vue';
import {
  TARGETS, targetName, dartLabel, freshStats, freshLeg, applyDart, legWinner, targetAllowed, deadFor, nextStrict,
  standing, fmtMpr, botTarget, dartToCricket, cricketLevel, isCut,
} from '@/cricket';
import {
  GAME_TITLES, ATC_SEQUENCE, atcStatus, shanghaiNumber, numLabel, currentNumber, freshGameLeg, applyGameDart,
  gameWinnerAfterDart, shanghaiRoundWinner, gameStanding, gameBotAim, dartToHit, quickKeys, gameStatRows,
  walkField, walkFields, bobsLabel, bobsValue, bobsPenalty, bobsVisitEnd, bobsNextTurn, BOBS_ROUNDS, walkFieldText, walkDartToHit,
} from '@/games';
import {
  room, roomLoaded, watchRoom, inRoom, isMine, ownerLabel, roomState, writeRoomState, clearRoom,
} from '@/room';
import RoomPlayers from '@/components/RoomPlayers.vue';
import {
  blankGame, normalize, buildCricketGame, loadLocal, saveLocal, originOf, autoOpen, ONLINE_PATH,
} from '@/cricketStart';

const BOT_DELAY = 700;
const UNDO_MAX = 40;
const plain = (o) => JSON.parse(JSON.stringify(o));

export default {
  name: 'CricketGame',
  components: { LockButton, WalkBoard, WalkArcBoard, CricketDartboard, BullTap, RoomPlayers },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const database = getDatabase();
    const onlineRef = firebaseRef(database, ONLINE_PATH);

    // Two games can exist: one on this phone (local / AI) and the shared online one.
    const saved = loadLocal();
    const lg = reactive(normalize(saved && saved.game));
    const og = reactive(blankGame());
    // A shared game on several phones (room.js).
    const rg = reactive(blankGame());
    const src = ref(route.query.src === 'online' || lg.phase === 'setup' ? 'online' : 'local');
    if (route.query.src === 'local') src.value = 'local';
    if (route.query.src === 'room') src.value = 'room';
    const g = computed(() => {
      if (src.value === 'room') return rg;
      return src.value === 'online' ? og : lg;
    });
    const origin = computed(() => originOf(g.value.mode));
    const cleanQuery = () => {
      const q = { ...route.query };
      delete q.src;
      return q;
    };
    const backLink = computed(() => ({ path: origin.value, query: cleanQuery() }));
    const goOrigin = (mode) => router.replace({ path: originOf(mode || g.value.mode), query: cleanQuery() });

    const mult = ref(1);
    const flash = ref(null);
    const botBusy = ref(false);
    let flashTimer = null;
    let botTimer = null;

    const commit = () => {
      if (src.value === 'room') {
        // Bulls up can be entered on two phones at once: keep results the others already sent.
        const remote = roomState();
        if (rg.phase === 'bull' && remote && remote.phase === 'bull' && remote.bull && remote.bull.round === rg.bull.round) {
          (remote.bull.results || []).forEach((r, i) => { if (r && !rg.bull.results[i]) rg.bull.results[i] = r; });
        }
        writeRoomState(JSON.stringify(plain(rg)));
        return;
      }
      if (src.value === 'online') {
        set(onlineRef, plain(og)).catch(err => console.error('Kunne ikke gemme online-spil:', err));
      } else {
        saveLocal(lg);
      }
    };

    // ---------- online sync
    const mySeat = computed(() => {
      const q = route.query.player;
      if (q === '1' || q === '2') return Number(q) - 1;
      return local.seat === 1 || local.seat === 2 ? local.seat - 1 : -1;
    });
    let stopOnline = null;
    let firstOnline = true;
    // Shared game: follow the room; when it ends (or this phone left it), back to Lokalt.
    watchRoom();
    let seenRoom = false;
    let noRoomTimer = null;
    watch([() => room.value, inRoom, roomLoaded], () => {
      if (src.value !== 'room' || !roomLoaded.value) return;
      const r = room.value;
      if (!r || r.kind !== 'cricket' || !inRoom.value) {
        // Ended (or this phone left): back to Lokalt. Just arrived: give the database a moment first.
        if (seenRoom) goOrigin('room');
        else if (!noRoomTimer) noRoomTimer = setTimeout(() => { if (!seenRoom) goOrigin('room'); }, 4000);
        return;
      }
      seenRoom = true;
      const st = roomState();
      if (st) Object.assign(rg, normalize(st));
    }, { immediate: true });
    onMounted(() => {
      if (src.value === 'room') return;
      if (src.value === 'local' && lg.phase === 'setup') { goOrigin(lg.mode); return; }
      stopOnline = onValue(onlineRef, (snap) => {
        Object.assign(og, normalize(snap.val()));
        if (src.value !== 'online') return;
        if (og.phase === 'setup') {
          // The game was ended (here or on the other phone): back to the scoreboard.
          autoOpen.suppressed = false;
          if (firstOnline && lg.phase !== 'setup') { src.value = 'local'; return; }
          goOrigin('online');
        }
        firstOnline = false;
      });
    });

    // ---------- bulls up
    const colors = SIDE_COLORS;
    const bullLabel = BULL_LABEL;
    const bullRes = computed(() => resolveBullMulti(g.value.bull.results || [], g.value.bull.active || []));
    const canBull = (i) => {
      const s = g.value;
      if (s.players[i] && s.players[i].bot) return false;
      if (s.mode === 'online') return i === mySeat.value;
      if (s.mode === 'room') return isMine(i);
      return true;
    };
    // Online you only see the other result once you have chosen your own.
    const bullVisible = (i) => {
      const s = g.value;
      if (s.mode === 'room') {
        // Others' darts show once every player on this phone has entered theirs.
        if (isMine(i)) return true;
        return s.players.every((p, j) => !isMine(j) || !s.bull.active[j] || Boolean(s.bull.results[j]));
      }
      if (s.mode !== 'online' || i === mySeat.value) return true;
      return !s.bull.active[mySeat.value] || Boolean(s.bull.results[mySeat.value]);
    };
    const setBull = (i, v) => {
      buzz();
      const s = g.value;
      s.bull.results[i] = v;
      if (s.mode === 'ai' && s.bull.active[1] && !s.bull.results[1]) {
        s.bull.results[1] = dartToBull(throwBull(LEVELS[s.level]));
      }
      commit();
    };
    // One board at a time: the next player this phone can enter for. Afterwards all (visible) darts.
    const bullNext = computed(() => {
      const s = g.value;
      if (s.phase !== 'bull') return -1;
      return s.players.findIndex((p, i) => s.bull.active[i] && !s.bull.results[i] && canBull(i));
    });
    const bullSpots = computed(() => {
      const s = g.value;
      return (s.bull.results || [])
        .map((r, i) => (r && typeof r === 'object' && s.bull.active[i] && bullVisible(i)
          ? { x: r.x, y: r.y, color: colors[i], name: s.players[i].name || '?' } : null))
        .filter(Boolean);
    });
    const bullRethrow = () => {
      const s = g.value;
      const tied = bullRes.value.tied || [];
      s.bull = {
        results: s.players.map((p, i) => (tied.includes(i) ? null : s.bull.results[i])),
        active: s.players.map((p, i) => tied.includes(i)),
        round: s.bull.round + 1,
      };
      commit();
    };

    // ---------- derived
    const targets = TARGETS;
    const isCutGame = computed(() => isCut(g.value));
    const inGame = computed(() => ['bull', 'play', 'done'].includes(g.value.phase));
    const modeLabel = computed(() => ({ local: 'LOKALT', ai: 'AI', online: 'ONLINE', room: 'FÆLLES' }[g.value.mode] || ''));
    const ranks = computed(() => {
      if (!g.value.players.length) return [];
      return g.value.game === 'cricket' ? standing(g.value) : gameStanding(g.value);
    });
    const pageTitle = computed(() => {
      if (g.value.game === 'cricket' && isCutGame.value) return 'CUT-THROAT';
      if (g.value.game === 'walk' && g.value.arc) return '11 TIL 6 RUNDT';
      if (g.value.game === 'walk' && g.value.reverse) return '6 TIL 11';
      return GAME_TITLES[g.value.game] || 'CRICKET';
    });
    const legStarter = () => (g.value.firstStarter + g.value.legNo - 1) % Math.max(1, g.value.players.length);
    // Shanghai / Around the Clock: the number to throw at and its buttons.
    const atcSeq = ATC_SEQUENCE;
    const target = computed(() => (g.value.players.length ? currentNumber(g.value, g.value.turn) : null));
    // Games where you only tap HIT or MISS.
    const hitMissOnly = computed(() => ['walk', 'bobs'].includes(g.value.game) || (g.value.game === 'atc' && g.value.doubles));
    const quick = computed(() => {
      const s = g.value;
      if (s.game === 'bobs' || (s.game === 'atc' && s.doubles)) {
        if (!target.value) return [];
        return [{ t: target.value, m: 2, label: target.value === 25 ? 'RAMT BULL' : `RAMT D${target.value}` }];
      }
      if (s.game === 'walk') {
        if (!s.players.length) return [];
        const f = walkField(s, s.turn);
        return [{ t: f.n, m: f.m, label: `RAMT ${f.label}` }];
      }
      return target.value ? quickKeys(target.value) : [];
    });
    const walkTotal = computed(() => walkFields(g.value).length);
    const walkLabelOf = (i) => walkField(g.value, i).label;
    const aimText = computed(() => {
      const s = g.value;
      if (s.game === 'shanghai') {
        const n = shanghaiNumber(s.round);
        return s.round > s.rounds ? `Omkamp · kast på ${numLabel(n)}` : `Runde ${s.round} af ${s.rounds} · kast på ${numLabel(n)}`;
      }
      if (s.game === 'walk') return `Kast på ${walkFieldText(walkField(s, s.turn))}`;
      if (s.game === 'bobs') {
        const r = Math.min(s.round, BOBS_ROUNDS);
        return `${s.round > BOBS_ROUNDS ? 'Omkamp' : `Runde ${r} af ${BOBS_ROUNDS}`} · ${bobsLabel(s.round)} giver ${bobsValue(s.round)}, ingen træffer koster ${bobsPenalty(s)}`;
      }
      if (s.game === 'atc' && s.doubles && target.value) return target.value === 25 ? 'Kast på bullseye' : `Kast på D${target.value}`;
      if (s.game === 'atc' && target.value === 25) {
        return (s.bullHits[s.turn] || 0) >= 1 ? 'Bull: én 25 mere eller bullseye' : 'Bull: 2× 25 eller 1 bullseye';
      }
      if (s.game === 'atc' && target.value) return `Kast på ${numLabel(target.value)}`;
      return '';
    });
    // Shanghai rows: up to 7 rounds around the current one.
    const shanghaiRows = computed(() => {
      const s = g.value;
      const total = Math.max(s.rounds, s.round);
      const start = Math.max(1, Math.min(s.round - 3, total - 6));
      const out = [];
      for (let r = start; r <= Math.min(total, start + 6); r++) out.push(r);
      return out;
    });
    const cellText = (i, r) => {
      const v = roundScore(i, r);
      if (v === null) return '';
      if (g.value.game === 'bobs') return v > 0 ? `+${v}` : (v < 0 ? String(v) : '–');
      return v || '–';
    };
    const shNote = computed(() => {
      const s = g.value;
      if (s.game === 'bobs') {
        if (s.round > BOBS_ROUNDS) return 'Lige på point: der kastes bull igen';
        if (s.bobsMode === 'noout') return 'Alle runder · ingen ryger ud, alle 21 runder spilles · flest point vinder';
        if (s.bobsMode === 'half') return 'Halv straf · ingen double i en runde koster halv værdi · under 0 = ude';
        return 'Start på 27 · ingen double i en runde koster værdien · under 0 = ude';
      }
      return s.round > s.rounds ? 'Omkamp: lige på point, der spilles videre' : `${s.rounds} runder · single, double og triple i samme runde = Shanghai`;
    });
    const roundScore = (i, r) => {
      const v = (g.value.roundScores[i] || {})[`r${r}`];
      return v === undefined ? null : v;
    };
    const isBotTurn = computed(() => Boolean(g.value.players[g.value.turn] && g.value.players[g.value.turn].bot));
    const myTurn = computed(() => {
      const s = g.value;
      if (s.mode === 'online') return s.turn === mySeat.value;
      if (s.mode === 'room') return isMine(s.turn);
      return !isBotTurn.value;
    });
    const canInput = computed(() => g.value.phase === 'play' && !g.value.legOver && myTurn.value && !botBusy.value && !flash.value);
    const turnTag = computed(() => {
      const s = g.value;
      if (s.mode === 'online') return s.turn === mySeat.value ? 'DIN TUR' : 'MODSTANDER';
      if (s.mode === 'room') return isMine(s.turn) ? 'DIN TUR' : 'ANDEN TELEFON';
      if (isBotTurn.value) return 'BOT KASTER';
      return 'DIN TUR';
    });
    const waitText = computed(() => {
      const s = g.value;
      if (s.legOver) return '';
      if (s.mode === 'online' && s.turn !== mySeat.value) return `Venter på at ${s.players[s.turn].name} kaster…`;
      if (s.mode === 'room' && !isMine(s.turn)) return `Venter på ${s.players[s.turn].name} · ${ownerLabel(s.turn)}`;
      return '';
    });
    const allowed = (t) => targetAllowed(g.value, g.value.turn, t);
    const isDead = (t) => g.value.marks.length > 0 && deadFor(g.value.marks, t);
    const isNextForTurn = (t) => g.value.order === 'strict' && g.value.phase === 'play' && !g.value.legOver
      && g.value.marks.length > 0 && nextStrict(g.value.marks, g.value.turn) === t;
    // Cricket shown as a table of marks or on a dartboard (a setting).
    const skiveView = computed(() => local.cricketView === 'board');
    const strictNext = computed(() => {
      const s = g.value;
      if (s.game !== 'cricket' || s.order !== 'strict' || s.phase !== 'play' || s.legOver || !s.marks.length) return null;
      return nextStrict(s.marks, s.turn);
    });
    const markText = (m) => (m >= 3 ? 'lukket' : m === 2 ? '2 markeringer' : m === 1 ? '1 markering' : 'ingen');
    // The previous completed visit (the current one is shown in the turn card).
    const lastShown = computed(() => {
      const s = g.value;
      if (s.phase === 'bull' || !s.players.length) return null;
      return s.prev && s.players[s.prev.p] ? s.prev : null;
    });
    // Points each player gained in the latest visit that scored.
    const rise = computed(() => {
      const s = g.value;
      const out = s.players.map(() => 0);
      const add = (darts, into) => (darts || []).forEach((d) => {
        Object.values(d.to || {}).forEach((q) => { if (into[q] !== undefined) into[q] += d.each || 0; });
      });
      // The turn in progress once it has scored; until then keep showing the previous turn's points.
      if (s.visit.length && !s.legOver) add(s.visit, out);
      if (out.some(Boolean)) return out;
      add(s.prev && s.prev.darts, out);
      return out;
    });
    const visitPoints = (i) => (g.value.lastVisits[i] || []).reduce((a, d) => a + (d.gave || 0), 0);
    // On a shared phone (local) nobody is "me"; online it's this phone's seat, vs the bot it's player 1.
    const isMe = (i) => {
      const s = g.value;
      if (s.mode === 'online') return i === mySeat.value;
      if (s.mode === 'room') return isMine(i);
      if (s.mode === 'ai') return !s.players[i].bot;
      return false;
    };
    // Board cells hit (for an effect) in the previous visit or so far this turn get a ring.
    const recentHit = (i, t) => {
      const s = g.value;
      if (s.game !== 'cricket') return false;
      const hit = (v) => Boolean(v && v.p === i && (v.darts || []).some(d => d.t === t && d.marked));
      const cur = s.visit.length && !s.legOver ? { p: s.turn, darts: s.visit } : null;
      return hit(lastShown.value) || hit(cur);
    };
    const lastVisitText = computed(() => {
      const p = g.value.prev;
      if (!p || !g.value.players[p.p]) return '';
      const darts = (p.darts || []).map(dartLabel).join(' · ');
      const gave = p.gave ? (isCutGame.value ? ` · gav ${p.gave} point` : ` · scorede ${p.gave}`) : '';
      return `${g.value.players[p.p].name}: ${darts}${gave}`;
    });

    const statRows = computed(() => {
      const s = g.value;
      if (s.game !== 'cricket') return gameStatRows(s, freshStats);
      const per = (fn) => s.players.map((p, i) => fn(s.stats[i] || freshStats(), i));
      return [
        { label: 'MPR', values: per(st => fmtMpr(st)) },
        { label: 'Markeringer', values: per(st => st.marks) },
        { label: 'Triples', values: per(st => st.triples) },
        { label: isCutGame.value ? 'Givet point' : 'Scorede point', values: per(st => st.given) },
        { label: 'Pile', values: per(st => st.darts) },
      ];
    });

    // ---------- turn flow
    const showFlash = () => {
      const s = g.value;
      if (!(s.mode === 'local' || (s.mode === 'room' && isMine(s.turn))) || s.phase !== 'play' || s.legOver) return;
      clearTimeout(flashTimer);
      const sub = s.game === 'atc' ? `Kast på ${numLabel(currentNumber(s, s.turn))}`
        : s.game === 'walk' ? `Kast på ${walkField(s, s.turn).label}` : `${s.points[s.turn]} point`;
      flash.value = { label: turnLabel(s.players[s.turn].name), color: colors[s.turn], sub };
      flashTimer = setTimeout(() => { flash.value = null; }, 1100);
    };

    const beginPlay = (starter) => {
      const s = g.value;
      s.firstStarter = starter;
      s.turn = starter;
      s.phase = 'play';
      commit();
      showFlash();
    };

    const saveHistory = () => {
      const s = g.value;
      if (!s.matchId) return;
      const players = {};
      s.players.forEach((p, i) => {
        const st = s.stats[i] || freshStats();
        players[`p${i + 1}`] = {
          name: p.name, legs: s.legs[i], marks: st.marks, visits: st.visits, darts: st.darts, triples: st.triples, given: st.given,
        };
      });
      const record = {
        game: s.game,
        startedAt: s.startedAt, updatedAt: Date.now(), mode: s.mode, variant: s.variant, order: s.order, legsToWin: s.legsToWin, players,
      };
      if (s.mode === 'ai') record.level = s.level;
      if (s.game === 'bobs') record.bobsMode = s.bobsMode;
      if (s.game === 'shanghai' || s.game === 'bobs') {
        record.rounds = s.rounds;
        s.players.forEach((p, i) => { players[`p${i + 1}`].points = s.points[i]; });
      }
      if (s.game === 'atc') {
        record.skip = s.skip;
        record.doubles = s.doubles;
      }
      if (s.game === 'walk') {
        record.reverse = s.reverse;
        record.arc = s.arc;
      }
      if (s.phase === 'done') record.winner = s.players[s.lastLegWinner].name;
      set(firebaseRef(database, `history/cricket/${s.matchId}`), record).catch(err => console.error('Kunne ikke gemme kamp:', err));
    };

    const snapshot = () => {
      const s = g.value;
      return JSON.stringify({
        by: s.turn, marks: s.marks, points: s.points, turn: s.turn, visit: s.visit, prev: s.prev, lastVisits: s.lastVisits, stats: s.stats,
        round: s.round, progress: s.progress, bullHits: s.bullHits, roundScores: s.roundScores, out: s.out,
      });
    };

    const endVisit = () => {
      const s = g.value;
      s.stats[s.turn].visits += 1;
      s.prev = { p: s.turn, darts: s.visit.slice(), gave: s.visit.reduce((a, d) => a + (d.gave || 0), 0) };
      s.lastVisits[s.turn] = s.visit.slice();
      s.visit = [];
      const was = s.turn;
      // Bob's 27 skips players who are out.
      s.turn = s.game === 'bobs' ? bobsNextTurn(s, s.turn) : (s.turn + 1) % s.players.length;
      // Shanghai / Bob's 27: everyone has thrown this round.
      if (s.game === 'shanghai' && s.turn === legStarter()) s.round += 1;
      if (s.game === 'bobs') {
        const n = s.players.length;
        const pos = (i) => (i - legStarter() + n) % n;
        if (pos(s.turn) <= pos(was)) s.round += 1;
      }
      mult.value = 1;
      showFlash();
    };

    const finishLeg = (w) => {
      const s = g.value;
      s.stats[s.turn].visits += 1;
      // Keep the winning visit on screen.
      s.prev = { p: s.turn, darts: s.visit.slice(), gave: s.visit.reduce((a, d) => a + (d.gave || 0), 0) };
      s.lastVisits[s.turn] = s.visit.slice();
      s.visit = [];
      s.legs[w] += 1;
      s.lastLegWinner = w;
      s.legOver = true;
      s.undo = [];
      if (s.legsToWin > 0 && s.legs[w] >= s.legsToWin) {
        s.phase = 'done';
        confetti({ particleCount: 140, spread: 80, origin: { y: 0.6 } });
      } else {
        confetti({ particleCount: 60, spread: 60, origin: { y: 0.6 } });
      }
      saveHistory();
    };

    // One dart for the player whose turn it is. t = 0 is a miss.
    const throwOne = (t, m) => {
      const s = g.value;
      const p = s.turn;
      s.undo.push(snapshot());
      if (s.undo.length > UNDO_MAX) s.undo.splice(0, s.undo.length - UNDO_MAX);
      const res = s.game === 'cricket' ? applyDart(s, p, t, t ? m : 0) : applyGameDart(s, p, t, t ? m : 0);
      const st = s.stats[p];
      st.darts += 1;
      st.marks += res.marked;
      if (m === 3 && res.marked > 0) st.triples += 1;
      st.given += res.gave;
      // `to` = who got the points (the thrower in normal Cricket, the opponents in cut-throat), `each` = per player.
      s.visit.push({ t: t || 0, m: t ? m : 0, marked: res.marked, gave: res.gave, to: res.to, each: res.to.length ? res.gave / res.to.length : 0 });
      const w = s.game === 'cricket' ? legWinner(s) : gameWinnerAfterDart(s, p);
      if (w >= 0) {
        finishLeg(w);
      } else if (s.visit.length >= 3) {
        endOrFinishVisit();
      }
      commit();
    };

    // After a full visit: Shanghai may be decided at the end of the last round.
    const endOrFinishVisit = () => {
      const s = g.value;
      let rw = -1;
      if (s.game === 'shanghai') rw = shanghaiRoundWinner(s, legStarter());
      if (s.game === 'bobs') rw = bobsVisitEnd(s, s.turn, legStarter());
      if (rw >= 0) finishLeg(rw);
      else endVisit();
    };

    const enterQuick = (k) => {
      if (!canInput.value) return;
      buzz();
      if (k) throwOne(k.t, k.m);
      else throwOne(0, 0);
    };

    const enter = (t) => {
      if (!canInput.value) return;
      if (t && (!allowed(t) || (t === 25 && mult.value === 3))) return;
      buzz();
      const m = mult.value;
      mult.value = 1;
      throwOne(t, m);
    };

    const endVisitEarly = () => {
      if (!canInput.value) return;
      const s = g.value;
      while (s.visit.length < 3 && !s.legOver) {
        s.undo.push(snapshot());
        s.stats[s.turn].darts += 1;
        s.visit.push({ t: 0, m: 0, marked: 0, gave: 0 });
        if (s.game === 'shanghai') applyGameDart(s, s.turn, 0, 0);
      }
      endOrFinishVisit();
      commit();
    };

    const canUndo = computed(() => {
      const s = g.value;
      if (s.phase !== 'play' || s.legOver || botBusy.value || !s.undo.length) return false;
      if (s.mode === 'online') {
        try { return JSON.parse(s.undo[s.undo.length - 1]).by === mySeat.value; } catch (e) { return false; }
      }
      if (s.mode === 'room') {
        try { return isMine(JSON.parse(s.undo[s.undo.length - 1]).by); } catch (e) { return false; }
      }
      if (s.mode === 'ai') return s.undo.some(u => { try { return !s.players[JSON.parse(u).by].bot; } catch (e) { return false; } });
      return true;
    });

    const restore = (snap) => {
      const o = JSON.parse(snap);
      Object.assign(g.value, {
        marks: o.marks, points: o.points, turn: o.turn, visit: o.visit || [], prev: o.prev || null, stats: o.stats,
        lastVisits: o.lastVisits || g.value.players.map(() => []),
        round: o.round || 1, progress: o.progress || g.value.progress, bullHits: o.bullHits || g.value.bullHits, out: o.out || g.value.out, roundScores: o.roundScores || g.value.roundScores,
      });
    };

    const undoDart = () => {
      if (!canUndo.value) return;
      buzz();
      const s = g.value;
      // Against the bot, step back past its darts to your own last dart.
      let snap = s.undo.pop();
      while (s.mode === 'ai' && s.players[JSON.parse(snap).by].bot && s.undo.length) snap = s.undo.pop();
      restore(snap);
      mult.value = 1;
      commit();
    };

    // Most legs; nobody leads before the first leg is won.
    const legLeaders = computed(() => {
      const top = Math.max(0, ...g.value.legs);
      return top > 0 ? g.value.legs.map((l, i) => (l === top ? i : -1)).filter(i => i >= 0) : [];
    });

    // The match is decided, but you want to keep playing: carry on with no leg limit.
    const continueMatch = () => {
      const s = g.value;
      s.legsToWin = 0;
      s.phase = 'play';
      nextLeg();
    };

    const nextLeg = () => {
      const s = g.value;
      Object.assign(s, freshLeg(s.players.length), freshGameLeg(s.game, s.players.length));
      s.legNo += 1;
      s.legOver = false;
      s.visit = [];
      s.prev = null;
      s.lastVisits = s.players.map(() => []);
      s.undo = [];
      s.turn = (s.firstStarter + s.legNo - 1) % s.players.length;
      commit();
      showFlash();
    };

    // ---------- bot
    const runBot = () => {
      const s = g.value;
      if (s.mode !== 'ai' || s.phase !== 'play' || s.legOver || !isBotTurn.value || botBusy.value) return;
      botBusy.value = true;
      const base = LEVELS[s.level] || LEVELS.pub;
      // 11 til 6 is about the exact ring, so the bot uses its real precision there
      // (with a milder double penalty); the other games use the cricket spread.
      const precise = s.game === 'walk' || s.game === 'bobs' || (s.game === 'atc' && s.doubles);
      const level = precise ? { ...base, doubleFactor: Math.min(1.3, base.doubleFactor || 1) } : cricketLevel(base);
      const step = () => {
        const cur = g.value;
        if (cur.mode !== 'ai' || cur.phase !== 'play' || cur.legOver || !isBotTurn.value) {
          botBusy.value = false;
          return;
        }
        const a = cur.game === 'cricket' ? botTarget(cur, cur.turn) : gameBotAim(cur, cur.turn);
        const dart = throwDart({ ring: a.ring, n: a.t, value: 0 }, level);
        let hit;
        if (cur.game === 'cricket') hit = dartToCricket(dart);
        else if (cur.game === 'walk') hit = walkDartToHit(dart, walkField(cur, cur.turn), R_TREBLE_IN);
        else hit = dartToHit(dart);
        const turnBefore = cur.turn;
        throwOne(hit.t, hit.m);
        if (cur.turn === turnBefore && !cur.legOver && cur.phase === 'play') {
          botTimer = setTimeout(step, BOT_DELAY);
        } else {
          botTimer = setTimeout(() => { botBusy.value = false; }, 250);
        }
      };
      botTimer = setTimeout(step, BOT_DELAY);
    };
    watch(() => [g.value.turn, g.value.phase, g.value.legOver, g.value.legNo, src.value], () => runBot(), { immediate: true });

    // ---------- end / restart
    const stopTimers = () => {
      clearTimeout(botTimer);
      clearTimeout(flashTimer);
      botBusy.value = false;
      flash.value = null;
    };
    const rematch = () => {
      const s = g.value;
      stopTimers();
      const option = { bobs: s.bobsMode, shanghai: String(s.rounds), atc: s.doubles ? 'doubles' : (s.skip ? 'skip' : 'plain'), walk: s.arc ? 'arc' : (s.reverse ? 'rev' : 'fwd') }[s.game] || s.order;
      const fresh = buildCricketGame({
        game: s.game, mode: s.mode, variant: s.variant, players: s.players, order: option, legsToWin: s.legsToWin, level: s.level, start: s.start,
      });
      Object.assign(s, fresh);
      commit();
      showFlash();
    };
    const quitMatch = async (silent) => {
      const s = g.value;
      if (!silent && !(await showConfirm('Kampen er gemt i historikken, som den står nu.', { title: 'Afslut kamp?', confirmText: 'Afslut' }))) return;
      stopTimers();
      if (s.phase === 'play' && s.stats.some(st => st.darts > 0)) saveHistory();
      const mode = s.mode;
      if (mode === 'room') {
        // Ending a shared game ends it on every phone.
        clearRoom();
        goOrigin('room');
        return;
      }
      Object.assign(s, blankGame(), { mode });
      commit();
      goOrigin(mode);
    };
    // Leaving an online game with the back arrow: don't get pulled straight back in.
    const leave = () => {
      if (g.value.mode === 'online' && inGame.value) autoOpen.suppressed = true;
    };

    // Shared game: when the turn comes to a player on this phone, flash it here too.
    watch(() => [rg.turn, rg.legNo, rg.phase], (now, before) => {
      if (src.value !== 'room' || !before || (now[0] === before[0] && now[1] === before[1])) return;
      showFlash();
    });
    const pickerOpen = ref(false);
    const playerNames = computed(() => g.value.players.map(p => p.name));

    // "+40" pops up next to the score that rose and fades out after 5 seconds.
    const RISE_MS = 5000;
    const riseShown = ref([]);
    const riseTimers = [];
    let riseSerial = 0;
    watch(rise, (now, before) => {
      now.forEach((amount, i) => {
        if (!amount || amount === (before || [])[i]) return;
        riseSerial += 1;
        const shown = riseShown.value.slice();
        shown[i] = { amount, key: riseSerial };
        riseShown.value = shown;
        clearTimeout(riseTimers[i]);
        riseTimers[i] = setTimeout(() => {
          const next = riseShown.value.slice();
          next[i] = null;
          riseShown.value = next;
        }, RISE_MS);
      });
    });

    onUnmounted(() => {
      clearTimeout(noRoomTimer);
      riseTimers.forEach(t => clearTimeout(t));
      stopTimers();
      if (stopOnline) stopOnline();
    });

    return {
      g, local, skiveView, pickerOpen, playerNames, hitMissOnly, cellText, shNote, bobsLabel, strictNext, isCutGame, pageTitle, aimText, quick, enterQuick, shanghaiRows, roundScore, shanghaiNumber, numLabel, atcSeq, atcStatus, walkTotal, walkLabelOf, walkFields,
      backLink, colors, mySeat, mult, flash, bullLabel, bullRes, targets, inGame, modeLabel, ranks, canInput, turnTag, waitText,
      lastVisitText, lastShown, recentHit, visitPoints, isMe, rise, riseShown, statRows, canUndo,
      beginPlay, canBull, bullVisible, setBull, bullRethrow, leave, bullNext, bullSpots, bullText, ringOf,
      allowed, isDead, isNextForTurn, markText, targetName, dartLabel, enter, endVisitEarly, undoDart, nextLeg, continueMatch, legLeaders, rematch, quitMatch,
    };
  },
};
</script>

<style scoped>
.cricket {
  color: var(--text);
  font-family: 'Barlow', system-ui, sans-serif;
  padding: 16px 16px 40px;
  box-sizing: border-box;
}

.cricket *,
.cricket *::before,
.cricket *::after {
  box-sizing: border-box;
}

button,
input {
  font: inherit;
}

button {
  cursor: pointer;
}

button:disabled {
  cursor: default;
}

.wrap {
  max-width: 460px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
}

.page-title.long {
  font-size: 21px;
  letter-spacing: 0.02em;
}

.page-title {
  margin: 0;
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: var(--display);
  font-weight: 800;
  font-size: 26px;
  letter-spacing: 0.04em;
}

.icon-link {
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  border-radius: 999px;
  border: 1px solid var(--line);
  color: var(--muted);
  display: flex;
  align-items: center;
  justify-content: center;
}

.pill {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: var(--display);
  font-weight: 600;
  font-size: 14px;
  letter-spacing: 0.06em;
  color: var(--muted);
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 6px 10px;
  white-space: nowrap;
}

.dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  flex: 0 0 10px;
  border-radius: 50%;
  background: var(--c);
}

/* ---------- setup */
.setup {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.field-label {
  font-family: var(--display);
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
}

.link-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
}

.names {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.name-input {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 54px;
  padding: 0 14px;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid var(--line);
  box-shadow: inset 4px 0 0 var(--c);
}

.name-input:focus-within {
  border-color: var(--c);
}

.name-input input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--text);
  font-family: var(--display);
  font-weight: 700;
  font-size: 22px;
  outline: none;
}

.name-input input::placeholder {
  color: var(--placeholder);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.chips-label {
  font-size: 12px;
  color: var(--muted);
  margin-right: 2px;
}

.chip {
  height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--key);
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
}

.error {
  margin: 0;
  color: var(--danger);
  font-size: 14px;
  font-weight: 600;
}

.help {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
  line-height: 1.4;
}

.segmented {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 4px;
  background: var(--surface);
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

.segmented button.selected {
  background: var(--accent);
  color: var(--on-accent);
}

.levels {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.level {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--text);
  text-align: left;
}

.level.selected {
  border-color: var(--accent);
  box-shadow: inset 0 0 0 1px var(--accent);
}

.level-name {
  font-family: var(--display);
  font-weight: 800;
  font-size: 20px;
  text-transform: uppercase;
}

.level-avg {
  font-size: 13px;
  color: var(--muted);
}

.online-card {
  background: var(--surface);
  border-radius: 14px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.online-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.online-name {
  font-family: var(--display);
  font-weight: 700;
  font-size: 20px;
  text-transform: uppercase;
}

.me-tag {
  margin-left: auto;
  font-family: var(--display);
  font-weight: 800;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--c);
  border: 1px solid var(--c);
  border-radius: 999px;
  padding: 1px 7px;
}

.primary-btn {
  height: 58px;
  border: 0;
  border-radius: 12px;
  background: var(--accent);
  color: var(--on-accent);
  font-family: var(--display);
  font-weight: 800;
  font-size: 22px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.ghost-btn {
  height: 48px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: transparent;
  color: var(--text);
  font-size: 15px;
  font-weight: 600;
}

.rules {
  background: var(--surface);
  border-radius: 14px;
  padding: 12px 14px;
  font-size: 14px;
  color: var(--soft);
}

.rules summary {
  cursor: pointer;
  font-weight: 600;
  color: var(--text);
}

.rules ul {
  margin: 10px 0 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  line-height: 1.4;
}

/* ---------- bulls up */
.bull {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}

.bull-head {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--accent);
}

.bull-title {
  margin: 0;
  font-family: var(--display);
  font-weight: 800;
  font-size: 28px;
  text-transform: uppercase;
  color: var(--text);
  line-height: 1;
}

.bull-round {
  margin: 2px 0 0;
  font-size: 13px;
  color: var(--muted);
}

.bull-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 14px;
  background: var(--surface);
  box-shadow: inset 4px 0 0 var(--c);
}

.bull-row.out {
  opacity: 0.55;
}

.bull-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--display);
  font-weight: 700;
  font-size: 18px;
  text-transform: uppercase;
}

.bull-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.bull-options button {
  height: 46px;
  border: 0;
  border-radius: 10px;
  background: var(--key);
  color: var(--text);
  font-family: var(--display);
  font-weight: 700;
  font-size: 18px;
}

.bull-result {
  align-self: flex-start;
  font-family: var(--display);
  font-weight: 800;
  font-size: 20px;
  padding: 3px 12px;
  border-radius: 8px;
  background: var(--key);
}

.bull-result.r-bull {
  background: var(--gold);
  color: var(--on-gold);
}

.bull-result.r-25 {
  background: var(--accent);
  color: var(--on-accent);
}

.bull-result.r-out {
  color: var(--muted);
}

.bull-wait {
  font-size: 13px;
  color: var(--muted);
}

.bull-status {
  display: flex;
  flex-direction: column;
  gap: 10px;
  text-align: center;
}

.bull-status p {
  margin: 4px 0 0;
  color: var(--soft);
}

.bull-status .bull-winner {
  font-family: var(--display);
  font-weight: 800;
  font-size: 26px;
  text-transform: uppercase;
  color: var(--text);
}

/* ---------- banners */
.banner {
  background: var(--c);
  color: var(--on-accent);
  font-family: var(--display);
  font-weight: 800;
  font-size: 22px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border-radius: 12px;
  padding: 8px 8px 8px 16px;
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.next-leg {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 14px;
  border: 0;
  border-radius: 9px;
  background: var(--bg);
  color: var(--text);
  font-family: var(--display);
  font-weight: 700;
  font-size: 17px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

/* ---------- turn card */
.turn-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px 10px 14px;
  border-radius: 16px;
  background: var(--surface);
  background: color-mix(in srgb, var(--c) 16%, var(--surface));
  border: 2px solid var(--c);
}

.turn-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.turn-tag {
  white-space: nowrap;
  align-self: flex-start;
  background: var(--c);
  color: var(--on-accent);
  font-family: var(--display);
  font-weight: 800;
  font-size: 12px;
  letter-spacing: 0.12em;
  padding: 2px 9px;
  border-radius: 999px;
}

.turn-name {
  font-family: var(--display);
  font-weight: 800;
  font-size: 26px;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.visit {
  display: flex;
  gap: 6px;
  flex: 0 0 auto;
}

.visit-dart {
  width: 50px;
  height: 40px;
  border-radius: 9px;
  background: var(--bg);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--display);
  font-weight: 800;
  font-size: 18px;
  color: var(--muted);
}

.visit-dart.empty {
  border: 1px dashed var(--line);
  background: transparent;
}

.visit-dart.hit {
  color: var(--text);
}

.last-visits {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.lv {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 6px 8px;
  border-radius: 12px;
  background: var(--surface);
  box-shadow: inset 3px 0 0 var(--c);
}

.lv.latest {
  box-shadow: inset 3px 0 0 var(--c), inset 0 0 0 1px var(--c);
}

.lv-name {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  font-family: var(--display);
  font-weight: 700;
  font-size: 13px;
  text-transform: uppercase;
  color: var(--soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lv-name .dot {
  width: 8px;
  height: 8px;
  flex-basis: 8px;
}

.lv-me {
  margin-left: 2px;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--c);
}

.lv-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.lv-darts {
  display: flex;
  gap: 3px;
  min-width: 0;
}

.lv-dart {
  min-width: 34px;
  height: 26px;
  padding: 0 5px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--c);
  color: var(--on-accent);
  font-family: var(--display);
  font-weight: 800;
  font-size: 15px;
}

.lv-dart.miss {
  background: var(--key);
  color: var(--muted);
}

.lv-none {
  height: 26px;
  display: flex;
  align-items: center;
  font-size: 12px;
  color: var(--faint);
}

.lv-pts {
  margin-left: auto;
  font-family: var(--display);
  font-weight: 800;
  font-size: 14px;
  color: var(--c);
  white-space: nowrap;
}

.b-cell.recent {
  box-shadow: inset 0 0 0 2px var(--c);
}

.wait-text {
  margin: 0;
  text-align: center;
  font-size: 14px;
  color: var(--soft);
}

/* ---------- board */
.board {
  background: var(--surface);
  border-radius: 14px;
  padding: 4px 6px;
  font-variant-numeric: tabular-nums;
}

.b-row {
  display: grid;
  grid-template-columns: 52px repeat(var(--cols), minmax(0, 1fr));
  align-items: stretch;
  border-bottom: 1px solid var(--line2);
}

.b-row:last-child {
  border-bottom: 0;
}

.b-num {
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--display);
  font-weight: 800;
  font-size: 22px;
}

.b-row.dead .b-num {
  color: var(--faint);
  text-decoration: line-through;
}

.b-row.dead .b-cell {
  opacity: 0.4;
}

.b-row.next .b-num {
  color: var(--accent);
}

.b-player,
.b-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  border-radius: 8px;
}

.b-player.active,
.b-cell.active {
  background: color-mix(in srgb, var(--c) 14%, transparent);
}

.b-player {
  padding: 6px 2px;
  gap: 1px;
}

.b-pname {
  display: flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  font-family: var(--display);
  font-weight: 700;
  font-size: 14px;
  text-transform: uppercase;
  color: var(--soft);
  white-space: nowrap;
  overflow: hidden;
}

.b-pname .dot {
  width: 8px;
  height: 8px;
  flex-basis: 8px;
}

.b-rise {
  display: inline-block;
  margin-left: 3px;
  font-size: 15px;
  font-weight: 800;
  vertical-align: super;
  color: var(--c);
}

.b-val {
  display: inline-block;
}

.b-val.bump {
  animation: score-bump 0.7s ease-out;
}

@keyframes score-bump {
  0% { transform: scale(1); }
  30% { transform: scale(1.22); color: var(--c); }
  100% { transform: scale(1); }
}

.rise-enter-active {
  animation: rise-in 0.55s cubic-bezier(0.2, 1.4, 0.4, 1);
}

.rise-leave-active {
  transition: opacity 0.6s ease, transform 0.6s ease;
}

.rise-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

@keyframes rise-in {
  0% { opacity: 0; transform: translateY(10px) scale(0.5); }
  60% { opacity: 1; transform: translateY(-4px) scale(1.3); }
  100% { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
  .b-val.bump,
  .rise-enter-active {
    animation: none;
  }

  .rise-leave-active {
    transition: opacity 0.3s ease;
  }

  .rise-leave-to {
    transform: none;
  }
}

.b-points {
  font-family: var(--display);
  font-weight: 800;
  font-size: 30px;
  line-height: 1.05;
}

.b-legs {
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  white-space: nowrap;
}

.b-cell {
  height: 34px;
}

.mark {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: var(--c);
  stroke-width: 2.6;
  stroke-linecap: round;
}

/* ---------- input */
.mult {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  background: var(--surface);
  border-radius: 12px;
  padding: 4px;
}

.mult button {
  height: 42px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--muted);
  font-family: var(--display);
  font-size: 18px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.mult button.selected {
  background: var(--accent);
  color: var(--on-accent);
}

.mult button:disabled {
  opacity: 0.5;
}

.keypad {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.key {
  height: 56px;
  border: 0;
  border-radius: 12px;
  background: var(--key);
  color: var(--text);
  font-family: var(--display);
  font-size: 26px;
  font-weight: 700;
}

.key:disabled {
  opacity: 0.35;
}

.key.next {
  box-shadow: inset 0 0 0 2px var(--accent);
}

.key.miss {
  background: var(--key2);
  font-size: 18px;
  letter-spacing: 0.08em;
  color: var(--soft);
}

.actions {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 8px;
}

.actions button {
  height: 46px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: transparent;
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
}

.actions button:disabled {
  opacity: 0.4;
}

.actions button.danger {
  color: var(--danger);
}

/* ---------- stats */
.stats-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}

.section-title {
  margin: 0;
  font-family: var(--display);
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.14em;
  color: var(--muted);
}

.stats {
  background: var(--surface);
  border-radius: 14px;
  padding: 4px 12px;
  font-variant-numeric: tabular-nums;
}

.stats-row {
  display: grid;
  grid-template-columns: minmax(90px, 1fr) repeat(var(--cols), minmax(0, 1fr));
  gap: 6px;
  padding: 9px 0;
  border-bottom: 1px solid var(--line2);
  font-size: 14px;
}

.stats-row:last-child {
  border-bottom: 0;
}

.stats-row span:not(:first-child) {
  text-align: right;
}

.stats-row span:first-child {
  color: var(--soft);
}

.stats-row.head span {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 5px;
  font-family: var(--display);
  font-weight: 700;
  font-size: 13px;
  text-transform: uppercase;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
}

.stats-row.head .dot {
  width: 8px;
  height: 8px;
  flex-basis: 8px;
}

.end-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* ---------- turn flash */
.turn-flash {
  position: fixed;
  inset: 0;
  z-index: 30;
  border: 0;
  background: var(--c);
  color: var(--on-accent);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 24px;
  text-align: center;
}

.tf-name {
  font-family: var(--display);
  font-weight: 800;
  font-size: clamp(40px, 13vw, 72px);
  line-height: 1;
  text-transform: uppercase;
}

.tf-score {
  font-family: var(--display);
  font-weight: 800;
  font-size: clamp(32px, 10vw, 56px);
  line-height: 1;
  opacity: 0.85;
}

.flash-enter-active,
.flash-leave-active {
  transition: opacity 0.18s ease;
}

.flash-enter-from,
.flash-leave-to {
  opacity: 0;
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

/* ---------- leg score */
.scoreline {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 12px 6px;
  border-radius: 14px;
  background: var(--surface);
}

.sl-sides {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  width: 100%;
}

.duo .sl-sides {
  grid-auto-flow: initial;
  grid-auto-columns: initial;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
}

.sl-side {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
}

.duo .sl-side {
  flex-direction: row;
  justify-content: flex-end;
  gap: 10px;
}

.duo .sl-side:last-child {
  flex-direction: row-reverse;
}

.sl-name {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  font-family: var(--display);
  font-weight: 700;
  font-size: 15px;
  text-transform: uppercase;
  color: var(--soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sl-name .dot {
  width: 8px;
  height: 8px;
  flex-basis: 8px;
}

.sl-legs {
  font-family: var(--display);
  font-weight: 800;
  font-size: 40px;
  line-height: 1;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.sl-side.lead .sl-legs {
  color: var(--c);
}

.sl-side.lead .sl-name {
  color: var(--text);
}

.sl-sep {
  font-family: var(--display);
  font-weight: 800;
  font-size: 30px;
  color: var(--faint);
}

.sl-target {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--muted);
}

/* ---------- Shanghai / Around the Clock */
.page-title.xlong {
  font-size: 18px;
}

.turn-aim {
  font-size: 13px;
  font-weight: 600;
  color: var(--soft);
  white-space: nowrap;
}

.sh-cell {
  font-family: var(--display);
  font-weight: 800;
  font-size: 18px;
  color: var(--text);
}

.sh-cell.minus {
  color: var(--danger);
}

.sh-cell.out {
  opacity: 0.45;
}

.sh-cell.zero {
  color: var(--faint);
}

.sh-note {
  margin: 6px 4px 4px;
  font-size: 12px;
  color: var(--muted);
  text-align: center;
}

.atc-board {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.atc-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 12px;
  background: var(--surface);
  box-shadow: inset 3px 0 0 var(--c);
}

.atc-row.active {
  background: color-mix(in srgb, var(--c) 14%, var(--surface));
}

.atc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.atc-next {
  font-family: var(--display);
  font-weight: 800;
  font-size: 26px;
  line-height: 1;
  color: var(--c);
}

.atc-track {
  display: grid;
  grid-template-columns: repeat(21, minmax(0, 1fr));
  gap: 2px;
}

.atc-board.many .atc-row {
  flex-direction: row;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
}

.atc-board.many .atc-head {
  flex: 0 0 66px;
  flex-direction: column;
  align-items: flex-start;
  gap: 0;
  min-width: 0;
}

.atc-board.many .atc-head .b-pname {
  max-width: 100%;
  font-size: 12px;
}

.atc-board.many .atc-next {
  font-size: 18px;
}

.atc-board.many .atc-track {
  flex: 1;
  min-width: 0;
}

.atc-board.many .atc-step {
  height: 15px;
  font-size: 8px;
}

.atc-step {
  height: 18px;
  border-radius: 3px;
  background: var(--key);
  color: var(--faint);
  font-size: 9px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.atc-step.done {
  background: var(--c);
  color: var(--on-accent);
}

.atc-step.half {
  background: linear-gradient(90deg, var(--c) 50%, var(--key) 50%);
  color: var(--text);
}

.atc-step.cur {
  box-shadow: inset 0 0 0 2px var(--c);
  color: var(--text);
}

.quick-pad.two {
  grid-template-columns: 2fr 1fr;
}

.quick-pad.two .key:not(.miss) {
  background: var(--accent);
  color: var(--on-accent);
  font-size: 24px;
}

.walk-legend {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.wl {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 6px 8px;
  border-radius: 10px;
  background: var(--surface);
  box-shadow: inset 3px 0 0 var(--c);
}

.wl.active {
  background: color-mix(in srgb, var(--c) 16%, var(--surface));
}

.wl .dot {
  width: 8px;
  height: 8px;
  flex-basis: 8px;
}

.wl-name {
  min-width: 0;
  font-family: var(--display);
  font-weight: 700;
  font-size: 13px;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wl-field {
  margin-left: auto;
  font-family: var(--display);
  font-weight: 800;
  font-size: 18px;
  color: var(--c);
}

.wl-count {
  font-size: 11px;
  color: var(--muted);
  white-space: nowrap;
}

.quick-pad .key.m3 {
  background: color-mix(in srgb, var(--accent) 22%, var(--key));
}

.view-toggle {
  display: flex;
  align-self: center;
  gap: 2px;
  margin-top: -4px;
  padding: 3px;
  border-radius: 999px;
  background: var(--surface);
}

.view-toggle button {
  height: 30px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  font-weight: 600;
}

.view-toggle button.selected {
  background: var(--key);
  color: var(--text);
}

.bull-wait.now {
  color: var(--c);
  font-weight: 700;
}

.room-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px 6px 14px;
  border-radius: 12px;
  background: var(--surface);
  font-size: 13px;
  font-weight: 600;
  color: var(--soft);
}

.link-btn.small {
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
}
</style>
