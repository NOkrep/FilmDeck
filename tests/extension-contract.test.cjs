const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawnSync}=require('node:child_process');
const {checkEngine,checkExtension,versionParts} = require('../scripts/check-extension.cjs');
const {setVersion} = require('../scripts/set-version.cjs');
const root = path.resolve(__dirname,'..');

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'filmdeck-contract-'));
  const paths = checkExtension(root).runtimeFiles.concat(['package.json','package-lock.json','README.md','LICENSE','THIRD_PARTY_NOTICES.md']);
  for (const name of new Set(paths)) { fs.mkdirSync(path.dirname(path.join(dir,name)),{recursive:true});fs.copyFileSync(path.join(root,name),path.join(dir,name)); }
  fs.cpSync(path.join(root,'src'),path.join(dir,'src'),{recursive:true});
  t.after(()=>{assert.equal(path.dirname(dir),os.tmpdir());assert.ok(path.basename(dir).startsWith('filmdeck-contract-'));fs.rmSync(dir,{recursive:true});});
  return dir;
}
function editManifest(dir,change) {
  const file=path.join(dir,'manifest.json'),data=JSON.parse(fs.readFileSync(file,'utf8'));change(data);fs.writeFileSync(file,JSON.stringify(data));
}

test('license contract rejects missing, incomplete or undeclared GPL-3.0-or-later licensing and lost third-party notices',t=>{
  const dir=fixture(t),licensePath=path.join(dir,'LICENSE'),original=fs.readFileSync(licensePath,'utf8');
  fs.unlinkSync(licensePath);assert.throws(()=>checkExtension(dir),/LICENSE/);
  fs.writeFileSync(licensePath,'MIT License\nCopyright (c) 2026 Synthetic author\n');assert.throws(()=>checkExtension(dir),/LICENSE/);
  fs.writeFileSync(licensePath,original.replace('END OF TERMS AND CONDITIONS',''));assert.throws(()=>checkExtension(dir),/LICENSE/);
  fs.writeFileSync(licensePath,original);
  const readmePath=path.join(dir,'README.md'),readme=fs.readFileSync(readmePath,'utf8');
  fs.writeFileSync(readmePath,readme.replace(/^Copyright \(C\).+$/m,'Copyright (C) <year> <name of author>'));assert.throws(()=>checkExtension(dir),/README must carry/);
  fs.writeFileSync(readmePath,readme.replace('(at your option) any later version','only this version'));assert.throws(()=>checkExtension(dir),/README must carry/);
  fs.writeFileSync(readmePath,readme);
  fs.writeFileSync(path.join(dir,'THIRD_PARTY_NOTICES.md'),'');assert.throws(()=>checkExtension(dir),/Third-party/);
  fs.copyFileSync(path.join(root,'THIRD_PARTY_NOTICES.md'),path.join(dir,'THIRD_PARTY_NOTICES.md'));
  const file=path.join(dir,'package.json'),meta=JSON.parse(fs.readFileSync(file));meta.license='UNLICENSED';fs.writeFileSync(file,JSON.stringify(meta));
  assert.throws(()=>checkExtension(dir),/declare GPL-3\.0-or-later/);
});

test('extension contract accepts current source and matching version tags',()=>{
  const version=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'))).version;
  assert.equal(checkExtension(root,{tag:'v'+version}).version,version);
  assert.throws(()=>checkExtension(root,{tag:'v0.0.1'}),/tag differs/);
});
test('a labelled release tag must still name the exact version',()=>{
  const version=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'))).version;
  assert.equal(checkExtension(root,{tag:`v${version}-pre_release`}).version,version);
  for(const tag of [`v${version}.1-pre_release`,`v${version}pre_release`,`v${version}-`,`v${version}-pre release`,'v0.0.1-pre_release'])assert.throws(()=>checkExtension(root,{tag}),/tag differs/,tag);
});
const runCheck=env=>spawnSync(process.execPath,[path.join(root,'scripts','check-extension.cjs')],{cwd:root,encoding:'utf8',env:{...process.env,GITHUB_REF:'',CI_CHECK_BASE:'',...env}});
test('the check script accepts a labelled tag from GitHub and rejects a wrong one',()=>{
  const version=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'))).version;
  assert.equal(runCheck({GITHUB_REF:`refs/tags/v${version}-pre_release`}).status,0);
  const wrong=runCheck({GITHUB_REF:'refs/tags/v0.0.1-pre_release'});
  assert.equal(wrong.status,1);assert.match(wrong.stderr,/tag differs/);
});
test('a base commit a force push left behind skips only the downgrade comparison',()=>{
  const missing=runCheck({CI_CHECK_BASE:'0123456789abcdef0123456789abcdef01234567'});
  assert.equal(missing.status,0,missing.stderr);
  assert.match(missing.stderr,/not available/);
  const invalid=runCheck({CI_CHECK_BASE:'not-a-sha'});
  assert.equal(invalid.status,1);assert.match(invalid.stderr,/Invalid Git base/);
  const none=runCheck({CI_CHECK_BASE:'0'.repeat(40)});
  assert.equal(none.status,0);assert.doesNotMatch(none.stderr,/not available/);
});
test('browser version format supports four parts but rejects leading zeroes, all-zero and oversized parts',()=>{
  assert.deepEqual(versionParts('0.7.7.1'),[0,7,7,1]);
  for(const version of ['0.07.7','0.0.0','1.2.3.4.5','1.65536','1.2-beta','']) assert.throws(()=>versionParts(version));
});
test('metadata contract rejects a mismatched engine version and a version downgrade',t=>{
  const dir=fixture(t),file=path.join(dir,'injected.js');
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/const EXTENSION_VERSION = '[^']+'/,"const EXTENSION_VERSION = '0.0.1'"));
  assert.throws(()=>checkExtension(dir),/Engine version differs/);
  assert.throws(()=>checkExtension(root,{baseVersion:'99.0'}),/must not decrease/);
});
test('permission contract rejects storage or host permission expansion',t=>{
  const dir=fixture(t);editManifest(dir,data=>data.permissions.push('storage'));
  assert.throws(()=>checkExtension(dir),/permissions/);
  editManifest(dir,data=>{data.permissions=['activeTab','scripting'];data.host_permissions=['<all_urls>'];});
  assert.throws(()=>checkExtension(dir),/Host permissions/);
});
test('runtime inventory rejects path traversal and malformed icon dimensions',t=>{
  const dir=fixture(t);editManifest(dir,data=>data.web_accessible_resources[0].resources.push('../outside.js'));
  assert.throws(()=>checkExtension(dir),/Unsafe runtime asset path/);
  editManifest(dir,data=>data.web_accessible_resources[0].resources.pop());
  const file=path.join(dir,'icons/icon16.png'),png=fs.readFileSync(file);png.writeUInt32BE(48,16);fs.writeFileSync(file,png);
  assert.throws(()=>checkExtension(dir),/Invalid 16px/);
});
test('private and generated paths cannot enter tracked source',()=>{
  for(const file of ['PRIVATE_TEST_NOTES.md','SITE_COMPATIBILITY.md','LOCAL_AGENT_PROCEDURE.md','tests/artifacts/heap.json','dist/package.zip','.env','keys/example.key'])
    assert.throws(()=>checkExtension(root,{trackedFiles:[file]}),/Private or generated/);
});
test('version command synchronizes current metadata while preserving Firefox identity',async t=>{
  const dir=fixture(t),identity=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).browser_specific_settings;
  await setVersion(dir,'0.7.8.1');await checkEngine(dir);assert.equal(checkExtension(dir,{tag:'v0.7.8.1'}).version,'0.7.8.1');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).browser_specific_settings,identity);
});
test('version command validates all inputs and markers before writing',async t=>{
  const dir=fixture(t),file=path.join(dir,'manifest.json'),original=fs.readFileSync(file,'utf8');
  await assert.rejects(setVersion(dir,'0.07.8'));assert.equal(fs.readFileSync(file,'utf8'),original);
  fs.writeFileSync(path.join(dir,'README.md'),'Missing marker');
  await assert.rejects(setVersion(dir,'0.7.8'),/nothing written/);assert.equal(fs.readFileSync(file,'utf8'),original);
});
