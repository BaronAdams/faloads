#!/usr/bin/env python3
"""Recalcul indépendant des exemples Paillé/Cerema, bibliothèque standard seule.
Ne charge aucun moteur de l'application. Vérifie les valeurs publiées arrondies.
"""
import math


def near(label, actual, expected, tolerance):
    if abs(actual - expected) > tolerance:
        raise AssertionError(f'{label}: {actual} au lieu de {expected}')
    print(f'{label} = {actual:.9f}')

# Cerema tableaux 35 et 41, géométrie et valeurs après interprétation des essais.
near('Cerema T35 ELU kN/m', 3 * 640 / (1.4 * 1.2) + 3 * 16, 1191, .5)
near('Cerema T35 ELS car. kN/m', 3 * 660 / (2.3 * 1.2) + 3 * 16, 765, .5)
near('Cerema T35 ELS QP kN/m', 3 * 640 / (2.3 * 1.2) + 3 * 16, 744, .5)
near('Cerema T41 ELU kN/m', 3 * 800 / (1.4 * 1.2) + 54, 1480, 5)
near('Cerema T41 ELS kN/m', 3 * 800 / (2.3 * 1.2) + 54, 920, 5)

# Paillé p.640–641, calcul via la résultante et son bras de levier externe.
for useful, printed in [(.65, 1.76), (.63, 1.8)]:
    resultant = 4514 / 2.6 * (2.6 / 2 - .35 * .6)
    moment = resultant * (2.6 / 2 - .35 * .6) / 2
    force = moment / (.9 * useful)
    near(f'Paillé F pour d={useful} MN', force / 1000, printed, .02)
    near(f'Paillé As470 d={useful} cm²', force * 10 / 470, 38 if useful == .65 else 39, .5)

# Paillé p.640, N=4.6 MN et beta=1.15 de l'exemple imprimé.
inner = .6 * .6 + 2 * (.6 + .6) * .45 + math.pi * .45 ** 2
perimeter = 2 * (.6 + .6) + 2 * math.pi * .45
stress = 1.15 * 4600 * (1 - inner / (2.6 ** 2)) / (perimeter * .65 * 1000)
resistance_term = .12 * (1 + math.sqrt(.2 / .65)) * (100 * .0023 * 25) ** (1 / 3) * 1.3 / .45
near('Paillé Aint m²', inner, 2.076, .001)
near('Paillé u m', perimeter, 5.227, .001)
near('Paillé vEd MPa', stress, 1.08, .005)
near('Paillé terme vRd MPa', resistance_term, .96, .01)
assert stress > resistance_term
near('Paillé lb,rqd m', .02 * 470 / (4 * 2.7), .87, .001)
assert .02 * 470 / (4 * 2.7) > 2.6 / 4 - .175 * .6

# Cerema T36 et T51, coefficients lambda lus pour L/B=5.
for B, Ec, Ed, alpha, delta, printed in [(3, 6, 9, .5, 23, 2), (2.8, 9.4, 11.3, .67, 16, 1.4)]:
    sc = alpha * delta * 1.4 * B / (9 * Ec)
    sd = 2 * delta * .6 * (2.14 * B / .6) ** alpha / (9 * Ed)
    near(f'Cerema Ménard B={B} mm', sc + sd, printed, .05)
print('Toutes les comparaisons aux exemples publiés sont satisfaites.')
