import { isDeepStrictEqual } from 'node:util';

const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const sections = ['dependencies', 'devDependencies'];

export function patchChanges(before, after) {
  const expected = structuredClone(before);
  const changes = [];
  for (const section of sections) {
    for (const [name, from] of Object.entries(before[section] || {})) {
      const to = after[section]?.[name];
      if (from === to) continue;
      const a = typeof from === 'string' && stable.exec(from);
      const b = typeof to === 'string' && stable.exec(to);
      if (!a || !b || a[1] !== b[1] || a[2] !== b[2] || BigInt(b[3]) <= BigInt(a[3])) return [];
      expected[section][name] = to;
      changes.push({ section, name, from, to });
    }
  }
  return changes.length <= 3 && isDeepStrictEqual(expected, after) ? changes : [];
}

export function validSource(commit, base) {
  return commit.author?.id === 49699333 && commit.author.login === 'dependabot[bot]'
    && commit.commit.verification.verified && commit.committer?.login === 'web-flow'
    && commit.parents.length === 1 && commit.parents[0].sha === base
    && commit.files.length === 2 && commit.files.every(file => file.status === 'modified'
      && ['package.json', 'pnpm-lock.yaml'].includes(file.filename) && file.patch
      && file.changes <= 300 && !/^\+.*(?:https?:|git\+|workspace:|link:|file:|tarball:|patchedDependencies:)/m.test(file.patch));
}

export function green(checks, statuses) {
  const required = ['Select relevant checks', 'Relevant source checks', 'Affected behaviour tests',
    'Build (node)', 'Build (vercel)', 'Workflow validation', 'Required checks', 'Audit both lockfiles'];
  return required.every(name => checks.some(c => c.name === name && c.app.id === 15368))
    && checks.every(c => c.status === 'completed' && c.conclusion === 'success')
    && statuses.every(s => s.state === 'success');
}

export function patchBot(user) {
  return user?.type === 'Bot' && user.id === 369822996 && user.login === 'start-berlin-website-patches[bot]';
}

export function onlyLockSync(commit) {
  return patchBot(commit.author) && commit.commit.verification.verified && commit.parents.length === 1
    && commit.files.length === 1 && commit.files[0].filename === 'package-lock.json'
    && commit.files[0].status === 'modified' && commit.files[0].changes <= 300;
}

// npm can silently recalculate unrelated transitive packages. Decline such updates.
export function lockMatches(oldLock, newLock, changes, pnpm) {
  const expected = structuredClone(oldLock);
  for (const { name, section, from, to } of changes) {
    const key = 'node_modules/' + name;
    const pkg = newLock.packages[key];
    const tarball = 'https://registry.npmjs.org/' + name + '/-/' + name.split('/').at(-1) + '-' + to + '.tgz';
    if (expected.packages[''][section][name] !== from || expected.packages[key].version !== from
        || pkg?.version !== to || pkg.resolved !== tarball || !/^sha512-[\w+/]+=*$/.test(pkg.integrity)
        || !pnpm.replaceAll("'", '').includes('  ' + name + '@' + to + ':\n    resolution: {integrity: ' + pkg.integrity + '}')) return false;
    expected.packages[''][section][name] = to;
    expected.packages[key] = pkg;
  }
  return isDeepStrictEqual(expected, newLock);
}

// npm also rewrites metadata outside the requested package. Copy just the
// approved entries and let npm ci validate the resulting full dependency tree.
export function projectLock(original, generated, changes, pnpm) {
  const next = structuredClone(original);
  for (const { section, name, to } of changes) {
    const key = 'node_modules/' + name;
    if (generated.packages[''][section]?.[name] !== to || !generated.packages[key]) return null;
    next.packages[''][section][name] = to;
    next.packages[key] = generated.packages[key];
  }
  return lockMatches(original, next, changes, pnpm) ? next : null;
}

const readFile = async (get, sha, file) => {
  const blob = await get('contents/' + file + '?ref=' + sha);
  if (blob.encoding !== 'base64' || !blob.content) throw new Error('Missing file ' + file);
  return Buffer.from(blob.content, 'base64').toString('utf8');
};

export async function inspectPatch(get, base, head) {
  const tip = await get('commits/' + head);
  const synced = onlyLockSync(tip);
  const source = synced ? await get('commits/' + tip.parents[0].sha) : tip;
  if (!validSource(source, base)) return null;
  const [before, after, pnpm, lock] = await Promise.all([
    readFile(get, base, 'package.json'), readFile(get, head, 'package.json'),
    readFile(get, head, 'pnpm-lock.yaml'), readFile(get, base, 'package-lock.json'),
  ]);
  const changes = patchChanges(JSON.parse(before), JSON.parse(after));
  if (!changes.length) return null;
  if (synced && !lockMatches(JSON.parse(lock), JSON.parse(await readFile(get, head, 'package-lock.json')), changes, pnpm)) return null;
  return { changes, synced, after, lock, pnpm };
}

export function dependabotPR(pr) {
  return pr.user.id === 49699333 && pr.user.login === 'dependabot[bot]'
    && pr.head.ref.startsWith('dependabot/npm_and_yarn/') && pr.base.ref === 'main'
    && pr.head.repo?.full_name === 'startberlin/website-v2';
}

// Only a single bot merge on top of the exact production tree may go live.
// Reconstruct this from GitHub after publication too, independent of PR text.
export async function patchRelease(get, production, main) {
  const source = await get('commits/' + main);
  if (source.parents.length !== 2) return false;
  const [base, head] = source.parents.map(p => p.sha);
  const [previous, deployed, tip, prs] = await Promise.all([
    get('git/commits/' + base), get('git/commits/' + production),
    get('git/commits/' + head), get('commits/' + main + '/pulls?per_page=100'),
  ]);
  if (previous.tree.sha !== deployed.tree.sha || source.commit.tree.sha !== tip.tree.sha) return false;
  const match = prs.find(p => p.merge_commit_sha === main && dependabotPR(p));
  if (!match) return false;
  const pr = await get('pulls/' + match.number);
  return pr.merged && patchBot(pr.merged_by) && pr.head.sha === head && pr.base.sha === base
    && (await inspectPatch(get, base, head))?.synced === true;
}
