// Aperçu en direct de l'admin Tina, compilé par Hugo (js.Build) et chargé seulement sur /apercu/.
// Mode d'emploi : docs/apercu-tina.md. Le site public n'utilise ni React ni ce fichier.
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { useTina } from "tinacms/dist/react";
import { Riche, DatePage, preparerTermes } from "./composants.jsx";

// Champs demandés pour chaque collection de tina/config.ts. L'admin complète la requête lui-même
// (identifiants, métadonnées) puis renvoie le document à chaque modification du formulaire.
const CHAMPS = {
  page_accueil: "title body",
  mon_actualite: "title date tags body",
  mes_droits: "title date tags body",
  mes_outils: "title date tags body",
  page_documents: "title date body",
  page_contact: "title date body",
};

// Disposition de chaque collection, reprise des gabarits Hugo : l'accueil (layouts/home.html) ou
// une fiche (layouts/partials/fiche.html, pour les actualités, les droits, les outils et les pages seules)
const DISPOSITION = {
  page_accueil: "accueil",
  mon_actualite: "fiche",
  page_documents: "fiche",
  page_contact: "fiche",
  mes_droits: "fiche",
  mes_outils: "fiche",
};

const reglages = JSON.parse(document.getElementById("apercu-reglages").textContent);

// Adresse d'un sujet, comme Hugo (urlize) : /tags/temps-de-travail/
const urlSujet = (tag) => `/tags/${encodeURIComponent(tag.toLowerCase().trim().replace(/\s+/g, "-"))}/`;

// Fil d'Ariane : layouts/partials/navigation/ariane.html
function Ariane({ collection, page }) {
  const rubrique = reglages.rubriques[collection];
  return (
    <nav className="ariane" aria-label="Fil d'Ariane">
      <ol>
        <li><a href="/">Accueil</a></li>
        {rubrique && <li><a href={rubrique.url}>{rubrique.libelle}</a></li>}
        <li aria-current="page">{page.title}</li>
      </ol>
    </nav>
  );
}

// En-tête de fiche : layouts/partials/navigation/entete.html. Hors actualités, la date est celle de
// la dernière modification : celle de l'enregistrement en cours, donc aujourd'hui.
function Entete({ collection, page }) {
  const rubrique = reglages.rubriques[collection];
  const chrono = rubrique?.chronologique;
  return (
    <header className="fiche__tete">
      <h1>{page.title}</h1>
      <div className="fiche__meta">
        {chrono && page.date && (
          <p className="fiche__date">Publié le <DatePage valeur={page.date} /></p>
        )}
        {!chrono && (
          <p className="fiche__date">Mis à jour le <DatePage valeur={new Date().toISOString()} /></p>
        )}
        {page.tags?.length > 0 && (
          <ul className="etiquettes etiquettes--liens" aria-label="Sujets">
            {page.tags.map((tag) => (
              <li key={tag}><a href={urlSujet(tag)}><span>{tag}</span></a></li>
            ))}
          </ul>
        )}
      </div>
    </header>
  );
}

function Page({ collection, page }) {
  if (DISPOSITION[collection] === "accueil") {
    return (
      <div className="accueil">
        <div className="conteneur">
          <article className="markdown accueil__suite">
            <Riche content={page.body} />
          </article>
        </div>
      </div>
    );
  }
  return (
    <div className="conteneur">
      <div className="page-tete page-tete--fiche">
        <Ariane collection={collection} page={page} />
      </div>
      <div className="fiche fiche--seule">
        <div className="fiche__corps">
          <Entete collection={collection} page={page} />
          <article className="markdown fiche__texte">
            <Riche content={page.body} />
          </article>
        </div>
      </div>
    </div>
  );
}

function Attente({ texte }) {
  return (
    <div className="conteneur">
      <p className="apercu__attente">{texte}</p>
    </div>
  );
}

// Données de départ : vides, l'admin envoie le document. Objet fixe, car useTina en dépend.
const VIDE = {};

function Apercu({ collection, chemin }) {
  const query = `query Apercu($relativePath: String!) { ${collection}(relativePath: $relativePath) { ${CHAMPS[collection]} } }`;
  const { data } = useTina({ query, variables: { relativePath: chemin }, data: VIDE });
  const page = data?.[collection];

  useEffect(() => {
    preparerTermes();
  });

  if (!page) return <Attente texte="Chargement de l'aperçu…" />;
  return <Page collection={collection} page={page} />;
}

// Le document à montrer : ?collection=…&chemin=… (ui.router de tina/config.ts). L'admin ouvre l'iframe
// sur /apercu/ sans ces paramètres (son routeur les garde pour lui, dans son adresse #/~/apercu/?…) :
// on les lit donc dans l'adresse de l'admin, qui est sur la même origine.
function lireParams() {
  const propres = new URLSearchParams(window.location.search);
  if (propres.get("collection")) return propres;
  try {
    const hash = window.parent.location.hash;
    return new URLSearchParams(hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "");
  } catch {
    return propres;
  }
}

const params = lireParams();
const collection = params.get("collection");
const chemin = params.get("chemin");

// Changement de document dans l'admin : l'iframe garde la même adresse, on recharge l'aperçu.
if (window.parent !== window) {
  try {
    window.parent.addEventListener("hashchange", () => {
      const p = lireParams();
      if (p.get("collection") !== collection || p.get("chemin") !== chemin) window.location.reload();
    });
  } catch {
    // admin sur une autre origine : pas de suivi
  }
}
const racine = createRoot(document.getElementById("apercu"));

if (!collection || !chemin) {
  racine.render(<Attente texte="L'aperçu s'affiche ici quand tu ouvres une page dans l'admin." />);
} else if (!CHAMPS[collection]) {
  racine.render(<Attente texte={`Pas d'aperçu prévu pour la collection « ${collection} ».`} />);
} else if (window.parent === window) {
  racine.render(<Attente texte="Cette page ne sert que dans l'admin : ouvre /admin/ et choisis une page." />);
} else {
  racine.render(<Apercu collection={collection} chemin={chemin} />);
}
