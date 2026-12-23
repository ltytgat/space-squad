'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Enemy } from '@/payload-types'
import { applyEnemyWeaponOperation } from '@/lib/enemyWeaponState'
import { ENEMY_WEAPON_CATEGORIES, ENEMY_WEAPON_DAMAGE_TYPES } from '@/lib/enemyWeaponOptions'
import {
  deleteEnemyCard,
  duplicateEnemyCard,
  generateEnemyCards,
  updateEnemyCard,
} from './actions'
import { copyDisplayedDamage } from '@/lib/roll20Copy'

type DataRecord = Record<string, unknown>
type CatalogItem = DataRecord & { id: number; nom: string }
type ArmorSetItem = CatalogItem & { pieces?: unknown }
type WeaponEntry = {
  id?: string | null
  emplacement: 'principale' | 'secondaire'
  snapshot: DataRecord
  chargeurActuel: number
  chauffe: number
}
type EquipmentSnapshot = {
  ensembleArmure: DataRecord | null
  piecesArmure: DataRecord[]
}
type EnemyEditDraft = {
  nom: string
  type: string
  specialisation: string
  rang: number
  origine: string
  force: number
  habilite: number
  connaissances: number
  culture: number
  anticipation: number
  perception: number
  pointsDeCompetence: number
  bonusPointsDeBlessures: number
  competences: { competence: string; valeur: number }[]
  equipement: EquipmentSnapshot
  armes: WeaponEntry[]
  notes: string
}
type DerivedStats = {
  pbMaximum: number
  armure: number
  bouclier: number
  esquive: { decouvert: number; depourvue: number; protege: number; couvert: number }
  mouvement: number
}
type EnemyCardData = { enemy: Enemy; stats: DerivedStats }
type SpecializationOption = { id: number; nom: string }

type Props = {
  enemyCards: EnemyCardData[]
  specializations: SpecializationOption[]
  skills: string[]
  species: { label: string; value: string }[]
  weapons: CatalogItem[]
  armorSets: ArmorSetItem[]
}

const ATTRIBUTE_FIELDS = [
  ['force', 'Force'],
  ['habilite', 'Habilité'],
  ['connaissances', 'Connaissances'],
  ['culture', 'Culture'],
  ['anticipation', 'Anticipation'],
  ['perception', 'Perception'],
] as const

function asRecord(value: unknown): DataRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as DataRecord
    : null
}

function relationDocuments(value: unknown): DataRecord[] {
  if (Array.isArray(value)) return value.map(asRecord).filter((entry): entry is DataRecord => entry !== null)
  const record = asRecord(value)
  if (!record) return []
  if (Array.isArray(record.docs)) return relationDocuments(record.docs)
  return []
}

function equipmentFromEnemy(enemy: Enemy): EquipmentSnapshot {
  const equipment = asRecord(enemy.equipement) ?? {}
  return {
    ensembleArmure: asRecord(equipment.ensembleArmure),
    piecesArmure: Array.isArray(equipment.piecesArmure)
      ? equipment.piecesArmure.map(asRecord).filter((piece): piece is DataRecord => piece !== null)
      : [],
  }
}

function weaponsFromEnemy(enemy: Enemy, previousState: WeaponEntry[] = []): WeaponEntry[] {
  if (!Array.isArray(enemy.armes)) return []
  return enemy.armes.filter((weapon) => weapon.emplacement === 'principale' || weapon.emplacement === 'secondaire').map((weapon) => {
    const oldState = previousState.find(({ emplacement }) => emplacement === weapon.emplacement)
    const snapshot = asRecord(weapon.snapshot) ?? {}
    return {
      id: weapon.id,
      emplacement: weapon.emplacement,
      snapshot,
      chargeurActuel: oldState?.chargeurActuel ?? magazineCapacity(snapshot as CatalogItem),
      chauffe: oldState?.chauffe ?? 0,
    }
  })
}

function draftFromEnemy(enemy: Enemy, weaponState: WeaponEntry[]): EnemyEditDraft {
  return {
    nom: enemy.nom,
    type: enemy.type,
    specialisation: enemy.specialisation,
    rang: enemy.rang,
    origine: enemy.origine,
    force: enemy.force,
    habilite: enemy.habilite,
    connaissances: enemy.connaissances,
    culture: enemy.culture,
    anticipation: enemy.anticipation,
    perception: enemy.perception,
    pointsDeCompetence: enemy.pointsDeCompetence,
    bonusPointsDeBlessures: enemy.bonusPointsDeBlessures,
    competences: (enemy.competences ?? []).map(({ competence, valeur }) => ({ competence, valeur })),
    equipement: equipmentFromEnemy(enemy),
    armes: weaponState,
    notes: enemy.notes ?? '',
  }
}

function itemId(value: unknown): string {
  const record = asRecord(value)
  const id = record?.id ?? value
  return id === null || id === undefined ? '' : String(id)
}

function magazineCapacity(weapon: CatalogItem): number {
  const capacity = Number(weapon.tailleChargeur)
  return Number.isSafeInteger(capacity) && capacity > 0 ? capacity : 0
}

function CollapsedEnemyList({ enemies, onRestore }: { enemies: Enemy[]; onRestore: (enemyId: number) => void }) {
  if (enemies.length === 0) return null

  return (
    <div className="enemy-collapsed-list" aria-label="Fiches réduites">
      <h3>Fiches réduites</h3>
      <div className="enemy-collapsed-names">
        {enemies.map((enemy) => <button type="button" key={enemy.id} onClick={() => onRestore(enemy.id)}>
          {enemy.nom}
        </button>)}
      </div>
    </div>
  )
}

export function EnemiesClient({ enemyCards, specializations, skills, species, weapons, armorSets }: Props) {
  const router = useRouter()
  const [specializationId, setSpecializationId] = useState('')
  const [type, setType] = useState('Ennemi')
  const [rank, setRank] = useState('1')
  const [equipmentRankMin, setEquipmentRankMin] = useState('1')
  const [equipmentRankMax, setEquipmentRankMax] = useState('10')
  const [quantity, setQuantity] = useState('1')
  const [weaponCategories, setWeaponCategories] = useState<string[]>([])
  const [damageTypes, setDamageTypes] = useState<string[]>([])
  const [editingId, setEditingId] = useState<number | null>(null)
  const [draft, setDraft] = useState<EnemyEditDraft | null>(null)
  const [localWeaponStates, setLocalWeaponStates] = useState<Record<number, WeaponEntry[]>>({})
  const [collapsedEnemyIds, setCollapsedEnemyIds] = useState<Set<number>>(() => new Set())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const finishMutation = (message?: string) => {
    setError('')
    setNotice(message ?? '')
    router.refresh()
  }

  const showError = (message: string) => {
    setNotice('')
    setError(message)
  }

  const generate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await generateEnemyCards({
        type,
        specialisationId: specializationId || null,
        rang: Number(rank),
        rangMin: Number(equipmentRankMin),
        rangMax: Number(equipmentRankMax),
        categoriesArmes: weaponCategories,
        typesDegats: damageTypes,
        quantite: Number(quantity),
      })
      if (!result.success) return showError(result.error)
      finishMutation(`${result.enemies.length} fiche${result.enemies.length === 1 ? '' : 's'} générée${result.enemies.length === 1 ? '' : 's'}.`)
    } finally {
      setBusy(false)
    }
  }

  const patchDraft = (changes: Partial<EnemyEditDraft>) => {
    setDraft((current) => current ? { ...current, ...changes } : current)
  }

  const saveDraft = async (enemyId: number) => {
    if (!draft) return
    setBusy(true)
    setError('')
    try {
      const result = await updateEnemyCard(enemyId, draft)
      if (!result.success) return showError(result.error)
      setLocalWeaponStates((current) => ({ ...current, [enemyId]: draft.armes }))
      setEditingId(null)
      setDraft(null)
      finishMutation('Fiche ennemie enregistrée.')
    } finally {
      setBusy(false)
    }
  }

  const runWeaponOperation = (enemyId: number, emplacement: WeaponEntry['emplacement'], operation: 'fire' | 'reload' | 'cool' | 'reset') => {
    const enemy = enemyCards.find(({ enemy: card }) => card.id === enemyId)?.enemy
    if (!enemy) return
    const currentWeapons = localWeaponStates[enemyId] ?? weaponsFromEnemy(enemy)
    setError('')
    try {
      const currentWeapon = currentWeapons.find((weapon) => weapon.emplacement === emplacement)
      if (!currentWeapon) return
      const nextWeapon = applyEnemyWeaponOperation(currentWeapon, operation)
      setLocalWeaponStates((current) => ({
        ...current,
        [enemyId]: currentWeapons.map((weapon) => weapon.emplacement === emplacement ? nextWeapon : weapon),
      }))
    } catch (weaponError) {
      showError(weaponError instanceof Error ? weaponError.message : 'La mise à jour locale de l’arme a échoué.')
    }
  }

  const runCardOperation = async (operation: 'duplicate' | 'delete', enemy: Enemy) => {
    if (operation === 'delete' && !window.confirm(`Supprimer la fiche « ${enemy.nom} » ?`)) return
    setBusy(true)
    setError('')
    try {
      const result = operation === 'duplicate'
        ? await duplicateEnemyCard(enemy.id)
        : await deleteEnemyCard(enemy.id)
      if (!result.success) return showError(result.error)
      if (operation === 'delete') {
        setLocalWeaponStates((current) => {
          const next = { ...current }
          delete next[enemy.id]
          return next
        })
        setCollapsedEnemyIds((current) => {
          const next = new Set(current)
          next.delete(enemy.id)
          return next
        })
      }
      finishMutation(operation === 'duplicate' ? 'Fiche ennemie dupliquée.' : 'Fiche ennemie supprimée.')
    } finally {
      setBusy(false)
    }
  }

  const copyDamage = async (value: unknown) => {
    try {
      await copyDisplayedDamage(value)
      setError('')
      setNotice('Valeur de dégâts copiée.')
    } catch (copyError) {
      showError(copyError instanceof Error ? copyError.message : 'La copie des dégâts a échoué.')
    }
  }

  const updateSkill = (skillName: string, value: number) => {
    if (!draft) return
    const skillsNow = draft.competences.filter((skill) => skill.competence !== skillName)
    if (value > 0) skillsNow.push({ competence: skillName, valeur: value })
    patchDraft({ competences: skillsNow })
  }

  const updateWeaponSelection = (emplacement: WeaponEntry['emplacement'], value: string) => {
    if (!draft) return
    const remainingWeapons = draft.armes.filter((weapon) => weapon.emplacement !== emplacement)
    if (!value) return patchDraft({ armes: remainingWeapons })
    const selected = weapons.find((weapon) => String(weapon.id) === value)
    if (!selected) return
    patchDraft({
      armes: [...remainingWeapons, {
        emplacement,
        snapshot: JSON.parse(JSON.stringify(selected)) as DataRecord,
        chargeurActuel: magazineCapacity(selected),
        chauffe: 0,
      }].sort((left, right) => left.emplacement === 'principale' ? -1 : right.emplacement === 'principale' ? 1 : 0),
    })
  }

  const updateArmorSet = (value: string) => {
    if (!draft) return
    const set = armorSets.find((item) => String(item.id) === value) ?? null
    const setReference = set ? { id: set.id, nom: set.nom, bonus: set.bonus } : null
    const pieces = set
      ? relationDocuments(set.pieces).map((piece) => ({ ...piece, ...(setReference ? { set: setReference } : {}) }))
      : []
    patchDraft({
      equipement: {
        ...draft.equipement,
        ensembleArmure: set ? JSON.parse(JSON.stringify(set)) as DataRecord : null,
        piecesArmure: pieces,
      },
    })
  }

  const editCard = (enemy: Enemy) => {
    setEditingId(enemy.id)
    const weaponState = localWeaponStates[enemy.id] ?? weaponsFromEnemy(enemy)
    setDraft(draftFromEnemy(enemy, weaponState))
    setError('')
    setNotice('')
  }

  const collapsedEnemies = enemyCards
    .filter(({ enemy }) => collapsedEnemyIds.has(enemy.id))
    .map(({ enemy }) => enemy)
  const visibleEnemyCards = enemyCards.filter(({ enemy }) => !collapsedEnemyIds.has(enemy.id))

  return (
    <div className="enemy-page-content ss-container">
      <section className="enemy-generator-panel">
        <div>
          <h2>Générer des ennemis</h2>
          <p>Choisissez les paramètres de génération et l’équipement disponible. Les armes et armures sont tirées au hasard; l’espèce est Humain. Les réserves sont illimitées et l’état des chargeurs reste local à cette page.</p>
        </div>
        <form className="enemy-generator-form" onSubmit={generate}>
          <label>Type descriptif
            <input maxLength={80} value={type} onChange={(event) => setType(event.target.value)} required />
          </label>
          <label>Spécialité
            <select value={specializationId} onChange={(event) => setSpecializationId(event.target.value)}>
              <option value="">Aucune</option>
              {specializations.map((specialization) => <option key={specialization.id} value={specialization.id}>{specialization.nom}</option>)}
            </select>
          </label>
          <label>Rang de l’ennemi
            <input type="number" min="1" max="10" step="1" value={rank} onChange={(event) => setRank(event.target.value)} required />
          </label>
          <label>Rang minimum équipement
            <input type="number" min="1" max="10" step="1" value={equipmentRankMin} onChange={(event) => setEquipmentRankMin(event.target.value)} required />
          </label>
          <label>Rang maximum équipement
            <input type="number" min="1" max="10" step="1" value={equipmentRankMax} onChange={(event) => setEquipmentRankMax(event.target.value)} required />
          </label>
          <label>Quantité
            <input type="number" min="1" max="20" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
          </label>
          <fieldset className="enemy-generator-options">
            <legend>Catégories d’armes principales</legend>
            <div className="enemy-generator-checkbox-list">
              {ENEMY_WEAPON_CATEGORIES.filter(({ value }) => value !== 'melee').map(({ label, value }) => <label className="enemy-generator-checkbox" key={value}>
                <input type="checkbox" checked={weaponCategories.includes(value)} onChange={() => setWeaponCategories((current) => current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value])} />
                {label}
              </label>)}
            </div>
          </fieldset>
          <label className="enemy-generator-checkbox">
            <input type="checkbox" checked={weaponCategories.includes('melee')} onChange={() => setWeaponCategories((current) => current.includes('melee') ? current.filter((entry) => entry !== 'melee') : [...current, 'melee'])} />
            Ajouter une arme Mêlée / CàC
          </label>
          <fieldset className="enemy-generator-options">
            <legend>Types de dégâts</legend>
            <div className="enemy-generator-checkbox-list">
              {ENEMY_WEAPON_DAMAGE_TYPES.map(({ label, value }) => <label className="enemy-generator-checkbox" key={value}>
                <input type="checkbox" checked={damageTypes.includes(value)} onChange={() => setDamageTypes((current) => current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value])} />
                {label}
              </label>)}
            </div>
            <p>Les armes lourdes et de Mêlée / CàC ne sont pas filtrées par type de dégâts.</p>
          </fieldset>
          <button type="submit" className="ss-btn ss-btn-primary" disabled={busy}>Générer</button>
        </form>
      </section>

      {(error || notice) && <p className={`enemy-feedback${error ? ' is-error' : ''}`} role={error ? 'alert' : 'status'}>{error || notice}</p>}

      <section className="enemy-list-section">
        <div className="enemy-list-heading">
          <div>
            <h2>Mes fiches ennemies</h2>
            <p>{enemyCards.length} / 20 fiches · les fiches masquées comptent dans le quota</p>
          </div>
        </div>
        {enemyCards.length === 0 ? (
          <div className="enemy-empty-state">Aucune fiche pour le moment. Choisissez vos paramètres pour générer un ennemi.</div>
        ) : (
          <>
            <CollapsedEnemyList
              enemies={collapsedEnemies}
              onRestore={(enemyId) => setCollapsedEnemyIds((current) => {
                const next = new Set(current)
                next.delete(enemyId)
                return next
              })}
            />
            {visibleEnemyCards.length > 0 && <div className="enemy-card-grid">
              {visibleEnemyCards.map(({ enemy, stats }) => {
                const weaponState = localWeaponStates[enemy.id] ?? weaponsFromEnemy(enemy)
                const isEditing = editingId === enemy.id && draft !== null
                return (
                <article className={`enemy-card${enemy.masque ? ' is-hidden' : ''}`} key={enemy.id}>
                  <header className="enemy-card-header">
                    <div>
                      <h3>{enemy.nom}</h3>
                      <p>{enemy.type} · {enemy.specialisation} · Rang {enemy.rang} · {enemy.origine}</p>
                    </div>
                    {enemy.masque && <span className="enemy-hidden-badge">Masqué</span>}
                  </header>

                  <dl className="enemy-compact-stats">
                    <div><dt>PB max</dt><dd>{stats.pbMaximum}</dd></div>
                    <div><dt>Armure</dt><dd>{stats.armure}</dd></div>
                    <div><dt>Bouclier</dt><dd>{stats.bouclier}</dd></div>
                    <div><dt>Esquive</dt><dd className="enemy-dodge-values">
                      <span>Dép. {stats.esquive.depourvue}</span>
                      <span>Déc. {stats.esquive.decouvert}</span>
                      <span>Prot. {stats.esquive.protege}</span>
                      <span>Couv. {stats.esquive.couvert}</span>
                    </dd></div>
                    <div><dt>Mouvement</dt><dd>{stats.mouvement}</dd></div>
                  </dl>

                  <div className="enemy-weapons-list">
                    {weaponState.length === 0 ? <p className="enemy-no-weapons">Aucune arme équipée.</p> : weaponState.map((weapon) => {
                      const snapshot = asRecord(weapon.snapshot) ?? {}
                      const name = typeof snapshot.nom === 'string' ? snapshot.nom : 'Arme sans nom'
                      const damage = snapshot.valeurDegats
                      const damageText = typeof damage === 'string' || typeof damage === 'number' ? String(damage) : ''
                      const capacity = Number(snapshot.tailleChargeur) || 0
                      const isThermal = (Array.isArray(snapshot.type) && snapshot.type.includes('thermique')) || snapshot.type === 'thermique'
                      const heatSegment = Number(snapshot.weaponHeatSegment)
                      const maximumHeat = (Number.isFinite(heatSegment) && heatSegment >= 1 ? heatSegment : 100) * 4
                      return (
                        <div className="enemy-weapon" key={`${weapon.emplacement}-${weapon.id ?? name}`}>
                          <div className="enemy-weapon-heading">
                            <strong>{name}</strong>
                            <span>{weapon.emplacement === 'secondaire' ? 'Mêlée / CàC' : snapshot.categorie === 'lourde' ? 'Lourde' : 'Principale'}</span>
                          </div>
                          <div className="enemy-weapon-values">
                            {weapon.emplacement !== 'secondaire' && <>
                              <span>Chargeur {weapon.chargeurActuel} / {capacity}</span>
                              <span>Chauffe {weapon.chauffe}%</span>
                            </>}
                            {damageText && <span>Dégâts {damageText}</span>}
                          </div>
                          <div className="enemy-weapon-actions">
                            {weapon.emplacement !== 'secondaire' && <>
                              <button type="button" onClick={() => runWeaponOperation(enemy.id, weapon.emplacement, 'fire')} disabled={busy || (isThermal ? weapon.chauffe >= maximumHeat : weapon.chargeurActuel <= 0)}>Tirer</button>
                              <button type="button" onClick={() => runWeaponOperation(enemy.id, weapon.emplacement, 'reload')} disabled={busy || weapon.chargeurActuel >= capacity}>Recharger</button>
                              <button type="button" onClick={() => runWeaponOperation(enemy.id, weapon.emplacement, 'cool')} disabled={busy || weapon.chauffe <= 0}>Refroidir</button>
                              <button type="button" onClick={() => runWeaponOperation(enemy.id, weapon.emplacement, 'reset')} disabled={busy}>Réinitialiser</button>
                            </>}
                            {damageText && <button type="button" className="enemy-roll20-copy" onClick={() => copyDamage(damageText)} aria-label={`Copier les dégâts ${damageText}`} title="Copier la valeur de dégâts">
                              <Image src="/icons/roll20.png" width={22} height={22} alt="" />
                            </button>}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="enemy-card-actions">
                    <button type="button" onClick={() => isEditing ? (setEditingId(null), setDraft(null)) : editCard(enemy)} disabled={busy}>{isEditing ? 'Fermer' : 'Modifier'}</button>
                    <button type="button" onClick={() => runCardOperation('duplicate', enemy)} disabled={busy}>Dupliquer</button>
                    <button type="button" onClick={() => setCollapsedEnemyIds((current) => new Set(current).add(enemy.id))} disabled={busy}>Réduire</button>
                    <button type="button" className="is-danger" onClick={() => runCardOperation('delete', enemy)} disabled={busy}>Supprimer</button>
                  </div>

                  {isEditing && draft && <div className="enemy-editor">
                    <h4>Fiche détaillée</h4>
                    <div className="enemy-form-grid">
                      <label>Nom<input value={draft.nom} onChange={(event) => patchDraft({ nom: event.target.value })} /></label>
                      <label>Type<input value={draft.type} onChange={(event) => patchDraft({ type: event.target.value })} /></label>
                      <label>Spécialité<input value={draft.specialisation} onChange={(event) => patchDraft({ specialisation: event.target.value })} /></label>
                      <label>Rang<input type="number" min="1" max="10" step="1" value={draft.rang} onChange={(event) => patchDraft({ rang: Number(event.target.value) })} /></label>
                      <label>Espèce<select value={draft.origine} onChange={(event) => patchDraft({ origine: event.target.value })}>{species.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label>
                      <label>Points de compétence restants<input type="number" min="0" step="1" value={draft.pointsDeCompetence} onChange={(event) => patchDraft({ pointsDeCompetence: Number(event.target.value) })} /></label>
                      <label>Bonus de blessures<input type="number" min="0" step="1" value={draft.bonusPointsDeBlessures} onChange={(event) => patchDraft({ bonusPointsDeBlessures: Number(event.target.value) })} /></label>
                    </div>

                    <div className="enemy-attributes-grid">
                      {ATTRIBUTE_FIELDS.map(([field, label]) => <label key={field}>{label}
                        <input type="number" min="0" step="1" value={draft[field]} onChange={(event) => patchDraft({ [field]: Number(event.target.value) })} />
                      </label>)}
                    </div>

                    <fieldset className="enemy-editor-fieldset">
                      <legend>Compétences</legend>
                      {skills.map((skill) => {
                        const level = draft.competences.find((entry) => entry.competence === skill)?.valeur ?? 0
                        return <label key={skill}>{skill}<input type="number" min="0" step="1" value={level} onChange={(event) => updateSkill(skill, Number(event.target.value))} /></label>
                      })}
                    </fieldset>

                    <div className="enemy-form-grid">
                      <label>Arme principale
                        <select value={itemId(draft.armes.find((weapon) => weapon.emplacement === 'principale')?.snapshot)} onChange={(event) => updateWeaponSelection('principale', event.target.value)}>
                          <option value="">Aucune</option>
                          {weapons.map((weapon) => <option key={weapon.id} value={weapon.id}>{weapon.nom}</option>)}
                        </select>
                      </label>
                      <label>Arme de Mêlée / CàC
                        <select value={itemId(draft.armes.find((weapon) => weapon.emplacement === 'secondaire')?.snapshot)} onChange={(event) => updateWeaponSelection('secondaire', event.target.value)}>
                          <option value="">Aucune</option>
                          {weapons.filter((weapon) => weapon.categorie === 'melee').map((weapon) => <option key={weapon.id} value={weapon.id}>{weapon.nom}</option>)}
                        </select>
                      </label>
                      <label>Ensemble d’armure
                        <select value={itemId(draft.equipement.ensembleArmure)} onChange={(event) => updateArmorSet(event.target.value)}>
                          <option value="">Aucun</option>
                          {armorSets.map((set) => <option key={set.id} value={set.id}>{set.nom}</option>)}
                        </select>
                      </label>
                    </div>

                    <label className="enemy-notes-label">Notes<textarea rows={4} value={draft.notes} onChange={(event) => patchDraft({ notes: event.target.value })} /></label>
                    <div className="enemy-editor-actions">
                      <button type="button" className="ss-btn ss-btn-primary" onClick={() => saveDraft(enemy.id)} disabled={busy}>Enregistrer</button>
                      <button type="button" className="ss-btn ss-btn-outline" onClick={() => { setEditingId(null); setDraft(null) }} disabled={busy}>Annuler</button>
                    </div>
                  </div>}
                </article>
                )
              })}
            </div>}
          </>
        )}
      </section>
    </div>
  )
}