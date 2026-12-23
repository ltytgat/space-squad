import type { CollectionConfig } from 'payload'
import type { User } from '@/payload-types'

export const RulesDevlogs: CollectionConfig = {
  slug: 'rules-devlogs',
  labels: {
    singular: 'Version des règles',
    plural: 'Versions des règles',
  },
  admin: {
    useAsTitle: 'version',
    defaultColumns: ['version', 'updatedAt'],
    group: 'Administration',
    description: 'Historique des modifications des règles de Space Squad.',
  },
  access: {
    read: () => true,
    create: ({ req }) => (req.user as User | null)?.role === 'admin',
    update: ({ req }) => (req.user as User | null)?.role === 'admin',
    delete: ({ req }) => (req.user as User | null)?.role === 'admin',
  },
  fields: [
    {
      name: 'version',
      type: 'text',
      required: true,
      unique: true,
      label: 'Version',
    },
    {
      name: 'changes',
      type: 'array',
      minRows: 1,
      required: true,
      label: 'Modifications',
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
          label: 'Titre',
        },
        {
          name: 'type',
          type: 'select',
          required: true,
          label: 'Type',
          options: [
            { label: 'Ajout', value: 'ajout' },
            { label: 'Modification', value: 'modification' },
            { label: 'Suppression', value: 'suppression' },
          ],
        },
        {
          name: 'description',
          type: 'textarea',
          required: true,
          label: 'Description',
        },
      ],
    },
    {
      name: 'tableau',
      type: 'textarea',
      label: 'Tableau',
      admin: {
        description: 'Indiquez les tableaux concernés pour afficher le lien de téléchargement du ZIP.',
        rows: 3,
      },
    },
  ],
}