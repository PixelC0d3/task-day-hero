'use strict';
/* Sounds made with WebAudio, no audio files (RF-AJU-03). Mute and music are saved in the settings and apply to every profile (RF-AJU-04). */

const Sound = {
  ctx: null,
  master: null,
  musicTimer: 0,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); // iPhone: 'interrupted' after a call or the lock screen
    return this.ctx;
  },
  on: () => !S || S.settings.sound !== false,
  /** One note: frequency (Hz), start offset and length (s), wave, volume, optional slide to another frequency. */
  note(c, f, at, len, type, vol, slideTo) {
    const o = c.createOscillator(), g = c.createGain();
    const t0 = c.currentTime + (at || 0);
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(f, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + len);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + len + 0.02);
  },
  play(name) {
    if (!Sound.on()) return;
    const c = Sound.ensure();
    if (c && SFX[name]) SFX[name](c);
  },
};
const N = { C4: 262, E4: 330, G4: 392, A4: 440, C5: 523, D5: 587, E5: 659, G5: 784, A5: 880, C6: 1047, E6: 1319, G6: 1568 };
const SFX = {
  tap: c => Sound.note(c, 700, 0, 0.05, 'square', 0.04),
  star: c => [N.E5, N.G5, N.C6].forEach((f, i) => Sound.note(c, f, i * 0.07, 0.18, 'triangle', 0.18)),
  approve: c => [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => Sound.note(c, f, i * 0.09, 0.3, 'triangle', 0.2)),
  shake: c => [0, 0.12, 0.24].forEach(t => Sound.note(c, 140, t, 0.08, 'square', 0.06, 110)),
  open: c => Sound.note(c, 220, 0, 0.6, 'sawtooth', 0.08, 1400),
  reveal: c => { [N.C5, N.E5, N.G5].forEach(f => Sound.note(c, f, 0, 0.6, 'triangle', 0.12)); [N.C6, N.E6, N.G6].forEach((f, i) => Sound.note(c, f, 0.12 + i * 0.06, 0.25, 'sine', 0.1)); },
  unlock: c => [N.G4, N.C5, N.E5, N.G5, N.E5, N.G5, N.C6].forEach((f, i) => Sound.note(c, f, i * 0.1, i === 6 ? 0.6 : 0.16, 'square', 0.07)),
  wrong: c => Sound.note(c, 180, 0, 0.25, 'sawtooth', 0.08, 120),
  pop: c => Sound.note(c, 500, 0, 0.12, 'sine', 0.15, 900),
};
/* Every button makes a soft tap. */
document.addEventListener('click', e => { if (e.target.closest('[data-act]')) Sound.play('tap'); }, true);

/* Optional music: a calm pentatonic loop, synthesized. Starts after a touch (browsers block audio before). */
const MELODY = [N.C5, N.E5, N.G5, N.E5, N.D5, N.G4, N.A4, N.C5, N.E5, N.D5, N.C5, N.A4, N.G4, N.A4, N.C5, 0];
const Music = {
  step: 0,
  wanted: () => !!(S && S.settings.music && S.settings.sound !== false),
  sync() {
    if (Music.wanted() && !Sound.musicTimer) {
      if (!Sound.ensure()) return;
      Sound.musicTimer = setInterval(() => {
        if (!Music.wanted() || document.hidden) return;
        const f = MELODY[Music.step++ % MELODY.length];
        if (f) Sound.note(Sound.ctx, f, 0, 0.42, 'sine', 0.035);
        if (Music.step % 4 === 1) Sound.note(Sound.ctx, N.C4 / (Music.step % 8 === 1 ? 1 : 1.335), 0, 0.9, 'triangle', 0.03);
      }, 450);
    } else if (!Music.wanted() && Sound.musicTimer) { clearInterval(Sound.musicTimer); Sound.musicTimer = 0; }
  },
};
document.addEventListener('pointerdown', () => Music.sync(), { once: false, passive: true });

/** Mute button, always visible for the kid (house and "Who is playing?"). */
function muteButton() {
  const on = Sound.on();
  return '<button class="ibtn" data-act="mute" aria-pressed="' + !on + '" aria-label="' + t(on ? 'sound.mute' : 'sound.unmute') + '">' + icon(on ? 'sound' : 'mute') + '</button>';
}
ACTIONS.mute = () => { if (!S) return; S.settings.sound = S.settings.sound === false; commit(); Music.sync(); };
PANEL_ROWS.push({ group: 'device', order: 20, icon: 'sound', label: () => t('sound.effects'), value: () => t(Sound.on() ? 'common.yes' : 'common.no'), act: 'mute' });
PANEL_ROWS.push({ group: 'device', order: 30, icon: 'music', label: () => t('sound.music'), value: () => t(S.settings.music ? 'common.yes' : 'common.no'), act: 'music' });
ACTIONS.music = () => { S.settings.music = !S.settings.music; if (S.settings.music) S.settings.sound = true; commit(); Music.sync(); };
