'use strict';
/* Push the boxes (RF-JOG-07): the kid walks in a garden and pushes each box to a mark. The boxes are never pulled, and one at a time moves.
 * The stages were made for this game by a program that starts with the boxes in place and pulls them away; the tests solve each one. */

/* One text per stage, the rows between bars: # hedge, $ box, . mark, * box on a mark, @ the kid, + the kid on a mark. */
const BOX_STAGES = [
  '#######/#     #/#@ $ .#/#     #/#######', '######/#@   #/# $  #/#    #/# .  #/######', '#######/#  .  #/#     #/#  $  #/# @   #/#######', '######/#    #/#@$  #/##  .#/######',
  '######/#   .#/#  $@#/#  # #/######', '#######/# #   #/# #   #/#.  $##/#   @##/#######', '######/#.#@##/#  $ #/#    #/#  ###/######', '#######/#.    #/#@$   #/####  #/####  #/#######',
  '######/#. . #/#    #/#$$ ##/# @ ##/######', '######/#    #/##$  #/#..$ #/#  @##/######', '######/#   ##/##$  #/#@$. #/#   .#/######', '######/##   #/#+$  #/#  $ #/#.  ##/######',
  '######/#    #/#@$  #/##$. #/##  .#/######', '######/#  #.#/#  # #/# $$.#/##@  #/######', '######/#  ..#/#  $##/#@$  #/##   #/######', '#######/###  ##/### $@#/#  $ ##/#..  ##/#     #/#######',
  '#######/# .  ##/# .@###/# $$###/##    #/##    #/#######', '#######/###   #/# @$  #/#   $ #/#.   ##/#.  ###/#######', '#######/#    ##/#  ####/#  #@.#/#  $$ #/#    .#/#######',
  '#######/#.  ###/# .   #/##  $##/##  $@#/#     #/#######', '#######/#. ## #/#. ## #/# $   #/#@$  ##/#  # ##/#######', '#######/# @####/# $$ ##/#   . #/###   #/#   . #/#######',
  '#######/#  . .#/##  $ #/# ##$.#/#   $@#/#     #/#######', '#######/#     #/#    ##/# $$*.#/###@  #/#####.#/#######', '########/#      #/#. . $ #/#  #$  #/#. #@$ #/##  #  #/########',
  '########/#..    #/#      #/# .# $ #/# ##$$ #/# # @  #/########', '########/# @#.. #/##$##. #/#      #/#  $$  #/#      #/########', '########/#      #/#.  #  #/#$$@$  #/#. #  ##/# .#  ##/########',
  '########/####   #/####$  #/##@$   #/##. $ ##/#..  ###/########', '########/#   ####/#  $@  #/##$$ . #/#    . #/####  .#/########', '########/#.     #/#.     #/# # $  #/#.##$  #/###@$  #/####   #/########',
  '#########/# ##    #/# ##   ##/# ## $###/#   @$  #/#..  $  #/#.    ###/#########', '########/# .    #/# . .@ #/#  ##$##/#   $ ##/###$  ##/#      #/########',
  '#########/# #  # .#/# #  . .#/#       #/#    #  #/##$ $@$ #/##   ## #/#########', '########/######.#/######.#/###@ . #/#  $$  #/#   $###/#    ###/########',
  '#########/# ...   #/#  ###  #/# $     #/# #   $@#/# ###$ ##/##      #/#########', '########/#   .. #/##. .  #/# $$   #/#@$  ###/# $#####/#  #####/########',
  '#########/#..#    #/#. ##$  #/# .   $ #/#     @##/##   $$##/#       #/#########', '#########/#..+#####/# $*#####/##$ #  ##/##   $  #/#       #/# ###   #/#########',
];
const BOX_WAYS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
GameRules.boxes = {
  /** A stage ready to play: { w, h, walls, marks, boxes, at, face, moves, past }. The places are x + y * w. */
  start(n) {
    const rows = BOX_STAGES[n].split('/'), w = rows[0].length, all = rows.join(''), find = set => [...all].flatMap((c, i) => (set.includes(c) ? i : []));
    return { w, h: rows.length, walls: new Set(find('#')), marks: new Set(find('.*+')), boxes: find('$*'), at: find('@+')[0], face: 'down', moves: 0, past: [] };
  },
  /** One step. Returns 'walk', 'push', or null when something is in the way. */
  move(st, way) {
    const [dx, dy] = BOX_WAYS[way], to = st.at + dx + dy * st.w, box = st.boxes.indexOf(to), next = to + dx + dy * st.w;
    st.face = way;
    if (st.walls.has(to) || (box >= 0 && (st.walls.has(next) || st.boxes.includes(next)))) return null;
    st.past.push([st.at, st.boxes.slice()]);
    if (box >= 0) st.boxes[box] = next;
    st.at = to;
    st.moves++;
    return box >= 0 ? 'push' : 'walk';
  },
  undo(st) {
    const last = st.past.pop();
    if (last) { [st.at, st.boxes] = last; st.moves--; }
    return !!last;
  },
  done: st => st.boxes.every(b => st.marks.has(b)),
  /** The steps to walk to a place without pushing anything, or null. */
  path(st, to) {
    const from = { [st.at]: [] }, queue = [st.at];
    for (const c of queue) {
      if (c === to) return from[c];
      for (const [way, [dx, dy]] of Object.entries(BOX_WAYS)) {
        const n = c + dx + dy * st.w;
        if (!from[n] && !st.walls.has(n) && !st.boxes.includes(n)) { from[n] = from[c].concat(way); queue.push(n); }
      }
    }
    return null;
  },
  /** A box in a corner that is not a mark never comes out: the pet warns the kid. */
  stuck: st => st.boxes.some(b => !st.marks.has(b) && [-1, 1].some(x => st.walls.has(b + x)) && [-st.w, st.w].some(y => st.walls.has(b + y))),
};
