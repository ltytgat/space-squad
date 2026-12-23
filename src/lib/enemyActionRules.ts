import { COMPETENCES_BASE } from '@/collections/Characters'
import type { EnemySkill, EnemySnapshot, EnemyWeaponSnapshot } from '@/lib/enemyGenerator'
import { ENEMY_SPECIES, validateEnemyEquipmentSelection } from '@/lib/enemyProfileValidation'
import { RANK_THRESHOLDS } from '@/lib/rankSystem'
import { applyEnemyWeaponOperation, type EnemyWeaponOperation } from '@/lib/enemyWeaponState'

export { applyEnemyWeaponOperation }
export type { EnemyWeaponOperation }

export const MAX_ENEMIES_PER_MJ = 20

export type EnemyGenerationRequest = {
  type: string
  specialisationId: number | null
  rang: number
  rangMin: number
  rangMax: number
  categoriesArmes: string[]
  typesDegats: string[]
  quantite: number
}

export type EnemyQuotaTransactionAdapter<Transaction> = {
  begin: () => Promise<Transaction | null>
  lockUser: (transaction: Transaction, userId: number) => Promise<void>
  countOwnedEnemies: (transaction: Transaction, userId: number) => Promise<number>
  commit: (transaction: Transaction) => Promise<void>
  rollback: (transaction: Transaction) => Promise<void>
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function validateEnemyGenerationRequest(value: unknown): EnemyGenerationRequest {
  const input = asRecord(value)
  if (!input) throw new Error('Les paramètres de génération sont invalides.')
  const type = typeof input.type === 'string' ? input.type.trim() : ''
  const rang = Number(input.rang)
  const rangMin = Number(input.rangMin)
  const rangMax = Number(input.rangMax)
  const quantite = Number(input.quantite)
  const rawSpecializationId = input.specialisationId
  const specialisationId = rawSpecializationId === null || rawSpecializationId === undefined || rawSpecializationId === ''
    ? null
    : Number(rawSpecializationId)

  if (!type || type.length > 80) throw new Error('Le type de l’ennemi doit contenir entre 1 et 80 caractères.')
  if (!Number.isSafeInteger(rang) || rang < 1 || rang > RANK_THRESHOLDS.length) {
    throw new Error('Le rang doit être un entier de 1 à 10.')
  }
  if (specialisationId !== null && (!Number.isSafeInteger(specialisationId) || specialisationId < 1)) {
    throw new Error('La spécialité sélectionnée est invalide.')
  }
  const equipmentSelection = {
    rangMin,
    rangMax,
    categoriesArmes: input.categoriesArmes,
    typesDegats: input.typesDegats,
  }
  const equipmentValidation = validateEnemyEquipmentSelection(equipmentSelection)
  if (equipmentValidation !== true) throw new Error(equipmentValidation)
  assertEnemyQuota(0, quantite)

  return {
    type,
    specialisationId,
    rang,
    rangMin,
    rangMax,
    categoriesArmes: input.categoriesArmes as string[],
    typesDegats: input.typesDegats as string[],
    quantite,
  }
}

export function ownerIdFromRelation(value: unknown): number | null {
  const record = asRecord(value)
  const rawId = record ? record.id ?? record.value : value
  const id = Number(rawId)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export function enemyBelongsToUser(owner: unknown, userId: unknown): boolean {
  const ownerId = ownerIdFromRelation(owner)
  const user = Number(userId)
  return ownerId !== null && Number.isSafeInteger(user) && user > 0 && ownerId === user
}

export function assertEnemyQuota(currentCount: number, requestedCount: number): void {
  if (!Number.isSafeInteger(currentCount) || currentCount < 0) {
    throw new Error('Le nombre de fiches ennemies existantes est invalide.')
  }
  if (!Number.isSafeInteger(requestedCount) || requestedCount < 1 || requestedCount > MAX_ENEMIES_PER_MJ) {
    throw new Error('La quantité doit être un entier de 1 à 20.')
  }
  if (currentCount + requestedCount > MAX_ENEMIES_PER_MJ) {
    throw new Error(`Le quota de ${MAX_ENEMIES_PER_MJ} ennemis est atteint, fiches masquées comprises.`)
  }
}

export async function withEnemyQuotaReservation<Transaction, Result>(
  adapter: EnemyQuotaTransactionAdapter<Transaction>,
  userId: number,
  requestedCount: number,
  create: (transaction: Transaction, currentCount: number) => Promise<Result>,
): Promise<Result> {
  assertEnemyQuota(0, requestedCount)
  const transaction = await adapter.begin()
  if (!transaction) throw new Error('Les transactions PostgreSQL sont indisponibles.')

  try {
    await adapter.lockUser(transaction, userId)
    const currentCount = await adapter.countOwnedEnemies(transaction, userId)
    assertEnemyQuota(currentCount, requestedCount)
    const result = await create(transaction, currentCount)
    await adapter.commit(transaction)
    return result
  } catch (error) {
    await adapter.rollback(transaction).catch(() => undefined)
    throw error
  }
}

function validateEquipment(value: unknown): EnemySnapshot['equipement'] {
  const equipment = asRecord(value)
  if (!equipment || !Array.isArray(equipment.piecesArmure)) throw new Error('L’équipement transmis est invalide.')
  if (equipment.ensembleArmure !== null && !asRecord(equipment.ensembleArmure)) throw new Error('L’ensemble d’armure est invalide.')
  if (equipment.piecesArmure.some((piece) => !asRecord(piece))) throw new Error('Une pièce d’armure est invalide.')
  return cloneValue({
    ensembleArmure: equipment.ensembleArmure,
    piecesArmure: equipment.piecesArmure,
  }) as EnemySnapshot['equipement']
}

function validateWeaponSnapshots(value: unknown): EnemyWeaponSnapshot[] {
  if (!Array.isArray(value) || value.length > 2) throw new Error('La liste des armes est invalide.')
  const seenSlots = new Set<string>()
  return value.map((entry) => {
    const weapon = asRecord(entry)
    if (!weapon || !['principale', 'secondaire'].includes(String(weapon.emplacement)) || seenSlots.has(String(weapon.emplacement))) {
      throw new Error('Un emplacement d’arme est invalide.')
    }
    seenSlots.add(String(weapon.emplacement))
    const snapshot = asRecord(weapon.snapshot)
    if (!snapshot) throw new Error('La configuration de l’arme est invalide.')
    return { emplacement: weapon.emplacement as EnemyWeaponSnapshot['emplacement'], snapshot: cloneValue(snapshot) }
  })
}

export function validateEnemyEdits(value: unknown): Partial<EnemySnapshot> {
  const input = asRecord(value)
  if (!input) throw new Error('Les modifications transmises sont invalides.')
  const editableFields = new Set([
    'nom', 'type', 'specialisation', 'rang', 'origine', 'force', 'habilite', 'connaissances',
    'culture', 'anticipation', 'perception', 'pointsDeCompetence', 'bonusPointsDeBlessures',
    'competences', 'equipement', 'armes', 'notes', 'masque',
  ])
  if (Object.keys(input).some((field) => !editableFields.has(field))) {
    throw new Error('La requête contient des champs non modifiables.')
  }
  if (Object.keys(input).length === 0) throw new Error('Aucune modification à enregistrer.')

  const changes: Partial<EnemySnapshot> = {}
  for (const field of ['nom', 'type', 'specialisation'] as const) {
    if (Object.prototype.hasOwnProperty.call(input, field)) {
      if (!isNonEmptyString(input[field])) throw new Error('Le nom, le type et la spécialité doivent être renseignés.')
      changes[field] = input[field].trim()
    }
  }

  if (Object.prototype.hasOwnProperty.call(input, 'rang')) {
    const rank = input.rang
    if (!Number.isSafeInteger(rank) || Number(rank) < 1 || Number(rank) > RANK_THRESHOLDS.length) {
      throw new Error('Le rang doit être un entier de 1 à 10.')
    }
    changes.rang = Number(rank)
    changes.pointsDeRang = RANK_THRESHOLDS[Number(rank) - 1]!
  }

  if (Object.prototype.hasOwnProperty.call(input, 'origine')) {
    if (!ENEMY_SPECIES.some(({ value: species }) => species === input.origine)) throw new Error('L’espèce sélectionnée est invalide.')
    changes.origine = input.origine as EnemySnapshot['origine']
  }

  for (const field of ['force', 'habilite', 'connaissances', 'culture', 'anticipation', 'perception', 'pointsDeCompetence', 'bonusPointsDeBlessures'] as const) {
    if (Object.prototype.hasOwnProperty.call(input, field)) {
      if (!isNonNegativeInteger(input[field])) throw new Error(`La valeur de ${field} doit être un entier positif ou nul.`)
      changes[field] = input[field]
    }
  }

  if (Object.prototype.hasOwnProperty.call(input, 'competences')) {
    if (!Array.isArray(input.competences) || input.competences.length > COMPETENCES_BASE.length) {
      throw new Error('La liste des compétences est invalide.')
    }
    const seenSkills = new Set<string>()
    changes.competences = input.competences.map((entry) => {
      const skill = asRecord(entry)
      if (!skill || typeof skill.competence !== 'string' || !(COMPETENCES_BASE as readonly string[]).includes(skill.competence)
        || !isNonNegativeInteger(skill.valeur) || seenSkills.has(skill.competence)) {
        throw new Error('Une compétence est invalide ou dupliquée.')
      }
      seenSkills.add(skill.competence)
      return { competence: skill.competence as EnemySkill, valeur: skill.valeur }
    })
  }

  if (Object.prototype.hasOwnProperty.call(input, 'equipement')) changes.equipement = validateEquipment(input.equipement)
  if (Object.prototype.hasOwnProperty.call(input, 'armes')) changes.armes = validateWeaponSnapshots(input.armes)
  if (Object.prototype.hasOwnProperty.call(input, 'notes')) {
    if (typeof input.notes !== 'string') throw new Error('Les notes doivent être du texte.')
    changes.notes = input.notes
  }
  if (Object.prototype.hasOwnProperty.call(input, 'masque')) {
    if (typeof input.masque !== 'boolean') throw new Error('Le statut masqué doit être vrai ou faux.')
    changes.masque = input.masque
  }

  return changes
}