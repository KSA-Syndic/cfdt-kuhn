# Recherche du site (Pagefind)

La recherche passe par [Pagefind](https://pagefind.app/). Après Hugo, la commande
`npx pagefind --site public` lit les pages de `public/` et écrit un index découpé dans
`public/pagefind/`. Le navigateur ne charge que les morceaux utiles, au premier clic dans le champ.
Les mots français sont ramenés à leur racine : « dividende » trouve aussi « dividendes ».

## Ce qui est indexé

- Seules les fiches sont indexées : actualités, Mes droits, Outils, Documents et Contact. Leur
  bloc `.fiche__corps` porte `data-pagefind-body` (`layouts/partials/fiche.html`) ; une page sans
  cet attribut est ignorée (accueil, listes, sujets, `/apercu/`, `/recherche/`, pages interactives).
- Restent hors de l'index : l'en-tête et le pied du site, le sommaire, la date et les sujets de la
  fiche, les liens précédent et suivant, « À lire aussi » (`data-pagefind-ignore`). Le fichier
  `pagefind.yml` écarte aussi le code des schémas Mermaid et le « # » des titres, qui viennent du thème.
- La rubrique affichée au-dessus de chaque résultat vient de `data-pagefind-meta="rubrique:…"`.
- `<html lang="fr">` (`layouts/baseof.html`) donne la langue à Pagefind.

## Où chercher

- Le champ de l'en-tête (la loupe sur mobile) montre les 6 premiers résultats sous lui. Flèches haut
  et bas pour choisir, Entrée pour ouvrir, Échap pour fermer, « / » pour y aller depuis la page.
- `/recherche/?q=…` (`content/recherche.md`, `layouts/recherche/single.html`) montre tous les
  résultats. C'est aussi là qu'arrive le formulaire quand JS est coupé ; la page le dit alors et
  propose les rubriques.
- Le code est dans `assets/recherche.js`, les styles dans `assets/_navigation.scss`.

## En local

`npm run dev` et `hugo server` n'ont pas d'index : la recherche affiche « La recherche marche sur
le site publié ». Pour la tester :

```sh
npm run build                       # tinacms build, hugo, puis pagefind
npx pagefind --site public --serve  # sert public/ sur http://localhost:1414
```

Sans les clés Tina, `npm run build:hugo` puis la même commande `pagefind` suffisent.

La CI fait la même chose : l'étape « Index the site with Pagefind » de `.github/workflows/hugo.yaml`
tourne juste après Hugo. La version de Pagefind est fixée dans `package.json`.
