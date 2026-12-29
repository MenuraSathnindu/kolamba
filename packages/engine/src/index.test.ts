import { expect, test } from 'vitest';
import packageJson from '../package.json' with { type: 'json' };
import { ENGINE_VERSION } from './index';

test('ENGINE_VERSION matches package.json', () => {
  expect(ENGINE_VERSION).toBe(packageJson.version);
});
