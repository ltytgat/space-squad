import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import { APIError } from 'payload'
import type { User } from '@/payload-types'
import { isMJMode } from '@/lib/activeMode'
import { ENEMY_SKILLS, ENEMY_SPECIES } from '@/lib/enemyProfileValidation'

const isAdmin = ({ req }: { req: { user?: unknown } }) => (req.user as User | null)?.role === 'admin'

async function hasMJAccess(user: User | null | undefined): Promise<boolean> {
  return user?.role === 'admin' || (!!user && await isMJMode(user))
}

async function ownerAccess({ req }: { req: { user?: unknown } }) {
  const user = req.user as User | null
  if (!user || !await hasMJAccess(user)) return false
  if (user.role === 'admin') return true
  return { owner: { equals: user.id } }
}

const enforceEnemyOwner: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const user = req.user as User | null
  const owner = Object.prototype.hasOwnProperty.call(data, 'owner') ? data.owner : originalDoc?.owner
  const ownerId = owner && typeof owner === 'object' ? (owner as { id?: unknown }).id : owner
  if (!user || (user.role !== 'admin' && String(ownerId) !== String(user.id))) {
    throw new APIError('Une fiche ennemie ne peut être enregistrée que par son propriétaire.', 403)
  }
  return data
}

export const Enemies: CollectionConfig = {
  slug: 'enemies',
  labels: { singular: 'Ennemi', plural: 'Ennemis' },
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['nom', 'rang', 'owner', 'masque'],
    group: 'Jeu de Rôle',
  },
  access: {
    admin: isAdmin,
    read: ownerAccess,
    create: async ({ req }) => hasMJAccess(req.user as User | null),
    update: ownerAccess,
    delete: ownerAccess,
  },
  hooks: { beforeChange: [enforceEnemyOwner] },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'owner', type: 'relationship', relationTo: 'users', required: true, label: 'Propriétaire', admin: { width: '50%' } },
        { name: 'nom', type: 'text', required: true, label: 'Nom', admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'profilNom', type: 'text', required: true, label: 'Profil source (snapshot)', admin: { width: '33%' } },
        { name: 'type', type: 'text', required: true, label: 'Type', admin: { width: '33%' } },
        { name: 'specialisation', type: 'text', required: true, label: 'Spécialité (snapshot)', admin: { width: '34%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'rang',
          type: 'number',
          required: true,
          min: 1,
          max: 10,
          label: 'Rang',
          admin: { width: '33%' },
          validate: (value: unknown) =>
            (typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= 10)
            || 'Le rang doit être un entier de 1 à 10.',
        },
        {
          name: 'origine',
          type: 'select',
          required: true,
          label: 'Espèce',
          enumName: 'enemy_sheet_origin',
          options: [...ENEMY_SPECIES],
          admin: { width: '33%' },
        },
        { name: 'pbMaximum', type: 'number', required: true, min: 0, label: 'PB maximum', admin: { width: '34%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'pointsDeRang', type: 'number', required: true, min: 0, label: 'Points de rang' },
        { name: 'pointsDeCompetence', type: 'number', required: true, min: 0, label: 'Points de compétence restants' },
        { name: 'bonusPointsDeBlessures', type: 'number', required: true, min: 0, label: 'Bonus de blessures' },
      ],
    },
    {
      type: 'collapsible',
      label: 'Caractéristiques',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'force', type: 'number', required: true, label: 'Force' },
            { name: 'habilite', type: 'number', required: true, label: 'Habilité' },
            { name: 'connaissances', type: 'number', required: true, label: 'Connaissances' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'culture', type: 'number', required: true, label: 'Culture' },
            { name: 'anticipation', type: 'number', required: true, label: 'Anticipation' },
            { name: 'perception', type: 'number', required: true, label: 'Perception' },
          ],
        },
      ],
    },
    {
      name: 'competences',
      type: 'array',
      label: 'Compétences',
      maxRows: ENEMY_SKILLS.length,
      fields: [
        { name: 'competence', type: 'select', required: true, label: 'Compétence', enumName: 'enemy_sheet_skill', options: [...ENEMY_SKILLS] },
        { name: 'valeur', type: 'number', required: true, min: 0, label: 'Niveau' },
      ],
    },
    {
      name: 'equipement',
      type: 'json',
      required: true,
      label: 'Équipement (snapshot)',
    },
    {
      name: 'armes',
      type: 'array',
      label: 'Armes (snapshot)',
      maxRows: 2,
      fields: [
        {
          name: 'emplacement',
          type: 'select',
          required: true,
          label: 'Emplacement',
          enumName: 'enemy_weapon_slot',
          options: [
            { label: 'Principale', value: 'principale' },
            { label: 'Mêlée / CàC', value: 'secondaire' },
          ],
        },
        { name: 'snapshot', type: 'json', required: true, label: 'Arme (snapshot)' },
      ],
    },
    { name: 'notes', type: 'textarea', label: 'Notes' },
    { name: 'masque', type: 'checkbox', defaultValue: false, label: 'Masqué' },
  ],
}