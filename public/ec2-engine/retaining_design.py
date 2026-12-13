"""Join the two versioned retaining-wall skills without duplicating their formulas."""
import importlib.util
from pathlib import Path

HERE = Path(__file__).resolve().parent


def skill(name, folder, script):
    path = HERE / 'skills' / folder / 'scripts' / script
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


GEO = skill('retaining_geo', 'ec7-soutenement', 'retaining_geo.py')
RC = skill('retaining_rc', 'ec2-soutenement', 'retaining_rc.py')


def run(model):
    geo = GEO.run(model)
    rc = RC.run(model, geo, GEO.reaction)
    checks = geo['checks'] + rc['checks']
    return dict(kind='rc-retaining', geo=geo, reinforcement=rc,
                checks=checks, all_ok=geo['ok'] and all(c['ok'] for c in rc['checks']),
                scope_complete=False,
                warnings=geo['pending'], notes=[
                    'Calcul statique drainé, remblai homogène, base horizontale, surcharges verticales uniformes infinies.',
                    'Poussée active de Coulomb sur écran vertical. L’état actif exige un déplacement compatible.',
                    'Pression sous semelle trapézoïdale ou triangulaire sans traction. Butée aval et cohésion négligées.',
                ], limits=rc['pending'] + [
                    'Nappes, écoulements, séisme, chocs, remblai compacté bloqué et charges locales exigent des modèles complémentaires.',
                    'Le profil des couches documente le terrain. Les paramètres équivalents de remblai et de fondation sont renseignés après interprétation géotechnique.',
                ])
