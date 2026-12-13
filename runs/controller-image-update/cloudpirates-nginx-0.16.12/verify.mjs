import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const receipt = read('receipt.json');
for (const lane of ['flux', 'argo-cd']) {
  const { releases, commands, observations } = read(lane + '.json');
  const { baseline, delivered, afterReleasedInstall, beforeCandidateInstall, afterCandidateInstall } = observations;
  for (const [stage, observation] of [['baseline', baseline], ['patch', delivered]]) {
    const release = releases[stage];
    assert.equal(release.mirrorManifestDigest, release.ManifestDigest);
    assert.equal(observation.release, release.ManifestDigest);
    assert.equal(observation.controller.revision, release.ManifestDigest);
    if (lane === 'flux') {
      assert.equal(observation.controller.sourceDigest, release.ManifestDigest);
      assert.equal(observation.controller.sourceReady, true);
      assert.equal(observation.controller.ready, true);
    } else {
      assert.equal(observation.controller.operationRevision, release.ManifestDigest);
      assert.deepEqual([observation.controller.sync, observation.controller.health, observation.controller.phase],
        ['Synced', 'Healthy', 'Succeeded']);
    }
    assert.equal(observation.runtimeImageID.split('@')[1], receipt.images[stage].split('@')[1]);
    assert.equal(observation.origin.unitId, observation.units.nginx.UnitID);
    assert.equal(observation.origin.revisionNum, observation.units.nginx.HeadRevisionNum);
    assert.deepEqual(observation.response, receipt.expectedResponse);
  }
  assert.notEqual(releases.baseline.ManifestDigest, releases.patch.ManifestDigest);
  assert.equal(delivered.serviceUID, baseline.serviceUID);
  assert.equal(delivered.deploymentUID, baseline.deploymentUID);
  assert.equal(delivered.deploymentGeneration, baseline.deploymentGeneration + 1);
  assert.notEqual(delivered.servingPodUID, baseline.servingPodUID);
  assert.equal(delivered.units.nginx.UnitID, baseline.units.nginx.UnitID);
  assert.equal(delivered.units.nginx.HeadRevisionNum, baseline.units.nginx.HeadRevisionNum + 1);
  assert.notEqual(delivered.units.nginx.DataHash, baseline.units.nginx.DataHash);
  const { nginx: oldDeployment, ...oldOtherUnits } = baseline.units;
  const { nginx: newDeployment, ...newOtherUnits } = delivered.units;
  assert.deepEqual(newOtherUnits, oldOtherUnits);
  for (const [label, command] of Object.entries(commands)) {
    if (label.startsWith('released') && label.endsWith('Check')) {
      assert.equal(command.output.decision, 'trace-owner');
    } else if (label.startsWith('released')) {
      assert.equal(command.exitCode, 1);
    }
  }
  assert.equal(commands.candidateRepeatCheck.output.decision, 'up-to-date');
  assert.equal(commands.candidateRepeatCheck.exitCode, 0);
  assert.equal(commands.candidateRepeatInstall.exitCode, 0);
  assert.match(commands.candidateRepeatInstall.output, /Already up to date/);
  const state = ({ sampledAt, ...snapshot }) => snapshot;
  for (const snapshot of [afterReleasedInstall, beforeCandidateInstall, afterCandidateInstall]) {
    assert.deepEqual(state(snapshot), state(delivered));
  }
  console.log(lane + ' verified: release, serving digest, response, repeat decision and stable state');
}
