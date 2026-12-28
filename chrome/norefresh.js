// Runs inside Facebook's own page, before its code does.
//
// When you come back to the tab or window, Facebook checks how long you were
// away. After a few minutes it throws the feed away and jumps to the top. Here
// Facebook still learns that you left and came back (so videos pause and
// messages aren't marked as seen while you're gone), but for the instant it does
// that check, the clock says you were only gone a second.
(() => {
  'use strict';
  const realDate = Date.now.bind(Date);
  const realPerf = performance.now.bind(performance);
  let shift = 0;       // how far back the clock is set right now; normally 0
  let awaySince = null;
  let restore = 0, settle = 0;

  Date.now = () => realDate() - shift;
  performance.now = () => realPerf() - shift;

  const on = () => document.documentElement?.hasAttribute('data-cf-norefresh');

  function left() {
    clearTimeout(settle);
    if (awaySince === null) awaySince = realPerf();
  }

  function back() {
    if (awaySince === null || !on()) return;
    shift = Math.max(0, realPerf() - awaySince - 1000);
    clearTimeout(restore);
    restore = setTimeout(() => { shift = 0; }, 0);
    // Returning can send two signals, one for the tab and one for the window.
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (!document.hidden && document.hasFocus()) awaySince = null;
    }, 1500);
  }

  addEventListener('visibilitychange', () => (document.hidden ? left() : back()), true);
  // Only the window itself, not text boxes gaining and losing the cursor.
  addEventListener('blur', e => { if (e.target === window) left(); }, true);
  addEventListener('focus', e => { if (e.target === window) back(); }, true);
})();
