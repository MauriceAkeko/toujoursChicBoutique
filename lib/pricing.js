// Calcul des prix. Source unique : data/vetements.json + data/boutique.json.
// Rien ici ne lit de prix venant du navigateur : on part toujours du catalogue.

/**
 * lignes : [{ produit, qty }]
 * Offres "lot" : chaque produit peut porter "offre": "<id>". Pour N articles de la même offre
 * (tous produits confondus), on forme des lots de `quantite` articles vendus `prixLot`.
 * Les articles les plus chers sont regroupés en premier, le reste est facturé à l'unité.
 */
export function computeTotals(lignes, boutique, zone) {
  const sousTotal = lignes.reduce((s, l) => s + l.produit.prix * l.qty, 0);

  const remises = [];
  const conseils = [];
  for (const offre of boutique.offres ?? []) {
    const prix = [];
    for (const l of lignes) {
      if (l.produit.offre === offre.id) for (let i = 0; i < l.qty; i++) prix.push(l.produit.prix);
    }
    prix.sort((a, b) => b - a);
    const nbLots = Math.floor(prix.length / offre.quantite);
    let remise = 0;
    for (let k = 0; k < nbLots; k++) {
      const groupe = prix.slice(k * offre.quantite, (k + 1) * offre.quantite);
      remise += Math.max(0, groupe.reduce((s, p) => s + p, 0) - offre.prixLot);
    }
    if (remise > 0) remises.push({ id: offre.id, libelle: offre.libelle, nbLots, remise });
    const reste = prix.length % offre.quantite;
    if (prix.length > 0 && reste !== 0) {
      conseils.push({ id: offre.id, manque: offre.quantite - reste, libelle: offre.libelle });
    }
  }

  const totalRemise = remises.reduce((s, r) => s + r.remise, 0);
  const articles = sousTotal - totalRemise;
  const frais = lignes.length ? zone.frais : 0;
  const total = articles + frais;
  const depot = lignes.length ? boutique.depotValidation : 0;
  const resteAPayer = boutique.depotDeduit ? Math.max(0, total - depot) : total;

  return { sousTotal, remises, totalRemise, articles, frais, total, depot, resteAPayer, conseils };
}