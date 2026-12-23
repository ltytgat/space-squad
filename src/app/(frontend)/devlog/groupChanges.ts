import type { RulesDevlog } from '@/payload-types'

type RuleChange = NonNullable<RulesDevlog['changes']>[number]

export function groupDevlogChanges(changes: RuleChange[]) {
  const groups = new Map<string, RuleChange[]>()

  for (const change of changes) {
    const group = groups.get(change.title)
    if (group) {
      group.push(change)
    } else {
      groups.set(change.title, [change])
    }
  }

  return Array.from(groups, ([title, items]) => ({ title, items }))
}