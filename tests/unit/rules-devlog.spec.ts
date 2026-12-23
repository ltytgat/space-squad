import { describe, expect, it } from 'vitest'

import { groupDevlogChanges } from '../../src/app/(frontend)/devlog/groupChanges'

describe('groupDevlogChanges', () => {
  it('regroupe les modifications par titre en conservant leur ordre', () => {
    const groups = groupDevlogChanges([
      { id: '1', title: 'Combat', type: 'ajout', description: 'Nouvelle règle.' },
      { id: '2', title: 'Équipement', type: 'modification', description: 'Coût ajusté.' },
      { id: '3', title: 'Combat', type: 'suppression', description: 'Ancienne règle retirée.' },
    ])

    expect(groups).toEqual([
      {
        title: 'Combat',
        items: [
          { id: '1', title: 'Combat', type: 'ajout', description: 'Nouvelle règle.' },
          { id: '3', title: 'Combat', type: 'suppression', description: 'Ancienne règle retirée.' },
        ],
      },
      {
        title: 'Équipement',
        items: [{ id: '2', title: 'Équipement', type: 'modification', description: 'Coût ajusté.' }],
      },
    ])
  })

  it('renvoie une liste vide sans modification', () => {
    expect(groupDevlogChanges([])).toEqual([])
  })
})