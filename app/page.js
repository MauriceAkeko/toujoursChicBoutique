import Image from "next/image";
import { FiClock, FiTruck, FiShield, FiTag } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import boutique from "@/data/boutique.json";
import produits from "@/data/vetements.json";
import Shop from "@/components/Shop/Shop";
import Footer from "@/components/Footer/Footer";
import { fcfa, buildWhatsAppUrl } from "@/lib/order";
import styles from "./page.module.css";

export default function Home() {
  const contactUrl = buildWhatsAppUrl(
    boutique.whatsapp,
    `Bonjour ${boutique.nom}, je souhaite des informations.`
  );

  return (
    <>
      <header className={styles.header}>
        <a href="#accueil" className={styles.brand} aria-label={`${boutique.nom}, accueil`}>
          <Image src="/LogoMain.png" alt={boutique.nom} width={170} height={46} priority />
        </a>
        <nav aria-label="Navigation principale" className={styles.nav}>
          <a href="#collection">Collection</a>
          <a href="#commander">Commander</a>
          <a href="#livraison">Livraison</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main id="contenu">
        <section id="accueil" className={styles.hero}>
          <Wave className={styles.waveTop} />
          <div className={styles.heroBody}>
            <h1>Des tenues de femme qui ne se démodent jamais.</h1>
            <p>
              Choisissez vos pièces, commandez sur WhatsApp et recevez-les chez vous en {boutique.delaiLivraison}.
            </p>
            <div className={styles.cta}>
              <a className={styles.btnPrimary} href="#collection">Voir la collection</a>
              <a className={styles.btnGhost} href={contactUrl} target="_blank" rel="noopener noreferrer">
                <FaWhatsapp aria-hidden="true" /> Nous écrire
              </a>
            </div>
            <ul className={styles.badges}>
              <li><FiTruck aria-hidden="true" /> Livraison en {boutique.delaiLivraison}</li>
              <li><FiClock aria-hidden="true" /> {boutique.disponibilite}</li>
              <li><FiShield aria-hidden="true" /> Commande validée par dépôt</li>
              {boutique.offres?.map((o) => (
                <li key={o.id}><FiTag aria-hidden="true" /> {o.libelle}</li>
              ))}
            </ul>
          </div>
          <Wave className={styles.waveBottom} />
        </section>

        <Shop boutique={boutique} produits={produits} />

        <section id="commander" className={styles.section}>
          <h2>Commander en 3 étapes</h2>
          <ol className={styles.steps}>
            <li>
              <h3>Remplissez votre panier</h3>
              <p>Ajoutez vos articles, indiquez votre commune et votre adresse. Le message de commande s’écrit tout seul.</p>
            </li>
            <li>
              <h3>Validez avec {fcfa(boutique.depotValidation)}</h3>
              <p>Envoyez le dépôt de validation par :</p>
              <ul className={styles.pay}>
                {boutique.paiements.map((p) => (
                  <li key={p.nom}><strong>{p.nom}</strong> <span>{p.numero}</span></li>
                ))}
              </ul>
            </li>
            <li>
              <h3>Recevez en {boutique.delaiLivraison}</h3>
              <p>Notre livreur ou Yango (au choix de la boutique) vous apporte votre commande à l’adresse indiquée.</p>
            </li>
          </ol>
        </section>

        <section id="livraison" className={`${styles.section} ${styles.deliv}`}>
          <h2>Frais de livraison</h2>
          <p className={styles.lead}>
            Livraison en {boutique.delaiLivraison}, par notre livreur ou par Yango selon la commande : la boutique vous confirme le mode sur WhatsApp. Les frais s’ajoutent au total de vos articles.
          </p>
          <table className={styles.table}>
            <caption className="sr">Frais de livraison par zone</caption>
            <thead><tr><th scope="col">Zone</th><th scope="col">Frais</th></tr></thead>
            <tbody>
              {boutique.zones.map((z) => (
                <tr key={z.nom}><th scope="row">{z.nom}</th><td>{fcfa(z.frais)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>

      <Footer boutique={boutique} contactUrl={contactUrl} />
    </>
  );
}

function Wave({ className }) {
  return (
    <svg className={className} viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`g-${className}`} x1="0" x2="1">
          <stop offset="0" stopColor="#ffb25c" />
          <stop offset=".5" stopColor="#fff0cf" />
          <stop offset="1" stopColor="#ffb25c" />
        </linearGradient>
      </defs>
      <path
        pathLength="1"
        d="M-10 60 Q65 0 140 60 T290 60 T440 60 T590 60 T740 60 T890 60 T1040 60 T1210 60"
        fill="none"
        stroke={`url(#g-${className})`}
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}