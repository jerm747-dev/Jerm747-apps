// Small GitHub REST client for the admin app. No dependencies, so the same file runs in the
// Android WebView, a desktop browser and Node's test runner. `fetch` is injectable for tests.

export const API = 'https://api.github.com';

export class GitHubError extends Error {
  constructor(status, message, body) {
    super(message);
    this.name = 'GitHubError';
    this.status = status;
    this.body = body;
  }
}

// Turns a GitHub error response into a sentence a person can act on.
export function explainError(status, body, what) {
  const msg = (body && body.message) || '';
  if (status === 401) return `GitHub rejected the token (${msg || 'bad credentials'}). Paste a fresh token in Settings.`;
  if (status === 403 && /rate limit/i.test(msg)) return 'GitHub rate limit reached. Wait a few minutes and try again.';
  if (status === 403) return `The token isn't allowed to ${what}. Give it the permissions listed in Settings.`;
  if (status === 404) return `Not found while trying to ${what}. The repo, file or workflow may not be on main yet, or the token can't see that repo.`;
  if (status === 409) return `GitHub reported a conflict while trying to ${what}: ${msg}`;
  if (status === 422) return `GitHub refused to ${what}: ${msg}`;
  return `Couldn't ${what} (HTTP ${status}${msg ? ': ' + msg : ''}).`;
}

export function createClient({ token, fetchImpl = globalThis.fetch, api = API } = {}) {
  if (!fetchImpl) throw new Error('No fetch available');

  async function request(method, path, { body, what = 'reach GitHub', accept } = {}) {
    const headers = {
      Accept: accept || 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let res;
    try {
      res = await fetchImpl(api + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch (e) {
      throw new GitHubError(0, `Couldn't ${what}: no connection to GitHub (${e.message}).`);
    }
    if (res.status === 204) return null;
    const text = await res.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = text; }
    }
    if (!res.ok) throw new GitHubError(res.status, explainError(res.status, data, what), data);
    return data;
  }

  const enc = encodeURIComponent;
  const repoPath = (repo) => {
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error(`Bad repo name: ${repo}`);
    return `/repos/${repo}`;
  };
  const filePath = (p) => p.split('/').map(enc).join('/');

  return {
    request,

    whoami: () => request('GET', '/user', { what: 'check the token' }),

    repo: (repo) => request('GET', repoPath(repo), { what: `open ${repo}` }),

    // Starts a workflow_dispatch run. GitHub returns no run id, so callers refresh the run list.
    dispatch: (repo, workflow, inputs = {}, ref = 'main') =>
      request('POST', `${repoPath(repo)}/actions/workflows/${enc(workflow)}/dispatches`, {
        body: { ref, inputs: stringifyInputs(inputs) },
        what: `start ${workflow}`,
      }),

    runs: async (repo, workflow, perPage = 5) => {
      const data = await request('GET', `${repoPath(repo)}/actions/workflows/${enc(workflow)}/runs?per_page=${perPage}`, {
        what: `list runs of ${workflow}`,
      });
      return (data.workflow_runs || []).map(summarizeRun);
    },

    // Jobs of one run, with their steps (for progress) and ids (for annotations).
    jobs: async (repo, runId) => {
      const data = await request('GET', `${repoPath(repo)}/actions/runs/${Number(runId)}/jobs`, { what: 'read the run' });
      return data.jobs || [];
    },

    // Notices a job wrote with ::notice:: (the deploy file list lives there).
    annotations: (repo, jobId) =>
      request('GET', `${repoPath(repo)}/check-runs/${Number(jobId)}/annotations?per_page=50`, { what: 'read the run notes' }),

    // Every file path under a folder on main, relative to it ('' = whole repo).
    tree: async (repo, path = '') => {
      let sha = 'main';
      if (path) {
        const parts = path.split('/');
        const name = parts.pop();
        const parent = parts.join('/');
        const list = await request('GET', `${repoPath(repo)}/contents/${filePath(parent)}?ref=main`.replace('/contents/?', '/contents?'), { what: `look in ${parent || 'the repo'}` });
        const hit = (Array.isArray(list) ? list : []).find((e) => e.name === name && e.type === 'dir');
        if (!hit) return { files: [], truncated: false, missing: true };
        sha = hit.sha;
      }
      const data = await request('GET', `${repoPath(repo)}/git/trees/${enc(sha)}?recursive=1`, { what: `list ${path || 'the repo'}` });
      return { files: (data.tree || []).filter((e) => e.type === 'blob').map((e) => e.path), truncated: !!data.truncated, missing: false };
    },

    releaseByTag: (repo, tag) => request('GET', `${repoPath(repo)}/releases/tags/${enc(tag)}`, { what: `read release ${tag}` }),

    pulls: async (repo) => {
      const data = await request('GET', `${repoPath(repo)}/pulls?state=open&per_page=30`, { what: `list pull requests in ${repo}` });
      return data.map((p) => ({ number: p.number, title: p.title, branch: p.head && p.head.ref, url: p.html_url, draft: !!p.draft }));
    },

    merge: (repo, number, method = 'squash') =>
      request('PUT', `${repoPath(repo)}/pulls/${Number(number)}/merge`, { body: { merge_method: method }, what: `merge PR #${number}` }),

    readFile: async (repo, path, ref = 'main') => {
      const data = await request('GET', `${repoPath(repo)}/contents/${filePath(path)}?ref=${enc(ref)}`, { what: `read ${path}` });
      return decodeBase64Utf8(data.content || '');
    },

    // Creates or replaces one file on a branch (used for zip and patch uploads).
    // base64 is the file's content, already base64-encoded.
    // onProgress(fraction) reports the upload itself when the browser can (XMLHttpRequest).
    putFile: async (repo, path, base64, message, branch = 'main', { onProgress } = {}) => {
      let sha;
      try {
        const existing = await request('GET', `${repoPath(repo)}/contents/${filePath(path)}?ref=${enc(branch)}`, { what: `check ${path}` });
        sha = existing && existing.sha;
      } catch (e) {
        if (!(e instanceof GitHubError) || e.status !== 404) throw e;
      }
      const body = { message, content: base64, branch };
      if (sha) body.sha = sha;
      const url = `${repoPath(repo)}/contents/${filePath(path)}`;
      const data = onProgress && typeof XMLHttpRequest !== 'undefined'
        ? await xhrPut(api + url, token, body, onProgress, `upload ${path}`)
        : await request('PUT', url, { body, what: `upload ${path}` });
      return { path, commit: data && data.commit && data.commit.html_url };
    },

    // Makes a new branch off `base` holding extra files, in one commit (git data API, so large
    // binaries go up once as a blob). files: [{ path, base64 } | { path, text }]. Used by Add a song.
    createBranchWithFiles: async (repo, branch, files, message, base = 'main') => {
      const r = repoPath(repo);
      const head = await request('GET', `${r}/git/ref/heads/${filePath(base)}`, { what: `read ${base}` });
      const parent = head.object.sha;
      const commit = await request('GET', `${r}/git/commits/${parent}`, { what: `read ${base}` });
      const tree = [];
      for (const f of files) {
        if (f.base64 !== undefined) {
          const blob = await request('POST', `${r}/git/blobs`, { body: { content: f.base64, encoding: 'base64' }, what: `upload ${f.path}` });
          tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
        } else {
          tree.push({ path: f.path, mode: '100644', type: 'blob', content: f.text });
        }
      }
      const newTree = await request('POST', `${r}/git/trees`, { body: { base_tree: commit.tree.sha, tree }, what: 'build the upload' });
      const newCommit = await request('POST', `${r}/git/commits`, { body: { message, tree: newTree.sha, parents: [parent] }, what: 'commit the upload' });
      await request('POST', `${r}/git/refs`, { body: { ref: `refs/heads/${branch}`, sha: newCommit.sha }, what: `create branch ${branch}` });
      return { branch, sha: newCommit.sha };
    },
  };
}

// PUT with upload progress (fetch can't report it).
function xhrPut(url, token, body, onProgress, what) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('PUT', url);
    x.setRequestHeader('Accept', 'application/vnd.github+json');
    x.setRequestHeader('X-GitHub-Api-Version', '2022-11-28');
    x.setRequestHeader('Content-Type', 'application/json');
    if (token) x.setRequestHeader('Authorization', `Bearer ${token}`);
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
    x.onload = () => {
      let data = null;
      try { data = x.responseText ? JSON.parse(x.responseText) : null; } catch { data = x.responseText; }
      if (x.status >= 200 && x.status < 300) { onProgress(1); resolve(data); }
      else reject(new GitHubError(x.status, explainError(x.status, data, what), data));
    };
    x.onerror = () => reject(new GitHubError(0, `Couldn't ${what}: no connection to GitHub.`));
    x.send(JSON.stringify(body));
  });
}

// workflow_dispatch only accepts string values.
export function stringifyInputs(inputs) {
  const out = {};
  for (const [k, v] of Object.entries(inputs || {})) {
    if (v === undefined || v === null) continue;
    out[k] = typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v);
  }
  return out;
}

export function summarizeRun(r) {
  return {
    id: r.id,
    title: r.display_title || r.name,
    event: r.event,
    status: r.status, // queued | in_progress | completed | waiting ...
    conclusion: r.conclusion, // success | failure | cancelled | skipped | null
    url: r.html_url,
    created: r.created_at,
    started: r.run_started_at,
    branch: r.head_branch,
    state: runState(r.status, r.conclusion),
  };
}

// One word the UI can colour: running, success, failed, cancelled, other.
export function runState(status, conclusion) {
  if (status !== 'completed') return 'running';
  if (conclusion === 'success') return 'success';
  if (conclusion === 'failure' || conclusion === 'timed_out' || conclusion === 'startup_failure') return 'failed';
  if (conclusion === 'cancelled') return 'cancelled';
  return 'other';
}

export function decodeBase64Utf8(b64) {
  const clean = b64.replace(/\s/g, '');
  if (typeof atob === 'function') {
    const bin = atob(clean);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(clean, 'base64').toString('utf8');
}

// GitHub's contents API takes files up to 100 MB, but a base64 request that large is slow and
// fragile on a phone. The web uploader on github.com stops at 25 MB, so warn past 25 and stop past 75.
export const UPLOAD_WARN_BYTES = 25 * 1024 * 1024;
export const UPLOAD_MAX_BYTES = 75 * 1024 * 1024;

// Builds a safe file name for the inbox: keeps letters, digits, dot, dash and underscore.
export function safeFileName(name) {
  const base = String(name || '').split(/[\\/]/).pop();
  const cleaned = base.replace(/\s+/g, '-').replace(/[^\w.-]/g, '').replace(/^\.+/, '');
  return cleaned || 'upload';
}

export function relativeTime(iso, now = Date.now()) {
  const s = Math.round((now - new Date(iso).getTime()) / 1000);
  if (!Number.isFinite(s)) return '';
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
