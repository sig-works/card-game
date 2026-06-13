import assert from 'node:assert/strict';
import test from 'node:test';

import { phaserAssetUrl } from '../phaser/assetUrls.ts';

test('phaser asset URLs avoid protocol-relative paths at the site root', () => {
  assert.equal(phaserAssetUrl('/', 'images/player/valkyrie.png'), '/images/player/valkyrie.png');
});

test('phaser asset URLs preserve a repository base path', () => {
  assert.equal(phaserAssetUrl('/card-game/', '/images/enemies/imp.png'), '/card-game/images/enemies/imp.png');
});
