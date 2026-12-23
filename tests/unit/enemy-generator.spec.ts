import { describe, expect, it } from 'vitest'
import { rollAbilitySet, rollInitialSkillPoints } from '@/lib/characterCreationRolls'
import {
  allocateEnemySkillPoints,
  calculateEnemyStats,
  generateEnemySnapshot,
} from '@/lib/enemyGenerator'
import { ENEMY_CHARACTERISTICS } from '@/lib/enemyProfileValidation'
import { computeRank, RANK_THRESHOLDS } from '@/lib/rankSystem'
import { rollRankUpRewards } from '@/lib/rankUpRewards'

const specialization = {
  id: 1,
  nom: 'Spécialité de test',
  prioriteCaracteristiques: ENEMY_CHARACTERISTICS.map(({ value }) => ({ caracteristique: value })),
  prioriteCompetences: [{ competence: 'Chasseur' }, { competence: 'Sniper' }, { competence: 'Assaut' }],
}

function generation(overrides: Record<string, unknown> = {}) {
  return {
    type: 'Type de test',
    specialisation: specialization,
    rang: 1,
    equipement: { rangMin: 1, rangMax: 10, categoriesArmes: [], typesDegats: [] },
    ...overrides,
  }
}

function randomForAbilityScores() {
  const rolls = [
    [6, 6, 6, 6], [6, 6, 5, 1], [6, 5, 5, 1],
    [6, 5, 4, 1], [5, 5, 4, 1], [4, 4, 4, 1],
  ].flat()
  let index = 0
  return () => {
    return index < rolls.length ? (rolls[index++]! - 0.5) / 6 : 0.5
  }
}

describe('enemy generation', () => {
  it('shares creation rolls and the initial skill-point die', () => {
    const abilityRolls = rollAbilitySet((sides) => sides)
    expect(abilityRolls).toHaveLength(6)
    expect(abilityRolls.every(({ dice, kept, total }) => dice.length === 4 && kept.length === 3 && total === 18)).toBe(true)
    expect(rollInitialSkillPoints((sides) => sides)).toEqual({ dice: [4], total: 4 })
  })

  it('sorts creation scores by specialization priority and snapshots the matching primary weapon', () => {
    const priority = ['perception', 'force', 'habilite', 'connaissances', 'culture', 'anticipation']
      .map((caracteristique) => ({ caracteristique }))
    const weapon = {
      id: 20,
      nom: 'Arme du catalogue II',
      categorie: 'fusil-assaut',
      type: ['thermique'],
      tailleChargeur: 6,
      valeurDegats: '2d6+3',
      poids: 2,
    }
    const equipmentOptions = generation({
      specialisation: { ...specialization, prioriteCaracteristiques: priority },
      equipement: { rangMin: 1, rangMax: 10, categoriesArmes: ['fusil-assaut'], typesDegats: ['thermique'] },
    })
    const generated = generateEnemySnapshot(equipmentOptions, randomForAbilityScores(), [weapon])

    expect(generated.perception).toBe(18)
    expect(generated.force).toBe(17)
    expect(generated.armes).toEqual([{
      emplacement: 'principale', snapshot: weapon,
    }])
    weapon.nom = 'Catalogue modifié'
    expect(generated.armes[0]!.snapshot.nom).toBe('Arme du catalogue II')
  })

  it('filters the random primary weapon and Consortium armor by the selected equipment rank range', () => {
    const matchingWeapon = { id: 1, nom: 'Fusil thermique II', categorie: 'fusil-assaut', type: ['thermique'] }
    const catalog = [
      matchingWeapon,
      { id: 2, nom: 'Pistolet cinétique IV', categorie: 'pistolet', type: ['cinetique'] },
      { id: 3, nom: 'Fusil plasma III', categorie: 'fusil-assaut', type: ['plasma'] },
      { id: 4, nom: 'Shotgun thermique V', categorie: 'shotgun', type: ['thermique'] },
      { id: 5, nom: 'Arme sans rang', categorie: 'fusil-assaut', type: ['thermique'] },
    ]
    const armorSet = { id: 1, nom: 'Consortium - Armure III', rang: 3, bonus: '', pieces: { docs: [] } }
    const armorSets = [
      armorSet,
      { id: 2, nom: 'Consortium - Armure I', rang: 1, pieces: { docs: [] } },
      { id: 3, nom: 'Union - Armure III', rang: 3, pieces: { docs: [] } },
      { id: 4, nom: 'Consortium - Armure V', rang: 5, pieces: { docs: [] } },
    ]
    const options = generation({
      rang: 1,
      equipement: {
        rangMin: 2,
        rangMax: 4,
        categoriesArmes: ['fusil-assaut', 'pistolet'],
        typesDegats: ['thermique', 'cinetique'],
      },
    })

    const generated = generateEnemySnapshot(options, randomForAbilityScores(), catalog, armorSets)

    expect(generated.armes).toEqual([{ emplacement: 'principale', snapshot: catalog[1] }])
    expect(generated.equipement.ensembleArmure).toMatchObject({ id: armorSet.id, nom: armorSet.nom })
  })

  it('selects melee as an additional weapon and ignores damage filters for melee and heavy weapons', () => {
    const weapons = [
      { id: 1, nom: 'Fusil thermique II', categorie: 'fusil-assaut', type: ['thermique'] },
      { id: 2, nom: 'Fusil cinétique II', categorie: 'fusil-assaut', type: ['cinetique'] },
      { id: 3, nom: 'Canon lourd II', categorie: 'lourde', type: ['cinetique'], poids: 4 },
      { id: 4, nom: 'Canon lourd IV', categorie: 'lourde', type: ['thermique'] },
      { id: 5, nom: 'Lame de combat III', categorie: 'melee', type: ['melee'], poids: 1 },
      { id: 6, nom: 'Lame de combat IV', categorie: 'melee', type: ['melee'] },
    ]
    const generated = generateEnemySnapshot(generation({
      equipement: {
        rangMin: 2,
        rangMax: 3,
        categoriesArmes: ['fusil-assaut', 'lourde', 'melee'],
        typesDegats: ['thermique'],
      },
    }), randomForAbilityScores(), weapons)

    expect(generated.armes).toEqual([
      { emplacement: 'principale', snapshot: weapons[2] },
      { emplacement: 'secondaire', snapshot: weapons[4] },
    ])
    expect(calculateEnemyStats(generated).totalWeaponWeightFinal).toBe(5)
  })

  it('selects heavy weapons from their full category regardless of damage type', () => {
    const heavyWeapon = { id: 1, nom: 'Canon lourd III', categorie: 'lourde', type: ['plasma'] }
    const generated = generateEnemySnapshot(generation({
      equipement: { rangMin: 2, rangMax: 4, categoriesArmes: ['lourde'], typesDegats: ['thermique'] },
    }), randomForAbilityScores(), [
      { id: 2, nom: 'Canon lourd I', categorie: 'lourde', type: ['thermique'] },
      heavyWeapon,
      { id: 3, nom: 'Canon lourd V', categorie: 'lourde', type: ['thermique'] },
    ])

    expect(generated.armes).toEqual([{ emplacement: 'principale', snapshot: heavyWeapon }])
  })

  it('uses the default characteristic order and leaves skill points unspent without a specialization', () => {
    const generated = generateEnemySnapshot(generation({ specialisation: null }), randomForAbilityScores())
    expect(generated).toMatchObject({
      force: 18,
      habilite: 17,
      connaissances: 16,
      culture: 15,
      anticipation: 14,
      perception: 12,
      specialisation: 'Aucune',
      origine: 'Humain',
      competences: [],
    })
    expect(generated.pointsDeCompetence).toBeGreaterThan(0)
  })

  it.each(Array.from({ length: 10 }, (_, index) => index + 1))('generates a valid rank %i using configured thresholds and rewards', (rank) => {
    const generated = generateEnemySnapshot(generation({ rang: rank }), () => 0.5)
    expect(generated.rang).toBe(rank)
    expect(generated.pointsDeRang).toBe(RANK_THRESHOLDS[rank - 1])
    expect(computeRank(generated.pointsDeRang).level).toBe(rank)
    expect(generated.pbMaximum).toBe(calculateEnemyStats(generated).maxHP)
    expect(generated.bonusPointsDeBlessures).toBe(rollRankUpRewards(2, rank, 'Humain', () => 0.5).bonusBlessures)
  })

  it('allocates points to the weakest listed skill, breaks ties by priority, and has no coded maximum', () => {
    expect(allocateEnemySkillPoints(['Chasseur', 'Sniper', 'Assaut'], 3)).toEqual({
      competences: [
        { competence: 'Chasseur', valeur: 1 },
        { competence: 'Sniper', valeur: 1 },
        { competence: 'Assaut', valeur: 1 },
      ],
      pointsRestants: 0,
    })
    expect(allocateEnemySkillPoints(['Chasseur', 'Sniper'], 4)).toEqual({
      competences: [{ competence: 'Chasseur', valeur: 2 }, { competence: 'Sniper', valeur: 1 }],
      pointsRestants: 0,
    })
    expect(allocateEnemySkillPoints(['Chasseur'], 30)).toEqual({
      competences: [{ competence: 'Chasseur', valeur: 7 }],
      pointsRestants: 2,
    })
  })

  it('derives shield stats from selected armor and includes equipment weight in stats', () => {
    const armorSet = {
      id: 8,
      nom: 'Consortium - Set III',
      rang: 3,
      bonus: '',
      pieces: { docs: [
        { id: 1, nom: 'Tête', categorie: 'tete', valeurArmurePhysique: 1, poids: 1 },
        { id: 2, nom: 'Torse', categorie: 'torse', valeurArmurePhysique: 1, valeurBouclier: 3, poids: 3 },
        { id: 3, nom: 'Bras', categorie: 'bras', valeurArmurePhysique: 1, poids: 1 },
        { id: 4, nom: 'Jambes', categorie: 'jambes', valeurArmurePhysique: 1, poids: 1 },
      ] },
    }
    const weapon = { id: 30, nom: 'Arme légère II', categorie: 'fusil-assaut', type: ['thermique'], poids: 3 }
    const options = generation({
      equipement: { rangMin: 1, rangMax: 10, categoriesArmes: ['fusil-assaut'], typesDegats: ['thermique'] },
    })
    const generated = generateEnemySnapshot(options, () => 0.5, [weapon], [armorSet])
    const stats = calculateEnemyStats(generated)

    expect(generated.equipement.piecesArmure).toHaveLength(4)
    expect(generated.equipement).not.toHaveProperty('bouclier')
    expect(stats.completedSets).toHaveLength(1)
    expect(stats.totalPhysique).toBe(4)
    expect(stats.totalBouclier).toBe(3)
    expect(stats.totalArmorWeight).toBe(6)
    expect(stats.totalWeaponWeightFinal).toBe(3)
  })
})