import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const run = new URL('runs/measured-promotion-proof/nginx-replica-override/', root);
const read = name => JSON.parse(readFileSync(new URL(name + '.json', run), 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const variants = ['keep', 'follow'];
const revisions = read('unit-revisions');

test('trial uses the retained inputs and promotion plans on linked sibling Units', () => {
  const { spec } = read('receipt');
  for (const files of Object.values(spec.inputFilesSha256)) {
    for (const [path, hash] of Object.entries(files)) {
      assert.equal(digest(readFileSync(new URL(path, root))), hash, path);
    }
  }
  const states = revisions.map(({ deployment: d }) => [d.base.replicas, d.keep.replicas, d.follow.replicas]);
  assert.deepEqual(states, [[1,1,1], [1,2,2], [1,2,2], [3,2,2], [3,2,2], [3,2,3], [4,2,4]]);
  const promotions = read('promotions');
  assert.equal(promotions.length, 6);
  for (const [stage, index] of [['02-chart-promotion', 2], ['03-base-three', 3], ['06-base-four', 6]]) {
    const { deployment } = revisions[index];
    for (const variant of variants) {
      const { unit } = deployment[variant];
      assert.equal(unit.UpstreamUnitID, deployment.base.unit.UnitID);
      const entry = promotions.find(p => p.stage === stage && p.variant === variant);
      assert.equal(entry.preview.DryRun, true);
      assert.match(entry.expectedPlan, /^[0-9a-f]{64}$/);
      assert.equal(entry.preview.Plan, entry.expectedPlan);
      assert.equal(entry.result.Plan, entry.expectedPlan);
      const result = entry.result.Spaces[0].Units.find(u => u.UnitID === unit.UnitID);
      assert.equal(result.HeadRevisionNum, unit.HeadRevisionNum);
      const conflicts = (result.Conflicts ?? []).filter(c => c.Path === 'spec.replicas');
      const protectedConflict = index === 3 || (index === 6 && variant === 'keep');
      assert.deepEqual(conflicts.map(c => c.Reason), protectedConflict ? ['ProtectedPath'] : []);
    }
  }
  const control = read('unprotect-only-control');
  assert.deepEqual(control.slice(-2).map(r => [r.replicas, r.flags]), [[2, ['X']], [4, ['U']]]);
});

test('both services serve after direct delivery of identified ConfigHub revisions', () => {
  const observations = read('live-transitions');
  assert.deepEqual(observations.map(s => variants.map(v => s.variants[v].desired)), [[2,2], [2,3], [2,4]]);
  for (const variant of variants) {
    const target = read('target-' + variant);
    const yaml = readFileSync(new URL('nginx-' + variant + '.yaml', run));
    assert.equal(digest(yaml), target.bundleSha256);
    assert.equal(target.units.length, 5);
    assert.equal(target.preflight.errors.length, 5);
    for (const error of target.preflight.errors) assert.ok(error.includes('namespaces "' + target.namespace + '" not found'));
    assert.equal(target.preflight.retry.length, 5);
    assert.equal(target.applied.length, 5);
    for (const s of observations) {
      const r = revisions.find(r => r.stage === s.record).deployment[variant];
      const o = s.variants[variant];
      assert.equal(o.deploymentUID, target.deploymentUID);
      assert.equal(o.unitRevisionID, r.unit.HeadRevisionID);
      assert.equal(o.revisionYamlSha256, r.yamlSha256);
      assert.equal(o.generation, o.observedGeneration);
      for (const key of ['desired', 'readyReplicas', 'availableReplicas', 'updatedReplicas']) {
        assert.equal(o[key], r.replicas, variant + ' ' + key);
      }
      assert.equal(new Set(o.readyEndpointPodUIDs).size, r.replicas);
      assert.equal(o.http.status, 200);
    }
  }
});
