import React from 'react'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import './confidentialite.css'

export const metadata = {
  title: 'Données personnelles et cookies — Space Squad',
}

export default function ConfidentialitePage() {
  return (
    <div className="ss-root">
      <SiteHeader />

      <main className="privacy-page ss-container">
        <header className="privacy-header">
          <p className="privacy-eyebrow">Space Squad</p>
          <h1>Données personnelles et cookies</h1>
          <p>Les informations ci-dessous décrivent les données utilisées pour faire fonctionner le site et votre compte.</p>
        </header>

        <div className="privacy-content">
          <section>
            <h2>Données utilisées et finalités</h2>
            <ul>
              <li>
                <strong>Compte :</strong> adresse e-mail, mot de passe (enregistré sous forme hachée et non lisible),
                informations de gestion du compte et éléments nécessaires à l’authentification et à la récupération d’accès.
                Ces données servent à créer et gérer votre compte et à fournir les fonctionnalités associées.
              </li>
              <li>
                <strong>Contenu de jeu :</strong> personnages, équipements et autres éléments que vous créez dans le jeu.
                Ils sont rattachés à votre compte pour permettre l’utilisation des fonctionnalités de Space Squad.
              </li>
              <li>
                <strong>Formulaire de contact :</strong> adresse e-mail, sujet et contenu du message. Si vous êtes connecté,
                le message peut également être associé à votre compte et au personnage actif. Ces informations servent à
                traiter votre demande et à vous répondre.
              </li>
              <li>
                <strong>Prévention des abus :</strong> pour limiter les envois abusifs depuis le formulaire de contact,
                une empreinte HMAC dérivée de l’adresse IP peut être enregistrée avec le message. L’adresse IP brute n’est
                pas enregistrée par ce mécanisme.
              </li>
            </ul>
            <p>
              La gestion du compte et du contenu de jeu est nécessaire à la fourniture des fonctionnalités demandées.
              Les messages servent à répondre à vos sollicitations ; la prévention des abus repose sur l’intérêt légitime
              à protéger le formulaire et le bon fonctionnement du service.
            </p>
          </section>

          <section>
            <h2>Conservation et suppression</h2>
            <ul>
              <li>
                Les données du compte et les éléments de jeu qui lui sont liés sont supprimés de la base de données
                applicative lorsque vous supprimez votre compte.
              </li>
              <li>
                Les messages de contact sont conservés le temps de traiter la demande, puis supprimés manuellement. Ils ne
                font pas l’objet d’un archivage à long terme sur le site.
              </li>
            </ul>
          </section>

          <section>
            <h2>Accès aux données et prestataires</h2>
            <p>
              L’accès aux données dépend des fonctionnalités utilisées et des autorisations associées ; l’administration
              de Space Squad peut accéder aux informations nécessaires à la gestion du service. Les services techniques
              utilisés sont Vercel pour l’hébergement du site, Supabase pour la base de données, OVH pour le nom de domaine
              et l’envoi des e-mails, et Cloudflare R2 pour le stockage des images administrées. Le dépôt de fichiers sur
              ce stockage est réservé à l’administration.
            </p>
          </section>

          <section>
            <h2>Cookies nécessaires</h2>
            <p>
              Le site utilise des cookies techniques nécessaires à l’authentification et au fonctionnement de votre session.
              Un cookie permet également de retrouver un espace temporaire de personnage ; il peut être conservé jusqu’à
              24 heures et sa durée est renouvelée lorsque cet espace est utilisé. Aucun cookie publicitaire ou de mesure
              d’audience n’est utilisé par le site.
            </p>
          </section>

          <section>
            <h2>Vos droits</h2>
            <p>
              Vous pouvez demander l’accès à vos données, leur rectification, leur effacement ou la limitation de leur
              traitement, demander leur portabilité lorsque ce droit s’applique, et vous opposer à certains traitements
              lorsque la réglementation le prévoit. Vous pouvez exercer ces droits en me contactant via le{' '}
              <a href="/contact">formulaire de contact</a>. Vous pouvez également introduire une réclamation auprès de
              l’autorité de contrôle compétente (en France, la CNIL).
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}