import { useState, type FormEvent } from 'react'
import type { ReportDraftValues } from './report-validation'
import { validateReportDraft } from './report-validation'

interface ReportDraftFormProps {
  draft: ReportDraftValues
  onChange: (draft: ReportDraftValues) => void
  onSubmit: (draft: ReportDraftValues) => Promise<void>
  onCancel: () => void
}

export default function ReportDraftForm({ draft, onChange, onSubmit, onCancel }: ReportDraftFormProps) {
  const [errors, setErrors] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validationErrors = validateReportDraft(draft)
    setErrors(validationErrors)
    if (validationErrors.length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      await onSubmit(draft)
    } catch (error) {
      setErrors([error instanceof Error ? error.message : 'No se pudo enviar el reporte. Inténtalo de nuevo.'])
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="draft-report-form" onSubmit={handleSubmit} noValidate>
      <p className={`report-type report-type-${draft.report_type}`}>
        {draft.report_type === 'lost' ? 'Objeto perdido' : 'Objeto encontrado'}
      </p>
      <h2>{draft.report_type === 'lost' ? 'Reportar un objeto perdido' : 'Reportar un objeto encontrado'}</h2>
      <label>
        Título
        <input
          value={draft.title}
          onChange={(event) => onChange({ ...draft, title: event.target.value })}
          placeholder="¿Qué objeto?"
          autoComplete="off"
        />
      </label>
      <label>
        Descripción
        <textarea
          value={draft.description}
          onChange={(event) => onChange({ ...draft, description: event.target.value })}
          placeholder="Agrega detalles útiles"
          rows={3}
        />
      </label>
      {draft.report_type === 'lost' && (
        <label>
          Radio de incertidumbre (metros)
          <input
            type="number"
            min="1"
            step="1"
            value={draft.radius_m ?? ''}
            onChange={(event) => {
              const radius = event.target.valueAsNumber
              onChange({ ...draft, radius_m: Number.isFinite(radius) ? radius : null })
            }}
          />
          <span className="radius-summary">
            Círculo estimado: {draft.radius_m && draft.radius_m > 0 ? `${draft.radius_m} m` : 'ingresa un radio positivo'}
          </span>
        </label>
      )}
      <label>
        Foto (opcional)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => onChange({ ...draft, photo: event.target.files?.[0] ?? null })}
        />
      </label>
      {draft.photo && (
        <p className="selected-photo">
          {draft.photo.name}
          <button type="button" className="text-button" onClick={() => onChange({ ...draft, photo: null })}>
            Eliminar
          </button>
        </p>
      )}
      {errors.length > 0 && (
        <ul className="form-message form-error validation-errors" role="alert">
          {errors.map((error) => <li key={error}>{error}</li>)}
        </ul>
      )}
      <div className="draft-form-actions">
        <button type="button" className="secondary-button" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="primary-button" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Crear reporte'}
        </button>
      </div>
    </form>
  )
}
