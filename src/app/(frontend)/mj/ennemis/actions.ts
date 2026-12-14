'use server'

import { headers } from 'next/headers.js'
import { revalidatePath } from 'next/cache'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'
import type { PayloadRequest } from 'payload'
import config from '@/payload.config'
import type { Enemy, EnemySpecialization, User } from '@/payload-types'
import { isMJMode } from '@/lib/activeMode'
import {
  enemyBelongsToUser,
  MAX_ENEMIES_PER_MJ,
  validateEnemyGenerationRequest,
  validateEnemyEdits,
  withEnemyQuotaReservation,
} from '@/lib/enemyActionRules'
import { calculateEnemyStats, generateEnemySnapshot, type EnemySnapshot } from '@/lib/enemyGenerator'

type EnemyTransaction = {
  id: string
  db: Parameters<Awaited<ReturnType<typeof getPayload>>['db']['execute']>[0]['db']
  req: PayloadRequest
}

async function getMJSession() {
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || !(await isMJMode(user))) throw new Error('Cette action est réservée aux MJ en mode MJ.')
  const userId = Number(user.id)
  if (!Number.isSafeInteger(userId) || userId <= 0) throw new Error('Identifiant MJ invalide.')
  return { payload, user, userId }
}

function revalidateEnemyPages() {
  revalidatePath('/mj/ennemis')
}

function errorResult(error: unknown, fallback: string) {
  return { success: false as const, error: error instanceof Error ? error.message : fallback }
}

function positiveId(value: unknown): number | null {
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

function createQuotaAdapter(payload: Awaited<ReturnType<typeof getPayload>>, user: User) {
  return {
    begin: async (): Promise<EnemyTransaction | null> => {
      const id = await payload.db.beginTransaction?.()
      if (!id) return null
      const transactionDb = (payload.db as unknown as {
        sessions?: Record<string, { db?: Parameters<typeof payload.db.execute>[0]['db'] }>
      }).sessions?.[String(id)]?.db
      if (!transactionDb) {
        await payload.db.rollbackTransaction?.(id).catch(() => undefined)
        throw new Error('Impossible d’ouvrir la transaction PostgreSQL.')
      }
      return { id: String(id), db: transactionDb, req: { transactionID: id } as unknown as PayloadRequest }
    },
    lockUser: async (transaction: EnemyTransaction, userId: number) => {
      await payload.db.execute({
        db: transaction.db,
        sql: sql`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`,
      })
    },
    countOwnedEnemies: async (transaction: EnemyTransaction, userId: number) => {
      const { docs } = await payload.find({
        collection: 'enemies',
        where: { owner: { equals: userId } },
        depth: 0,
        limit: MAX_ENEMIES_PER_MJ + 1,
        pagination: false,
        overrideAccess: true,
        user,
        req: transaction.req,
      })
      return docs.length
    },
    commit: async (transaction: EnemyTransaction) => {
      await payload.db.commitTransaction?.(transaction.id)
    },
    rollback: async (transaction: EnemyTransaction) => {
      await payload.db.rollbackTransaction?.(transaction.id)
    },
  }
}

async function findOwnedEnemy(
  payload: Awaited<ReturnType<typeof getPayload>>,
  user: User,
  userId: number,
  enemyId: number,
  req?: PayloadRequest,
) {
  const enemy = await payload.findByID({
    collection: 'enemies',
    id: enemyId,
    depth: 0,
    overrideAccess: true,
    user,
    req,
  }).catch(() => null)
  if (!enemy || !enemyBelongsToUser(enemy.owner, userId)) throw new Error('Fiche ennemie introuvable.')
  return enemy
}

function snapshotForDuplicate(enemy: Enemy, ownerId: number, count: number) {
  const { competences, armes } = enemy
  return {
    owner: ownerId,
    nom: `${enemy.nom} (copie ${count + 1})`,
    profilNom: enemy.profilNom,
    type: enemy.type,
    specialisation: enemy.specialisation,
    rang: enemy.rang,
    origine: enemy.origine,
    pbMaximum: enemy.pbMaximum,
    pointsDeRang: enemy.pointsDeRang,
    pointsDeCompetence: enemy.pointsDeCompetence,
    bonusPointsDeBlessures: enemy.bonusPointsDeBlessures,
    force: enemy.force,
    habilite: enemy.habilite,
    connaissances: enemy.connaissances,
    culture: enemy.culture,
    anticipation: enemy.anticipation,
    perception: enemy.perception,
    competences: competences?.map(({ id: _id, ...skill }) => skill) ?? [],
    equipement: JSON.parse(JSON.stringify(enemy.equipement)),
    armes: armes?.map(({ id: _id, ...weapon }) => JSON.parse(JSON.stringify(weapon))) ?? [],
    notes: enemy.notes ?? '',
    masque: false,
  }
}

export async function listEnemyCards() {
  try {
    const { payload, user, userId } = await getMJSession()
    const { docs } = await payload.find({
      collection: 'enemies',
      where: { owner: { equals: userId } },
      depth: 0,
      limit: MAX_ENEMIES_PER_MJ,
      pagination: false,
      sort: '-createdAt',
      overrideAccess: true,
      user,
    })
    return { success: true as const, enemies: docs }
  } catch (error) {
    return errorResult(error, 'Impossible de charger les fiches ennemies.')
  }
}

export async function generateEnemyCards(options: unknown) {
  try {
    const { payload, user, userId } = await getMJSession()
    const request = validateEnemyGenerationRequest(options)
    const {
      type,
      specialisationId,
      rang: enemyRank,
      rangMin: equipmentRankMin,
      rangMax: equipmentRankMax,
      categoriesArmes,
      typesDegats,
      quantite: amount,
    } = request
    const equipmentSelection = {
      rangMin: equipmentRankMin,
      rangMax: equipmentRankMax,
      categoriesArmes,
      typesDegats,
    }

    const created = await withEnemyQuotaReservation(createQuotaAdapter(payload, user), userId, amount, async (transaction, currentCount) => {
      let specialization: EnemySpecialization | null = null
      if (specialisationId) {
        specialization = await payload.findByID({
          collection: 'enemy-specializations',
          id: specialisationId,
          depth: 0,
          overrideAccess: true,
          user,
          req: transaction.req,
        }).catch(() => null) as EnemySpecialization | null
        if (!specialization) throw new Error('La spécialité sélectionnée est introuvable.')
      }
      const [{ docs: weaponCatalog }, { docs: armorSetCatalog }] = await Promise.all([
        payload.find({
          collection: 'weapons',
          depth: 0,
          limit: 1000,
          pagination: false,
          overrideAccess: true,
          user,
          req: transaction.req,
        }),
        payload.find({
          collection: 'armor-sets',
          depth: 2,
          limit: 1000,
          pagination: false,
          overrideAccess: true,
          user,
          req: transaction.req,
        }),
      ])

      const enemies: Enemy[] = []
      for (let index = 0; index < amount; index += 1) {
        const snapshot = generateEnemySnapshot({
          type,
          specialisation: specialization,
          rang: enemyRank,
          equipement: equipmentSelection as {
            rangMin: number
            rangMax: number
            categoriesArmes: string[]
            typesDegats: string[]
          },
        }, Math.random, weaponCatalog, armorSetCatalog)
        const enemy = await payload.create({
          collection: 'enemies',
          data: { ...snapshot, owner: userId, nom: `${snapshot.type} ${currentCount + index + 1}` },
          overrideAccess: true,
          user,
          req: transaction.req,
        })
        enemies.push(enemy)
      }
      return enemies
    })
    revalidateEnemyPages()
    return { success: true as const, enemies: created.map(({ id: enemyId, nom }) => ({ id: enemyId, nom })) }
  } catch (error) {
    return errorResult(error, 'La génération des ennemis a échoué.')
  }
}

export async function updateEnemyCard(enemyId: unknown, changes: unknown) {
  try {
    const { payload, user, userId } = await getMJSession()
    const id = positiveId(enemyId)
    if (!id) throw new Error('Fiche ennemie invalide.')
    const enemy = await findOwnedEnemy(payload, user, userId, id)
    const validatedChanges = validateEnemyEdits(changes)
    const updatedSnapshot = { ...enemy, ...validatedChanges } as unknown as EnemySnapshot
    const pbMaximum = calculateEnemyStats(updatedSnapshot).maxHP
    await payload.update({
      collection: 'enemies',
      id,
      data: { ...validatedChanges, pbMaximum },
      overrideAccess: true,
      user,
    })
    revalidateEnemyPages()
    return { success: true as const }
  } catch (error) {
    return errorResult(error, 'La modification de la fiche ennemie a échoué.')
  }
}

export async function duplicateEnemyCard(enemyId: unknown) {
  try {
    const { payload, user, userId } = await getMJSession()
    const id = positiveId(enemyId)
    if (!id) throw new Error('Fiche ennemie invalide.')
    const duplicated = await withEnemyQuotaReservation(createQuotaAdapter(payload, user), userId, 1, async (transaction, count) => {
      const enemy = await findOwnedEnemy(payload, user, userId, id, transaction.req)
      return payload.create({
        collection: 'enemies',
        data: snapshotForDuplicate(enemy, userId, count),
        overrideAccess: true,
        user,
        req: transaction.req,
      })
    })
    revalidateEnemyPages()
    return { success: true as const, enemyId: duplicated.id }
  } catch (error) {
    return errorResult(error, 'La duplication de la fiche ennemie a échoué.')
  }
}

export async function setEnemyMasked(enemyId: unknown, masked: unknown) {
  try {
    const { payload, user, userId } = await getMJSession()
    const id = positiveId(enemyId)
    if (!id) throw new Error('Fiche ennemie invalide.')
    if (typeof masked !== 'boolean') throw new Error('Le statut masqué est invalide.')
    await findOwnedEnemy(payload, user, userId, id)
    await payload.update({
      collection: 'enemies',
      id,
      data: { masque: masked },
      overrideAccess: true,
      user,
    })
    revalidateEnemyPages()
    return { success: true as const }
  } catch (error) {
    return errorResult(error, 'Le masquage de la fiche ennemie a échoué.')
  }
}

export async function deleteEnemyCard(enemyId: unknown) {
  try {
    const { payload, user, userId } = await getMJSession()
    const id = positiveId(enemyId)
    if (!id) throw new Error('Fiche ennemie invalide.')
    await findOwnedEnemy(payload, user, userId, id)
    await payload.delete({ collection: 'enemies', id, overrideAccess: true, user })
    revalidateEnemyPages()
    return { success: true as const }
  } catch (error) {
    return errorResult(error, 'La suppression de la fiche ennemie a échoué.')
  }
}