// Un composant par template de tina/config.ts : même HTML et mêmes classes que le shortcode Hugo
// (layouts/shortcodes/<nom>.html), pour que la feuille de style du site s'applique telle quelle.
// Ajouter un shortcode : docs/apercu-tina.md.
import { useEffect, useMemo, useRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TinaMarkdown } from "tinacms/dist/rich-text";

const reglages = JSON.parse(document.getElementById("apercu-reglages").textContent);

// Fragments pré-rendus par Hugo dans layouts/apercu/single.html
function fragment(attribut, valeur) {
  const t = document.querySelector(`template[${attribut}="${CSS.escape(valeur || "")}"]`);
  return t ? t.innerHTML : null;
}

export function preparerTermes() {
  window.KuhnIntegration?.preparerTermes();
}

// Date « 25 octobre 2026 » (BookDateFormat), comme layouts/partials/navigation/date.html
export function DatePage({ valeur }) {
  const d = new window.Date(valeur);
  if (Number.isNaN(d.getTime())) return null;
  const texte = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(d);
  return <time dateTime={d.toISOString().slice(0, 10)}>{texte}</time>;
}

function Manque({ texte }) {
  return <p className="apercu__manque">{texte}</p>;
}

function estExterne(url) {
  return /^[a-z]+:\/\//i.test(url || "");
}

function Hint({ type, children }) {
  return (
    <blockquote className={`book-hint ${type || "default"}`}>
      <Riche content={children} />
    </blockquote>
  );
}

function Details({ title, open, children }) {
  return (
    <details open={open === true || open === "true"}>
      <summary>{title}</summary>
      <div className="markdown-inner">
        <Riche content={children} />
      </div>
    </details>
  );
}

// Même marque que layouts/shortcodes/button.html : flèche qui sort pour un autre site, page pour un PDF.
function Button({ href, text }) {
  const externe = estExterne(href);
  const pdf = /\.pdf$/i.test((href || "").split(/[?#]/)[0]);
  const type = pdf ? " charte-lien--pdf" : externe ? " charte-lien--externe" : "";
  return (
    <a className={`book-btn${type}`} href={href} {...(externe ? { target: "_blank", rel: "noopener" } : {})}>
      {(text || "").replace(/\s*↗\s*$/, "")}
      {pdf && <span className="charte-lien__meta">PDF</span>}
    </a>
  );
}

function Image({ src, alt, title, class: classe, loading }) {
  return (
    <label className="book-image">
      <input className="hidden toggle" type="checkbox" />
      <img src={src} alt={alt || ""} title={title} className={classe} loading={loading} />
    </label>
  );
}

function Iframe({ src, height, title }) {
  return (
    <iframe
      className="cadre-integre"
      src={src}
      style={{ width: "100%", height: height || "600px" }}
      title={title || "Contenu intégré"}
      loading="lazy"
      frameBorder="0"
    />
  );
}

// HTML écrit tel quel dans le markdown (Hugo le laisse passer, markup.goldmark.renderer.unsafe).
// Tina le range en nœuds « html » (bloc) ou « html_inline » (dans une phrase) et, par défaut, l'affiche
// en texte. Un shortcode simple écrit dans ce HTML (« <br> » puis {{< pdf-modal-btn … >}}) n'est pas
// reconnu par Tina : on le dessine ici avec son composant, comme Hugo le ferait.
const SHORTCODE = /\{\{<\s*([\w-]+)((?:\s+(?:[\w-]+=)?"[^"]*")*)\s*\/?>\}\}/g;

function parametres(texte) {
  const p = {};
  for (const [, nom, valeur] of texte.matchAll(/(?:([\w-]+)=)?"([^"]*)"/g)) p[nom || "_value"] = valeur;
  return p;
}

function htmlBrut(html) {
  return (html || "").replace(SHORTCODE, (tout, nom, texte) => {
    const Composant = composants[nom.replace(/-/g, "_")];
    if (!Composant) return "";
    try {
      return renderToStaticMarkup(<Composant {...parametres(texte)} />);
    } catch {
      return "";
    }
  });
}

// Template « HTML personnalisé » ({{< html >}}…{{< /html >}}, champ children) et nœud « html » de Tina
// (champ value), qui arrivent tous deux sous le nom « html ».
function Html({ children, value }) {
  const html = typeof children === "string" ? children : value;
  return <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: htmlBrut(html) }} />;
}

function HtmlEnLigne({ value }) {
  return <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: htmlBrut(value) }} />;
}

// La modale PDF n'est pas chargée dans l'aperçu : le lien ouvre le PDF dans un onglet.
// Même marque que layouts/shortcodes/pdf-modal-btn.html (lien, bouton ou ligne de documents).
function PdfModalBtn({ url, text, as, page, info }) {
  const nom = (url || "").split("/").pop();
  const titre = (text || nom).replace(/^\s*→\s*/, "");
  const pageTexte = page && page !== "1" ? `p. ${page}` : "";
  if (as === "ligne")
    return (
      <a className="charte-document" href={url} target="_blank" rel="noopener">
        <span className="charte-document__format">PDF</span>
        <span className="charte-document__titre">{titre}</span>
        {(info || pageTexte) && <span className="charte-document__meta">{info || pageTexte}</span>}
      </a>
    );
  return (
    <a className={as === "button" ? "book-btn charte-lien--pdf" : "pdf-btn-inline charte-lien--pdf"} href={url} target="_blank" rel="noopener">
      {titre}
      <span className="charte-lien__meta">{as === "button" ? "PDF" : ["PDF", pageTexte].filter(Boolean).join(", ")}</span>
    </a>
  );
}

// Contact protégé (layouts/shortcodes/contact-protege.html) : dans l'admin, la donnée s'affiche en clair.
function ContactProtege({ tel, email }) {
  const valeur = tel || email || "";
  return <a href={tel ? `tel:${valeur.replace(/[^\d+]/g, "")}` : `mailto:${valeur}`}>{valeur}</a>;
}

// Téléchargement (layouts/shortcodes/telecharger.html) ; la taille du fichier n'est connue que de Hugo.
function Telecharger({ url, text, nom, as }) {
  return (
    <a className={`${as === "lien" ? "" : "book-btn "}charte-lien--telecharger`} href={url} download={nom || true}>
      {text || (url || "").split("/").pop()}
    </a>
  );
}

function Interactif({ nom, titre, hauteur, hauteur_min }) {
  const url = reglages.interactifs[nom];
  const mode = hauteur === "ecran" ? "ecran" : "auto";
  const cadre = useRef(null);
  useEffect(() => {
    if (cadre.current) window.KuhnIntegration?.brancher(cadre.current);
  }, [url, mode]);
  if (!url) return <Manque texte={`Page interactive « ${nom || "?"} » introuvable.`} />;
  return (
    <figure className={`interactif interactif--${mode}`} id={nom}>
      <iframe
        key={`${url}-${mode}`}
        ref={cadre}
        className={`interactif__cadre interactif__cadre--${mode}`}
        src={url}
        title={titre}
        data-hauteur={mode}
        style={{ minHeight: `${parseInt(hauteur_min, 10) || 320}px` }}
      />
    </figure>
  );
}

function TableauKuhn({ _value }) {
  const html = fragment("data-tableau", _value);
  if (!html) return <Manque texte={`Tableau « ${_value || "?"} » inconnu.`} />;
  return <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: html }} />;
}

function BulleLien({ nom, href, titre, texte, dessin }) {
  const d = dessin || "comptes";
  const url = nom ? reglages.interactifs[nom] : null;
  const image = fragment("data-dessin", d) || "";
  return (
    <a className={`bulle-lien bulle-lien--${d}`} href={href || url || "#"}>
      <span className="bulle-lien__forme" aria-hidden="true">
        <span className="bulle-lien__image" dangerouslySetInnerHTML={{ __html: image }} />
      </span>
      <span className="bulle-lien__texte">
        {url && <span className="bulle-lien__type">Page interactive</span>}
        <span className="bulle-lien__titre">{titre}</span>
        {texte && <span className="bulle-lien__resume">{texte}</span>}
        <span className="bulle-lien__action">
          {url ? "Ouvrir en plein écran" : "Ouvrir"}
          <svg className="icone" aria-hidden="true">
            <use href="#i-fleche" />
          </svg>
        </span>
      </span>
    </a>
  );
}

function CarteContenu({ children }) {
  return (
    <div className="markdown-inner">
      <Riche content={children} />
    </div>
  );
}

function Card({ href, children }) {
  return (
    <div className="book-card">
      {href ? (
        <a href={href}>
          <CarteContenu>{children}</CarteContenu>
        </a>
      ) : (
        <CarteContenu>{children}</CarteContenu>
      )}
    </div>
  );
}

function Columns({ children }) {
  return (
    <div className="book-columns">
      <Riche content={children} />
    </div>
  );
}

function Hero({ children }) {
  return (
    <div className="book-hero">
      <Riche content={children} />
    </div>
  );
}

function Mermaid({ value }) {
  const bloc = useRef(null);
  useEffect(() => {
    const el = bloc.current;
    if (!el || !window.mermaid) return;
    el.removeAttribute("data-processed");
    el.textContent = value || "";
    window.mermaid.run({ nodes: [el] }).catch(() => {});
  }, [value]);
  return <pre className="mermaid" ref={bloc}></pre>;
}

function BlocCode({ lang, value }) {
  if (lang === "mermaid") return <Mermaid value={value} />;
  return (
    <pre>
      <code className={lang ? `language-${lang}` : undefined}>{value}</code>
    </pre>
  );
}

const composants = {
  hint: Hint,
  details: Details,
  button: Button,
  image: Image,
  iframe: Iframe,
  html: Html,
  html_inline: HtmlEnLigne,
  pdf_modal_btn: PdfModalBtn,
  telecharger: Telecharger,
  contact_protege: ContactProtege,
  interactif: Interactif,
  tableau_kuhn: TableauKuhn,
  bulle_lien: BulleLien,
  card: Card,
  columns: Columns,
  hero: Hero,
  code_block: BlocCode,
};

// Arbre de Tina remis en forme avant l'affichage (copie : le document de l'admin reste intact)
function preparer(noeud) {
  if (!noeud || typeof noeud !== "object" || !Array.isArray(noeud.children)) return noeud;
  let enfants = noeud.children.map(preparer);

  // Titres « ## Texte {#ancre} » : Hugo retire l'ancre du texte, on fait pareil.
  if (/^h[1-6]$/.test(noeud.type)) {
    const dernier = enfants[enfants.length - 1];
    if (dernier?.type === "text") {
      enfants = [...enfants.slice(0, -1), { ...dernier, text: dernier.text.replace(/\s*\{#[\w-]+\}\s*$/, "") }];
    }
  }

  // Une balise ouverte dans une phrase (<a …>) et sa fermeture (</a>) arrivent en morceaux séparés,
  // avec le texte entre les deux : on recolle la phrase en un seul morceau de HTML.
  if (enfants.length > 1 && enfants.some((e) => e.type === "html_inline")) {
    const html = enfants
      .map((e) =>
        e.type === "html_inline"
          ? e.value
          : renderToStaticMarkup(<TinaMarkdown content={{ type: "root", children: [e] }} components={composants} />),
      )
      .join("");
    enfants = [{ type: "html_inline", value: html, children: [{ type: "text", text: "" }] }];
  }
  return { ...noeud, children: enfants };
}

// Corps rich-text de Tina (arbre), dessiné avec les composants ci-dessus
export function Riche({ content }) {
  const contenu = useMemo(() => preparer(content), [content]);
  if (!contenu) return null;
  return <TinaMarkdown content={contenu} components={composants} />;
}
