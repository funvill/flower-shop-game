/**
 * Waits `ms` of time the page is actually shown: while the tab is hidden the
 * clock stops, so a scripted stretch (the book, the dark between days) never
 * runs on unseen and is never cut short by a tab left in the background.
 */
export function sleep(ms: number): Promise<void> {
  if (typeof document === 'undefined') return new Promise(resolve => setTimeout(resolve, ms));
  return new Promise(resolve => {
    let left = ms, from = 0, timer: ReturnType<typeof setTimeout> | null = null;
    const finish = () => { document.removeEventListener('visibilitychange', seen); resolve(); };
    const run = () => { from = performance.now(); timer = setTimeout(finish, left); };
    const pause = () => {
      if (timer === null) return;
      clearTimeout(timer); timer = null;
      left = Math.max(0, left - (performance.now() - from));
    };
    const seen = () => { if (document.hidden) pause(); else if (timer === null) run(); };
    document.addEventListener('visibilitychange', seen);
    if (!document.hidden) run();
  });
}
