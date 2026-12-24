'use strict';
/* App identity and game rules (RNF-11). To rename the app, change APP.name. */

const APP = {
  name: 'Task Day Hero',
  storageKey: 'patinhas_v1', // localStorage key (requirements, section 6)
  devKey: 'patinhas_v1_dev', // test-mode clock (RF-DEV-02)
  version: 1,                // data schema version, used by migrations (RF-DAD-06)
  build: '1.10.0',
  icon: 'hero', iconSince: '2026-12-23', // the drawing of now (assets/icons, tools/icons.py) and when it came: who installed before may still have the old one (pwa.js)
  author: 'Pixel Codes',
  itch: 'https://pixelcodes.itch.io/task-day-hero', // the game's page (footer)
  home: 'https://pixelc0d3.github.io/task-day-hero/', // where the app installs from (GitHub Pages); the itch.io copy sends people here
  cloud: 'https://task-day-hero-sync.welington-rmonteiro.workers.dev', // the online family's sync server (cloud/README.md); empty = off. On localhost the dev server answers.
  languages: ['pt-BR', 'en'],
};

/* Balancing and limits. Values come from the requirements, section 4 (business rules). */
const RULES = {
  dayBonus: 10,            // RN-03 stars for a completed day (× multiplier)
  lateApprovalHour: 12,    // RN-02 a task marked on day D counts for D if approved before 12:00 of D+1
  maxShields: 2,           // RN-07
  shieldEvery: 7,          // RN-07 +1 shield at streak 7, 14, 21...
  maxProfiles: 6,          // RN-21
  maxTasksPerDay: 20,      // RN-21 per profile
  nameMax: 16,             // RN-21
  taskTitleMax: 60,        // RN-21
  familyNameMax: 24,       // RN-21
  taskStarsMin: 1,
  taskStarsMax: 50,
  historyDays: 120,        // RF-DAD-07
  missingDays: 3,          // RF-PET-08 pet misses the kid after 3 days without an approved task
  legendaryStreak: 7,      // RN-15 legendary pet also needs best streak >= 7
  pinFailLimit: 3,         // RN-20
  pinLockSeconds: 60,      // RN-20
  parentIdleMs: 120000,    // RF-PAI-05 parents' area locks after 2 min without a touch
  backupReminderDays: 7,   // RF-DAD-04
  multipliers: [0.5, 0.75, 1, 1.5, 2], // RF-PAI-03
  groupCelebrationsAbove: 3, // RF-APR-03
  rewardTextMax: 60, retryNoteMax: 60,
  potGoals: [300, 500, 800, 1200], // RF-V1-02
  seasonChance: 0.3, // RF-V1-07: chance of the season item in a themed box
};

/* Credits (RF-AJU-02). Add a line here when a third-party asset is used. */
const CREDITS = [
  { what: 'credits.art', who: 'Task Day Hero', license: 'credits.original' },
  { what: 'credits.font', who: 'Pixel-boy & AAA — Ninja Adventure Asset Pack', license: 'CC0', url: 'https://pixel-boy.itch.io/ninja-adventure-asset-pack' },
];
