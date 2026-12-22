/*
 * Expo's default preset, plus one exception for the web worker of maplibre-gl.
 *
 * Since version 6, maplibre-gl runs its worker from a separate, self-contained
 * ES module that the app has to provide. Metro cannot emit such a file, and
 * the Android WebView of the family map has no server to load it from. So the
 * import of the worker file yields its source as a string; FamilyMap starts
 * the worker from a Blob URL. The source must stay as shipped: Babel would add
 * imports that do not exist inside the worker.
 */
const MAPLIBRE_WORKER = /[\\/]node_modules[\\/]maplibre-gl[\\/]dist[\\/]maplibre-gl-worker\.mjs$/;

/** Replaces a module by `export default '<its source>'`. */
function sourceAsString({ types: t }) {
  return {
    visitor: {
      // The old body is dropped without being visited (`stop`).
      Program(path) {
        path.replaceWith(
          t.program([t.exportDefaultDeclaration(t.stringLiteral(this.file.code))], [], 'module'),
        );
        path.stop();
      },
    },
  };
}

// A function, because Babel also loads this config without a filename
// (a RegExp entry fails there).
const isMaplibreWorker = (filename) =>
  typeof filename === 'string' && MAPLIBRE_WORKER.test(filename);

module.exports = function babelConfig(api) {
  api.cache(true);
  return {
    overrides: [
      { test: isMaplibreWorker, plugins: [sourceAsString] },
      { exclude: isMaplibreWorker, presets: ['expo/internal/babel-preset'] },
    ],
  };
};
