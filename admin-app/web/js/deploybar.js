// What the deploy bar at the top of every tab should show. Pure function, so it can be unit tested.
//
// runs:      latest runs of every tracked workflow (github.js summarizeRun, plus .repo, .workflow,
//            .kind 'ftp' (uploads to a live site) or 'github' (work that stays on GitHub), .label)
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
      items.push({ kind: 'missing', repo: p.repo, workflow: p.workflow, where: p.kind || 'ftp', title: p.label, text: "GitHub hasn't started this run. Check Activity or the Actions tab." });
      continue;
    }
    nextPending.push(p);
    items.push({ kind: 'waiting', repo: p.repo, workflow: p.workflow, where: p.kind || 'ftp', title: p.label, text: 'Sent. Waiting for GitHub to start it...', elapsed: now - p.since });
  }

  for (const r of sorted) {
    if (r.state === 'running') {
      nextWatched.add(r.id);
      const p = progress.get(r.id) || { fraction: 0, current: '', done: 0, total: 0 };
      const queued = r.status === 'queued' || r.status === 'waiting' || r.status === 'pending';
      items.push({
        kind: 'running', repo: r.repo, workflow: r.workflow, id: r.id, title: r.title, url: r.url, dryRun: /dry run/i.test(r.title || ''), where: r.kind || 'ftp', label: r.label,
        percent: Math.round(p.fraction * 100),
        text: queued ? 'Queued, waiting for a runner...' : p.current ? `Step ${Math.min(p.done + 1, p.total)} of ${p.total}: ${p.current}` : 'Starting...',
        elapsed: now - Date.parse(r.started || r.created),
      });
    }
  }

  // Watched runs that just finished: report each once, then stop watching them.
  for (const done of sorted.filter((r) => nextWatched.has(r.id) && r.state !== 'running')) {
    items.push({
      kind: 'finished', repo: done.repo, workflow: done.workflow, id: done.id, title: done.title, url: done.url, state: done.state, dryRun: /dry run/i.test(done.title || ''),
      where: done.kind || 'ftp', label: done.label, text: finishedText(done),
    });
    nextWatched.delete(done.id);
  }
  return { items, pending: nextPending, watched: nextWatched };
}

export function formatElapsed(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '';
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
}

export function finishedText(r) {
  const dry = /dry run/i.test(r.title || '');
  if (r.state === 'cancelled') return (r.kind === 'github' ? 'Cancelled on GitHub.' : 'Deploy was cancelled.');
  if (r.state !== 'success') return r.kind === 'github' ? 'Failed on GitHub. Open it to see why.' : 'Deploy failed. Open it to see why.';
  if (r.kind !== 'github') return dry ? 'Dry run finished. Nothing was uploaded.' : 'Deploy finished. The site is updated.';
  if (/(zip|patch)-to-pr/.test(r.workflow || '')) return 'Pull request opened on GitHub. Merge it from the site page, then deploy.';
  if (/^build-/.test(r.workflow || '')) return 'Build finished on GitHub. The APK is on the run page.';
  if (/meshy/.test(r.workflow || '')) return dry ? 'Meshy dry run finished on GitHub. Nothing was spent.' : 'Meshy queue run finished on GitHub.';
  return 'Finished on GitHub.';
}
