"""Package the real, reviewed public demo without redistributing font files."""
from pathlib import Path
import json
import shutil
import zipfile

source = Path('docs/demo-preview')
stage = Path('artifacts/demo-release-stage')
out = Path('artifacts/demo-release')
shutil.copytree(source, stage, dirs_exist_ok=True)
out.mkdir(parents=True, exist_ok=True)
for stem in ['poteau-compression-simple', 'poteau-flexion-composee-a',
             'poteau-compression-c', 'poteau-courbure', 'poteau-rigidite',
             'poutre-flexion-els', 'poutre-continue-enveloppes']:
    for ext in ['pdf', 'typ']:
        shutil.copyfile(Path('docs/report-detail-preview') / f'{stem}.{ext}',
                        stage / 'notes' / f'{stem}.{ext}')
manifest = json.loads((stage / 'manifest.json').read_text())
assert len(manifest['projects']) == 13
for project in manifest['projects']:
    assert (stage / project['imageDesktop']).is_file()
    assert (stage / project['imageMobile']).is_file()
assert len(list((stage / 'notes').glob('*.pdf'))) == 18
for mode in ['desktop', 'mobile']:
    files = sorted((stage / mode).glob('*.png'))
    assert len(files) == 18
    for file in files:
        shutil.copyfile(file, out / f'{mode}-{file.name}')
    with zipfile.ZipFile(out / f'CaliSigma-Captures-{mode.title()}.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
        for file in files:
            archive.write(file, f'{mode}/{file.name}')
        for name in ['manifest.json', 'LIRE-MOI.md']:
            archive.write(stage / name, name)
with zipfile.ZipFile(out / 'CaliSigma-Kit-Demonstration.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
    for file in sorted(stage.rglob('*')):
        if file.is_file() and file.name != 'RELEASE.md':
            archive.write(file, file.relative_to(stage))
for src, dest in [('poteau-flexion-composee-a.pdf', 'CaliSigma-Poteau-Flexion-Composee.pdf'),
                  ('poteau-compression-simple.pdf', 'CaliSigma-Poteau-Compression-Simple.pdf')]:
    shutil.copyfile(stage / 'notes' / src, out / dest)
for src, dest in [('poteau-flexion-composee-calcul.png', 'Poteau-Flexion-Composee-Calcul.png'),
                  ('poteau-compression-simple-calcul.png', 'Poteau-Compression-Simple-Calcul.png')]:
    shutil.copyfile(Path('docs/report-detail-preview') / src, out / dest)
shutil.copyfile(stage / 'manifest.json', out / 'Demo-manifest.json')
shutil.copyfile(stage / 'CaliSigma-Galerie-13-projets.pdf', out / 'CaliSigma-Galerie-13-projets.pdf')
assert len(list(out.iterdir())) == 45
print('45 assets prepared: 36 screenshots, gallery, archives and detailed column notes.')
