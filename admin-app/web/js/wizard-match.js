// Upload wizard: decide where a zip most likely belongs. Pure functions, unit tested.
//
// A zip is { name, files: [paths], readme: text|null, inner: [names of zips inside] }.
// A target is { id, label, dest, hints: [words], signature: filename|undefined, tree: Set of
// paths relative to dest (null when unknown), sameAs: key shared by copies of the same thing }.

const JUNK = /(^|\/)(__MACOSX|\.git|node_modules)(\/|$)|(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/i;

export function cleanFiles(names) {
  return names.filter((n) => !n.endsWith('/') && !JUNK.test(n) && !n.split('/').includes('..'));
}

// Same rule as .github/scripts/unzip-safe.py: one wrapper folder around everything is dropped,
// unless the target already has a folder with that name.
export function stripWrapper(files, tree) {
  const tops = new Set(files.map((f) => f.split('/')[0]));
  if (tops.size !== 1 || files.some((f) => !f.includes('/'))) return { files, wrapper: null };
  const top = [...tops][0];
  const hasFolder = tree && [...tree].some((t) => t.startsWith(top + '/'));
  if (hasFolder) return { files, wrapper: null };
  return { files: files.map((f) => f.slice(top.length + 1)), wrapper: top };
}

const norm = (s) => String(s || '').toLowerCase().replace(/[_\s]+/g, ' ').replace(/\.zip$/, '');

export function scoreTarget(zip, target) {
  const all = cleanFiles(zip.files);
  const reasons = [];
  const warnings = [];
  let score = 0;
  const { files, wrapper } = stripWrapper(all, target.tree);
  const name = `${norm(zip.name)} ${norm(wrapper)}`;
  const hint = (target.hints || []).find((h) => name.includes(norm(h)) || name.replace(/[^a-z0-9]/g, '').includes(norm(h).replace(/[^a-z0-9]/g, '')));
  if (hint) { score += 15; reasons.push(`The name mentions “${hint}”.`); }
  if (zip.readme && (target.hints || []).some((h) => norm(zip.readme).includes(norm(h)))) { score += 8; reasons.push('The README mentions it.'); }
  if (target.signature) {
    const has = all.some((f) => f.split('/').pop() === target.signature);
    if (has) { score += 80; reasons.push(`It has a ${target.signature}.`); } else score -= 30;
  }
  let matched = 0, fresh = 0;
  if (target.tree && files.length) {
    for (const f of files) (target.tree.has(f) ? matched++ : fresh++);
    const ratio = matched / files.length;
    score += Math.round(ratio * 100);
    if (matched) reasons.push(`${matched} of ${files.length} files already exist in ${target.dest || 'the repo'}/ (they'd be updated).`);
    // Same file names, different folders: the zip is probably one level off.
    if (ratio < 0.3) {
      const byName = new Set([...target.tree].map((t) => t.split('/').pop()));
      const tails = files.filter((f) => byName.has(f.split('/').pop())).length;
      if (tails >= 3 && tails / files.length >= 0.5) {
        score += 20;
        warnings.push(`Many files have the right names but sit in different folders than in ${target.dest || 'the repo'}/. The zip may have an extra or missing folder level.`);
      }
    }
  }
  return { target, score, reasons, warnings, matched, fresh, count: files.length, wrapper };
}

export function confidence(r) {
  if (!r || r.score < 20) return 'none';
  const ratio = r.count ? r.matched / r.count : 0;
  if (r.score >= 80 && (ratio >= 0.5 || r.target.signature)) return 'high';
  if (r.score >= 40) return 'medium';
  return 'low';
}

// Ranks every target for one zip and lists the questions to ask.
export function suggest(zip, targets) {
  const ranked = targets.map((t) => scoreTarget(zip, t)).sort((a, b) => b.score - a.score);
  const best = ranked[0];
  const conf = confidence(best);
  const questions = [];
  const copies = [];
  if (conf === 'none') questions.push('None of your sites look like this zip. Pick where it goes, or skip it if it’s something new.');
  else {
    if (conf === 'low') questions.push(`Only a weak match with ${best.target.label}. Check that’s right.`);
    const close = ranked.slice(1).filter((r) => r.score >= 40 && best.score - r.score <= 12);
    for (const r of close) {
      if (r.target.sameAs && r.target.sameAs === best.target.sameAs) copies.push(r);
      else questions.push(`It also matches ${r.target.label}. Which one is it?`);
    }
    if (copies.length) questions.push(`The same thing lives in ${[best, ...copies].map((r) => r.target.label).join(' and ')}. Update one, or all of them?`);
    questions.push(...best.warnings);
    if (best.count && best.matched === 0 && !best.target.signature) questions.push(`Every file would be new in ${best.target.dest || 'the repo'}/. Make sure this isn’t meant for another folder.`);
  }
  if ((zip.inner || []).length) questions.push(`It contains ${zip.inner.length} other zip${zip.inner.length > 1 ? 's' : ''}; the wizard opens ${zip.inner.length > 1 ? 'them' : 'it'} as separate items.`);
  return { ranked, best, confidence: conf, copies, questions };
}

// Two zips aimed at the same folder: the second overwrites matching files from the first.
export function clashes(plan) {
  const seen = new Map();
  const out = [];
  for (const p of plan) {
    for (const id of p.targetIds) {
      if (seen.has(id)) out.push(`${seen.get(id)} and ${p.name} both go to the same place; files in both will end up as ${p.name}’s copy.`);
      else seen.set(id, p.name);
    }
  }
  return out;
}

// What to do after an upload to this target.
export function nextStep(target) {
  if (target.signature === 'Meshy_Queue.csv') return 'The Meshy queue picks the pack up on its own. On the Meshy Studio page, run it with Dry run first.';
  return `A pull request opens in a minute or two. Merge it under “Waiting to merge” on the ${target.site ? target.site.name : ''} page, then deploy (dry run first if unsure).`;
}
