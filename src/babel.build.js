const babel = require('@babel/core');
const fs = require('fs');
const src = fs.readFileSync('app.jsx', 'utf8');
const out = babel.transform(src, {
  presets: [
    ['@babel/preset-env', { targets: { chrome: '90' } }],
    '@babel/preset-react',
  ],
  babelrc: false,
  configFile: false,
}).code;
fs.writeFileSync('bundle.js', out);
console.log('bundle size', out.length);
