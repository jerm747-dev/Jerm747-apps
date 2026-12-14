// Deploy history helpers: read the file list that ftp-upload.sh leaves on each deploy run as a
// "Deploy files" notice, and the version numbers kept in the repo. Pure functions, unit tested.

// Message format (first line machine-readable):
//   files 12 of 3400 (dry run, nothing uploaded)
//   assets/index-abc.js
//   ...
//   ... and 20 more
export function parseDeployNotice(message) {
  const lines = String(message || '').split('\n');
  const m = /^files (\d+) of (\d+)(.*)$/.exec(lines[0] || '');
  if (!m) return null;
  let more = 0;
  const files = [];
  for (const l of lines.slice(1)) {
    const mm = /^\.\.\. and (\d+) more$/.exec(l);
    if (mm) more = Number(mm[1]);
    else if (l.trim()) files.push(l);
  }
  return { count: Number(m[1]), total: Number(m[2]), dry: /dry run/.test(m[3]), files, more };
}

// Picks the deploy notices out of a job's annotations.
export function deployNotices(annotations) {
  return (annotations || []).filter((a) => a.title === 'Deploy files').map((a) => parseDeployNotice(a.message)).filter(Boolean);
}

// Version sources (sites.js `versions`): { label, path, read } where read is
//   'json:a.b'        a field in a JSON file
//   'line:Version:'   the text after a prefix on some line
//   'heavy-studio'    747 Heavy's library.json: studio.version, else the newest log entry
//   'heavy-games'     747 Heavy's library.json: one entry per game (build.version)
// Returns [{ label, version, date }]; version is '' when not found.
export function readVersions(source, text) {
  const [kind, arg] = source.read.split(/:(.*)/s);
  try {
    if (kind === 'json') {
      const v = arg.split('.').reduce((o, k) => (o == null ? o : o[k]), JSON.parse(text));
      return [{ label: source.label, version: v == null ? '' : String(v), date: '' }];
    }
    if (kind === 'line') {
      const line = String(text).split('\n').find((l) => l.trim().startsWith(arg));
      const date = (String(text).split('\n').find((l) => l.trim().startsWith('Date:')) || '').replace(/^\s*Date:\s*/, '');
      return [{ label: source.label, version: line ? line.trim().slice(arg.length).trim() : '', date }];
    }
    if (kind === 'heavy-studio') {
      const d = JSON.parse(text);
      const st = d.studio || {};
      const last = (st.log || [])[0] || {};
      const v = st.version ? `${st.version}${st.build ? ' ' + st.build : ''}` : last.version || '';
      return [{ label: source.label, version: v, date: last.date || '' }];
    }
    if (kind === 'heavy-games') {
      const d = JSON.parse(text);
      return (d.games || []).map((g) => ({ label: `${g.name} (${source.label})`, version: (g.build && g.build.version) || '', date: (g.build && g.build.date) || ((g.log || [])[0] || {}).date || '' }));
    }
  } catch { /* fall through */ }
  return [{ label: source.label, version: '', date: '' }];
}

// "HoverDeck/0.3.15" in the WebView's user agent (added by the APK); null in a browser.
export function apkVersion(userAgent) {
  const m = /HoverDeck\/([\w.-]+)/.exec(userAgent || '');
  return m ? m[1] : null;
}

// "747 Hover Deck v0.3.15" -> "0.3.15"
export function releaseVersion(name) {
  const m = /v(\d+(?:\.\d+)+)/.exec(name || '');
  return m ? m[1] : null;
}

// True when b is a newer dotted version than a.
export function isNewer(a, b) {
  if (!a || !b) return false;
  const pa = a.split('.').map((x) => parseInt(x, 10) || 0), pb = b.split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pb[i] || 0) !== (pa[i] || 0)) return (pb[i] || 0) > (pa[i] || 0);
  }
  return false;
}
