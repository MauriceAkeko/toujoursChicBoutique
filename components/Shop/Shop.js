"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { FiShoppingBag, FiX, FiPlus, FiMinus, FiTrash2, FiMapPin, FiFileText } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { fcfa, clean, isPhoneCI, isName, lineKey, mapsUrl, buildWhatsAppUrl, newInvoiceNumber, formatDateFr } from "@/lib/order";
import { computeTotals } from "@/lib/pricing";
import InvoiceView from "./Invoice";
import styles from "./Shop.module.css";

const STORAGE_KEY = "tc-cart-v1";
const MAX_QTY = 10;

export default function Shop({ boutique, produits }) {
  const byId = useMemo(() => new Map(produits.map((p) => [String(p.id), p])), [produits]);
  const categories = useMemo(() => [...new Set(produits.map((p) => p.categorie))], [produits]);

  const [filtre, setFiltre] = useState("Tout");
  const [cart, setCart] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [invoice, setInvoice] = useState(null);
  const [zoom, setZoom] = useState(null);
  const [geo, setGeo] = useState(null);
  const [geoMsg, setGeoMsg] = useState("");
  const [geoLoading, setGeoLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    nom: "", tel: "", adresse: "", zone: 0,
    paiement: boutique.paiements[0].nom,
  });
  const closeRef = useRef(null);

  // Panier : relu depuis le navigateur puis revalidé contre le catalogue (jamais de confiance au stockage).
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(raw)) {
        // Lecture du stockage navigateur après hydratation (évite un décalage serveur/client).
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCart(
          raw
            .filter((l) => l && byId.has(String(l.id)))
            .map((l) => {
              const p = byId.get(String(l.id));
              const taille = clean(l.taille, 12);
              const couleur = clean(l.couleur, 24);
              return {
                id: String(l.id),
                taille: p.tailles?.includes(taille) ? taille : "",
                couleur: p.couleurs?.includes(couleur) ? couleur : "",
                qty: Math.min(MAX_QTY, Math.max(1, parseInt(l.qty, 10) || 1)),
              };
            })
            // une ligne dont la taille ou la couleur requise manque est écartée
            .filter((l) => {
              const p = byId.get(l.id);
              return (!p.tailles?.length || l.taille) && (!p.couleurs?.length || l.couleur);
            })
        );
      }
    } catch {}
    setLoaded(true);
  }, [byId]);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch {}
  }, [cart, loaded]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  // Les prix viennent TOUJOURS du catalogue, jamais du panier stocké.
  const lignes = cart.map((l) => ({ ...l, produit: byId.get(l.id) })).filter((l) => l.produit);
  const nbArticles = lignes.reduce((s, l) => s + l.qty, 0);
  const zone = boutique.zones[form.zone] ?? boutique.zones[0];
  const totals = computeTotals(lignes, boutique, zone);

  const visibles = filtre === "Tout" ? produits : produits.filter((p) => p.categorie === filtre);

  function add(p, taille, couleur) {
    setInvoice(null);
    setCart((c) => {
      const next = { id: String(p.id), taille, couleur, qty: 1 };
      const i = c.findIndex((l) => lineKey(l) === lineKey(next));
      if (i === -1) return [...c, next];
      return c.map((l, j) => (j === i ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l));
    });
    setOpen(true);
  }
  const setQty = (key, d) =>
    setCart((c) => c.map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(MAX_QTY, Math.max(1, l.qty + d)) } : l)));
  const remove = (key) => setCart((c) => c.filter((l) => lineKey(l) !== key));
  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: k === "zone" ? Number(e.target.value) : e.target.value }));

  // Position demandée uniquement au clic ; elle n'est ni stockée ni envoyée ailleurs qu'à WhatsApp.
  function locate() {
    setGeoMsg("");
    if (!("geolocation" in navigator)) {
      setGeoMsg("Votre appareil ne permet pas de partager la position. Écrivez votre repère.");
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setGeoLoading(false);
        const { latitude: lat, longitude: lng, accuracy } = coords;
        if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          setGeo({ lat, lng, precision: Math.round(accuracy) || null });
        } else {
          setGeoMsg("Position invalide. Réessayez ou écrivez votre repère.");
        }
      },
      (err) => {
        setGeoLoading(false);
        setGeoMsg(
          err.code === 1
            ? "Localisation refusée. Autorisez-la dans votre navigateur, ou écrivez votre repère."
            : "Position introuvable. Réessayez ou écrivez votre repère."
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }

  function submit(e) {
    e.preventDefault();
    const client = { nom: clean(form.nom, 60), tel: clean(form.tel, 20), adresse: clean(form.adresse, 160), position: geo ? mapsUrl(geo.lat, geo.lng) : "" };
    const err = {};
    if (!isName(client.nom)) err.nom = "Indiquez votre nom (lettres uniquement).";
    if (!isPhoneCI(client.tel)) err.tel = "Entrez un numéro à 10 chiffres, ex. 05 66 28 73 24.";
    if (client.adresse.length < 5) err.adresse = "Indiquez votre quartier et un repère.";
    if (!lignes.length) err.panier = "Votre panier est vide.";
    setErrors(err);
    if (Object.keys(err).length) {
      // Place le curseur sur le premier champ à corriger : le panneau défile jusqu'à lui.
      const first = ["nom", "tel", "adresse"].find((k) => err[k]);
      if (first) document.getElementById(first)?.focus();
      return;
    }

    // Liste blanche : on ne retient que des valeurs prévues dans la configuration.
    const paiement = boutique.paiements.some((p) => p.nom === form.paiement) ? form.paiement : boutique.paiements[0].nom;

    // Instantané de la commande : la facture ne change plus si le panier bouge ensuite.
    setInvoice({
      numero: newInvoiceNumber(),
      date: formatDateFr(new Date()),
      lignes: lignes.map((l) => ({ ...l })),
      zone,
      client,
      paiement,
      totals,
    });
  }

  return (
    <section id="collection" className={styles.section}>
      <div className={styles.head}>
        <h2>Notre collection</h2>
        {categories.length > 0 && (
          <div className={styles.filters} role="group" aria-label="Filtrer par catégorie">
            {["Tout", ...categories].map((c) => (
              <button key={c} type="button" aria-pressed={filtre === c} className={styles.chip} onClick={() => setFiltre(c)}>
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      {produits.length === 0 ? (
        <div className={styles.empty}>
          <h3>La collection arrive très bientôt</h3>
          <p>Nos premières pièces sont en préparation. Écrivez-nous sur WhatsApp pour être prévenue dès leur mise en ligne.</p>
          <a
            className={styles.waBtn}
            href={buildWhatsAppUrl(boutique.whatsapp, `Bonjour ${boutique.nom}, prévenez-moi des nouveautés.`)}
            target="_blank" rel="noopener noreferrer"
          >
            <FaWhatsapp aria-hidden="true" /> Être prévenue
          </a>
        </div>
      ) : (
        <ul className={styles.grid}>
          {visibles.map((p, i) => (
            <li key={p.id}><ProductCard p={p} onAdd={add} offres={boutique.offres} onZoom={(prod, idx) => setZoom({ p: prod, i: idx })} eager={i < 4} /></li>
          ))}
        </ul>
      )}

      <button type="button" className={styles.fab} onClick={() => setOpen(true)} aria-label={`Ouvrir le panier, ${nbArticles} article${nbArticles > 1 ? "s" : ""}`}>
        <FiShoppingBag aria-hidden="true" />
        <span>Panier</span>
        {nbArticles > 0 && <b className={styles.count}>{nbArticles}</b>}
      </button>

      {open && (
        <div className={styles.overlay} onClick={() => setOpen(false)}>
          <aside className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby="cart-title" onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerHead}>
              <h2 id="cart-title">{invoice ? "Votre facture" : "Votre panier"}</h2>
              <button type="button" ref={closeRef} className={styles.iconBtn} onClick={() => setOpen(false)} aria-label="Fermer le panier">
                <FiX aria-hidden="true" />
              </button>
            </div>

            {invoice ? (
              <InvoiceView
                boutique={boutique}
                data={invoice}
                onBack={() => setInvoice(null)}
                onDone={() => {
                  setCart([]);
                  setInvoice(null);
                  setOpen(false);
                }}
              />
            ) : lignes.length === 0 ? (
              <p className={styles.note}>Votre panier est vide. Ajoutez un article depuis la collection.</p>
            ) : (
              <form onSubmit={submit} noValidate className={styles.form}>
                <ul className={styles.lines}>
                  {lignes.map((l) => {
                    const key = lineKey(l);
                    const opts = [l.taille, l.couleur].filter(Boolean).join(", ");
                    return (
                      <li key={key}>
                        <div>
                          <strong>{l.produit.nom}</strong>
                          {opts && <small>{opts}</small>}
                          <span>{fcfa(l.produit.prix * l.qty)}</span>
                        </div>
                        <div className={styles.qty}>
                          <button type="button" onClick={() => setQty(key, -1)} aria-label="Retirer un"><FiMinus aria-hidden="true" /></button>
                          <output aria-live="polite">{l.qty}</output>
                          <button type="button" onClick={() => setQty(key, 1)} aria-label="Ajouter un"><FiPlus aria-hidden="true" /></button>
                          <button type="button" onClick={() => remove(key)} aria-label={`Supprimer ${l.produit.nom}`}><FiTrash2 aria-hidden="true" /></button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <Field id="nom" label="Nom complet" error={errors.nom}>
                  <input id="nom" value={form.nom} onChange={update("nom")} autoComplete="name" maxLength={60} aria-invalid={!!errors.nom} />
                </Field>
                <Field id="tel" label="Téléphone" error={errors.tel}>
                  <input id="tel" value={form.tel} onChange={update("tel")} inputMode="tel" autoComplete="tel" maxLength={20} aria-invalid={!!errors.tel} />
                </Field>
                <Field id="zone" label="Zone de livraison">
                  <select id="zone" value={form.zone} onChange={update("zone")}>
                    {boutique.zones.map((z, i) => (
                      <option key={z.nom} value={i}>{z.nom} : {fcfa(z.frais)}</option>
                    ))}
                  </select>
                </Field>
                <Field id="adresse" label="Quartier et repère" error={errors.adresse}>
                  <input id="adresse" value={form.adresse} onChange={update("adresse")} autoComplete="street-address" maxLength={160} aria-invalid={!!errors.adresse} />
                </Field>
                <div className={styles.field}>
                  <span className={styles.label}>Position GPS (facultatif)</span>
                  {geo ? (
                    <div className={styles.geoBox}>
                      <p className={styles.ok}>
                        Position ajoutée{geo.precision ? ` (précision environ ${geo.precision} m)` : ""}.
                      </p>
                      <a href={mapsUrl(geo.lat, geo.lng)} target="_blank" rel="noopener noreferrer">Vérifier sur la carte</a>
                      <button type="button" className={styles.linkBtn} onClick={() => setGeo(null)}>Retirer</button>
                    </div>
                  ) : (
                    <button type="button" className={styles.ghostBtn} onClick={locate} disabled={geoLoading}>
                      <FiMapPin aria-hidden="true" /> {geoLoading ? "Recherche de la position..." : "Partager ma position"}
                    </button>
                  )}
                  {geoMsg && <p className={styles.error} role="alert">{geoMsg}</p>}
                  <p className={styles.note}>Elle est envoyée uniquement avec votre commande, sur WhatsApp. Le livreur s’en sert pour vous trouver.</p>
                </div>

                <p className={styles.note}>
                  La boutique choisit le mode de livraison ({boutique.livraisonModes.join(" ou ")}) et vous le confirme sur WhatsApp. Les frais restent ceux de votre zone.
                </p>
                <Field id="paiement" label={`Dépôt de ${fcfa(boutique.depotValidation)} via`}>
                  <select id="paiement" value={form.paiement} onChange={update("paiement")}>
                    {boutique.paiements.map((p) => <option key={p.nom} value={p.nom}>{p.nom} ({p.numero})</option>)}
                  </select>
                </Field>

                {totals.conseils.map((c) => (
                  <p key={c.id} className={styles.tip} role="status">
                    Ajoutez {c.manque} article{c.manque > 1 ? "s" : ""} de la même offre : {c.libelle}.
                  </p>
                ))}

                <dl className={styles.totals}>
                  <div><dt>Sous-total</dt><dd>{fcfa(totals.sousTotal)}</dd></div>
                  {totals.remises.map((r) => (
                    <div key={r.id} className={styles.promo}>
                      <dt>Offre {r.libelle}{r.nbLots > 1 ? ` (x${r.nbLots})` : ""}</dt>
                      <dd>-{fcfa(r.remise)}</dd>
                    </div>
                  ))}
                  <div><dt>Livraison</dt><dd>{fcfa(totals.frais)}</dd></div>
                  <div className={styles.grand}><dt>Total</dt><dd>{fcfa(totals.total)}</dd></div>
                  <div><dt>Dépôt de validation</dt><dd>{fcfa(totals.depot)}</dd></div>
                  {boutique.depotDeduit && (
                    <div><dt>Reste à payer à la livraison</dt><dd>{fcfa(totals.resteAPayer)}</dd></div>
                  )}
                </dl>

                <p className={styles.note}>
                  Votre commande est validée après réception du dépôt de {fcfa(boutique.depotValidation)}. Livraison en {boutique.delaiLivraison}.
                </p>
                {errors.panier && <p className={styles.error} role="alert">{errors.panier}</p>}
                {(errors.nom || errors.tel || errors.adresse) && (
                  <p className={styles.errorBox} role="alert">
                    Complétez les champs signalés en rouge (nom, téléphone, adresse) pour voir votre facture.
                  </p>
                )}
                <button type="submit" className={styles.invBtn}>
                  <FiFileText aria-hidden="true" /> Voir ma facture
                </button>
              </form>
            )}
          </aside>
        </div>
      )}
      {zoom && <Gallery produit={zoom.p} depart={zoom.i} onClose={() => setZoom(null)} />}
    </section>
  );
}

function Gallery({ produit, depart = 0, onClose }) {
  const [i, setI] = useState(depart);
  const ref = useRef(null);
  const imgs = produit.images ?? [];
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <div className={styles.lightbox} onClick={onClose}>
      <div className={styles.lbBox} role="dialog" aria-modal="true" aria-label={produit.nom} onClick={(e) => e.stopPropagation()}>
        <button type="button" ref={ref} className={styles.iconBtn} onClick={onClose} aria-label="Fermer la photo"><FiX aria-hidden="true" /></button>
        <div className={styles.lbImg}>
          <Image src={imgs[i]} alt={produit.nom} fill sizes="(max-width: 700px) 100vw, 480px" />
        </div>
        {imgs.length > 1 && (
          <div className={styles.thumbs}>
            {imgs.map((src, k) => (
              <button key={src} type="button" aria-label={`Photo ${k + 1}`} aria-current={k === i} onClick={() => setI(k)}>
                <Image src={src} alt="" width={56} height={72} />
              </button>
            ))}
          </div>
        )}
        <p>{produit.nom}</p>
      </div>
    </div>
  );
}

function Field({ id, label, error, children }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  );
}

function ProductCard({ p, onAdd, offres, onZoom, eager }) {
  const [taille, setTaille] = useState("");
  const [couleur, setCouleur] = useState("");
  const dispo = p.disponible !== false;
  const manque = (p.tailles?.length && !taille) || (p.couleurs?.length && !couleur);
  // Si une couleur est choisie et qu'une photo lui est associée, on affiche cette photo.
  const img = (couleur && p.imagesCouleurs?.[couleur]) || (Array.isArray(p.images) ? p.images[0] : null);
  const imgIndex = Math.max(0, Array.isArray(p.images) ? p.images.indexOf(img) : 0);
  const offre = offres?.find((o) => o.id === p.offre);

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        {img ? (
          <button type="button" className={styles.zoomBtn} onClick={() => onZoom(p, imgIndex)} aria-label={`Agrandir la photo : ${p.nom}`}>
            <Image src={img} alt={p.nom} fill sizes="(max-width: 600px) 50vw, 25vw" loading={eager ? "eager" : "lazy"} />
            {p.images.length > 1 && <span className={styles.more}>{p.images.length} photos</span>}
          </button>
        ) : (
          <div className={styles.ph} aria-hidden="true" />
        )}
        {offre && <span className={styles.badge}>{offre.libelle}</span>}
        {p.nouveau && <span className={styles.badgeNew}>Nouveau</span>}
      </div>
      <div className={styles.cardBody}>
        <h3>{p.nom}</h3>
        {p.description && <p>{p.description}</p>}
        <strong className={styles.price}>{fcfa(p.prix)}</strong>
        {p.tailles?.length > 0 && (
          <select aria-label={`Taille pour ${p.nom}`} value={taille} onChange={(e) => setTaille(e.target.value)}>
            <option value="">Taille</option>
            {p.tailles.map((t) => <option key={t}>{t}</option>)}
          </select>
        )}
        {p.couleurs?.length > 0 && (
          <select aria-label={`Couleur pour ${p.nom}`} value={couleur} onChange={(e) => setCouleur(e.target.value)}>
            <option value="">Couleur</option>
            {p.couleurs.map((c) => <option key={c}>{c}</option>)}
          </select>
        )}
        <button type="button" className={styles.add} disabled={!dispo || manque} onClick={() => onAdd(p, taille, couleur)}>
          {!dispo ? "Épuisé" : manque ? "Choisissez vos options" : "Ajouter au panier"}
        </button>
      </div>
    </article>
  );
}