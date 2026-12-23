import { createElement } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ create: vi.fn(), save: vi.fn(), update: vi.fn(), consume: vi.fn(), push: vi.fn() }))
vi.mock('@/app/(frontend)/mes-personnages/actions', () => ({
  createOwnedCharacter: mocks.create, selectOwnedCharacter: vi.fn(), deleteOwnedCharacter: vi.fn(),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }))
vi.mock('@/app/(frontend)/characters/[id]/actions', () => ({
  updateCharacterInEditMode: mocks.save, updateCharacter: mocks.update, updateCharacterNotes: vi.fn(),
  assignCharacterSkillPoint: vi.fn(), searchCharacterEditCatalog: vi.fn(), updateWeaponStatus: vi.fn(),
  reloadWeapon: vi.fn(), consumeEquippedConsumables: mocks.consume, updateMalus: vi.fn(),
}))
import { CharacterClient } from '@/app/(frontend)/characters/[id]/CharacterClient'
import { MyCharactersClient } from '@/app/(frontend)/mes-personnages/MyCharactersClient'

const props = { characters: [], activeCharacterId: null, canCreate: true, canCreateNPC: false }
beforeEach(() => {
  vi.clearAllMocks()
  mocks.create.mockResolvedValue({ success: false, error: 'Réessayez.' })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('NPC creation controls', () => {
  it.each([
    { players: 5, npcs: 0, playerDisabled: true, npcDisabled: false },
    { players: 4, npcs: 10, playerDisabled: false, npcDisabled: true },
    { players: 5, npcs: 9, playerDisabled: true, npcDisabled: false },
    { players: 5, npcs: 10, playerDisabled: true, npcDisabled: true },
  ])('displays independent MJ quotas and buttons: %j', ({ players, npcs, playerDisabled, npcDisabled }) => {
    const characters = Array.from({ length: players + npcs }, (_, id) => ({
      id: id + 1, typePersonnage: id < players ? 'joueur' as const : 'pnj' as const,
      nom: null, sexe: null, origine: null, affiliation: null,
      rank: 0, konis: 0, creationComplete: true, shipsCount: 0, vehiclesCount: 0,
    }))
    render(createElement(MyCharactersClient, { ...props, characters, canCreateNPC: true }))
    expect(screen.getByText(`Joueur : ${players} / 5 · PNJ : ${npcs} / 10`)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Créer un personnage' })).toHaveProperty('disabled', playerDisabled)
    expect(screen.getByRole('button', { name: 'Créer un PNJ vierge' })).toHaveProperty('disabled', npcDisabled)
  })

  it('shows the normal creation flow for an ordinary player', async () => {
    render(createElement(MyCharactersClient, props))
    expect(screen.queryByRole('button', { name: 'Créer un PNJ vierge' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Créer un personnage' }))
    await waitFor(() => expect(mocks.create).toHaveBeenCalledWith('joueur'))
    await screen.findByRole('status')
  })

  it('allows an MJ to choose a blank NPC even in MJ mode', async () => {
    render(createElement(MyCharactersClient, { ...props, canCreate: false, canCreateNPC: true }))
    expect(screen.getByRole('button', { name: 'Créer un personnage' })).toHaveProperty('disabled', true)
    const createNPC = screen.getByRole('button', { name: 'Créer un PNJ vierge' })
    expect(createNPC).toHaveProperty('disabled', false)
    fireEvent.click(createNPC)
    await waitFor(() => expect(mocks.create).toHaveBeenCalledWith('pnj'))
    await screen.findByRole('status')
  })
})


describe('blank NPC sheet', () => {
  it('renders the existing editor and saves the name and attributes of a blank NPC', async () => {
    vi.stubGlobal('alert', vi.fn())
    mocks.save.mockResolvedValue({ success: true })
    render(createElement(CharacterClient, {
      character: { id: 20, user: 7, typePersonnage: 'pnj', creationEtape: 'termine' },
      isAdmin: true, isOwner: true, editMode: true, factions: [], allBaseSkills: [], relatedShips: [], relatedVehicles: [],
    }))
    expect(screen.getByRole('heading', { name: 'PNJ sans nom' })).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Nom'), { target: { value: 'Le mécano' } })
    fireEvent.change(screen.getByLabelText('Force'), { target: { value: '12' } })
    expect(screen.getByLabelText('Maximum du coaching Force')).toHaveProperty('value', '0')
    fireEvent.change(screen.getByLabelText('Texte du coaching Force'), { target: { value: 'Endurance' } })
    expect(screen.getByText('Endurance')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Texte du coaching Force'), { target: { value: '' } })
    expect(screen.queryByText('Endurance')).toBeNull()
    fireEvent.change(screen.getByLabelText('Texte du coaching Force'), { target: { value: 'Endurance' } })
    fireEvent.change(screen.getByLabelText('Maximum du coaching Force'), { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }))
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith(20, expect.objectContaining({
      nom: 'Le mécano', force: 12, coachingForceLabel: 'Endurance', coachingForceMax: 3,
    })))
  })

  it('does not add an empty weapon slot to inventory when equipping a reserve weapon', async () => {
    vi.stubGlobal('alert', vi.fn())
    mocks.update.mockResolvedValue({ success: true })
    const view = render(createElement(CharacterClient, {
      character: {
        id: 20,
        user: 7,
        typePersonnage: 'pnj',
        creationEtape: 'termine',
        armePrincipale: { item: null, customItem: null, mods: [], munitionsActuelles: 0, chargeurRelie: null },
        inventaireArmes: [{ item: { id: 31, nom: 'Fusil', categorie: 'fusil-assaut' }, mods: [], munitionsActuelles: 0 }],
      },
      isAdmin: false, isOwner: true, editMode: false, factions: [], allBaseSkills: [], relatedShips: [], relatedVehicles: [],
    }))

    fireEvent.click(screen.getAllByTitle("Changer d'arme")[0])
    fireEvent.click(view.container.querySelector('.char-selector-list .char-selector-item')!)
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }))

    await waitFor(() => expect(mocks.update).toHaveBeenCalled())
    expect(mocks.update.mock.calls[0][1].inventaireArmes).toEqual([])
  })

  it('equips a custom reserve weapon without adding an empty weapon entry to inventory', async () => {
    vi.stubGlobal('alert', vi.fn())
    mocks.update.mockResolvedValue({ success: true })
    const view = render(createElement(CharacterClient, {
      character: {
        id: 20,
        user: 7,
        typePersonnage: 'pnj',
        creationEtape: 'termine',
        armePrincipale: { item: null, customItem: null, mods: [], munitionsActuelles: 0, chargeurRelie: null },
        inventaireArmes: [],
        inventaireEquipementsCustom: [{
          id: 32,
          nom: 'Fusil personnalisé',
          categorieEquipement: 'arme',
          categorie: 'fusil-assaut',
          typeArme: 'cinetique',
          proprietesFigees: { nom: 'Fusil personnalisé', categorie: 'fusil-assaut', type: ['cinetique'] },
          mods: [],
          munitionsActuelles: 4,
        }],
      },
      isAdmin: false, isOwner: true, editMode: false, factions: [], allBaseSkills: [], relatedShips: [], relatedVehicles: [],
    }))

    fireEvent.click(screen.getAllByTitle("Changer d'arme")[0])
    fireEvent.click(view.container.querySelector('.char-selector-list .char-selector-item')!)
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }))

    await waitFor(() => expect(mocks.update).toHaveBeenCalled())
    const saveData = mocks.update.mock.calls[0][1]
    expect(saveData.inventaireArmes).toEqual([])
    expect(saveData.armePrincipale).toEqual(expect.objectContaining({ item: null, customItem: 32 }))
  })

  it('queues backpack and armor-mod consumables for a separate confirmation', async () => {
    vi.stubGlobal('alert', vi.fn())
    mocks.consume.mockResolvedValue({ success: true })
    render(createElement(CharacterClient, {
      character: {
        id: 20,
        user: 7,
        typePersonnage: 'pnj',
        creationEtape: 'termine',
        armureTorse: {
          item: { id: 40, nom: 'Armure de torse', categorie: 'torse', mods: 1 },
          mods: [{ id: 41, nom: 'Poche médicale', bonusConsommables: [{ categorie: 'soins', quantite: 1 }] }],
        },
        armureBackpack: { item: { id: 42, nom: 'Sac à dos', categorie: 'backpack', stockage: 2, mods: 0 }, mods: [] },
        consommablesEquipes: [
          { id: 51, nom: 'Kit de secours', categorie: 'soins', taille: 2 },
          { id: 52, nom: 'Grenade flash', categorie: 'grenades', taille: 2 },
        ],
      },
      isAdmin: false, isOwner: true, editMode: false, factions: [], allBaseSkills: [], relatedShips: [], relatedVehicles: [],
    }))

    fireEvent.click(screen.getByRole('button', { name: 'Utiliser Kit de secours' }))
    fireEvent.click(screen.getByRole('button', { name: 'Utiliser Grenade flash' }))

    expect(screen.getByText('Consommations en attente')).toBeTruthy()
    expect(screen.getByText('Kit de secours')).toBeTruthy()
    expect(screen.getAllByText('Grenade flash')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer les consommations' }))

    await waitFor(() => expect(mocks.consume).toHaveBeenCalledWith(20, [
      { index: 0, consumableId: 51 },
      { index: 1, consumableId: 52 },
    ]))
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it('does not offer use for ammunition or permanent tools in the backpack', () => {
    render(createElement(CharacterClient, {
      character: {
        id: 20,
        user: 7,
        typePersonnage: 'pnj',
        creationEtape: 'termine',
        armureBackpack: { item: { id: 42, nom: 'Sac à dos', categorie: 'backpack', stockage: 2, mods: 0 }, mods: [] },
        consommablesEquipes: [
          { id: 61, nom: 'Chargeur standard', categorie: 'munitions', taille: 2 },
          { id: 62, nom: 'Kit d’outils', categorie: 'outils', taille: 2 },
        ],
      },
      isAdmin: false, isOwner: true, editMode: false, factions: [], allBaseSkills: [], relatedShips: [], relatedVehicles: [],
    }))

    expect(screen.getByText('Chargeur standard')).toBeTruthy()
    expect(screen.getByText('Kit d’outils')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Utiliser Chargeur standard' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Utiliser Kit d’outils' })).toBeNull()
  })
})
