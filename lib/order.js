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

export const lineKey = (l) => `${l.id}|${l.taille}|${l.couleur}`;

export function buildOrderMessage({ boutique, lignes, zone, client, livraison, paiement }) {
  const sousTotal = lignes.reduce((s, l) => s + l.produit.prix * l.qty, 0);
  const total = sousTotal + zone.frais;
  const detail = lignes
    .map((l) => {
      const opts = [l.taille, l.couleur].filter(Boolean).join(", ");
      return `- ${l.qty} x ${l.produit.nom}${opts ? ` (${opts})` : ""} = ${fcfa(l.produit.prix * l.qty)}`;
    })
    .join("\n");
  return [
    `Bonjour ${boutique.nom}, je souhaite commander :`,
    detail,
    "",
    `Articles : ${fcfa(sousTotal)}`,
    `Livraison (${zone.nom}) : ${fcfa(zone.frais)}`,
    `Total : ${fcfa(total)}`,
    `Dépôt de validation : ${fcfa(boutique.depotValidation)} par ${paiement}`,
    "",
    `Nom : ${client.nom}`,
    `Téléphone : ${client.tel}`,
    `Adresse : ${client.adresse}`,
    `Livraison par : ${livraison}`,
  ].join("\n");
}

export const buildWhatsAppUrl = (number, text) =>
  `https://wa.me/${String(number).replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;