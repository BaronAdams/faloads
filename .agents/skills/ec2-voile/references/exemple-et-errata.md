# Exemple du cours et contrôle indépendant

Exemple pp.257–266 : immeuble 8 niveaux, h25m ; section en T A0,600m², I annoncé0,743m⁴. NEd≈2,99MN et MEd≈1,64MN·m donnent sur la bande critique de1,90m une charge moyenne annoncée≈1,088MN/m. Ne pas importer la section en T comme un rectangle de même aire. L’extension à raidisseurs peut représenter sa section participante, sans reprendre l’analyse globale du bâtiment ni forcer les résultats corrigés à retrouver les arrondis du manuel.

Contrôle indépendant du §6.4, p.261 : le voile 3,65×0,15 et le complément transversal (0,50−0,15)×0,15 donnent A=0,600m², xG=1,671875m et Iyy=0,754650390625m⁴. La distance de l’axe du complément à G est 1,596875m, et non1,525m imprimé dans le tableau. Le contrôle par Huyghens est testé séparément. De plus, la seule longueur0,50m ne satisfait pas H/5=0,76m pour H=3,80m : la participation à la section ne justifie donc pas, à elle seule, un maintien latéral favorable.

Comparaison sur une bande de1m d’épaisseur0,15m : H3,80m, largeur de maintien3,50m, β≈0,884, l0≈3,359m ; ei0,020m. fcd,pl16MPa, NRd1≈1,760MN/m, Φ≈0,253, NRd12≈0,608MN/m <1,088. La réduction RC0,85 du cours suppose des liaisons rigides : l0≈2,855m.

Erreurs identifiées p.265 (PDF57), à ne pas coder :

- Ic pour1×0,15m vaut **281,25×10⁻⁶m⁴**, et non534×10⁻⁶.
- Kc=k1 k2/(1+φef). Avec φef≈1,42, k1≈1,225 et k2≈0,141, Kc≈0,0714, et non0,173. Le calcul imprimé omet son diviseur de fluage.
- Une substitution utilise l0=2,883 au lieu de2,855m.
- La contrainte de traction substitue1,008 au lieu de1,088MN ; ses valeurs finales ne se reproduisent donc pas avec les seules données annoncées.
- Q=9,87×33,32 donne328,87kN, pas332,1kN ; les arrondis de l’exemple ne doivent pas constituer des tolérances générales de test.
- αn et ψ0 ne doivent pas être appliqués simultanément à la même charge d’exploitation sans base réglementaire. Garder des combinaisons d’actions cohérentes.

Les tests vérifient séparément l’inertie, la comparaison non armée, la conservation de N sur les bandes, la résistance de chaque candidat et les minima. Ils ne forcent pas les résultats armés à reproduire ces erreurs du corrigé.
