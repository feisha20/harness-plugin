import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { ServerMonitorService } from './monitor.js';
import {
  ServerStore,
  validateContainerId,
  validateHost,
  validatePort,
  validatePrivateKeyPath,
  validateUsername,
} from './store.js';

test('strict validators reject SSH flag injection and shell metacharacters', () => {
  assert.equal(validateHost('192.168.1.33'), '192.168.1.33');
  assert.throws(() => validateHost('-oProxyCommand=id'));
  assert.throws(() => validateHost('1.2.3.4;rm -rf /'));

  assert.equal(validateUsername('root'), 'root');
  assert.throws(() => validateUsername('-root'));
  assert.throws(() => validateUsername('root id'));

  assert.equal(validatePort(22), 22);
  assert.throws(() => validatePort(0));
  assert.throws(() => validatePort(70000));

  assert.equal(validatePrivateKeyPath('~/.ssh/id_ed25519'), '~/.ssh/id_ed25519');
  assert.throws(() => validatePrivateKeyPath('-oIdentityFile'));

  assert.equal(validateContainerId('pwtest-assistant'), 'pwtest-assistant');
  assert.throws(() => validateContainerId('abc; id'));
  assert.throws(() => validateContainerId('-rf'));
});

test('ServerStore masks secrets, merges fallback secrets with credentials, and cleans on delete', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'sm-store-test-'));
  try {
    // Seed fallback secrets & state
    writeFileSync(
      path.join(dir, 'state.json'),
      JSON.stringify({
        version: 1,
        activeServerId: 'srv-1',
        pollIntervalSec: 15,
        servers: [
          { id: 'srv-1', name: 'Seeded', host: '10.0.0.1', port: 22, username: 'root', authType: 'password' },
        ],
      }),
    );
    writeFileSync(
      path.join(dir, 'secrets.json'),
      JSON.stringify({ 'srv-1': { password: 'seed-password' } }),
      { mode: 0o600 },
    );

    // Mock DSH credentials service initially empty
    let record = null;
    const mockCtx = {
      get(name) {
        if (name !== 'credentials') return null;
        return {
          async readRecord() {
            return record;
          },
          async modifyRecord(_key, mutator) {
            record = await mutator(record);
            return record;
          },
        };
      },
    };

    const store = new ServerStore(mockCtx, dir);
    const pub1 = await store.getPublicState();
    assert.equal(pub1.servers[0].hasPassword, true);
    assert.equal(pub1.servers[0].passwordMask, '••••');
    assert.equal('password' in pub1.servers[0], false);

    const full1 = await store.getServerWithSecrets('srv-1');
    assert.equal(full1.password, 'seed-password');

    // Delete server -> should remove from both credentials and fallback secrets.json
    await store.deleteServer('srv-1');
    const fallbackAfterDelete = JSON.parse(readFileSync(path.join(dir, 'secrets.json'), 'utf8'));
    assert.equal(fallbackAfterDelete['srv-1'], undefined);
    assert.equal(existsSync(path.join(dir, 'state.json')), true);

    // Save a new server without passing password on subsequent metadata update keeps secret
    const { savedId } = await store.saveServer({
      name: 'Node 2',
      host: '10.0.0.2',
      port: 2222,
      username: 'ubuntu',
      authType: 'password',
      password: 'my-secret-password',
    });
    await store.saveServer({
      id: savedId,
      name: 'Node 2 Renamed',
      host: '10.0.0.2',
      port: 2222,
      username: 'ubuntu',
      authType: 'password',
      password: '',
    });
    const full2 = await store.getServerWithSecrets(savedId);
    assert.equal(full2.name, 'Node 2 Renamed');
    assert.equal(full2.password, 'my-secret-password');
    assert.equal(full2.readOnly, true);

    const monitor = new ServerMonitorService(store);
    await assert.rejects(
      () => monitor.containerAction(savedId, 'pwtest-assistant', 'restart'),
      /纯只读观测模式/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
