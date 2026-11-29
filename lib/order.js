// Utilitaires commande + sécurité (aucune donnée n'est envoyée à un serveur :
// la commande part directement sur WhatsApp depuis le navigateur du client).

export const fcfa = (n) =>
  `${new Intl.NumberFormat("fr-FR").format(Number(n) || 0).replace(/[\u202f\u00a0]/g, " ")} FCFA`;

/** Nettoie une saisie : retire caractères de contrôle et balisage, borne la longueur. */
export const clean = (value, max = 100) =>
  String(value ?? "")
    .replace(/[\u0000-\u001F\u007F<>`{}\\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** Numéro ivoirien à 10 chiffres, avec ou sans l'indicatif 225. */
export const isPhoneCI = (value) => /^(225)?\d{10}$/.test(String(value).replace(/\D/g, ""));

export const isName = (value) => /^[\p{L}][\p{L}\s'’.-]{1,59}$/u.test(value);

/** Lien Google Maps construit uniquement à partir de deux nombres validés. */
export const mapsUrl = (lat, lng) => `https://www.google.com/maps?q=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;

export const lineKey = (l) => `${l.id}|${l.taille}|${l.couleur}`;

// Les saisies du client ne doivent pas casser la mise en forme WhatsApp (*gras*, _italique_, ~barré~).
const wa = (s) => String(s ?? "").replace(/[*_~]/g, "");

const SEP = "━━━━━━━━━━━━━━━━━━";

/**
 * Message de commande : sections bien séparées, lisible sur WhatsApp.
 * Les *astérisques* deviennent du gras dans WhatsApp.
 */
export function buildOrderMessage({ boutique, lignes, zone, client, paiement, totals, numero, date }) {
  const articles = lignes.flatMap((l, i) => {
    const opts = [l.taille && `Taille ${l.taille}`, l.couleur && `Couleur ${l.couleur}`].filter(Boolean).join(" · ");
    return [
      `${i + 1}. *${wa(l.produit.nom)}*`,
      opts ? `    ${wa(opts)}` : null,
      `    ${l.qty} × ${fcfa(l.produit.prix)} = ${fcfa(l.produit.prix * l.qty)}`,
      "",
    ].filter((x) => x !== null);
  });
  if (articles[articles.length - 1] === "") articles.pop();

  const remises = totals.remises.map(
    (r) => `Offre ${r.libelle}${r.nbLots > 1 ? ` (x${r.nbLots})` : ""} : -${fcfa(r.remise)}`
  );

  return [
    "🛍️ *NOUVELLE COMMANDE*",
    `*${boutique.nom}*`,
    `Facture N° ${numero}`,
    date ? `Date : ${date}` : null,
    "",
    SEP,
    "👗 *ARTICLES*",
    "",
    ...articles,
    "",
    SEP,
    "💰 *RÉCAPITULATIF*",
    "",
    `Sous-total : ${fcfa(totals.sousTotal)}`,
    ...remises,
    `Livraison (${wa(zone.nom)}) : ${fcfa(totals.frais)}`,
    `*TOTAL : ${fcfa(totals.total)}*`,
    "",
    `Dépôt de validation : ${fcfa(totals.depot)}`,
    boutique.depotDeduit ? `Reste à payer à la livraison : ${fcfa(totals.resteAPayer)}` : null,
    "",
    SEP,
    "👤 *CLIENT*",
    "",
    `Nom : ${wa(client.nom)}`,
    `Téléphone : ${wa(client.tel)}`,
    `Zone : ${wa(zone.nom)}`,
    `Adresse : ${wa(client.adresse)}`,
    client.position ? `Position GPS : ${client.position}` : null,
    "",
    SEP,
    "💳 *PAIEMENT DU DÉPÔT*",
    "",
    `Mode choisi : *${wa(paiement)}*`,
    ...boutique.paiements.map((p) => `${p.nom} : ${p.numero}`),
    `Je vous envoie la preuve du dépôt de ${fcfa(totals.depot)} pour valider ma commande.`,
    "",
    SEP,
    "🚚 *LIVRAISON*",
    "",
    `Livraison en ${boutique.delaiLivraison} après validation du dépôt.`,
    `Le mode (${boutique.livraisonModes.join(" ou ")}) est confirmé par la boutique.`,
    "",
    "Merci ! 🙏",
  ]
    .filter((x) => x !== null)
    .join("\n");
}

export const buildWhatsAppUrl = (number, text) =>
  `https://wa.me/${String(number).replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

/** Numéro de facture : TC-AAMMJJ-XXXX (alphabet sans caractères ambigus). Généré dans le navigateur. */
export function newInvoiceNumber(now = new Date()) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rnd = new Uint8Array(4);
  crypto.getRandomValues(rnd);
  const code = Array.from(rnd, (b) => alphabet[b % alphabet.length]).join("");
  const yy = String(now.getFullYear()).slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `TC-${yy}${mm}${dd}-${code}`;
}

export const formatDateFr = (d = new Date()) =>
  `${d.toLocaleDateString("fr-FR")} à ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;