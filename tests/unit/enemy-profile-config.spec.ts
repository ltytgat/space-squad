import { describe, expect, it } from 'vitest'
import { EnemyProfiles } from '@/collections/EnemyProfiles'
import { EnemySpecializations } from '@/collections/EnemySpecializations'
import {
  ENEMY_CHARACTERISTICS,
  ENEMY_SKILLS,
  ENEMY_WEAPON_CATEGORIES,
  ENEMY_WEAPON_DAMAGE_TYPES,
  validateEnemyEquipmentSelection,
  validateEnemyCharacteristicPriority,
  validateEnemyEquipmentRanges,
  validateEnemySkillPriority,
  validateEnemySpecies,
} from '@/lib/enemyProfileValidation'
import { COMPETENCES_BASE } from '@/collections/Characters'

function findField(fields: readonly unknown[], name: string): Record<string, unknown> | undefined {
  for (const candidate of fields) {
    if (!candidate || typeof candidate !== 'object') continue
    const field = candidate as Record<string, unknown>
    if (field.name === name) return field
    if (Array.isArray(field.fields)) {
      const nested = findField(field.fields, name)
      if (nested) return nested
    }
  }
  return undefined
}

function requireField(fields: readonly unknown[], name: string): Record<string, unknown> {
  const field = findField(fields, name)
  if (!field) throw new Error(`Champ de configuration introuvable : ${name}`)
  return field
}

describe('enemy profile configuration', () => {
  it('requires each of the six characteristics exactly once in priority order', () => {
    const valid = ENEMY_CHARACTERISTICS.map(({ value }) => ({ caracteristique: value }))
    expect(validateEnemyCharacteristicPriority(valid)).toBe(true)
    expect(validateEnemyCharacteristicPriority(valid.slice(1))).not.toBe(true)
    expect(validateEnemyCharacteristicPriority(valid.map(() => ({ caracteristique: 'force' })))).not.toBe(true)
  })

  it('accepts only unique base skills in the configured order', () => {
    expect(validateEnemySkillPriority([{ competence: COMPETENCES_BASE[0] }])).toBe(true)
    expect(validateEnemySkillPriority([])).not.toBe(true)
    expect(validateEnemySkillPriority([{ competence: COMPETENCES_BASE[0] }, { competence: COMPETENCES_BASE[0] }])).not.toBe(true)
    expect(validateEnemySkillPriority([{ competence: 'Compétence inventée' }])).not.toBe(true)
  })

  it('defaults profiles to Human and validates allowed species', () => {
    const species = requireField(EnemyProfiles.fields, 'especesAutorisees')
    expect(species.defaultValue).toEqual(['Humain'])
    expect(validateEnemySpecies(['Humain', 'Strani'])).toBe(true)
    expect(validateEnemySpecies([])).not.toBe(true)
    expect(validateEnemySpecies(['Espèce inconnue'])).not.toBe(true)
  })

  it('accepts overlapping integer equipment ranges within ranks 1–10', () => {
    expect(validateEnemyEquipmentRanges([])).toBe(true)
    expect(validateEnemyEquipmentRanges([{ rangMin: 1, rangMax: 3 }, { rangMin: 4, rangMax: 10 }])).toBe(true)
    expect(validateEnemyEquipmentRanges([{ rangMin: 1, rangMax: 5 }, { rangMin: 5, rangMax: 8 }])).toBe(true)
    expect(validateEnemyEquipmentRanges([{ rangMin: 2, rangMax: 1 }])).not.toBe(true)
    expect(validateEnemyEquipmentRanges([{ rangMin: 1.5, rangMax: 3 }])).not.toBe(true)
    expect(validateEnemyEquipmentRanges([{ rangMin: 1, rangMax: 3, categoriesArmes: ['inconnue'] }])).not.toBe(true)
    expect(validateEnemyEquipmentRanges([{ rangMin: 1, rangMax: 3, typesDegats: ['explosif'] }])).not.toBe(true)
  })

  it('validates direct MJ equipment filters and an optional specialization choice', () => {
    expect(validateEnemyEquipmentSelection({
      rangMin: 2,
      rangMax: 4,
      categoriesArmes: ['fusil-assaut', 'pistolet'],
      typesDegats: ['thermique', 'cinetique'],
    })).toBe(true)
    expect(validateEnemyEquipmentSelection({
      rangMin: 4,
      rangMax: 2,
      categoriesArmes: [],
      typesDegats: [],
    })).not.toBe(true)
    expect(validateEnemyEquipmentSelection({
      rangMin: 1,
      rangMax: 10,
      categoriesArmes: ['fusil-assaut', 'fusil-assaut'],
      typesDegats: [],
    })).not.toBe(true)
    expect(validateEnemyEquipmentSelection({
      rangMin: 1,
      rangMax: 10,
      categoriesArmes: [],
      typesDegats: ['explosif'],
    })).not.toBe(true)
    expect(EnemySpecializations.slug).toBe('enemy-specializations')
    expect(ENEMY_WEAPON_CATEGORIES.length).toBeGreaterThan(0)
    expect(ENEMY_WEAPON_DAMAGE_TYPES.length).toBeGreaterThan(0)
    expect(requireField(EnemySpecializations.fields, 'prioriteCaracteristiques').maxRows).toBe(6)
    expect(requireField(EnemySpecializations.fields, 'prioriteCompetences').maxRows).toBe(COMPETENCES_BASE.length)
    expect(requireField(EnemySpecializations.fields, 'competence').options).toEqual(ENEMY_SKILLS)
  })

  it('preserves stored reference profiles while hiding them and rejecting admin writes', async () => {
    expect(EnemyProfiles.slug).toBe('enemy-profiles')
    expect(EnemyProfiles.admin).toMatchObject({ hidden: true })
    for (const operation of ['create', 'update', 'delete'] as const) {
      const access = EnemyProfiles.access?.[operation]
      expect(typeof access).toBe('function')
      if (typeof access === 'function') {
        expect(access({ req: { user: { role: 'admin' } } } as never)).toBe(false)
      }
    }
  })
})