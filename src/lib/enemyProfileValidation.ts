import { COMPETENCES_BASE } from '@/collections/Characters'
import { ENEMY_WEAPON_CATEGORIES, ENEMY_WEAPON_DAMAGE_TYPES } from '@/lib/enemyWeaponOptions'

export { ENEMY_WEAPON_CATEGORIES, ENEMY_WEAPON_DAMAGE_TYPES } from '@/lib/enemyWeaponOptions'

export const ENEMY_CHARACTERISTICS = [
  { label: 'Force', value: 'force' },
  { label: 'Habilité', value: 'habilite' },
  { label: 'Connaissances', value: 'connaissances' },
  { label: 'Culture', value: 'culture' },
  { label: 'Anticipation', value: 'anticipation' },
  { label: 'Perception', value: 'perception' },
] as const

export const ENEMY_SPECIES = [
  { label: 'Humain', value: 'Humain' },
  { label: 'Strani', value: 'Strani' },
  { label: 'Vada', value: 'Vada' },
] as const

export const ENEMY_SKILLS = COMPETENCES_BASE.map((value) => ({ label: value, value }))

const CHARACTERISTIC_VALUES = ENEMY_CHARACTERISTICS.map(({ value }) => value)
const SPECIES_VALUES = ENEMY_SPECIES.map(({ value }) => value)
const WEAPON_CATEGORY_VALUES = ENEMY_WEAPON_CATEGORIES.map(({ value }) => value)
const WEAPON_DAMAGE_VALUES = ENEMY_WEAPON_DAMAGE_TYPES.map(({ value }) => value)

export function validateEnemyEquipmentSelection(value: unknown): true | string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Les filtres d’équipement sont invalides.'
  const entry = value as Record<string, unknown>
  const min = Number(entry.rangMin)
  const max = Number(entry.rangMax)
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min < 1 || max > 10 || min > max) {
    return 'La plage d’équipement doit utiliser des rangs entiers de 1 à 10 et un minimum inférieur ou égal au maximum.'
  }
  const categories = entry.categoriesArmes
  if (!Array.isArray(categories)
    || categories.some((category) => !WEAPON_CATEGORY_VALUES.includes(category as never))
    || new Set(categories).size !== categories.length) {
    return 'Les catégories d’armes sélectionnées sont invalides ou dupliquées.'
  }
  const damageTypes = entry.typesDegats
  if (!Array.isArray(damageTypes)
    || damageTypes.some((type) => !WEAPON_DAMAGE_VALUES.includes(type as never))
    || new Set(damageTypes).size !== damageTypes.length) {
    return 'Les types de dégâts sélectionnés sont invalides ou dupliqués.'
  }
  return true
}

function orderedValues(value: unknown, key: string): unknown[] | null {
  if (!Array.isArray(value)) return null
  return value.map((entry) =>
    entry && typeof entry === 'object' ? (entry as Record<string, unknown>)[key] : undefined,
  )
}

export function validateEnemyCharacteristicPriority(value: unknown): true | string {
  const characteristics = orderedValues(value, 'caracteristique')
  if (!characteristics || characteristics.length !== CHARACTERISTIC_VALUES.length) {
    return 'Choisissez chaque caractéristique une fois dans l’ordre de priorité.'
  }
  if (characteristics.some((characteristic) => !CHARACTERISTIC_VALUES.includes(characteristic as never))) {
    return 'Une caractéristique sélectionnée est invalide.'
  }
  if (new Set(characteristics).size !== CHARACTERISTIC_VALUES.length) {
    return 'Chaque caractéristique doit apparaître une seule fois.'
  }
  return true
}

export function validateEnemySkillPriority(value: unknown): true | string {
  const skills = orderedValues(value, 'competence')
  if (!skills || skills.length === 0) return 'Choisissez au moins une compétence à améliorer.'
  if (skills.some((skill) => !(COMPETENCES_BASE as readonly unknown[]).includes(skill))) {
    return 'Une compétence sélectionnée ne fait pas partie des compétences de base.'
  }
  if (new Set(skills).size !== skills.length) return 'Chaque compétence doit apparaître une seule fois.'
  return true
}

export function validateEnemySpecies(value: unknown): true | string {
  if (!Array.isArray(value) || value.length === 0) return 'Choisissez au moins une espèce autorisée.'
  if (value.some((species) => !SPECIES_VALUES.includes(species as never))) {
    return 'Une espèce sélectionnée est invalide.'
  }
  if (new Set(value).size !== value.length) return 'Chaque espèce doit apparaître une seule fois.'
  return true
}

export function validateEnemyEquipmentRanges(value: unknown): true | string {
  if (value == null) return true
  if (!Array.isArray(value)) return 'Les plages d’équipement sont invalides.'

  for (const range of value) {
    const entry = range && typeof range === 'object' ? range as Record<string, unknown> : null
    const min = Number(entry?.rangMin)
    const max = Number(entry?.rangMax)
    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min < 1 || max > 10 || min > max) {
      return 'Chaque plage doit utiliser des rangs entiers de 1 à 10 et un rang minimum inférieur ou égal au maximum.'
    }
    const categories = entry?.categoriesArmes
    if (categories != null && (!Array.isArray(categories)
      || categories.some((category) => !WEAPON_CATEGORY_VALUES.includes(category as never))
      || new Set(categories).size !== categories.length)) {
      return 'Les catégories d’armes sélectionnées sont invalides ou dupliquées.'
    }
    const damageTypes = entry?.typesDegats
    if (damageTypes != null && (!Array.isArray(damageTypes)
      || damageTypes.some((type) => !WEAPON_DAMAGE_VALUES.includes(type as never))
      || new Set(damageTypes).size !== damageTypes.length)) {
      return 'Les types de dégâts sélectionnés sont invalides ou dupliqués.'
    }
  }
  return true
}