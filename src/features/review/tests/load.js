const fs = require('node:fs');
const path = require('node:path');
const babel = require('@babel/core');
exports.createLoader = (overrides = {}) => {
  const cache = new Map();
  function load(filename) {
    filename = path.resolve(filename);
    if (Object.hasOwn(overrides, filename)) return overrides[filename];
    if (filename.endsWith('.json')) return JSON.parse(fs.readFileSync(filename, 'utf8'));
    if (cache.has(filename)) return cache.get(filename).exports;
    const module = { exports: {} };
    cache.set(filename, module);
    const code = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
      filename, babelrc: false, configFile: false,
      plugins: [['@babel/plugin-transform-react-jsx', { runtime: 'automatic' }], '@babel/plugin-transform-modules-commonjs'],
    }).code;
    const localRequire = (request) => {
      if (Object.hasOwn(overrides, request)) return overrides[request];
      if (request.startsWith('.')) {
        let target = path.resolve(path.dirname(filename), request);
        if (!path.extname(target)) target += '.js';
        return load(target);
      }
      return require(request);
    };
    new Function('require', 'module', 'exports', code)(localRequire, module, module.exports);
    return module.exports;
  }
  return load;
};
