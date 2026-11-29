import Image from "next/image";
import { FaWhatsapp } from "react-icons/fa";
import { FiPhone, FiMapPin, FiClock } from "react-icons/fi";
import styles from "./Footer.module.css";

export default function Footer({ boutique, contactUrl }) {
  return (
    <footer id="contact" className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Image src="/LogoLight.png" alt={boutique.nom} width={220} height={60} />
          <p>{boutique.slogan}</p>
        </div>
        <div>
          <h2>Nous contacter</h2>
          <ul>
            <li>
              <a href={contactUrl} target="_blank" rel="noopener noreferrer">
                <FaWhatsapp aria-hidden="true" /> Écrire sur WhatsApp
              </a>
            </li>
            <li>
              <a href={`tel:${boutique.telephoneLien}`}>
                <FiPhone aria-hidden="true" /> {boutique.telephoneAffiche}
              </a>
            </li>
            <li><FiClock aria-hidden="true" /> Disponible {boutique.disponibilite}</li>
            <li><FiMapPin aria-hidden="true" /> {boutique.lieu}, {boutique.ville}</li>
          </ul>
        </div>
      </div>
      <p className={styles.legal}>
        © {new Date().getFullYear()} {boutique.nom}. Tous droits réservés. Site créé par{" "}
        <a href="https://maucode-web.vercel.app/" target="_blank" rel="noopener noreferrer">Maucode</a>.
      </p>
    </footer>
  );
}