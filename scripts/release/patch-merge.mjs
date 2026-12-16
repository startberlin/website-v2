// Runs only from the protected main branch. Treat PR content as data.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { config, github as get, verifiedStagingSource } from './verify-github.mjs';
import { dependabotPR, green, inspectPatch, projectLock, patchBot, patchRelease } from './patch-policy.mjs';

const ref = async branch => (await get('git/ref/heads/' + branch)).object.sha;
const active = pr => !pr.draft && pr.state === 'open' && !pr.auto_merge
  && pr.head.repo?.full_name === config.repository && pr.base.repo.full_name === config.repository
  && !pr.labels.some(label => /hold|manual|no.auto|do.not.merge|blocked/i.test(label.name));

async function passing(pr) {
  const sha = pr.head.sha;
  const [runs, checks, status, reviews] = await Promise.all([
    get('actions/runs?event=pull_request&head_sha=' + sha + '&per_page=100'),
    get('commits/' + sha + '/check-runs?per_page=100'), get('commits/' + sha + '/status?per_page=100'),
    get('pulls/' + pr.number + '/reviews?per_page=100'),
  ]);
  if ([runs, checks, status].some(r => r.total_count >= 100) || reviews.length >= 100
      || reviews.some(r => r.state === 'CHANGES_REQUESTED')) return false;
  const relevant = runs.workflow_runs.filter(run => run.head_sha === sha && run.head_branch === pr.head.ref
    && run.pull_requests.some(p => p.number === pr.number && p.base.sha === pr.base.sha && p.head.sha === sha));
  if (!['ci', 'dependency-audit'].every(name => relevant.some(r => r.path === '.github/workflows/' + name + '.yml'))
      || relevant.some(r => r.status !== 'completed' || r.conclusion !== 'success')) return false;
  // workflow_run jobs on the default branch share this SHA but do not belong to the PR.
  const suites = new Set(relevant.map(r => r.check_suite_id));
  return green(checks.check_runs.filter(c => c.app.id !== 15368 || suites.has(c.check_suite.id)), status.statuses);
}

export function syncLock(patch) {
  const cwd = mkdtempSync(join(tmpdir(), 'patch-lock-'));
  try {
    writeFileSync(join(cwd, 'package.json'), patch.after);
    writeFileSync(join(cwd, 'package-lock.json'), patch.lock);
    execFileSync('npm', ['install', '--package-lock-only', '--ignore-scripts', '--no-fund', '--no-audit'], {
      cwd, timeout: 90000, env: { PATH: process.env.PATH, HOME: cwd }, stdio: 'pipe',
    });
    const path = join(cwd, 'package-lock.json');
    const original = JSON.parse(patch.lock);
    const generated = JSON.parse(readFileSync(path, 'utf8'));
    const next = projectLock(original, generated, patch.changes, patch.pnpm);
    if (!next) return null;
    const text = JSON.stringify(next, null, 2) + '\n';
    writeFileSync(path, text);
    execFileSync('npm', ['ci', '--dry-run', '--ignore-scripts', '--no-fund', '--no-audit'], {
      cwd, timeout: 90000, env: { PATH: process.env.PATH, HOME: cwd }, stdio: 'pipe',
    });
    return text;
  } finally { rmSync(cwd, { force: true, recursive: true }); }
}

async function apply(pr, patch) {
  const lock = patch && !patch.synced ? syncLock(patch) : null;
  if (patch && !patch.synced && !lock) return console.log('Unrelated lockfile changes require review.');
  const latest = await get('pulls/' + pr.number);
  if (!active(latest) || latest.head.sha !== pr.head.sha || latest.base.sha !== pr.base.sha
    || latest.base.ref !== pr.base.ref || latest.head.ref !== pr.head.ref
    || latest.mergeable !== true || !(await passing(latest))) return console.log('Waiting for current passing checks.');
  const path = lock ? 'contents/package-lock.json' : 'pulls/' + pr.number + '/merge';
  const data = lock ? {
    branch: pr.head.ref, sha: (await get('contents/package-lock.json?ref=' + pr.head.sha)).sha,
    message: 'Sync npm lock for Dependabot patch [dependabot skip]', content: Buffer.from(lock).toString('base64'),
  } : { sha: pr.head.sha, merge_method: 'merge' };
  console.log(pr.number, pr.head.sha, lock ? 'synchronize npm lock and recheck' : 'merge', patch?.changes || 'staged patch');
  if (!process.env.PATCH_TOKEN) return console.log('Read-only run.');
  const result = await fetch('https://api.github.com/repos/' + config.repository + '/' + path, {
    method: 'PUT', headers: { Authorization: 'Bearer ' + process.env.PATCH_TOKEN, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(30000), body: JSON.stringify(data),
  });
  if (!result.ok || (!lock && !(await result.json()).merged)) throw new Error('GitHub refused patch operation: ' + result.status);
}

async function run() {
  const [main, prod, prs] = await Promise.all([ref('main'), ref('production'), get('pulls?state=open&per_page=100')]);
  const release = prs.find(p => p.base.ref === 'production' && p.head.ref === 'main' && p.head.repo?.full_name === config.repository);
  if (release) {
    if (active(release) && patchBot(release.user) && release.head.sha === main && release.base.sha === prod
      && await patchRelease(get, prod, main) && await verifiedStagingSource(main)) return apply(release, null);
    return console.log('Existing release needs manual review.');
  }
  const [a, b] = await Promise.all([get('git/commits/' + main), get('git/commits/' + prod)]);
  if (a.tree.sha !== b.tree.sha) return console.log('Waiting for production to match main.');
  const deployed = await get('actions/workflows/deploy-production.yml/runs?head_sha=' + prod + '&per_page=10');
  const latest = deployed.workflow_runs.find(r => r.head_branch === 'production' && r.event === 'push');
  if (latest?.conclusion !== 'success') return console.log('Waiting for verified production.');
  for (const pr of prs.filter(p => active(p) && dependabotPR(p) && p.base.sha === main).sort((a, b) => a.number - b.number)) {
    const patch = await inspectPatch(get, main, pr.head.sha);
    if (!patch) continue;
    if (await passing(pr)) return apply(pr, patch);
    if (patch.synced) return console.log('Waiting for lockfile verification on PR', pr.number);
  }
  console.log('No eligible patch with passing checks.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
