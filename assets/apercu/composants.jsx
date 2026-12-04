// Un composant par template de tina/config.ts : même HTML et mêmes classes que le shortcode Hugo
// (layouts/shortcodes/<nom>.html), pour que la feuille de style du site s'applique telle quelle.
// Ajouter un shortcode : docs/apercu-tina.md.
import { useEffect, useRef } from "react";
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

function Button({ href, text }) {
  const externe = estExterne(href);
  return (
    <a className="book-btn" href={href} {...(externe ? { target: "_blank", rel: "noopener" } : {})}>
      {text}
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
      src={src}
      style={{ width: "100%", height: height || "600px" }}
      title={title || "Contenu intégré"}
      loading="lazy"
      frameBorder="0"
    />
  );
}

function Html({ children }) {
  return <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: children || "" }} />;
}

// La modale PDF n'est pas chargée dans l'aperçu : le lien ouvre le PDF dans un onglet.
function PdfModalBtn({ url, text, as }) {
  const nom = (url || "").split("/").pop();
  return (
    <a className={as === "button" ? "book-btn" : "pdf-btn-inline"} href={url} target="_blank" rel="noopener">
      {text || nom}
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
        <span className="bulle-lien__halo"></span>
        <span className="bulle-lien__halo bulle-lien__halo--2"></span>
        <span className="bulle-lien__image" dangerouslySetInnerHTML={{ __html: image }} />
      </span>
      <span className="bulle-lien__texte">
        <span className="bulle-lien__titre">{titre}</span>
        {texte && <span className="bulle-lien__resume">{texte}</span>}
        <span className="bulle-lien__action">{url ? "Ouvrir en plein écran" : "Ouvrir"}&nbsp;→</span>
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
  pdf_modal_btn: PdfModalBtn,
  interactif: Interactif,
  tableau_kuhn: TableauKuhn,
  bulle_lien: BulleLien,
  card: Card,
  columns: Columns,
  hero: Hero,
  code_block: BlocCode,
};

// Titres « ## Texte {#ancre} » : Hugo retire l'ancre du texte, on fait pareil.
function retirerAncres(noeud) {
  if (!noeud || typeof noeud !== "object") return;
  if (/^h[1-6]$/.test(noeud.type) && Array.isArray(noeud.children)) {
    const dernier = noeud.children[noeud.children.length - 1];
    if (dernier?.type === "text") dernier.text = dernier.text.replace(/\s*\{#[\w-]+\}\s*$/, "");
  }
  if (Array.isArray(noeud.children)) noeud.children.forEach(retirerAncres);
}

// Corps rich-text de Tina (arbre), dessiné avec les composants ci-dessus
export function Riche({ content }) {
  if (!content) return null;
  retirerAncres(content);
  return <TinaMarkdown content={content} components={composants} />;
}
