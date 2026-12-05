// Recherche Pagefind (docs/recherche.md). Deux endroits : le champ de l'en-tête, qui montre les
// premiers résultats sous lui (liste au clavier : flèches, Entrée, Échap), et la page /recherche/,
// qui lit ?q= et montre tout. Pagefind n'est chargé qu'au premier focus d'un champ.
// L'index n'existe qu'après « npx pagefind --site public » : sous hugo server, un message l'explique.
(function () {
  'use strict';
  var form = document.querySelector('.entete-site .recherche');
  if (!form) return;

  var urlPagefind = form.getAttribute('data-pagefind');
  var racine = form.getAttribute('data-racine') || '/';
  var enDev = form.hasAttribute('data-dev');
  var urlPage = form.getAttribute('action');
  var MSG_DEV = 'La recherche marche sur le site publié (lance npm run build pour la tester en local).';
  var MSG_PANNE = 'La recherche ne répond pas pour le moment. Réessaie plus tard, ou passe par les rubriques du menu.';
  var NB_ENTETE = 6;
  var NB_PAGE = 10;

  // ---------- Pagefind ----------

  var chargement = null;
  function charger() {
    if (enDev) return Promise.reject(new Error('dev'));
    if (!chargement) {
      chargement = import(urlPagefind).then(function (pf) {
        return Promise.resolve(pf.options({ baseUrl: racine, excerptLength: 22 })).then(function () {
          pf.init();
          return pf;
        });
      });
      // en cas d'échec (réseau), on retentera à la prochaine frappe
      chargement.catch(function () { chargement = null; });
    }
    return chargement;
  }

  // Renvoie { total, pages } : les données des « max » premiers résultats
  function chercher(q, max) {
    return charger().then(function (pf) {
      return pf.search(q);
    }).then(function (rep) {
      var res = (rep && rep.results) || [];
      return Promise.all(res.slice(0, max).map(function (r) { return r.data(); })).then(function (pages) {
        return { total: res.length, pages: pages, tous: res };
      });
    });
  }

  function messageErreur() {
    return enDev ? MSG_DEV : MSG_PANNE;
  }

  // ---------- Affichage commun ----------

  function guillemets(q) {
    return '« ' + q + ' »';
  }

  function nbResultats(n) {
    return n + ' résultat' + (n > 1 ? 's' : '');
  }

  // L'extrait de Pagefind est du texte avec des <mark> : on n'en garde que les <mark>
  function remplirExtrait(el, html) {
    var tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    tmp.childNodes.forEach(function (n) {
      if (n.nodeType === 1 && n.nodeName === 'MARK') {
        var m = document.createElement('mark');
        m.textContent = n.textContent;
        el.appendChild(m);
      } else {
        el.appendChild(document.createTextNode(n.textContent));
      }
    });
  }

  function titreDe(d) {
    return (d.meta && d.meta.title) || d.url;
  }

  function span(classe, texte) {
    var s = document.createElement('span');
    s.className = classe;
    if (texte) s.textContent = texte;
    return s;
  }

  function adressePage(q) {
    return urlPage + '?q=' + encodeURIComponent(q);
  }

  // ---------- Champ de l'en-tête ----------

  var champ = document.getElementById('recherche-champ');
  var panneau = document.getElementById('recherche-panneau');
  var etat = document.getElementById('recherche-etat');
  var liste = document.getElementById('recherche-liste');
  var tout = document.getElementById('recherche-tout');
  var annonce = document.getElementById('recherche-annonce');
  var actif = -1;
  var tour = 0;
  var minuteur = null;

  function options() {
    return Array.prototype.slice.call(liste.querySelectorAll('[role="option"]'));
  }

  function ouvrir() {
    panneau.hidden = false;
    champ.setAttribute('aria-expanded', options().length ? 'true' : 'false');
  }

  function fermer() {
    panneau.hidden = true;
    champ.setAttribute('aria-expanded', 'false');
    activer(-1);
  }

  function activer(i) {
    var opts = options();
    actif = i;
    opts.forEach(function (o, n) { o.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
    if (i >= 0 && opts[i]) {
      champ.setAttribute('aria-activedescendant', opts[i].id);
      opts[i].scrollIntoView({ block: 'nearest' });
    } else {
      champ.removeAttribute('aria-activedescendant');
    }
  }

  function afficherEtat(texte) {
    liste.textContent = '';
    tout.hidden = true;
    etat.textContent = texte;
    etat.hidden = false;
    annonce.textContent = texte;
    actif = -1;
    ouvrir();
  }

  function afficherResultats(q, r) {
    liste.textContent = '';
    actif = -1;
    champ.removeAttribute('aria-activedescendant');
    if (!r.total) {
      afficherEtat('Aucun résultat pour ' + guillemets(q) + '.');
      return;
    }
    etat.hidden = true;
    r.pages.forEach(function (d, n) {
      var li = document.createElement('li');
      li.id = 'recherche-option-' + n;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      var a = document.createElement('a');
      a.href = d.url;
      a.tabIndex = -1;
      if (d.meta && d.meta.rubrique) a.appendChild(span('resultat__rubrique', d.meta.rubrique));
      a.appendChild(span('resultat__titre', titreDe(d)));
      var ex = span('resultat__extrait');
      remplirExtrait(ex, d.excerpt);
      a.appendChild(ex);
      li.appendChild(a);
      li.addEventListener('mousemove', function () { if (actif !== n) activer(n); });
      liste.appendChild(li);
    });
    tout.href = adressePage(q);
    tout.textContent = r.total > r.pages.length
      ? 'Voir les ' + r.total + ' résultats'
      : 'Ouvrir la page des résultats';
    tout.hidden = false;
    annonce.textContent = nbResultats(r.total) + ' pour ' + guillemets(q) + '. Flèche bas pour les parcourir.';
    ouvrir();
  }

  function lancer() {
    var q = champ.value.trim();
    var ce = ++tour;
    if (q.length < 2) { fermer(); annonce.textContent = ''; return; }
    if (enDev) { afficherEtat(MSG_DEV); return; }
    chercher(q, NB_ENTETE).then(function (r) {
      if (ce === tour) afficherResultats(q, r);
    }, function () {
      if (ce === tour) afficherEtat(messageErreur());
    });
  }

  champ.addEventListener('focus', function () {
    charger().catch(function () {});
    if (champ.value.trim().length >= 2 && (liste.children.length || !etat.hidden)) ouvrir();
  });

  champ.addEventListener('input', function () {
    clearTimeout(minuteur);
    minuteur = setTimeout(lancer, 150);
  });

  champ.addEventListener('keydown', function (e) {
    var opts = options();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!opts.length) return;
      e.preventDefault();
      if (panneau.hidden) { ouvrir(); activer(e.key === 'ArrowDown' ? 0 : opts.length - 1); return; }
      // la liste boucle : après le dernier, le premier, et inversement
      var i = actif + (e.key === 'ArrowDown' ? 1 : -1);
      activer(i < 0 ? opts.length - 1 : i % opts.length);
    } else if (e.key === 'Enter') {
      if (!panneau.hidden && actif >= 0 && opts[actif]) {
        e.preventDefault();
        window.location.href = opts[actif].querySelector('a').href;
      } else if (!champ.value.trim()) {
        e.preventDefault();
      }
      // sinon : le formulaire part vers /recherche/?q=…
    } else if (e.key === 'Escape') {
      if (!panneau.hidden) {
        // premier Échap : ferme les résultats ; le suivant ferme la loupe (navigation.js)
        e.stopPropagation();
        fermer();
      } else if (champ.value) {
        e.stopPropagation();
        champ.value = '';
      }
    }
  });

  // Clic ou focus hors du formulaire : on referme la liste
  form.addEventListener('focusout', function (e) {
    if (!e.relatedTarget || !form.contains(e.relatedTarget)) {
      setTimeout(function () { if (!form.contains(document.activeElement)) fermer(); }, 0);
    }
  });
  document.addEventListener('click', function (e) {
    if (!form.contains(e.target)) fermer();
  });

  // « / » ailleurs que dans un champ : aller à la recherche
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    e.preventDefault();
    var loupe = document.querySelector('.entete-site .m-loupe');
    if (loupe && getComputedStyle(loupe).display !== 'none') loupe.open = true;
    champ.focus();
  });

  // ---------- Page /recherche/ ----------

  var page = document.getElementById('page-recherche');
  if (!page) return;
  var pChamp = document.getElementById('page-recherche-champ');
  var pForm = page.querySelector('form');
  var pEtat = document.getElementById('page-recherche-etat');
  var pListe = document.getElementById('page-recherche-resultats');
  var pPlus = document.getElementById('page-recherche-plus');
  var pTour = 0;
  var pReste = [];
  var pMinuteur = null;
  var titreBase = document.title;
  // « Rechercher | KUHN » devient « Recherche : grève | KUHN »
  var suffixeTitre = titreBase.indexOf(' | ') >= 0 ? titreBase.slice(titreBase.indexOf(' | ')) : '';

  function ajouter(pages) {
    pages.forEach(function (d) {
      var li = document.createElement('li');
      li.className = 'resultat';
      if (d.meta && d.meta.rubrique) li.appendChild(span('resultat__rubrique', d.meta.rubrique));
      var h = document.createElement('h2');
      h.className = 'resultat__titre';
      var a = document.createElement('a');
      a.href = d.url;
      a.textContent = titreDe(d);
      h.appendChild(a);
      li.appendChild(h);
      var p = document.createElement('p');
      p.className = 'resultat__extrait';
      remplirExtrait(p, d.excerpt);
      li.appendChild(p);
      pListe.appendChild(li);
    });
  }

  function pageChercher(q) {
    var ce = ++pTour;
    pListe.textContent = '';
    pPlus.hidden = true;
    pReste = [];
    document.title = q ? 'Recherche : ' + q + suffixeTitre : titreBase;
    if (!q) {
      pEtat.textContent = enDev ? MSG_DEV : 'Tape un mot pour chercher dans les actualités, les droits et les outils.';
      return;
    }
    if (enDev) { pEtat.textContent = MSG_DEV; return; }
    pEtat.textContent = 'Recherche en cours…';
    chercher(q, NB_PAGE).then(function (r) {
      if (ce !== pTour) return;
      if (!r.total) {
        pEtat.textContent = 'Aucun résultat pour ' + guillemets(q) + '. Essaie un autre mot, plus court ou plus courant.';
        return;
      }
      pEtat.textContent = nbResultats(r.total) + ' pour ' + guillemets(q);
      ajouter(r.pages);
      pReste = r.tous.slice(NB_PAGE);
      pPlus.hidden = !pReste.length;
    }, function () {
      if (ce === pTour) pEtat.textContent = messageErreur();
    });
  }

  pPlus.addEventListener('click', function () {
    var lot = pReste.splice(0, NB_PAGE);
    var ce = pTour;
    var premier = pListe.children.length;
    Promise.all(lot.map(function (r) { return r.data(); })).then(function (pages) {
      if (ce !== pTour) return;
      ajouter(pages);
      pPlus.hidden = !pReste.length;
      // le focus va au premier résultat ajouté
      var lien = pListe.children[premier] && pListe.children[premier].querySelector('a');
      if (lien) lien.focus();
    });
  });

  function majAdresse(q) {
    var url = new URL(window.location.href);
    if (q) url.searchParams.set('q', q); else url.searchParams.delete('q');
    history.replaceState(null, '', url);
  }

  pForm.addEventListener('submit', function (e) {
    e.preventDefault();
    clearTimeout(pMinuteur);
    var q = pChamp.value.trim();
    majAdresse(q);
    pageChercher(q);
  });

  pChamp.addEventListener('input', function () {
    clearTimeout(pMinuteur);
    pMinuteur = setTimeout(function () {
      var q = pChamp.value.trim();
      majAdresse(q);
      pageChercher(q);
    }, 250);
  });

  var depart = (new URLSearchParams(window.location.search).get('q') || '').trim();
  pChamp.value = depart;
  pageChercher(depart);
})();
