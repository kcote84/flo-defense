# Flo Defense

[**Jouer sur téléphone ou sur ordinateur**](https://kcote84.github.io/flo-defense/)

Du football arcade en français québécois. Tu diriges la défense mauve pendant quatre quarts. L’attaque de KO est très créative dans sa façon de gaspiller tes revirements.

## Comment jouer

1. Choisis une formation parmi la 3–4, la 4–3 et la nickel.
2. Choisis le blitz. **La pince** envoie cinq joueurs, **Plein centre** en envoie six, **Tout le monde** en envoie huit.
3. Lance le jeu. Les flèches montrent les couloirs d’attaque. La ligne bleue indique la mêlée et la jaune indique le premier essai.
4. Regarde la reprise au ralenti ou passe à l’essai suivant. Sur un quatrième essai, les Rouges dégagent. Une interception ou un échappé récupéré envoie KO sur le terrain.
5. Essaie de battre ton record de points d’expérience en quatre quarts de 15 minutes. Le temps s’accélère entre les jeux et pendant les séries de KO. La sélection des jeux ne consomme pas de temps.

Les Rouges ne marquent jamais. Flo peut gagner deux points sur une sûreté et trois sur un placement de son botteur. Aucun touché n’est possible. Les XP sont calculés séparément. Le menu pause explique le pointage, affiche les statistiques et permet de recommencer.

La partie et le record sont conservés dans ce navigateur. Le jeu peut fonctionner sans connexion après le premier chargement complet sur GitHub Pages. Aucune inscription, bibliothèque externe au chargement ou télémétrie.

## Simulation

Le moteur calcule la trajectoire des 22 joueurs à 60 pas par seconde simulée. Chaque remise possède sa propre graine. Les bloqueurs cherchent des adversaires libres, établissent le contact, repoussent ou cèdent selon l’angle, la force et la durée du bloc. Les receveurs suivent des tracés variables et les arrières ajustent leur position.

Le parti pris est comique. Le quart ne lance que si une interception est possible. Une course est contenue derrière la ligne. La défense récupère les échappés. La reprise relit la même suite de positions sans modifier le score.

## Développement

Le jeu est un site statique sans compilation. Pour jouer localement, exécuter `python -m http.server 8080` dans ce dossier, puis ouvrir [localhost](http://localhost:8080/). Les tests se lancent avec `node tests/game.cjs`. L’argument numérique facultatif indique le nombre de jeux à simuler.

- `sim.js` calcule les mouvements, les contacts, les passes et les récupérations.
- `rules.js` gère les essais, le chronomètre, le pointage et les séries de KO.
- `field.js` dessine le terrain, les joueurs et les animations sur canevas.
- `game.js` et `sound.js` gèrent les commandes, les reprises, les sons et la sauvegarde.
- `sw.js` met les fichiers de jeu en cache. Changer sa version à chaque publication qui modifie ces fichiers.

## Crédits

Équipes, emblèmes, sprites et personnages fictifs. Les polices [Barlow](https://fonts.google.com/specimen/Barlow) et [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) sont fournies avec leurs licences SIL Open Font License dans `assets/`.
