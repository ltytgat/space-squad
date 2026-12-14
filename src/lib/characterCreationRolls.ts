import { randomInt } from 'node:crypto'

export type AbilityRoll = { dice: number[]; kept: number[]; discarded: number; total: number }
type DieRoller = (sides: number) => number

function secureRandomDie(sides: number): number {
  return randomInt(sides) + 1
}

export function rollAbilitySet(
  randomDie: DieRoller = secureRandomDie,
  onFailure: (message: string) => never = (message) => { throw new Error(message) },
): AbilityRoll[] {
  for (let attempt = 0; attempt < 10_000; attempt += 1) {
    const rolls = Array.from({ length: 6 }, () => {
      const dice = Array.from({ length: 4 }, () => randomDie(6))
      const order = [0, 1, 2, 3].sort((left, right) => dice[right]! - dice[left]! || left - right)
      const kept = order.slice(0, 3)
      const discarded = order[3]!
      return { dice, kept, discarded, total: kept.reduce((sum, index) => sum + dice[index]!, 0) }
    })
    if (rolls.reduce((sum, roll) => sum + roll.total, 0) >= 72) return rolls
  }
  return onFailure('Impossible de générer un ensemble de caractéristiques valide. Réessayez.')
}

export function rollInitialSkillPoints(randomDie: DieRoller = secureRandomDie): { dice: number[]; total: number } {
  const dice = [randomDie(4)]
  return { dice, total: dice.reduce((sum, die) => sum + die, 0) }
}