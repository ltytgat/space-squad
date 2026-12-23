import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  assertEnemyQuota,
  applyEnemyWeaponOperation,
  enemyBelongsToUser,
  MAX_ENEMIES_PER_MJ,
  validateEnemyGenerationRequest,
  validateEnemyEdits,
  withEnemyQuotaReservation,
  type EnemyQuotaTransactionAdapter,
} from '@/lib/enemyActionRules'
import { RANK_THRESHOLDS } from '@/lib/rankSystem'

const actionMocks = vi.hoisted(() => ({
  getPayload: vi.fn(),
  auth: vi.fn(),
  find: vi.fn(),
  findByID: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  isMJMode: vi.fn(),
  revalidatePath: vi.fn(),
}))

vi.mock('payload', () => ({ getPayload: actionMocks.getPayload }))
vi.mock('@/payload.config', () => ({ default: Promise.resolve({}) }))
vi.mock('next/headers.js', () => ({ headers: async () => new Headers() }))
vi.mock('next/cache', () => ({ revalidatePath: actionMocks.revalidatePath }))
vi.mock('@/lib/activeMode', () => ({ isMJMode: actionMocks.isMJMode }))

import { listEnemyCards, setEnemyMasked } from '@/app/(frontend)/mj/ennemis/actions'

const mj = { id: 7, role: 'player', isMJ: true }

beforeEach(() => {
  vi.clearAllMocks()
  actionMocks.getPayload.mockResolvedValue({
    auth: actionMocks.auth,
    find: actionMocks.find,
    findByID: actionMocks.findByID,
    update: actionMocks.update,
    delete: actionMocks.delete,
  })
  actionMocks.auth.mockResolvedValue({ user: mj })
  actionMocks.isMJMode.mockResolvedValue(true)
  actionMocks.find.mockResolvedValue({ docs: [] })
})

describe('enemy action rules', () => {
  it('validates direct generation parameters and supports no specialization', () => {
    expect(validateEnemyGenerationRequest({
      type: 'Patrouille',
      specialisationId: '',
      rang: '3',
      rangMin: '2',
      rangMax: '4',
      categoriesArmes: ['fusil-assaut', 'pistolet'],
      typesDegats: ['thermique', 'cinetique'],
      quantite: '2',
    })).toEqual({
      type: 'Patrouille',
      specialisationId: null,
      rang: 3,
      rangMin: 2,
      rangMax: 4,
      categoriesArmes: ['fusil-assaut', 'pistolet'],
      typesDegats: ['thermique', 'cinetique'],
      quantite: 2,
    })
    expect(() => validateEnemyGenerationRequest({ type: 'Patrouille', rang: 11 })).toThrow(/rang doit être un entier de 1 à 10/)
    expect(() => validateEnemyGenerationRequest({
      type: 'Patrouille', rang: 3, rangMin: 5, rangMax: 2, categoriesArmes: [], typesDegats: [], quantite: 1,
    })).toThrow(/plage d’équipement/)
    expect(() => validateEnemyGenerationRequest({
      type: 'Patrouille', rang: 3, rangMin: 1, rangMax: 10, categoriesArmes: ['inconnue'], typesDegats: [], quantite: 1,
    })).toThrow(/catégories d’armes/)
    expect(() => validateEnemyGenerationRequest({
      type: 'Patrouille', rang: 3, rangMin: 1, rangMax: 10, categoriesArmes: [], typesDegats: [], quantite: 21,
    })).toThrow(/quantité/)
  })

  it('checks relation ownership without accepting another MJ', () => {
    expect(enemyBelongsToUser(7, 7)).toBe(true)
    expect(enemyBelongsToUser({ id: 7 }, 7)).toBe(true)
    expect(enemyBelongsToUser({ value: 7 }, 7)).toBe(true)
    expect(enemyBelongsToUser(8, 7)).toBe(false)
    expect(enemyBelongsToUser(null, 7)).toBe(false)
  })

  it('allows the exact quota and rejects overflow or invalid batches', () => {
    expect(MAX_ENEMIES_PER_MJ).toBe(20)
    expect(() => assertEnemyQuota(19, 1)).not.toThrow()
    expect(() => assertEnemyQuota(20, 1)).toThrow(/quota de 20/)
    expect(() => assertEnemyQuota(0, 0)).toThrow(/quantité/)
    expect(() => assertEnemyQuota(0, 21)).toThrow(/quantité/)
  })

  it('updates ranks using existing thresholds and rejects protected fields', () => {
    expect(validateEnemyEdits({ rang: 3, force: 15 })).toEqual({
      rang: 3,
      pointsDeRang: RANK_THRESHOLDS[2],
      force: 15,
    })
    expect(() => validateEnemyEdits({ owner: 8 })).toThrow(/non modifiables/)
    expect(() => validateEnemyEdits({ pbMaximum: 99 })).toThrow(/non modifiables/)
  })

  it('validates skill choices and excludes local weapon state from saved edits', () => {
    expect(validateEnemyEdits({ competences: [{ competence: 'Chasseur', valeur: 30 }] }).competences)
      .toEqual([{ competence: 'Chasseur', valeur: 30 }])
    expect(() => validateEnemyEdits({ competences: [
      { competence: 'Chasseur', valeur: 1 }, { competence: 'Chasseur', valeur: 2 },
    ] })).toThrow(/invalide ou dupliquée/)
    expect(validateEnemyEdits({ armes: [
      { emplacement: 'principale', snapshot: { tailleChargeur: 4 }, chargeurActuel: 5, chauffe: 0 },
      { emplacement: 'secondaire', snapshot: { categorie: 'melee' } },
    ] }).armes).toEqual([
      { emplacement: 'principale', snapshot: { tailleChargeur: 4 } },
      { emplacement: 'secondaire', snapshot: { categorie: 'melee' } },
    ])
    expect(() => validateEnemyEdits({ armes: [
      { emplacement: 'secondaire', snapshot: {} }, { emplacement: 'secondaire', snapshot: {} },
    ] })).toThrow(/emplacement/)
    expect(() => validateEnemyEdits({ armes: [
      { emplacement: 'principale', snapshot: {} }, { emplacement: 'secondaire', snapshot: {} }, { emplacement: 'principale', snapshot: {} },
    ] })).toThrow(/liste des armes/)
  })

  it('applies firing, unlimited reloads, cooling, and resets to local weapon state', () => {
    const ballistic = {
      emplacement: 'principale' as const,
      snapshot: { tailleChargeur: 10, projectilesParTir: 2 },
      chargeurActuel: 6,
      chauffe: 0,
    }
    const thermal = {
      emplacement: 'principale' as const,
      snapshot: { type: ['thermique'], tailleChargeur: 3, valeurChauffe: 25, tempsRefroidissement: 10 },
      chargeurActuel: 3,
      chauffe: 0,
    }

    expect(applyEnemyWeaponOperation(ballistic, 'fire').chargeurActuel).toBe(4)
    expect(applyEnemyWeaponOperation(ballistic, 'reload').chargeurActuel).toBe(10)
    expect(applyEnemyWeaponOperation(thermal, 'fire')).toMatchObject({ chargeurActuel: 3, chauffe: 25 })
    expect(applyEnemyWeaponOperation({ ...thermal, chauffe: 25 }, 'cool').chauffe).toBe(15)
    expect(applyEnemyWeaponOperation({ ...thermal, chauffe: 50 }, 'reset')).toMatchObject({ chargeurActuel: 3, chauffe: 0 })
    expect(() => applyEnemyWeaponOperation({ ...thermal, chauffe: 400 }, 'fire')).toThrow(/surchauffe/)
  })

  it('serializes competing quota reservations and rolls back an overflowing request', async () => {
    type Transaction = { release?: () => void }
    let count = 19
    let queue = Promise.resolve()
    const adapter: EnemyQuotaTransactionAdapter<Transaction> = {
      begin: async () => ({}),
      lockUser: async (transaction) => {
        const previous = queue
        let release!: () => void
        queue = new Promise<void>((resolve) => { release = resolve })
        transaction.release = release
        await previous
      },
      countOwnedEnemies: async () => count,
      commit: async (transaction) => transaction.release?.(),
      rollback: async (transaction) => transaction.release?.(),
    }
    const reserveOne = () => withEnemyQuotaReservation(adapter, 7, 1, async () => {
      count += 1
      return count
    })

    const results = await Promise.allSettled([reserveOne(), reserveOne()])
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
    expect(results.filter(({ status }) => status === 'rejected')).toHaveLength(1)
    expect(count).toBe(20)
  })

  it('refuses server actions when the user is not in MJ mode', async () => {
    actionMocks.isMJMode.mockResolvedValue(false)
    const result = await listEnemyCards()
    expect(result).toMatchObject({ success: false })
    expect(actionMocks.find).not.toHaveBeenCalled()
  })

  it('refuses to mutate a card owned by another user', async () => {
    actionMocks.findByID.mockResolvedValue({ id: 4, owner: 8 })
    const result = await setEnemyMasked(4, true)
    expect(result).toMatchObject({ success: false, error: 'Fiche ennemie introuvable.' })
    expect(actionMocks.update).not.toHaveBeenCalled()
  })

  it('lists owned hidden cards without applying a visibility filter', async () => {
    const hiddenEnemy = { id: 4, owner: 7, masque: true }
    actionMocks.find.mockResolvedValue({ docs: [hiddenEnemy] })
    const result = await listEnemyCards()
    expect(result).toEqual({ success: true, enemies: [hiddenEnemy] })
    expect(actionMocks.find).toHaveBeenCalledWith(expect.objectContaining({
      where: { owner: { equals: 7 } },
    }))
    expect(actionMocks.find.mock.calls[0]![0]).not.toHaveProperty('where.masque')
  })
})