from pathlib import Path
a=Path('app/src/main/assets')
s=(a/'index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+(a/'style.css').read_text()+'</style>')
for f in ['bank.js','app.js']:
 s=s.replace(f'<script src="{f}"></script>','<script>'+(a/f).read_text()+'</script>')
Path('Curielle_0.1.0.html').write_text(s)
