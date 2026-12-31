// Optional export for sharing a single offline file.
const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');
const embed = (file, type) => 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
const css = (read('style.css') + '\n' + read('school.css') + '\n' + read('game.css'))
  .replace('NotoNaskhArabic.ttf', embed('NotoNaskhArabic.ttf','font/ttf'))
  .replaceAll('corner.svg', embed('corner.svg','image/svg+xml'));
const html = read('index.html')
  .replaceAll('?v=2', '')
  .replaceAll('?v=3', '')
  .replaceAll('?v=4', '')
  .replaceAll('?v=5', '')
  .replace('<link rel="stylesheet" href="game.css">', '')
  .replace('<link rel="stylesheet" href="school.css">', '')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace('oasis.svg', embed('oasis.svg','image/svg+xml'))
  .replace(/<script src="(data.js|quiz.js|app.js|school.js|progress.js|game.js)"><\/script>/g, (_, file) => '<script>\n' + read(file) + '\n</script>')
  .replace('</body>', () => '<template id="font-license">' + read('OFL.txt') + '</template></body>');
fs.writeFileSync('Arabic.html', html);
