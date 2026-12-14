import { describe, expect, it, vi } from 'vitest'
import { copyDisplayedDamage, getDamageCopyValue } from '@/lib/roll20Copy'

describe('Roll20 damage copying', () => {
  it('copies the Roll20 roll command for the displayed damage value', async () => {
    const writeText = vi.fn(async () => undefined)
    await expect(copyDisplayedDamage(' 3d6+8 ', writeText)).resolves.toBe('/gr 3d6+8')
    expect(writeText).toHaveBeenCalledWith('/gr 3d6+8')
  })

  it('preserves numeric damage values and rejects empty values', () => {
    expect(getDamageCopyValue(12)).toBe('/gr 12')
    expect(() => getDamageCopyValue('  ')).toThrow(/Aucune valeur/)
  })
})