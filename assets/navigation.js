// En-tête du site (layouts/partials/navigation/entete-site.html). Sans JS, la loupe et le menu
// s'ouvrent quand même ; ce script ajoute le confort : un seul panneau ouvert à la fois, le champ
// de recherche prêt à taper, Échap et un clic ailleurs pour refermer.
(function () {
  'use strict';
  var panneaux = Array.prototype.slice.call(document.querySelectorAll('.entete-site details'));
  if (!panneaux.length) return;

  panneaux.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      panneaux.forEach(function (autre) { if (autre !== d) autre.open = false; });
      if (d.classList.contains('m-loupe')) {
        var champ = document.getElementById('book-search-input');
        if (champ) champ.focus();
      }
    });
  });

  function toutFermer(rendreFocus) {
    panneaux.forEach(function (d) {
      if (!d.open) return;
      d.open = false;
      if (rendreFocus) d.querySelector('summary').focus();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') toutFermer(true);
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.entete-site')) toutFermer(false);
  });
})();
