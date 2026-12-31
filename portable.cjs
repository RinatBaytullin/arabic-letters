// Optional export for sharing a single offline file.
const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');
const embed = (file, type) => 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
const css = read('style.css')
  .replace('NotoNaskhArabic.ttf', embed('NotoNaskhArabic.ttf','font/ttf'))
  .replace('corner.svg', embed('corner.svg','image/svg+xml'));
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace('oasis.svg', embed('oasis.svg','image/svg+xml'))
  .replace(/<script src="(data.js|app.js)"><\/script>/g, (_, file) => '<script>\n' + read(file) + '\n</script>')
  .replace('</body>', () => '<template id="font-license">' + read('OFL.txt') + '</template></body>');
fs.writeFileSync('Arabic.html', html);
