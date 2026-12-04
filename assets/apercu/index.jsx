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

// Disposition de chaque collection, reprise des gabarits Hugo (layouts/posts, layouts/docs, accueil)
const DISPOSITION = {
  page_accueil: "accueil",
  mon_actualite: "article",
  page_documents: "article",
  page_contact: "article",
  mes_droits: "fiche",
  mes_outils: "fiche",
};

const reglages = JSON.parse(document.getElementById("apercu-reglages").textContent);

// En-tête de page : layouts/partials/navigation/entete.html
function Entete({ collection, page }) {
  const rubrique = reglages.rubriques[collection];
  return (
    <header className="entete-page">
      {rubrique && (
        <p className="entete-page__rubrique">
          <a href={rubrique.url}>{rubrique.titre}</a>
          {rubrique.chronologique && page.date && (
            <>
              <span aria-hidden="true"> · </span>
              <DatePage valeur={page.date} />
            </>
          )}
        </p>
      )}
      <h1>{page.title}</h1>
      {rubrique?.chronologique && page.tags?.length > 0 && (
        <p className="entete-page__mots text-small">
          {page.tags.map((tag, n) => (
            <span key={tag}>
              {n > 0 && ", "}
              <a href={`/tags/${encodeURIComponent(tag.toLowerCase())}/`}>{tag}</a>
            </span>
          ))}
        </p>
      )}
    </header>
  );
}

function Page({ collection, page }) {
  const disposition = DISPOSITION[collection];
  if (disposition === "accueil") {
    return (
      <article className="markdown book-article">
        <Riche content={page.body} />
      </article>
    );
  }
  if (disposition === "article") {
    return (
      <article className="markdown book-post">
        <Entete collection={collection} page={page} />
        <div className="book-post-content markdown-inner">
          <Riche content={page.body} />
        </div>
      </article>
    );
  }
  return (
    <article className="markdown book-article">
      <Entete collection={collection} page={page} />
      <Riche content={page.body} />
    </article>
  );
}

function Attente({ texte }) {
  return (
    <article className="markdown book-article">
      <p className="apercu__attente">{texte}</p>
    </article>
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
