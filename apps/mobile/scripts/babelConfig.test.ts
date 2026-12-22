import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

interface Babel {
  transformSync: (
    code: string,
    options: Record<string, unknown>,
  ) => { code?: string | null } | null;
}

const require = createRequire(import.meta.url);
const babel = require('@babel/core') as Babel;
const projectRoot = fileURLToPath(new URL('..', import.meta.url));

/** Runs the project's Babel config the way Metro does for a web bundle. */
function transform(code: string, filename: string): string {
  const result = babel.transformSync(code, {
    filename,
    cwd: projectRoot,
    configFile: `${projectRoot}babel.config.js`,
    babelrc: false,
    caller: { name: 'metro', bundler: 'metro', platform: 'web' },
  });
  return result?.code ?? '';
}

/** The string that `export default "…";` exports. */
function exportedString(code: string): unknown {
  // Babel omits the space when it prints large files compactly.
  const literal = /^export default\s*(["'].*["']);$/s.exec(code)?.[1];
  // Babel prints a JavaScript literal; evaluating it is the exact inverse.
  return literal === undefined ? undefined : new Function(`return ${literal}`)();
}

describe('babel.config.js', () => {
  it('turns the maplibre-gl worker into its unchanged source as a string', () => {
    const filename = require.resolve('maplibre-gl/dist/maplibre-gl-worker.mjs');
    const source = readFileSync(filename, 'utf8');

    expect(exportedString(transform(source, filename))).toBe(source);
  });

  it('does the same for a Windows path', () => {
    const source = 'self.x = `a\\n`;\nexport {};\n';
    const code = transform(
      source,
      'C:\\repo\\node_modules\\maplibre-gl\\dist\\maplibre-gl-worker.mjs',
    );

    expect(exportedString(code)).toBe(source);
  });

  it('transforms the maplibre-gl main bundle: a classic script has no import.meta', () => {
    const code = transform(
      'export const url = import.meta.url;',
      '/repo/node_modules/maplibre-gl/dist/maplibre-gl.mjs',
    );

    expect(code).not.toContain('import.meta');
    expect(code).toContain('url');
  });
});
