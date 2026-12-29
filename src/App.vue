<template>
  <div id="app">
    <div v-if="!authState.ready" class="boot" aria-hidden="true"></div>
    <PasswordGate v-else-if="!unlocked" @unlocked="unlock" />
    <template v-else>
      <router-view/>
      <AppDialog />
    </template>
  </div>
</template>

<script>
import { computed, watch } from 'vue';
import AppDialog from './components/AppDialog.vue';
import PasswordGate from './components/PasswordGate.vue';
import { initDeviceSettings, startSharedSettings } from './settings';
import { authState, initAuth } from './auth';

// The old cookie-only gate is replaced by a real Firebase login.
document.cookie = 'borgdart_access=; Max-Age=0; Path=/';

export default {
  name: 'App',
  components: {
    AppDialog,
    PasswordGate,
  },
  setup() {
    initDeviceSettings();
    initAuth();
    const unlocked = computed(() => Boolean(authState.user));
    // The database is only read once signed in (the rules require it).
    watch(unlocked, (on) => { if (on) startSharedSettings(); }, { immediate: true });
    const unlock = () => {};
    return { authState, unlocked, unlock };
  },
}
</script>

<style>
:root,
:root[data-theme="dark"] {
  --bg: #0E0F12;
  --surface: #181A20;
  --key: #1E2027;
  --key-hover: #272A33;
  --key2: #23262E;
  --line: #2A2D36;
  --line2: #262932;
  --text: #F2F2EE;
  --muted: #9AA0AD;
  --soft: #C5C9D2;
  --faint: #6B7080;
  --accent: #5B95FF;
  --accent-hover: #7AAAFF;
  --chart: #4A85F5;
  --p1: #4A85F5;
  --p2: #D9762E;
  --p3: #1FA39B;
  --p4: #C25BC4;
  --p5: #C9A227;
  --p6: #E0637A;
  --on-accent: #0E0F12;
  --gold: #FFB547;
  --on-gold: #0E0F12;
  --gold-text: #FFB547;
  --danger: #FF9B8A;
  --danger-hover: #FFB3A6;
  --bad-bg: #3A2A2A;
  --placeholder: #3A3E49;
  --backdrop: rgba(14, 15, 18, 0.8);
  --shadow: rgba(0, 0, 0, 0.5);
  --display: 'Barlow Condensed', 'Arial Narrow', sans-serif;
  color-scheme: dark;
}

:root[data-theme="light"] {
  --bg: #F3F4F6;
  --surface: #FFFFFF;
  --key: #ECEEF2;
  --key-hover: #E1E4EA;
  --key2: #E4E7EC;
  --line: #D5D9E0;
  --line2: #E7E9EE;
  --text: #14161B;
  --muted: #5D6370;
  --soft: #353A45;
  --faint: #8A909C;
  --accent: #2F6FE4;
  --accent-hover: #255CC4;
  --chart: #2F6FE4;
  --p1: #2F6FE4;
  --p2: #B8621F;
  --p3: #0A8F84;
  --p4: #A33FA8;
  --p5: #8F7208;
  --p6: #C4384F;
  --on-accent: #FFFFFF;
  --gold: #F2A93B;
  --on-gold: #14161B;
  --gold-text: #A35F00;
  --danger: #C9452F;
  --danger-hover: #A93522;
  --bad-bg: #FBE3DF;
  --placeholder: #A9AEB8;
  --backdrop: rgba(20, 22, 28, 0.45);
  --shadow: rgba(20, 22, 28, 0.18);
  color-scheme: light;
}

/* Stop iPhone zooming in when keys are tapped quickly (e.g. "0", "0"). */
html {
  touch-action: manipulation;
  -webkit-text-size-adjust: 100%;
}

button,
a,
input,
select,
label {
  touch-action: manipulation;
}

button {
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

html,
body {
  margin: 0;
  min-height: 100%;
  background: var(--bg);
  transition: background-color 0.2s;
}

/* ---------- "Lås til spil": one fixed screen, no scrolling ---------- */
html.game-locked,
html.game-locked body {
  height: 100%;
  overflow: hidden;
  overscroll-behavior: none;
}

html.game-locked body {
  position: fixed;
  inset: 0;
  width: 100%;
}

html.game-locked .lock-hide {
  display: none !important;
}

html.game-locked .game-screen {
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding-top: max(10px, env(safe-area-inset-top));
  padding-bottom: max(10px, env(safe-area-inset-bottom));
}

html.game-locked .game-screen > .lock-col {
  flex: 1;
  min-height: 0;
  width: 100%;
}

html.game-locked .lock-col {
  display: flex;
  flex-direction: column;
  min-height: 0;
  gap: 10px;
}

html.game-locked .lock-col > .lock-col {
  flex: 1;
}

/* The keypad takes whatever height is left. */
html.game-locked .keypad {
  flex: 1;
  min-height: 0;
  grid-auto-rows: minmax(40px, 1fr);
}

html.game-locked .keypad .key {
  height: auto;
  min-height: 40px;
}

html.game-locked .q-row {
  min-height: 40px;
  padding-top: 4px;
  padding-bottom: 4px;
}

/* Local game locked on a short phone: shrink the active card and queue. */
@media (max-height: 780px) {
  html.game-locked .local .active-card { padding: 8px 14px 10px; gap: 2px; }
  html.game-locked .local .active-name { font-size: 24px; margin-top: 2px; }
  html.game-locked .local .active-score { font-size: clamp(52px, 10vh, 84px); }
  html.game-locked .local .active-meta { display: none; }
  html.game-locked .local .queue { gap: 4px; }
  html.game-locked .local .q-row { min-height: 32px; padding-top: 2px; padding-bottom: 2px; }
  /* 5-6 players on one phone: compact queue and boards. */
  html.game-locked .local.crowd .queue { gap: 3px; }
  html.game-locked .local.crowd .q-row { min-height: 24px; padding-top: 0; padding-bottom: 0; }
  html.game-locked .local.crowd .q-score { font-size: 20px; }
  html.game-locked .local.crowd .active-score { font-size: clamp(44px, 8vh, 64px); }
  html.game-locked .cricket .visit-dart { width: 40px; }
  html.game-locked .page-title { white-space: nowrap; font-size: 22px; }
  html.game-locked .ai .focus-card { padding-top: 10px; padding-bottom: 10px; }
  html.game-locked .ai .focus-score { font-size: clamp(56px, 11vh, 96px); }
  html.game-locked .ai .focus-recent { display: none; }
  html.game-locked .ai .bot-darts { padding-top: 4px; padding-bottom: 4px; min-height: 0; }
  html.game-locked .cricket .lock-col { gap: 7px; }
  html.game-locked .cricket .turn-card { padding-top: 6px; padding-bottom: 6px; }
  html.game-locked .cricket .turn-name { font-size: 22px; }
  html.game-locked .cricket .visit-dart { height: 34px; }
  html.game-locked .cricket .last-visit { margin: 0; }
  html.game-locked .cricket .b-player { padding-top: 3px; padding-bottom: 3px; }
  html.game-locked .cricket .b-points { font-size: 24px; }
  html.game-locked .cricket .b-cell { height: 26px; }
  html.game-locked .cricket .b-num { font-size: 19px; }
  html.game-locked .cricket .mult button { height: 36px; }
  html.game-locked .cricket .scoreline { padding-top: 4px; padding-bottom: 3px; }
  html.game-locked .cricket .sl-legs { font-size: 30px; }
  html.game-locked .cricket .lv { padding-top: 4px; padding-bottom: 4px; gap: 2px; }
  html.game-locked .cricket .lv-dart, html.game-locked .cricket .lv-none { height: 22px; }
  html.game-locked .cricket .turn-aim { display: none; }
  html.game-locked .cricket .walk-board svg { max-height: 27vh; }
  html.game-locked .cricket .cricket-dartboard svg { max-height: 25vh; }
  html.game-locked .cricket .wl { padding-top: 3px; padding-bottom: 3px; }
  html.game-locked .cricket .lock-col { gap: 6px; }
  html.game-locked .cricket .sl-target,
  html.game-locked .cricket .b-legs { display: none; }
  html.game-locked .cricket .turn-card { padding-top: 4px; padding-bottom: 4px; }
  html.game-locked .cricket .turn-left { flex-direction: row; align-items: center; gap: 8px; }
  html.game-locked .cricket .turn-tag { align-self: center; }
  html.game-locked .cricket .b-cell { height: 24px; }
  html.game-locked .cricket .mult button { height: 32px; }
  html.game-locked .cricket .last-visits.many ~ .board .b-cell { height: 23px; }
  html.game-locked .cricket .last-visits.many { gap: 4px; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); }
  html.game-locked .cricket .last-visits.many .lv { padding: 3px 4px 4px 6px; }
  html.game-locked .cricket .last-visits.many .lv-name { font-size: 11px; }
  html.game-locked .cricket .last-visits.many .lv-me,
  html.game-locked .cricket .last-visits.many .lv-pts { display: none; }
  html.game-locked .cricket .last-visits.many .lv-darts { gap: 2px; width: 100%; }
  html.game-locked .cricket .last-visits.many .lv-dart { min-width: 0; flex: 1; height: 20px; padding: 0 2px; font-size: 12px; }
  html.game-locked .cricket .last-visits.many .lv-none { height: 20px; font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  html.game-locked .cricket .actions button { height: 40px; }
  /* 5-6 players: these come last so they win over the rules above. */
  html.game-locked .cricket.crowd .board .b-row .b-cell { height: 17px; }
  html.game-locked .cricket.crowd .board .b-row .b-num { font-size: 14px; line-height: 1; }
  html.game-locked .cricket.crowd .board .mark { width: 16px; height: 16px; }
  html.game-locked .cricket.crowd .board .b-points { font-size: 20px; }
  html.game-locked .cricket.crowd .last-visits.many .lv { padding-top: 2px; padding-bottom: 2px; }
  html.game-locked .cricket.crowd .last-visits.many .lv-dart,
  html.game-locked .cricket.crowd .last-visits.many .lv-none { height: 17px; font-size: 11px; }
  html.game-locked .cricket.crowd .last-visits.many .lv-name { font-size: 10px; }
  html.game-locked .cricket.crowd .atc-board.many { gap: 3px; }
  html.game-locked .cricket.crowd .atc-board.many .atc-row { padding-top: 2px; padding-bottom: 2px; }
  html.game-locked .cricket.crowd .atc-board.many .atc-step { height: 13px; }
}

.boot {
  min-height: 100vh;
  background: var(--bg);
}

/* Opened from the home screen on iPhone the page runs under the status bar:
   keep content clear of the notch and the home indicator. */
html:not(.game-locked) #app {
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
}

#app {
  font-family: 'Barlow', system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: var(--text);
  margin: 0;
}

/* Queued X01 score: float over the header on the locked screen so the keypad keeps its room. */
html.game-locked .queue-banner {
  position: fixed;
  top: max(6px, env(safe-area-inset-top));
  left: 10px;
  right: 10px;
  z-index: 60;
  box-shadow: 0 6px 20px var(--shadow);
}
</style>
