import type { Metadata } from 'next'
import Link from 'next/link'
import { getPayload } from 'payload'

import config from '@/payload.config'
import { SiteHeader } from '@/components/SiteHeader'
import { SiteFooter } from '@/components/SiteFooter'
import { groupDevlogChanges } from './groupChanges'
import './devlog.css'

export const metadata: Metadata = {
  title: 'Devlog des règles | Space Squad',
  description: 'Historique des versions et des modifications des règles de Space Squad.',
}

const changeLabels = {
  ajout: 'Ajout',
  modification: 'Modification',
  suppression: 'Suppression',
} as const

export default async function DevlogPage() {
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })
  const { docs: versions } = await payload.find({
    collection: 'rules-devlogs',
    sort: '-createdAt',
    limit: 500,
    depth: 0,
  })

  return (
    <div className="ss-root devlog-root">
      <SiteHeader />
      <div className="devlog-layout">
        <header className="devlog-header">
          <div className="ss-container">
            <nav className="devlog-breadcrumb" aria-label="Fil d'Ariane">
              <Link href="/">Accueil</Link>
              <span aria-hidden="true">›</span>
              <span>Jeu de Rôle</span>
              <span aria-hidden="true">›</span>
              <span>Devlog des règles</span>
            </nav>
            <h1 className="devlog-title">Devlog des règles</h1>
            <p className="devlog-intro">
              Retrouvez les nouveautés, modifications et suppressions de chaque version des règles.
            </p>
          </div>
        </header>

        <main className="devlog-content ss-container">
          {versions.length === 0 ? (
            <p className="devlog-empty">Aucune version des règles n’a encore été publiée.</p>
          ) : (
            <div className="devlog-versions">
              {versions.map((version) => (
                <article className="devlog-version" key={version.id}>
                  <h2 className="devlog-version-title">Version {version.version}</h2>
                  <div className="devlog-groups">
                    {groupDevlogChanges(version.changes ?? []).map(({ title, items }) => (
                      <section className="devlog-group" key={title}>
                        <h3 className="devlog-group-title">{title}</h3>
                        <ul className="devlog-change-list">
                          {items.map((change) => (
                            <li className={`devlog-change devlog-change-${change.type}`} key={change.id}>
                              <span className="devlog-change-type">{changeLabels[change.type]}</span>
                              <p>{change.description}</p>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                  {version.tableau?.trim() && (
                    <div className="devlog-tableaux">
                      <p>{version.tableau}</p>
                      <a href="/docs/Tableaux.zip" download="Tableaux.zip">
                        Télécharger les documents complémentaires (.zip)
                      </a>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </main>
      </div>
      <SiteFooter />
    </div>
  )
}