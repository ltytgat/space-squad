export type EnemyWeaponOperation = 'fire' | 'reload' | 'cool' | 'reset'

export type EnemyWeaponState = {
  emplacement: 'principale' | 'secondaire'
  snapshot: Record<string, unknown>
  chargeurActuel: number
  chauffe: number
}

const WEAPON_HEAT_SEGMENT_COUNT = 4

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function applyEnemyWeaponOperation(
  weapon: EnemyWeaponState,
  operation: EnemyWeaponOperation,
): EnemyWeaponState {
  const capacity = Number(weapon.snapshot.tailleChargeur)
  const magazineCapacity = Number.isSafeInteger(capacity) && capacity > 0 ? capacity : 0
  const currentMagazine = isNonNegativeInteger(weapon.chargeurActuel) ? weapon.chargeurActuel : 0
  const currentHeat = isNonNegativeNumber(weapon.chauffe) ? weapon.chauffe : 0
  const isThermal = Array.isArray(weapon.snapshot.type)
    ? weapon.snapshot.type.includes('thermique')
    : weapon.snapshot.type === 'thermique'

  if (operation === 'reload') return { ...weapon, chargeurActuel: magazineCapacity }
  if (operation === 'reset') return { ...weapon, chargeurActuel: magazineCapacity, chauffe: 0 }
  if (operation === 'cool') {
    const cooling = Number(weapon.snapshot.tempsRefroidissement ?? 10)
    const amount = Number.isFinite(cooling) && cooling >= 0 ? cooling : 10
    return { ...weapon, chauffe: Math.max(0, currentHeat - amount) }
  }

  if (isThermal) {
    const segment = Number(weapon.snapshot.weaponHeatSegment)
    const segmentSize = Number.isFinite(segment) && segment >= 1 ? segment : 100
    const maximumHeat = segmentSize * WEAPON_HEAT_SEGMENT_COUNT
    if (currentHeat >= maximumHeat) throw new Error('L’arme est en surchauffe; refroidissez-la avant de tirer.')
    const value = Number(weapon.snapshot.valeurChauffe ?? 10)
    const heatIncrease = Number.isFinite(value) && value >= 0 ? value : 10
    return { ...weapon, chauffe: Math.min(maximumHeat, currentHeat + heatIncrease) }
  }

  const listedProjectiles = Number(weapon.snapshot.projectilesParTir ?? 1)
  const projectiles = Number.isSafeInteger(listedProjectiles) && listedProjectiles > 0 ? listedProjectiles : 1
  if (currentMagazine < projectiles) throw new Error('Le chargeur est vide; rechargez l’arme.')
  return { ...weapon, chargeurActuel: currentMagazine - projectiles }
}