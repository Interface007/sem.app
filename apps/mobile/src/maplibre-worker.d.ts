// babel.config.js turns this import into the source text of the worker.
declare module 'maplibre-gl/dist/maplibre-gl-worker.mjs' {
  const source: string;
  export default source;
}
