const { readFileSync } = require('node:fs');
const { join } = require('node:path');

exports.greet = () => readFileSync(join(__dirname, 'build', 'greeting.node'), 'utf8').trim();
