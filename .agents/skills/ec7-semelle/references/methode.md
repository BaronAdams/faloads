# Méthode et traçabilité

## Portance

Cerema pp. 26–27, 36, 41–42, tableaux 8, 9, 15 et 19.

V = N + γG BL (25h + qremb), e = |M|/V, A = BL et A’ = (B − 2e)L pour un moment autour de L. Le moteur limite la surface efficace à zéro lorsque la résultante sort de la base. R0 = Aq0 et Rv,d = A’qnet/(1,2γRv). γRv vaut 1,4 à l’ELU fondamental et 2,3 aux deux ELS.

Les limitations normatives portent sur A’/A. Elles sont de 1/15 à l’ELU, 1/2 à l’ELS caractéristique et 2/3 à l’ELS quasi-permanent ou fréquent. Elles ne signifient pas que toute la base reste comprimée. Le noyau central e ≤ B/6 constitue un autre critère. La première version de ce skill imposait B/6 à toutes les combinaisons, ce qui rejetait certains cas admissibles. La version 1.1 applique les critères propres aux états limites. Le cas e > B/3 exige les précautions du §9.5(2), dont les tolérances d’exécution, et reste hors domaine de l’adaptateur.

Pour les essais pressiométriques, qnet = kp p*le iβ iδ (p.27). Pour le pénétromètre, qnet = kc qce iβ iδ (p.28). Les facteurs liés au talus et à l’inclinaison doivent être interprétés pour la géométrie et chaque cas de charges. Le moteur direct kp p*le ou kc qce suppose iβ = iδ = 1. Ne pas faire porter une deuxième fois à qnet la réduction A’/A.

La largeur proposée est calculée seulement en charge centrée, L et les paramètres de sol étant fixés. Pour chaque état, B ≥ N/[L(q0 + qnet/(1,2γRv) − γG(25h + qremb))]. Un dénominateur non positif interdit une solution par augmentation de largeur. Arrondir au pas supérieur de 0,05 m. Cette largeur concerne la portance et doit être compatible avec la taille du porteur et les autres vérifications.

## Glissement drainé

Cerema pp.43–45, formule 10.1.4, tableau 20. Rh,d = Vfav tan δ /(1,1 × 1,1). Vérifier H ≤ Rh,d pour les efforts concomitants. Vfav est fourni avec les facteurs favorables appropriés, poids inclus. La cohésion effective et la butée sont négligées. Ne pas remplacer δ par un angle de frottement de pic. Le guide distingue les semelles coulées en place et préfabriquées lisses.

## Tassement Ménard

Cerema pp.47–50, H.2, tableaux 23–25. sc = α Δq λc B/(9Ec) et sd = 2 Δq B0/(9Ed)(λd B/B0)^α, B0 = 0,6 m. Δq = q’QP − σ’v0. Avec les pressions en kPa, les modules en MPa et les longueurs en m, le résultat numérique est en mm. En l’absence de nappe, q’QP = VQP/A. La contrainte initiale effective avant travaux reste distincte de q0 après travaux.

Ec est le module harmonique équivalent sur B/2. Ed représente la déformation jusqu’à 8B, avec les pondérations de H.2. La formule générale utilise 0,25/E1 + 0,30/E2 + 0,25/E3;5 + 0,10/E6;8 + 0,10/E9;16. Les variantes de reconnaissance incomplète exigent les hypothèses géologiques indiquées p.50. L’application reçoit Ec et Ed déjà calculés. Pour le tableau 25, interpolation linéaire en L/B entre 1, 2, 3, 5 et 20, puis valeurs du guide pour L/B ≥ 20. En bande, utiliser la longueur physique pour ces seuls coefficients.

Les couches molles intercalaires, le voisinage et les faibles incréments exigent des méthodes complémentaires. Pour Δq ≤ 0, le moteur refuse le calcul. Aucun seuil universel n’est imposé au tassement.

## Errata repérés dans le guide

La p.50 réimprime sd avec l’expression de sc dans le paragraphe « sol homogène ». Utiliser les formules générales de p.48 avec Ec = Ed = EM. La note 45 p.50 corrige le poids 0,294 en 0,30 pour E2. Le tableau 36 emploie 117 kN/m alors que le texte voisin indique 118, et travaille avec q arrondi à 39 kPa. La reproduction numérique du tableau utilise explicitement 39.


## Ordre de présentation dans la note

Présenter d’abord l’effort du porteur, les poids propres et le remblai pour chaque combinaison. Distinguer l’excentrement signé dans la vue en plan et sa valeur absolue dans A’. Pour les méthodes directes en charge centrée, la note montre hr = 1,5 B, l’intervalle D à D + hr et l’encastrement équivalent De déclaré. Les paramètres équivalents sont interprétés à partir des essais et restent des entrées. La portance, le glissement et les tassements sont détaillés avec les données numériques et une conclusion par contrôle. Le calcul des armatures intervient ensuite, une fois les justifications externes du site renseignées et les contrôles intégrés satisfaits.
