// Optional export for sharing a single offline file.
const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');
const embed = (file, type) => 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
const tracks = Array.from({length:28}, (_,i) => embed('audio/'+String(i+1).padStart(2,'0')+'.wav','audio/wav'));
const wordTracks = Array.from({length:10}, (_,i) => embed('audio/words/'+String(i+1).padStart(2,'0')+'.wav','audio/wav'));
const css = ['style.css','school.css','game.css','profiles.css','sound.css'].map(read).join('\n')
  .replace('NotoNaskhArabic.ttf', embed('NotoNaskhArabic.ttf','font/ttf'))
  .replaceAll('corner.svg', embed('corner.svg','image/svg+xml'));
const html = read('index.html')
  .replace(/\?v=\d+(?=")/g, '')
  .replace('<link rel="stylesheet" href="sound.css">', '')
  .replace('<script src="player.js">', () => '<script>window.alifAudio='+JSON.stringify(tracks)+';window.alifWords='+JSON.stringify(wordTracks)+'</script><script src="player.js">')
  .replace('<link rel="stylesheet" href="profiles.css">', '')
  .replace('<link rel="stylesheet" href="game.css">', '')
  .replace('<link rel="stylesheet" href="school.css">', '')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace('oasis.svg', embed('oasis.svg','image/svg+xml'))
  .replace(/<script src="([a-z]+\.js)"><\/script>/g, (_, file) => '<script>\n' + read(file) + '\n</script>')
  .replace('</body>', () => '<template id="font-license">' + read('OFL.txt') + '</template></body>');
fs.writeFileSync('Arabic.html', html);
