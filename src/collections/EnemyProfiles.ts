import type { CollectionConfig } from 'payload'
import type { User } from '@/payload-types'
import {
  ENEMY_SPECIES,
  ENEMY_WEAPON_CATEGORIES,
  ENEMY_WEAPON_DAMAGE_TYPES,
  validateEnemyEquipmentRanges,
  validateEnemySpecies,
} from '@/lib/enemyProfileValidation'

const isAdmin = ({ req }: { req: { user?: unknown } }) => (req.user as User | null)?.role === 'admin'

export const EnemyProfiles: CollectionConfig = {
  slug: 'enemy-profiles',
  labels: { singular: 'Profil ennemi', plural: 'Profils ennemis' },
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['nom', 'type', 'specialisation', 'actif'],
    group: 'Jeu de Rôle',
    hidden: true,
  },
  access: {
    admin: isAdmin,
    read: isAdmin,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'nom', type: 'text', required: true, label: 'Nom', admin: { width: '50%' } },
        {
          name: 'type',
          type: 'text',
          required: true,
          label: 'Type',
          admin: {
            width: '50%',
            description: 'Libellé descriptif affiché avec le profil et l’ennemi; il ne modifie pas les règles de génération.',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'specialisation',
          type: 'relationship',
          relationTo: 'enemy-specializations',
          required: true,
          label: 'Spécialité',
          admin: { width: '50%' },
        },
        {
          name: 'actif',
          type: 'checkbox',
          defaultValue: true,
          label: 'Actif',
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'especesAutorisees',
      type: 'select',
      hasMany: true,
      required: true,
      defaultValue: ['Humain'],
      label: 'Espèces autorisées',
      enumName: 'enemy_profile_species',
      options: [...ENEMY_SPECIES],
      validate: validateEnemySpecies,
    },
    {
      name: 'equipementParRang',
      type: 'array',
      maxRows: 10,
      label: 'Équipement disponible par plage de rangs',
      admin: { description: 'Chaque plage va de 1 à 10. Les listes peuvent rester vides pour ne fournir aucun objet.' },
      validate: validateEnemyEquipmentRanges,
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'rangMin',
              type: 'number',
              required: true,
              min: 1,
              max: 10,
              label: 'Rang minimum',
              admin: { width: '50%' },
              validate: (value: unknown) =>
                (typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= 10)
                || 'Le rang minimum doit être un entier de 1 à 10.',
            },
            {
              name: 'rangMax',
              type: 'number',
              required: true,
              min: 1,
              max: 10,
              label: 'Rang maximum',
              admin: { width: '50%' },
              validate: (value: unknown) =>
                (typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= 10)
                || 'Le rang maximum doit être un entier de 1 à 10.',
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'categoriesArmes',
              type: 'select',
              hasMany: true,
              label: 'Catégories d’armes principales',
              enumName: 'enemy_profile_weapon_category',
              options: [...ENEMY_WEAPON_CATEGORIES],
              admin: { width: '50%' },
            },
            {
              name: 'typesDegats',
              type: 'select',
              hasMany: true,
              label: 'Types de dégâts',
              enumName: 'enemy_profile_damage_type',
              options: [...ENEMY_WEAPON_DAMAGE_TYPES],
              admin: { width: '50%' },
            },
          ],
        },
        {
          name: 'ensemblesArmure',
          type: 'relationship',
          relationTo: 'armor-sets',
          hasMany: true,
          label: 'Ensembles d’armure',
          admin: { description: 'Le bouclier est calculé à partir des pièces de l’ensemble équipé.' },
        },
      ],
    },
  ],
}