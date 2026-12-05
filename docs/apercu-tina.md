# Aperçu en direct dans l'admin Tina

Dans l'admin (`/admin/`), une page ouverte s'affiche à côté du formulaire, avec la mise en page du
site. L'aperçu change à chaque frappe, avant tout enregistrement.

## Comment ça marche

1. Chaque collection de `tina/config.ts` a un `ui.router`, qui renvoie
   `/apercu/?collection=<collection>&chemin=<fichier>`. L'admin l'ouvre dans une iframe.
2. `/apercu/` est une page Hugo ordinaire (`content/apercu.md`, gabarit `layouts/apercu/single.html`).
   Elle a le même en-tête, le même menu et la même feuille de style que le site. Elle est cachée : absente du
   menu, des listes, de la recherche et du plan du site, en `noindex`.
3. Son bundle React (`assets/apercu/`) est compilé par Hugo (`js.Build`, esbuild intégré). On n'ajoute
   aucun outil, et rien n'est chargé sur les autres pages du site.
4. Le bundle envoie sa requête GraphQL à l'admin (`useTina`). L'admin la complète, lit le document,
   puis renvoie le contenu du formulaire à chaque modification. Le bundle le dessine avec
   `TinaMarkdown` et un composant par shortcode (`assets/apercu/composants.jsx`).
5. L'admin garde `?collection=…&chemin=…` dans sa propre adresse (`#/~/apercu/?…`) et ouvre l'iframe
   sur `/apercu/` seul : l'aperçu lit donc ces paramètres dans l'adresse de l'admin (même origine).
   Quand on change de document, il se recharge.

Ce que React ne sait pas calculer est préparé par Hugo dans la page d'aperçu :

- les tableaux `{{< tableau-kuhn >}}`, un `<template>` par tableau de `data/kuhn/tableaux.yaml` ;
- les dessins des bulles-liens (`layouts/partials/bulle-lien/`) ;
- les adresses des pages interactives avec leur empreinte (`?v=…`).

Les iframes des pages interactives et les mots du glossaire sont branchés par `integration.js`
(`window.KuhnIntegration`).

## Ce qui diffère du site

- Le bouton PDF ouvre le fichier dans un onglet (la fenêtre PDF n'est pas chargée).
- Une page interactive en pleine largeur reste dans la colonne.
- Une fiche n'a ni sommaire, ni encadré contact, ni liens « précédent / suivant », ni « À lire aussi ».
  Sa date « Mis à jour le » est celle du jour (celle qu'aura la page une fois enregistrée).
- L'accueil montre le texte de la page seulement : les dernières actualités et les tuiles
  « Mes droits » et « Outils » sont calculées par Hugo (`layouts/home.html`).
- Un tableau KUHN ajouté dans `tableaux.yaml` n'apparaît qu'après une compilation de Hugo
  (immédiate avec `npm run dev`).

## Ajouter un shortcode : trois endroits à tenir ensemble

1. Le gabarit Hugo : `layouts/shortcodes/<nom>.html`.
2. Le template Tina dans `tina/config.ts` (champs du formulaire), ajouté à la bonne liste
   (`innerTemplates`, `shortcodeTemplates` ou l'accueil).
3. Le composant React dans `assets/apercu/composants.jsx`, sous le **nom du template Tina**
   (`pdf_modal_btn`, pas `pdf-modal-btn`) dans l'objet `composants`. Il doit produire le même HTML et
   les mêmes classes que le gabarit Hugo, pour que le CSS du site s'applique tel quel.

Si le shortcode a besoin des données de Hugo (calculs, fichiers de `data/`), on pré-rend son HTML
dans `layouts/apercu/single.html`, comme pour les tableaux, et le composant le recopie.

## Ajouter une collection

Ajouter `router: apercu("<collection>")` dans son `ui`, puis, dans `assets/apercu/index.jsx`, les
champs à demander (`CHAMPS`) et la disposition de la page (`DISPOSITION`).

## Tester en local

`npm run dev`, puis `http://localhost:1313/admin/`. Ouvre une page dans une collection et modifie le
titre : l'aperçu change pendant la frappe. Sans l'admin, `/apercu/` affiche seulement un message.
