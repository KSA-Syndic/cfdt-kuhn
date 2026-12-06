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
        var champ = document.getElementById('recherche-champ');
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

// Cartes (carte.html) : le détail qui s'ouvre sous une carte au survol en fait partie ; un clic
// dessus mène à la page, comme un clic sur la carte.
document.addEventListener('click', function (e) {
  var plus = e.target.closest && e.target.closest('.carte__plus');
  if (!plus || e.target.closest('a')) return;
  var lien = plus.closest('.carte').querySelector('.carte__titre a');
  if (lien) lien.click();
});

// Contacts protégés ({{< contact-protege >}}) : la donnée est encodée dans la page, coupée en deux
// attributs. On la reconstitue en lien tel: ou mailto: au premier geste réel du visiteur (souris,
// toucher, clavier) : un robot qui lit la page, même en exécutant le JavaScript, ne la voit pas.
(function () {
  'use strict';
  var proteges = Array.prototype.slice.call(document.querySelectorAll('[data-protege]'));
  if (!proteges.length) return;
  var gestes = ['pointermove', 'pointerdown', 'touchstart', 'keydown'];

  function reveler(e) {
    gestes.forEach(function (g) { window.removeEventListener(g, reveler, true); });
    var cible = e && e.target && e.target.closest ? e.target.closest('[data-protege]') : null;
    var aClique = e && e.type === 'pointerdown' || e && e.type === 'click';
    proteges.forEach(function (el) {
      if (el.hasAttribute('data-revele')) return;
      var valeur;
      try { valeur = atob(el.getAttribute('data-b') + el.getAttribute('data-a')); } catch (err) { return; }
      var tel = el.getAttribute('data-protege') === 'tel';
      var lien = document.createElement('a');
      lien.href = tel ? 'tel:' + valeur.replace(/[^\d+]/g, '') : 'mailto:' + valeur;
      lien.textContent = valeur;
      el.setAttribute('data-revele', '');
      el.replaceChildren(lien);
      if (aClique && el === cible) lien.focus();
    });
  }

  gestes.forEach(function (g) { window.addEventListener(g, reveler, { capture: true, passive: true }); });
  proteges.forEach(function (el) {
    var bouton = el.querySelector('button');
    if (bouton) bouton.addEventListener('click', reveler);
  });
})();
