'use strict';
/* Life in the house (RF-V1-04, RF-PET-05): the companion walks a little, looks around, plays when touched and sleeps
 * at night. The plan stays here, out of the HTML, because every action of the kid draws the screen again. */
const House = {
  x: 0, goal: 0, right: false, mode: 'idle', until: 0, last: 0, awake: 0,
  /** How far the pet can go to each side, in art pixels: from beside the kid to the edge of the scene. */
  room(el) {
    const s = el.closest('.scene'), tail = +el.querySelector('.petfig').style.getPropertyValue('--r'), z = parseFloat(getComputedStyle(el).getPropertyValue('--ps')) / 2 || 2, me = el.getBoundingClientRect(), kid = s.querySelector('.kidfig').getBoundingClientRect();
    return [Math.round((kid.right - me.left) / z + this.x) - 4, Math.round((s.getBoundingClientRect().right - me.right) / z + this.x) - tail];
  },
  asleep(el) { return el.dataset.night === '1' && PetPlay.now() > this.awake; },
  reset() { this.x = this.goal = 0; this.right = false; this.mode = 'idle'; this.until = 0; },
  tick(t) {
    const wrap = $('#petwrap');
    if (!wrap || wrap.dataset.still) return;
    const fig = wrap.querySelector('.petfig'), dt = Math.min(200, t - this.last);
    this.last = t;
    if (!fig) return;
    if (fig._busy > t) return;
    const night = this.asleep(wrap);
    if (calmMotion() || wrap.classList.contains('missing')) return this.show(wrap, fig, wrap.classList.contains('missing') ? 'sad' : night ? 'sleep' : 'idle');
    if (night) { this.show(wrap, fig, 'sleep'); return; }
    if (this.mode === 'walk') {
      const d = this.goal - this.x, step = dt * 0.016 * (PET[fig.dataset.pet].pace || 1);
      if (Math.abs(d) <= step) { this.x = this.goal; this.mode = 'idle'; this.right = false; this.until = t + 2500 + Math.random() * 5000; } else { this.right = d > 0; this.x += Math.sign(d) * step; }
    } else if (t > this.until) {
      const [a, b] = this.room(wrap), to = Math.round(a + Math.random() * (b - a));
      if (this.until && b - a > 9) { this.mode = 'walk'; this.goal = Math.abs(to - this.x) > 7 ? to : this.x - a > b - this.x ? a : b; } else this.until = t + 1500 + Math.random() * 3500;
    }
    this.show(wrap, fig, this.mode);
  },
  show(wrap, fig, state) {
    wrap.style.setProperty('--px', Math.round(this.x));
    fig.classList.toggle('flip', state === 'walk' && this.right);
    wrap.classList.toggle('zzz', state === 'sleep');
    if (fig.dataset.st !== state) PetPlay.set(fig, state);
  },
  /** The pet of the house does something for a while: happy, eat, party... */
  play(state, ms) {
    const wrap = $('#petwrap'), fig = wrap && wrap.querySelector('.petfig');
    if (!fig) return;
    this.awake = PetPlay.now() + 9000;
    fig._busy = PetPlay.now() + ms;
    fig.classList.remove('flip');
    wrap.classList.remove('zzz');
    PetPlay.set(fig, state);
    fig._t0 = PetPlay.now();
  },
};
