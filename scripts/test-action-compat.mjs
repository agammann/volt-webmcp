import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import publish from './release.mjs';

// All API clients below are in-memory fixtures; this never contacts GitHub.
export async function verifyActionCompatibility() {
  const version = JSON.parse(fs.readFileSync('package.json', 'utf8')).version;
  const sha = 'a'.repeat(40);
  const otherSha = 'b'.repeat(40);
  const tagName = 'v' + version;
  const placeholder = 'untagged-d84e1a71b6f07e542d9c';
  const context = { eventName: 'push', ref: 'refs/heads/main', sha,
    repo: { owner: 'fixture', repo: 'fixture' } };
  const messages = [];
  const core = { info: message => messages.push(message) };
  const noWrite = {
    rest: { repos: { listReleases() {} } },
    paginate: async () => [{ tag_name: tagName, draft: false }],
  };
  await publish({ github: noWrite, context, core });
  assert.ok(messages.some(message => message.includes('already published; leaving it unchanged')));
  await assert.rejects(publish({ github: noWrite, context: { ...context, eventName: 'pull_request' }, core }));

  function fixture({ placeholderTag = true } = {}) {
    let release = null;
    let tag = null;
    let head = sha;
    let latestChanges = {};
    let extra = [];
    let published = 0;
    let created = 0;
    let uploaded = 0;
    let hiddenTagReads = 0;
    const assets = [];
    const repos = {
      listReleases() {}, listReleaseAssets() {},
      getBranch: async () => ({ data: { commit: { sha: head } } }),
      createRelease: async args => {
        created++;
        release = { ...args, id: 1, tag_name: placeholderTag ? placeholder : args.tag_name };
        return { data: { ...release } };
      },
      getRelease: async () => ({ data: { ...release, ...latestChanges } }),
      updateRelease: async args => {
        if (!args.draft) {
          assert.equal(args.tag_name, tagName);
          assert.equal(args.target_commitish, sha);
          assert.equal(tag, sha);
          assert.equal(args.release_id, release.id);
          published++;
        }
        release = { ...release, ...args };
        return { data: { ...release } };
      },
      uploadReleaseAsset: async args => {
        uploaded++;
        const asset = { name: args.name, state: 'uploaded', size: args.data.length,
          digest: 'sha256:' + crypto.createHash('sha256').update(args.data).digest('hex') };
        assets.push(asset);
        return { data: asset };
      },
    };
    const git = {
      getRef: async () => {
        if (!tag || hiddenTagReads-- > 0) throw Object.assign(new Error('fixture tag missing'), { status: 404 });
        return { data: { object: { type: 'commit', sha: tag } } };
      },
      createRef: async args => { tag = args.sha; },
    };
    const github = { rest: { repos, git }, paginate: async method => {
      if (method === repos.listReleases) return release ? [release, ...extra] : extra;
      if (method === repos.listReleaseAssets) return assets.map(asset => ({ ...asset }));
      throw new Error('Unexpected fixture pagination call');
    } };
    const run = () => publish({ github, context, core });
    const state = () => ({ release, tag, assets, published, created, uploaded });
    return { run, state, setHead: value => { head = value; },
      setTag: value => { tag = value; }, alterLatest: value => { latestChanges = value; },
      hideTagReads: value => { hiddenTagReads = value; },
      duplicate: value => { extra = value; },
      restoreDraft: previous => {
        release = { ...previous.release, draft: true, tag_name: placeholderTag ? placeholder : tagName };
        tag = previous.tag;
        assets.push(...previous.assets.map(asset => ({ ...asset })));
      } };
  }

  const moved = fixture();
  moved.setHead(otherSha);
  await assert.rejects(moved.run(), /Main advanced/);
  assert.equal(moved.state().release, null);
  moved.setHead(sha);
  moved.setTag(otherSha);
  await assert.rejects(moved.run(), /different commit/);
  assert.equal(moved.state().release, null);

  const fresh = fixture();
  fresh.hideTagReads(1);
  await fresh.run();
  const published = fresh.state();
  assert.equal(published.tag, sha);
  assert.equal(published.release.draft, false);
  assert.equal(published.published, 1);
  const byName = (a, b) => a.localeCompare(b);
  assert.deepEqual(published.assets.map(asset => asset.name).sort(byName),
    ['SHA256SUMS', `volt_${version}_source.zip`, `volt_${version}_source.zip.sha256`].sort(byName));

  const exact = fixture({ placeholderTag: false });
  await exact.run();
  assert.equal(exact.state().published, 1);

  const retry = fixture();
  retry.restoreDraft(published);
  await retry.run();
  assert.equal(retry.state().created, 0);
  assert.equal(retry.state().uploaded, 0);
  assert.equal(retry.state().published, 1);

  for (const changes of [
    { id: 2 }, { target_commitish: otherSha }, { tag_name: 'v99.0.0' },
    { name: 'Different release' }, { body: 'Changed notes' },
    { prerelease: true }, { draft: false },
  ]) {
    const invalid = fixture();
    invalid.alterLatest(changes);
    await assert.rejects(invalid.run(), /Draft changed during upload/);
    assert.equal(invalid.state().published, 0);
  }
  for (const changes of [
    { target_commitish: otherSha }, { body: 'Changed notes' }, { prerelease: true },
  ]) {
    const invalid = fixture();
    invalid.restoreDraft({ ...published, release: { ...published.release, ...changes } });
    await assert.rejects(invalid.run(), /Existing .*draft/);
    assert.equal(invalid.state().published, 0);
    assert.equal(invalid.state().uploaded, 0);
  }
  const duplicate = fixture();
  duplicate.restoreDraft(published);
  duplicate.duplicate([{ ...duplicate.state().release, id: 2 }]);
  await assert.rejects(duplicate.run(), /Multiple releases/);
  assert.equal(duplicate.state().published, 0);
  const corrupt = fixture();
  corrupt.restoreDraft({ ...published, assets: published.assets.map((asset, index) =>
    index === 0 ? { ...asset, digest: 'sha256:' + otherSha } : asset) });
  await assert.rejects(corrupt.run(), /Existing draft asset does not match/);
  assert.equal(corrupt.state().published, 0);
  assert.equal(corrupt.state().uploaded, 0);
}
