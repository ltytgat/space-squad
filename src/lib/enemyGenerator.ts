import { COMPETENCES_BASE } from '@/collections/Characters'
import { calculateStats } from '@/lib/characterStats'
import { rollAbilitySet, rollInitialSkillPoints } from '@/lib/characterCreationRolls'
import {
  ENEMY_CHARACTERISTICS,
  validateEnemyCharacteristicPriority,
  validateEnemyEquipmentRanges,
  validateEnemySkillPriority,
  validateEnemySpecies,
} from '@/lib/enemyProfileValidation'
import { computeRank, RANK_THRESHOLDS } from '@/lib/rankSystem'
import { ranksGainedFromPoints, rollRankUpRewards, type CharacterOrigin } from '@/lib/rankUpRewards'

type DataRecord = Record<string, unknown>
export type EnemySkill = (typeof COMPETENCES_BASE)[number]
type EnemyProfile = {
  id?: number | string
  nom?: unknown
  type?: unknown
  specialisation?: unknown
  especesAutorisees?: unknown
  equipementParRang?: unknown
}

export type EnemyWeaponSnapshot = {
  emplacement: 'principale'
  snapshot: DataRecord
}

export type EnemyWeaponState = EnemyWeaponSnapshot & {
  chargeurActuel: number
  chauffe: number
}

export type EnemySnapshot = {
  nom: string
  profilNom: string
  type: string
  specialisation: string
  rang: number
  origine: CharacterOrigin
  pointsDeRang: number
  pointsDeCompetence: number
  bonusPointsDeBlessures: number
  pbMaximum: number
  force: number
  habilite: number
  connaissances: number
  culture: number
  anticipation: number
  perception: number
  competences: { competence: EnemySkill; valeur: number }[]
  equipement: {
    ensembleArmure: DataRecord | null
    piecesArmure: DataRecord[]
  }
  armes: EnemyWeaponSnapshot[]
  notes: string
  masque: boolean
}

type AttributeKey = (typeof ENEMY_CHARACTERISTICS)[number]['value']

const ARMOR_SLOT_BY_CATEGORY: Record<string, string> = {
  tete: 'armureTete',
  torse: 'armureTorse',
  bras: 'armureBras',
  jambes: 'armureJambes',
  backpack: 'armureBackpack',
}

function asRecord(value: unknown): DataRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as DataRecord
    : null
}

function relationDocuments(value: unknown): DataRecord[] {
  if (Array.isArray(value)) return value.map(asRecord).filter((entry): entry is DataRecord => entry !== null)
  const record = asRecord(value)
  if (!record) return []
  if (Array.isArray(record.docs)) return relationDocuments(record.docs)
  return Object.prototype.hasOwnProperty.call(record, 'id') ? [record] : []
}

function cloneSnapshot(value: DataRecord): DataRecord {
  return JSON.parse(JSON.stringify(value)) as DataRecord
}

function randomUnit(random: () => number): number {
  const value = random()
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error('La source aléatoire doit retourner une valeur entre 0 inclus et 1 exclu.')
  return value
}

function rollDie(sides: number, random: () => number): number {
  return Math.floor(randomUnit(random) * sides) + 1
}

function choose<T>(values: T[], random: () => number): T | null {
  if (values.length === 0) return null
  return values[Math.floor(randomUnit(random) * values.length)] ?? values[0]!
}

function validString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function allocateEnemySkillPoints(priority: EnemySkill[], startingPoints: number): {
  competences: { competence: EnemySkill; valeur: number }[]
  pointsRestants: number
} {
  if (!Number.isSafeInteger(startingPoints) || startingPoints < 0) throw new Error('Le nombre de points de compétence est invalide.')
  if (priority.length === 0 || priority.some((skill) => !(COMPETENCES_BASE as readonly string[]).includes(skill))) {
    throw new Error('La priorité de compétences du profil est invalide.')
  }
  if (new Set(priority).size !== priority.length) throw new Error('La priorité de compétences du profil contient des doublons.')

  const competences = priority.map((competence) => ({ competence, valeur: 0 }))
  let pointsRestants = startingPoints
  while (pointsRestants > 0) {
    let weakestIndex = 0
    for (let index = 1; index < competences.length; index += 1) {
      if (competences[index]!.valeur < competences[weakestIndex]!.valeur) weakestIndex = index
    }
    const currentLevel = competences[weakestIndex]!.valeur
    const cost = currentLevel === 0 ? 1 : currentLevel + 1
    if (pointsRestants < cost) break
    competences[weakestIndex]!.valeur += 1
    pointsRestants -= cost
  }

  return {
    competences: competences.filter(({ valeur }) => valeur > 0),
    pointsRestants,
  }
}

function assertProfile(profile: EnemyProfile, rank: number): {
  nom: string
  type: string
  specialisation: DataRecord
  species: CharacterOrigin[]
  ranges: DataRecord[]
} {
  if (!Number.isSafeInteger(rank) || rank < 1 || rank > RANK_THRESHOLDS.length) {
    throw new Error('Le rang doit être un entier compris entre 1 et 10.')
  }
  if (!validString(profile.nom) || !validString(profile.type)) throw new Error('Le profil doit avoir un nom et un type.')

  const specialisation = asRecord(profile.specialisation)
  if (!specialisation || !validString(specialisation.nom)) throw new Error('La spécialité du profil est introuvable.')

  const characteristics = specialisation.prioriteCaracteristiques
  const skillRows = specialisation.prioriteCompetences
  const skillValidation = validateEnemySkillPriority(skillRows)
  const characteristicValidation = validateEnemyCharacteristicPriority(characteristics)
  if (characteristicValidation !== true) throw new Error(characteristicValidation)
  if (skillValidation !== true) throw new Error(skillValidation)

  const species = profile.especesAutorisees
  const speciesValidation = validateEnemySpecies(species)
  if (speciesValidation !== true) throw new Error(speciesValidation)

  const ranges = profile.equipementParRang ?? []
  const rangesValidation = validateEnemyEquipmentRanges(ranges)
  if (rangesValidation !== true) throw new Error(rangesValidation)

  return {
    nom: profile.nom,
    type: profile.type,
    specialisation,
    species: species as CharacterOrigin[],
    ranges: Array.isArray(ranges) ? ranges.map(asRecord).filter((range): range is DataRecord => range !== null) : [],
  }
}

function initialWeaponSnapshot(weapon: DataRecord): EnemyWeaponSnapshot {
  return {
    emplacement: 'principale',
    snapshot: cloneSnapshot(weapon),
  }
}

function selectEquipment(
  ranges: DataRecord[],
  rank: number,
  weaponsCatalog: DataRecord[],
  random: () => number,
): EnemySnapshot['equipement'] & { weapons: EnemyWeaponSnapshot[] } {
  const rankRange = ranges.find((range) => Number(range.rangMin) <= rank && rank <= Number(range.rangMax))
  if (!rankRange) return { ensembleArmure: null, piecesArmure: [], weapons: [] }

  const categories = Array.isArray(rankRange.categoriesArmes) ? rankRange.categoriesArmes : []
  const damageTypes = Array.isArray(rankRange.typesDegats) ? rankRange.typesDegats : []
  const eligibleWeapons = weaponsCatalog.filter((weapon) => {
    const weaponTypes = Array.isArray(weapon.type) ? weapon.type : [weapon.type]
    return categories.includes(weapon.categorie)
      && weaponTypes.some((type) => damageTypes.includes(type))
  })
  const primary = choose(eligibleWeapons, random)
  const armorSet = choose(relationDocuments(rankRange.ensemblesArmure), random)
  const setId = Number(armorSet?.id)
  const setReference = armorSet && Number.isSafeInteger(setId)
    ? { id: setId, nom: armorSet.nom, bonus: armorSet.bonus }
    : null
  const piecesArmure = armorSet
    ? relationDocuments(armorSet.pieces).map((piece) => cloneSnapshot({
      ...piece,
      ...(setReference ? { set: setReference } : {}),
    }))
    : []

  const weapons: EnemyWeaponSnapshot[] = []
  if (primary) weapons.push(initialWeaponSnapshot(primary))

  return {
    ensembleArmure: armorSet ? cloneSnapshot(armorSet) : null,
    piecesArmure,
    weapons,
  }
}

export function calculateEnemyStats(enemy: Pick<EnemySnapshot,
  'origine' | 'pointsDeRang' | 'bonusPointsDeBlessures' | 'force' | 'habilite' | 'connaissances' | 'culture' | 'anticipation' | 'perception' | 'competences' | 'equipement' | 'armes'
>) {
  const character: DataRecord = {
    origine: enemy.origine,
    pointsDeRang: enemy.pointsDeRang,
    bonusPointsDeBlessures: enemy.bonusPointsDeBlessures,
    force: enemy.force,
    habilite: enemy.habilite,
    connaissances: enemy.connaissances,
    culture: enemy.culture,
    anticipation: enemy.anticipation,
    perception: enemy.perception,
    competences: enemy.competences,
    facteurGravite: 'normale',
  }

  for (const armor of enemy.equipement.piecesArmure) {
    const category = armor.categorie
    const slot = typeof category === 'string' ? ARMOR_SLOT_BY_CATEGORY[category] : undefined
    if (slot && !character[slot]) character[slot] = armor
    else {
      const supplemental = Array.isArray(character.armuresSupplementaires) ? character.armuresSupplementaires as unknown[] : []
      character.armuresSupplementaires = [...supplemental, armor]
    }
  }
  const weapons = enemy.armes
  character.armePrincipale = weapons[0]?.snapshot

  return calculateStats(character)
}

export function generateEnemySnapshot(
  profile: EnemyProfile,
  rank: number,
  random: () => number = Math.random,
  weaponCatalog: unknown[] = [],
): EnemySnapshot {
  const normalized = assertProfile(profile, rank)
  const origin = choose(normalized.species, random)!
  const pointsDeRang = RANK_THRESHOLDS[rank - 1]!
  const rankInfo = computeRank(pointsDeRang)
  if (rankInfo.level !== rank) throw new Error('Le rang demandé ne correspond pas au système de rang configuré.')

  const abilityRolls = rollAbilitySet((sides) => rollDie(sides, random))
  const sortedScores = abilityRolls.map(({ total }) => total).sort((left, right) => right - left)
  const characteristicRows = normalized.specialisation.prioriteCaracteristiques as { caracteristique: AttributeKey }[]
  const attributes = Object.fromEntries(characteristicRows.map(({ caracteristique }, index) => [caracteristique, sortedScores[index]!])) as Record<AttributeKey, number>

  const initialSkillPoints = rollInitialSkillPoints((sides) => rollDie(sides, random)).total
  const promotions = ranksGainedFromPoints(0, pointsDeRang)
  const rankRewards = promotions.length > 0
    ? rollRankUpRewards(promotions[0]!, promotions[promotions.length - 1]!, origin, random)
    : { bonusBlessures: 0, pointsDeCompetence: 0, promotions: [] }
  const prioritySkills = (normalized.specialisation.prioriteCompetences as { competence: EnemySkill }[])
    .map(({ competence }) => competence)
  const allocation = allocateEnemySkillPoints(prioritySkills, initialSkillPoints + rankRewards.pointsDeCompetence)
  const catalogWeapons = weaponCatalog.map(asRecord).filter((weapon): weapon is DataRecord => weapon !== null)
  const equipment = selectEquipment(normalized.ranges, rank, catalogWeapons, random)
  const snapshot: EnemySnapshot = {
    nom: normalized.nom,
    profilNom: normalized.nom,
    type: normalized.type,
    specialisation: String(normalized.specialisation.nom),
    rang: rank,
    origine: origin,
    pointsDeRang,
    pointsDeCompetence: allocation.pointsRestants,
    bonusPointsDeBlessures: rankRewards.bonusBlessures,
    pbMaximum: 0,
    ...attributes,
    competences: allocation.competences,
    equipement: {
      ensembleArmure: equipment.ensembleArmure,
      piecesArmure: equipment.piecesArmure,
    },
    armes: equipment.weapons,
    notes: '',
    masque: false,
  }
  snapshot.pbMaximum = calculateEnemyStats(snapshot).maxHP
  return snapshot
}