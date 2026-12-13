#!/usr/bin/env python3
"""Verify the portable project skills snapshot; --update explicitly refreshes it.
Only standard-library modules are required. No network or runtime installation.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SKILLS = ROOT / '.agents/skills'
LOCK = SKILLS / 'versions.lock.json'


def sources(skill):
    for path in sorted(skill.rglob('*')):
        relative = path.relative_to(skill)
        if '__pycache__' in relative.parts or path.suffix == '.pyc':
            continue
        if skill.name == 'impeccable' and relative.parts[:2] == ('scripts', 'bin'):
            continue
        if path.is_symlink():
            raise ValueError(f'Symlink non portable : {path.relative_to(ROOT)}')
        if path.is_file():
            yield path


def snapshot(skill):
    files = {}
    digest = hashlib.sha256()
    for path in sources(skill):
        relative = path.relative_to(skill).as_posix()
        data = path.read_bytes()
        sha = hashlib.sha256(data).hexdigest()
        record = {'sha256': sha, 'bytes': len(data)}
        if path.stat().st_mode & 0o111:
            record['executable'] = True
        files[relative] = record
        digest.update((relative + '\0' + sha + '\n').encode())
    return {'content_sha256': digest.hexdigest(), 'files': files}


def mirrored_engines():
    pairs = []
    vendored = ROOT / 'public/ec2-engine/skills'
    for path in sorted(vendored.glob('*/scripts/*.py')):
        local = SKILLS / path.relative_to(vendored)
        if local.is_file():
            pairs.append((local, path))
    return pairs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--update', action='store_true', help='Refresh hashes after an intentional skill change.')
    args = parser.parse_args()
    lock = json.loads(LOCK.read_text())
    if lock.get('format_version') != 1:
        raise ValueError('Version du manifeste inconnue.')
    actual = {p.name for p in SKILLS.iterdir() if p.is_dir() and (p / 'SKILL.md').is_file()}
    expected = set(lock['skills'])
    if actual != expected:
        raise ValueError(f'Inventaire divergent : absents={sorted(expected-actual)}, nouveaux={sorted(actual-expected)}')
    errors = []
    for name, entry in lock['skills'].items():
        if '/' in name or name in ('.', '..'):
            raise ValueError('Identifiant de skill invalide.')
        current = snapshot(SKILLS / name)
        if args.update:
            entry.update(current)
        else:
            if entry.get('content_sha256') != current['content_sha256']:
                errors.append(f'{name} : contenu modifié ou fichier absent, actualisez le manifeste après revue.')
            if set(entry.get('files', {})) != set(current['files']):
                errors.append(f'{name} : liste de fichiers divergente.')
            for relative, metadata in entry.get('files', {}).items():
                p = Path(relative)
                if p.is_absolute() or '..' in p.parts:
                    raise ValueError('Chemin de manifeste non portable.')
                found = current['files'].get(relative)
                if not found or found['sha256'] != metadata['sha256'] or found['bytes'] != metadata['bytes']:
                    errors.append(f'{name}/{relative} : empreinte ou taille incorrecte.')
                elif os.name != 'nt' and metadata.get('executable') and not found.get('executable'):
                    errors.append(f'{name}/{relative} : droit exécutable absent.')
        for dependency in entry.get('dependencies', []):
            if dependency not in actual:
                errors.append(f'{name} : dépendance absente {dependency}.')
    for local, packaged in mirrored_engines():
        if local.read_bytes() != packaged.read_bytes():
            errors.append(f'Moteur désynchronisé : {local.relative_to(ROOT)} ≠ {packaged.relative_to(ROOT)}')
    if errors:
        print('\n'.join(errors), file=sys.stderr)
        return 1
    if args.update:
        lock['snapshot_date'] = datetime.now(timezone.utc).date().isoformat()
        LOCK.write_text(json.dumps(lock, ensure_ascii=False, indent=2) + '\n')
    count = sum(len(e['files']) for e in lock['skills'].values())
    print(f'{len(actual)} skills, {count} fichiers vérifiés ; dépendances et moteurs embarqués cohérents.')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (ValueError, OSError, KeyError) as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(1)
