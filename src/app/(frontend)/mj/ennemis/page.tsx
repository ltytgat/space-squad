import { headers } from 'next/headers.js'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { isMJMode } from '@/lib/activeMode'
import { calculateEnemyStats, type EnemySnapshot } from '@/lib/enemyGenerator'
import { ENEMY_SKILLS, ENEMY_SPECIES } from '@/lib/enemyProfileValidation'
import type { Enemy } from '@/payload-types'
import { EnemiesClient } from './EnemiesClient'
import './ennemis.css'

export const metadata = { title: 'Ennemis — Espace MJ · Space Squad' }

export default async function EnemiesPage() {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) redirect('/login')
  if (!(await isMJMode(user))) redirect('/account')

  const [profilesResult, enemiesResult, weaponsResult, armorSetsResult] = await Promise.all([
    payload.find({
      collection: 'enemy-profiles',
      where: { actif: { equals: true } },
      depth: 1,
      limit: 200,
      pagination: false,
      sort: 'nom',
      overrideAccess: true,
      user,
    }),
    payload.find({
      collection: 'enemies',
      where: { owner: { equals: user.id } },
      depth: 0,
      limit: 20,
      pagination: false,
      sort: '-createdAt',
      overrideAccess: true,
      user,
    }),
    payload.find({ collection: 'weapons', depth: 0, limit: 500, pagination: false, sort: 'nom', overrideAccess: true, user }),
    payload.find({ collection: 'armor-sets', depth: 2, limit: 500, pagination: false, sort: 'nom', overrideAccess: true, user }),
  ])

  const profiles = profilesResult.docs.map((profile) => ({
    id: Number(profile.id),
    nom: profile.nom,
    type: profile.type,
    specialisation: profile.specialisation && typeof profile.specialisation === 'object'
      ? profile.specialisation.nom
      : 'Spécialité',
  }))

  const enemyCards = enemiesResult.docs.map((enemy) => {
    const derived = calculateEnemyStats(enemy as unknown as EnemySnapshot)
    return {
      enemy: JSON.parse(JSON.stringify(enemy)) as Enemy,
      stats: {
        pbMaximum: derived.maxHP,
        armure: derived.totalPhysique,
        bouclier: derived.totalBouclier,
        esquive: derived.dodge,
        mouvement: derived.movement,
      },
    }
  })

  return (
    <div className="ss-root enemy-root">
      <SiteHeader activePage="enemies" />
      <div className="enemy-layout">
        <section className="enemy-page-heading">
          <div className="ss-container">
            <nav className="enemy-breadcrumb" aria-label="Fil d’Ariane">
              <Link href="/">Accueil</Link><span aria-hidden="true">›</span><span>Espace MJ</span><span aria-hidden="true">›</span><span>Ennemis</span>
            </nav>
            <h1>Préparation des ennemis</h1>
            <p>Générez des fiches indépendantes pour vos rencontres et suivez leurs armes pendant la partie.</p>
          </div>
        </section>
        <main>
          <EnemiesClient
            enemyCards={enemyCards}
            profiles={profiles}
            skills={ENEMY_SKILLS.map(({ value }) => value)}
            species={[...ENEMY_SPECIES]}
            weapons={weaponsResult.docs as unknown as { id: number; nom: string; [key: string]: unknown }[]}
            armorSets={armorSetsResult.docs as unknown as { id: number; nom: string; pieces?: unknown; [key: string]: unknown }[]}
          />
        </main>
      </div>
      <SiteFooter />
    </div>
  )
}