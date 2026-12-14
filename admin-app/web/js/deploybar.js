// What the deploy bar at the top of every tab should show. Pure function, so it can be unit tested.
//
// runs:      latest runs of every deploy workflow (github.js summarizeRun, plus .repo and .workflow)
// progress:  Map run id -> { fraction, current, done, total } for running runs
// pending:   deploys started from this app that GitHub may not list yet:
//            [{ label, repo, workflow, since, known }] where known lists run ids that existed before the start
// watched:   Set of run ids we have shown as running or matched to a pending start
// Returns { items, pending, watched } where items is what to draw (newest first) and
// pending/watched are the updated state to keep for the next poll.

export const PENDING_GRACE_MS = 15000; // GitHub's clock vs ours, and dispatch -> run delay
export const PENDING_GIVE_UP_MS = 120000;

export function deployBarModel({ runs = [], progress = new Map(), pending = [], watched = new Set(), now = Date.now() }) {
  const sorted = [...runs].sort((a, b) => (b.created || '').localeCompare(a.created || ''));
  const nextWatched = new Set(watched);
  const nextPending = [];
  const items = [];

  // Match each deploy started from the app to the run GitHub created for it.
  for (const p of pending) {
    const match = sorted.find((r) => r.repo === p.repo && r.workflow === p.workflow && !(p.known || []).includes(r.id) && Date.parse(r.created) >= p.since - PENDING_GRACE_MS);
    if (match) { nextWatched.add(match.id); continue; }
    if (now - p.since > PENDING_GIVE_UP_MS) {
      items.push({ kind: 'missing', title: p.label, text: "GitHub hasn't started this run. Check Activity or the Actions tab." });
      continue;
    }
    nextPending.push(p);
    items.push({ kind: 'waiting', title: p.label, text: 'Sent. Waiting for GitHub to start it...', elapsed: now - p.since });
  }

  for (const r of sorted) {
    if (r.state === 'running') {
      nextWatched.add(r.id);
      const p = progress.get(r.id) || { fraction: 0, current: '', done: 0, total: 0 };
      const queued = r.status === 'queued' || r.status === 'waiting' || r.status === 'pending';
      items.push({
        kind: 'running', id: r.id, title: r.title, url: r.url, dryRun: /dry run/i.test(r.title || ''),
        percent: Math.round(p.fraction * 100),
        text: queued ? 'Queued, waiting for a runner...' : p.current ? `Step ${Math.min(p.done + 1, p.total)} of ${p.total}: ${p.current}` : 'Starting...',
        elapsed: now - Date.parse(r.started || r.created),
      });
    }
  }

  // Nothing running or waiting: show the newest watched run that just finished.
  if (!items.some((i) => i.kind === 'running' || i.kind === 'waiting')) {
    const done = sorted.find((r) => nextWatched.has(r.id) && r.state !== 'running');
    if (done) {
      items.push({
        kind: 'finished', id: done.id, title: done.title, url: done.url, state: done.state, dryRun: /dry run/i.test(done.title || ''),
        text: done.state === 'success' ? (/dry run/i.test(done.title || '') ? 'Dry run finished. Nothing was uploaded.' : 'Deploy finished. The site is updated.')
          : done.state === 'cancelled' ? 'Deploy was cancelled.' : 'Deploy failed. Open it to see why.',
      });
      nextWatched.clear(); // shown once; a new start or run replaces it
    }
  }
  return { items, pending: nextPending, watched: nextWatched };
}

export function formatElapsed(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '';
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
}
