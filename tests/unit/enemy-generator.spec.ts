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

function profile(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    nom: 'Profil de test',
    type: 'Type de test',
    specialisation: specialization,
    especesAutorisees: ['Humain'],
    equipementParRang: [],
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
    if (index === 0) {
      index += 1
      return 0.5
    }
    return index <= rolls.length ? (rolls[index++ - 1]! - 0.5) / 6 : 0.5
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
      nom: 'Arme du catalogue',
      categorie: 'fusil-assaut',
      type: ['thermique'],
      tailleChargeur: 6,
      valeurDegats: '2d6+3',
      poids: 2,
    }
    const equipmentProfile = profile({
      specialisation: { ...specialization, prioriteCaracteristiques: priority },
      equipementParRang: [{
        rangMin: 1,
        rangMax: 10,
        categoriesArmes: ['fusil-assaut'],
        typesDegats: ['thermique'],
        ensemblesArmure: [],
      }],
    })
    const generated = generateEnemySnapshot(equipmentProfile, 1, randomForAbilityScores(), [weapon])

    expect(generated.perception).toBe(18)
    expect(generated.force).toBe(17)
    expect(generated.armes).toEqual([{
      emplacement: 'principale', snapshot: weapon,
    }])
    weapon.nom = 'Catalogue modifié'
    expect(generated.armes[0]!.snapshot.nom).toBe('Arme du catalogue')
  })

  it('filters the random primary weapon by selected category, damage type, and first matching rank range', () => {
    const matchingWeapon = { id: 1, nom: 'Fusil thermique', categorie: 'fusil-assaut', type: ['thermique'] }
    const catalog = [
      matchingWeapon,
      { id: 2, nom: 'Fusil plasma', categorie: 'fusil-assaut', type: ['plasma'] },
      { id: 3, nom: 'Shotgun thermique', categorie: 'shotgun', type: ['thermique'] },
      { id: 4, nom: 'Pistolet cinétique', categorie: 'pistolet', type: ['cinetique'] },
    ]
    const profileWithRange = profile({
      equipementParRang: [
        { rangMin: 2, rangMax: 4, categoriesArmes: ['fusil-assaut'], typesDegats: ['thermique'], ensemblesArmure: [] },
        { rangMin: 3, rangMax: 5, categoriesArmes: ['shotgun'], typesDegats: ['thermique'], ensemblesArmure: [] },
      ],
    })

    const generated = generateEnemySnapshot(profileWithRange, 3, randomForAbilityScores(), catalog)

    expect(generated.armes).toEqual([{ emplacement: 'principale', snapshot: matchingWeapon }])
  })

  it.each(Array.from({ length: 10 }, (_, index) => index + 1))('generates a valid rank %i using configured thresholds and rewards', (rank) => {
    const generated = generateEnemySnapshot(profile(), rank, () => 0.5)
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
      nom: 'Set de test',
      bonus: '',
      pieces: { docs: [
        { id: 1, nom: 'Tête', categorie: 'tete', valeurArmurePhysique: 1, poids: 1 },
        { id: 2, nom: 'Torse', categorie: 'torse', valeurArmurePhysique: 1, valeurBouclier: 3, poids: 3 },
        { id: 3, nom: 'Bras', categorie: 'bras', valeurArmurePhysique: 1, poids: 1 },
        { id: 4, nom: 'Jambes', categorie: 'jambes', valeurArmurePhysique: 1, poids: 1 },
      ] },
    }
    const profileWithEquipment = profile({
      equipementParRang: [{
        rangMin: 1,
        rangMax: 10,
        categoriesArmes: ['fusil-assaut'],
        typesDegats: ['thermique'],
        ensemblesArmure: [armorSet],
      }],
    })
    const weapon = { id: 30, nom: 'Arme légère', categorie: 'fusil-assaut', type: ['thermique'], poids: 3 }
    const generated = generateEnemySnapshot(profileWithEquipment, 1, () => 0.5, [weapon])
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