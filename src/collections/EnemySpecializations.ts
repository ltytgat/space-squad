import type { CollectionConfig } from 'payload'
import type { User } from '@/payload-types'
import {
  ENEMY_CHARACTERISTICS,
  ENEMY_SKILLS,
  validateEnemyCharacteristicPriority,
  validateEnemySkillPriority,
} from '@/lib/enemyProfileValidation'

const isAdmin = ({ req }: { req: { user?: unknown } }) => (req.user as User | null)?.role === 'admin'

export const EnemySpecializations: CollectionConfig = {
  slug: 'enemy-specializations',
  labels: { singular: 'Spécialité ennemie', plural: 'Spécialités ennemies' },
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['nom'],
    group: 'Jeu de Rôle',
  },
  access: {
    admin: isAdmin,
    read: isAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'nom',
      type: 'text',
      required: true,
      unique: true,
      label: 'Nom',
    },
    {
      name: 'prioriteCaracteristiques',
      type: 'array',
      required: true,
      minRows: ENEMY_CHARACTERISTICS.length,
      maxRows: ENEMY_CHARACTERISTICS.length,
      label: 'Priorité des caractéristiques',
      admin: { description: 'Ordonnez les six caractéristiques, de la plus prioritaire à la moins prioritaire.' },
      validate: validateEnemyCharacteristicPriority,
      fields: [
        {
          name: 'caracteristique',
          type: 'select',
          required: true,
          label: 'Caractéristique',
          enumName: 'enemy_specialization_attribute',
          options: [...ENEMY_CHARACTERISTICS],
        },
      ],
    },
    {
      name: 'prioriteCompetences',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: ENEMY_SKILLS.length,
      label: 'Ordre des compétences à améliorer',
      admin: { description: 'La liste est parcourue dans cet ordre; elle départage les compétences de même niveau.' },
      validate: validateEnemySkillPriority,
      fields: [
        {
          name: 'competence',
          type: 'select',
          required: true,
          label: 'Compétence',
          enumName: 'enemy_specialization_skill',
          options: [...ENEMY_SKILLS],
        },
      ],
    },
  ],
}