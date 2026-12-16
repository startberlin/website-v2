import assert from 'node:assert/strict';
import test from 'node:test';
import { patchChanges, green, validSource, onlyLockSync, projectLock, lockMatches, patchRelease } from './patch-policy.mjs';
import { assertRulesetBypass, assertRelease } from './verify-github.mjs';

const bot = { login: 'start-berlin-website-patches[bot]', id: 369822996, type: 'Bot' };
const dep = { login: 'dependabot[bot]', id: 49699333 };
const pkg = v => ({ dependencies: { a: v }, devDependencies: { b: '4.0.0' } });
const base = pkg('1.2.3');
const bump = pkg('1.2.5');
const changes = patchChanges(base, bump);

test('only one to three stable, strictly increasing patch pins, no package or script changes', () => {
  assert.equal(changes.length, 1);
  for (const version of ['1.2.3', '1.2.1', '1.3.0', '2.0.0', '^1.2.5', '1.2.6-beta', 'git:x', '1.2.05']) {
    assert.deepEqual(patchChanges(base, pkg(version)), []);
  }
  for (const extra of [{scripts:{postinstall:'x'}}, {devDependencies:{}}, {devDependencies:{b:'5.0.0'}}]) {
    assert.deepEqual(patchChanges(base, {...bump, ...extra}), []);
  }
  const four = v => ({dependencies:{a:v,b:v,c:v,d:v}});
  assert.deepEqual(patchChanges(four('1.2.3'), four('1.2.4')), []);
});

const signed = { commit:{verification:{verified:true}}, parents:[{sha:'base'}] };
const source = { ...signed, author:dep, committer:{login:'web-flow'},
  files:['package.json','pnpm-lock.yaml'].map(filename => ({filename,status:'modified',patch:'+1.2.5',changes:2})) };
const synced = { ...signed, author:bot, parents:[{sha:'source'}], files:[{filename:'package-lock.json',status:'modified',changes:10}] };
test('require an authentic, current Dependabot commit and app-only lock sync', () => {
  assert.ok(validSource(source,'base'));
  assert.ok(!validSource(source,'stale'));
  assert.ok(!validSource({...source,author:bot},'base'));
  assert.ok(!validSource({...source,files:[...source.files,{}]},'base'));
  assert.ok(!validSource({...source,commit:{verification:{verified:false}}},'base'));
  assert.ok(onlyLockSync(synced));
  assert.ok(!onlyLockSync({...synced,author:dep}));
});

const lock = version => ({ packages: { '':pkg(version), 'node_modules/a':{version,
  resolved:'https://registry.npmjs.org/a/-/a-' + version + '.tgz',integrity:'sha512-abc='} } });
const pnpm = '  a@1.2.5:\n    resolution: {integrity: sha512-abc=}';
test('match registry tarballs, npm integrity and pnpm, reject unrelated resolution changes', () => {
  assert.ok(lockMatches(lock('1.2.3'),lock('1.2.5'),changes,pnpm));
  assert.ok(!lockMatches(lock('1.2.3'),lock('1.2.5'),changes,''));
  assert.ok(!lockMatches(lock('1.2.3'),{...lock('1.2.5'),other:true},changes,pnpm));
});

test('missing, skipped, pending, spoofed or failing checks block merging', () => {
  const checks = ['Select relevant checks','Relevant source checks','Affected behaviour tests','Build (node)',
    'Build (vercel)','Workflow validation','Required checks','Audit both lockfiles'].map(name =>
    ({ name, app:{id:15368}, status:'completed', conclusion:'success' }));
  assert.ok(green(checks,[]));
  assert.ok(!green(checks.slice(1),[]));
  assert.ok(!green(checks,[{state:'pending'}]));
  for (const change of [{app:{id:1}}, {conclusion:'skipped'}, {conclusion:'failure'}, {status:'queued'}]) {
    assert.ok(!green([{...checks[0],...change},...checks.slice(1)],[]));
  }
});

test('only the patch app may join admins on review-only rules', () => {
  const rules = {name:'Admin approval main',rules:[{type:'pull_request'}],bypass_actors:[
    {actor_type:'RepositoryRole',actor_id:5,bypass_mode:'pull_request'},
    {actor_type:'Integration',actor_id:6247611,bypass_mode:'pull_request'}]};
  assert.doesNotThrow(()=>assertRulesetBypass(rules));
  assert.throws(()=>assertRulesetBypass({...rules,name:'Technical protection main'}));
  rules.bypass_actors[1].actor_id++;
  assert.throws(()=>assertRulesetBypass(rules));
});

test('a different production tree, untrusted merge or mixed release stops publication',async()=>{
  const pr={number:1,user:dep,base:{ref:'main',sha:'base'},head:{repo:{full_name:'startberlin/website-v2'},ref:'dependabot/npm_and_yarn/a',sha:'tip'},
    merge_commit_sha:'main',merged:true,merged_by:bot};
  const blob = value=>({encoding:'base64',content:Buffer.from(typeof value==='string'?value:JSON.stringify(value)).toString('base64')});
  const data = {
    'commits/main':{parents:[{sha:'base'},{sha:'tip'}],commit:{tree:{sha:'new'}}},
    'commits/main/pulls?per_page=100':[pr], 'pulls/1':pr,'commits/tip':synced,'commits/source':source,
    'git/commits/base':{tree:{sha:'old'}},'git/commits/prod':{tree:{sha:'old'}},'git/commits/tip':{tree:{sha:'new'}},
    'contents/package.json?ref=base':blob(base),'contents/package.json?ref=tip':blob(bump),
    'contents/pnpm-lock.yaml?ref=tip':blob(pnpm),'contents/package-lock.json?ref=base':blob(lock('1.2.3')),
    'contents/package-lock.json?ref=tip':blob(lock('1.2.5'))
  };
  const eligible = () => patchRelease(async key=>data[key],'prod','main');
  assert.ok(await eligible());
  data['git/commits/prod'].tree.sha='other';
  assert.ok(!await eligible());
  data['git/commits/prod'].tree.sha='old';
  pr.merged_by=dep;
  assert.ok(!await eligible());
  const release={...pr,user:bot,merged_by:bot,base:{ref:'production'},head:{...pr.head,ref:'main'}};
  assert.throws(()=>assertRelease(release,[],[],'main','new','new',[]),/admin/);
  assert.throws(()=>assertRelease(release,[],[],'main','new','new',[],true),/staging/);
});

test('sync copies just the pinned package and preserves all unrelated lock data', () => {
  const old = lock('1.2.3');
  old.packages['node_modules/b'] = {version:'4.0.0',dev:true};
  const generated = lock('1.2.5');
  generated.packages['node_modules/b'] = {version:'4.1.0'};
  generated.packages['node_modules/c'] = {version:'3.0.0'};
  const projected = projectLock(old,generated,changes,pnpm);
  assert.deepEqual(projected.packages['node_modules/b'],old.packages['node_modules/b']);
  assert.ok(!projected.packages['node_modules/c']);
  assert.ok(lockMatches(old,projected,changes,pnpm));
  assert.equal(projectLock(old,generated,changes,'wrong integrity'),null);
  generated.packages['node_modules/a'].resolved = 'https://example.test/not-npm';
  assert.equal(projectLock(old,generated,changes,pnpm),null);
});
