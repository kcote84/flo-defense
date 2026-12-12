# Flo Defense

[**Jouer sur téléphone ou sur ordinateur**](https://kcote84.github.io/flo-defense/)

Du football arcade en français québécois. Tu diriges la défense mauve pendant quatre quarts. L’attaque de KO est très créative dans sa façon de gaspiller tes revirements.

## Comment jouer

Le premier botté d’envoi est attribué au hasard. Si Flo reçoit, KO joue la première série. À la mi-temps, l’autre équipe reçoit. Les envois, y compris ceux qui suivent un placement réussi, affichent simplement « Kickoff en cours… ».

1. Choisis une des six formations sur le premier écran. En plus des fronts 3–4 Odd et 4–3 Over, tu peux jouer le Nickel 4–2, le Nickel 3–3, le Nickel Mug ou le Big Nickel.
2. Choisis l’un des six blitz sur le deuxième écran. Chaque combinaison a son propre schéma. Reviens en arrière avec la flèche avant de lancer le jeu si tu changes d’idée.
3. Sur le terrain, lance le jeu. Les flèches jaunes montrent les couloirs d’attaque. En Cover 0, les pointillés bleus indiquent les affectations individuelles. La ligne bleue indique la mêlée et la jaune indique le premier essai.
4. Regarde la reprise au ralenti ou passe à l’essai suivant. Sur un quatrième essai, les Rouges dégagent. Une interception ou un échappé récupéré envoie KO sur le terrain.
5. Essaie de battre ton record de points d’expérience en quatre quarts de 15 minutes. Le temps s’accélère entre les jeux et pendant les séries de KO. La sélection des jeux ne consomme pas de temps.

Les Rouges ne marquent jamais. Flo peut gagner deux points sur une sûreté et trois sur un placement de son botteur. Aucun touché n’est possible. Les XP sont calculés séparément. Le menu pause explique le pointage, affiche les statistiques et permet de recommencer.

La partie et le record sont conservés dans ce navigateur. Le lien de jeu habituel vérifie les mises à jour à l’ouverture, au retour dans l’onglet et quand la connexion revient. La nouvelle version prend le relais après la sauvegarde du jeu en cours. Sans connexion ou si un téléchargement échoue, la dernière version complète reste jouable après la première installation. Aucune inscription, bibliothèque externe au chargement ou télémétrie.

## Appels de pression

| Appel | Pression | Principe |
|---|---|---|
| OLB Blitz | 5 | Secondeur extérieur |
| DBL A Gap | 6 | Deux couloirs de part et d’autre du centre |
| Cover 0 | 6 | Cinq duels individuels, sans aide profonde |
| CB Blitz | 5 | Demi de coin gauche |
| SS Blitz | 5 | Demi de sûreté droit |
| LB Cross | 6 | Deux secondeurs changent de côté |

En Cover 0, les trois receveurs sont suivis par des arrières défensifs. Les deux autres joueurs en couverture prennent l’ailier rapproché et le porteur de ballon.

## Simulation

Le moteur calcule la trajectoire des 22 joueurs à 60 pas par seconde simulée. Chaque remise possède sa propre graine. Les bloqueurs cherchent des adversaires libres, établissent le contact, repoussent ou cèdent selon l’angle, la force et la durée du bloc. Les receveurs suivent des tracés variables et les arrières ajustent leur position.

Le parti pris est comique. Une passe des Rouges se termine par une interception ou une incomplète qui consomme un essai, arrête le cadran et rapporte 65 XP pour zéro verge. Après deux jeux sans lancer, le quart tente une passe rapide. Une course est contenue derrière la ligne. La défense récupère les échappés. La reprise relit la même suite de positions sans modifier le score.

## Développement

Le jeu est un site statique sans compilation. Pour jouer localement, exécuter `python -m http.server 8080` dans ce dossier, puis ouvrir [localhost](http://localhost:8080/). Les tests se lancent avec `node tests/game.cjs`. L’argument numérique facultatif indique le nombre de jeux à simuler, avec 900 par défaut. Les tests couvrent les 36 combinaisons, les affectations du Cover 0, les issues des passes et 300 matchs avec horloge.

- `sim.js` calcule les mouvements, les contacts, les passes et les récupérations.
- `rules.js` gère les essais, le chronomètre, le pointage et les séries de KO.
- `field.js` dessine le terrain, les joueurs et les animations sur canevas.
- `game.js` et `sound.js` gèrent les commandes, les reprises, les sons et la sauvegarde.
- `sw.js` met les fichiers de jeu en cache. À chaque publication du jeu, changer `VERSION` et ajouter les nouvelles ressources à `assets`. Le changement de contrôleur déclenche un seul rechargement. Le lien [actualiser](https://kcote84.github.io/flo-defense/actualiser.html) reste disponible si un navigateur conserve une version antérieure à la 1.1.3 sans vérifier le serveur.

## Crédits

Équipes, emblèmes, sprites et personnages fictifs. Les polices [Barlow](https://fonts.google.com/specimen/Barlow) et [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) sont fournies avec leurs licences SIL Open Font License dans `assets/`.
