import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

test('the landing page exists', () => assert.ok(existsSync(new URL('../index.html', import.meta.url))));
