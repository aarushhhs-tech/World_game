// Regenerate the browser bundle from JSON after editing scenario content.
const fs = require('node:fs'),
  p = fs.existsSync(__dirname + '/dist') ? 'dist' : 'docs';
const mapping = { countries: 'atlas', units: 'catalog', events: 'events', technology: 'projects' };
for (let [file, key] of Object.entries(mapping)) {
  const data = JSON.parse(fs.readFileSync(__dirname + '/data/' + file + '.json', 'utf8'));
  fs.writeFileSync(
    __dirname + '/' + p + '/' + key + '.js',
    '// Generated from data/' +
      file +
      '.json by content.cjs\nconst ' +
      key +
      '=' +
      JSON.stringify(data) +
      ';\n',
  );
}
