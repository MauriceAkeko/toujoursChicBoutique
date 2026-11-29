"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { FiShoppingBag, FiX, FiPlus, FiMinus, FiTrash2 } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { fcfa, clean, isPhoneCI, isName, lineKey, buildOrderMessage, buildWhatsAppUrl } from "@/lib/order";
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
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    nom: "", tel: "", adresse: "", zone: 0,
    livraison: boutique.livraisonModes[0], paiement: boutique.paiements[0].nom,
  });
  const closeRef = useRef(null);

  // Panier : relu depuis le navigateur puis revalidé contre le catalogue (jamais de confiance au stockage).
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(raw)) {
        setCart(
          raw
            .filter((l) => l && byId.has(String(l.id)))
            .map((l) => ({
              id: String(l.id),
              taille: clean(l.taille, 12),
              couleur: clean(l.couleur, 24),
              qty: Math.min(MAX_QTY, Math.max(1, parseInt(l.qty, 10) || 1)),
            }))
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
  const sousTotal = lignes.reduce((s, l) => s + l.produit.prix * l.qty, 0);
  const zone = boutique.zones[form.zone] ?? boutique.zones[0];
  const total = sousTotal + zone.frais;

  const visibles = filtre === "Tout" ? produits : produits.filter((p) => p.categorie === filtre);

  function add(p, taille, couleur) {
    setSent(false);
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

  function submit(e) {
    e.preventDefault();
    const client = { nom: clean(form.nom, 60), tel: clean(form.tel, 20), adresse: clean(form.adresse, 160) };
    const err = {};
    if (!isName(client.nom)) err.nom = "Indiquez votre nom (lettres uniquement).";
    if (!isPhoneCI(client.tel)) err.tel = "Entrez un numéro à 10 chiffres, ex. 05 66 28 73 24.";
    if (client.adresse.length < 5) err.adresse = "Indiquez votre quartier et un repère.";
    if (!lignes.length) err.panier = "Votre panier est vide.";
    setErrors(err);
    if (Object.keys(err).length) return;

    // Liste blanche : on ne retient que des valeurs prévues dans la configuration.
    const livraison = boutique.livraisonModes.includes(form.livraison) ? form.livraison : boutique.livraisonModes[0];
    const paiement = boutique.paiements.some((p) => p.nom === form.paiement) ? form.paiement : boutique.paiements[0].nom;

    const message = buildOrderMessage({ boutique, lignes, zone, client, livraison, paiement });
    window.open(buildWhatsAppUrl(boutique.whatsapp, message), "_blank", "noopener,noreferrer");
    setSent(true);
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
          {visibles.map((p) => (
            <li key={p.id}><ProductCard p={p} onAdd={add} /></li>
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
              <h2 id="cart-title">Votre panier</h2>
              <button type="button" ref={closeRef} className={styles.iconBtn} onClick={() => setOpen(false)} aria-label="Fermer le panier">
                <FiX aria-hidden="true" />
              </button>
            </div>

            {lignes.length === 0 ? (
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
                <Field id="livraison" label="Livraison par">
                  <select id="livraison" value={form.livraison} onChange={update("livraison")}>
                    {boutique.livraisonModes.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </Field>
                <Field id="paiement" label={`Dépôt de ${fcfa(boutique.depotValidation)} via`}>
                  <select id="paiement" value={form.paiement} onChange={update("paiement")}>
                    {boutique.paiements.map((p) => <option key={p.nom} value={p.nom}>{p.nom} ({p.numero})</option>)}
                  </select>
                </Field>

                <dl className={styles.totals}>
                  <div><dt>Articles</dt><dd>{fcfa(sousTotal)}</dd></div>
                  <div><dt>Livraison</dt><dd>{fcfa(zone.frais)}</dd></div>
                  <div className={styles.grand}><dt>Total</dt><dd>{fcfa(total)}</dd></div>
                </dl>

                <p className={styles.note}>
                  Votre commande est validée après réception du dépôt de {fcfa(boutique.depotValidation)}. Livraison en {boutique.delaiLivraison}.
                </p>
                {errors.panier && <p className={styles.error} role="alert">{errors.panier}</p>}
                {sent && (
                  <p className={styles.ok} role="status">
                    WhatsApp s’est ouvert avec votre commande. Envoyez le message, puis le dépôt de {fcfa(boutique.depotValidation)}.
                  </p>
                )}
                <button type="submit" className={styles.waBtn}>
                  <FaWhatsapp aria-hidden="true" /> Envoyer ma commande
                </button>
              </form>
            )}
          </aside>
        </div>
      )}
    </section>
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

function ProductCard({ p, onAdd }) {
  const [taille, setTaille] = useState("");
  const [couleur, setCouleur] = useState("");
  const dispo = p.disponible !== false;
  const manque = (p.tailles?.length && !taille) || (p.couleurs?.length && !couleur);
  const img = Array.isArray(p.images) ? p.images[0] : null;

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        {img ? (
          <Image src={img} alt={p.nom} fill sizes="(max-width: 600px) 50vw, 25vw" />
        ) : (
          <div className={styles.ph} aria-hidden="true" />
        )}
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