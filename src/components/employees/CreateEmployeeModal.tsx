import { useTranslation } from 'react-i18next'
import { UserPlus } from 'lucide-react'
import type { Role } from '../../types/database'
import { FormModal } from '../ui/FormModal'
import { CreateEmployeeForm } from './CreateEmployeeForm'

interface CreateEmployeeModalProps {
  roles: Role[]
  onClose: () => void
  onSuccess: () => void
}

export function CreateEmployeeModal({ roles, onClose, onSuccess }: CreateEmployeeModalProps) {
  const { t } = useTranslation()

  return (
    <FormModal
      title={t('employees.createTitle')}
      subtitle={t('employees.createSubtitle')}
      icon={UserPlus}
      onClose={onClose}
      maxWidth="lg"
    >
      <CreateEmployeeForm
        roles={roles}
        layout="modal"
        onCancel={onClose}
        onSuccess={() => {
          onSuccess()
          onClose()
        }}
      />
    </FormModal>
  )
}
