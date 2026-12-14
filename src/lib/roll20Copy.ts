export function getDamageCopyValue(displayedDamage: unknown): string {
  if (typeof displayedDamage === 'string') {
    const value = displayedDamage.trim()
    if (value) return `/gr ${value}`
  }
  if (typeof displayedDamage === 'number' && Number.isFinite(displayedDamage)) return `/gr ${displayedDamage}`
  throw new Error('Aucune valeur de dégâts à copier.')
}

export async function copyDisplayedDamage(
  displayedDamage: unknown,
  writeText: (value: string) => Promise<void> = (value) => navigator.clipboard.writeText(value),
): Promise<string> {
  const value = getDamageCopyValue(displayedDamage)
  await writeText(value)
  return value
}