"use client";

import { useState } from "react";
import { FiEdit2, FiCheck, FiCopy } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { buildOrderMessage, buildWhatsAppUrl } from "@/lib/order";
import styles from "./Invoice.module.css";

// Affiche *texte* en gras, comme le fera WhatsApp (sans jamais injecter de HTML).
function Line({ text }) {
  if (text.startsWith("━")) return <hr className={styles.sep} />;
  if (text === "") return <div className={styles.gap} />;
  const parts = text.split(/(\*[^*]+\*)/g);
  return (
    <p className={styles.line}>
      {parts.map((p, i) =>
        p.length > 2 && p.startsWith("*") && p.endsWith("*") ? <strong key={i}>{p.slice(1, -1)}</strong> : p
      )}
    </p>
  );
}

export default function InvoiceView({ boutique, data, onBack, onDone }) {
  const { numero, date, lignes, zone, client, paiement, totals } = data;
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  // L'aperçu ci-dessous est exactement le message qui sera envoyé.
  const message = buildOrderMessage({ boutique, lignes, zone, client, paiement, totals, numero, date });

  function send() {
    window.open(buildWhatsAppUrl(boutique.whatsapp, message), "_blank", "noopener,noreferrer");
    setSent(true);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  return (
    <div className={styles.wrap}>
      <p className={styles.intro}>
        Vérifiez votre commande. Ce message sera envoyé à la boutique sur WhatsApp.
      </p>

      <article className={styles.paper} aria-label={`Récapitulatif de la commande ${numero}`}>
        {message.split("\n").map((t, i) => (
          <Line key={i} text={t} />
        ))}
      </article>

      <div className={styles.actions}>
        <button type="button" className={styles.wa} onClick={send}>
          <FaWhatsapp aria-hidden="true" /> Envoyer ma commande sur WhatsApp
        </button>
        <p className={styles.hint}>
          WhatsApp s’ouvre avec le message prêt. Appuyez sur « Envoyer », puis payez le dépôt de validation.
        </p>
        {sent && (
          <p className={styles.ok} role="status">
            Commande transmise. Envoyez la preuve du dépôt à la boutique pour la valider.
          </p>
        )}
        <button type="button" className={styles.secondary} onClick={copy}>
          <FiCopy aria-hidden="true" /> {copied ? "Message copié" : "Copier le message"}
        </button>
        <div className={styles.links}>
          <button type="button" onClick={onBack}><FiEdit2 aria-hidden="true" /> Modifier ma commande</button>
          <button type="button" onClick={onDone}><FiCheck aria-hidden="true" /> Terminer</button>
        </div>
      </div>
    </div>
  );
}