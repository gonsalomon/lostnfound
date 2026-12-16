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
      setErrors([error instanceof Error ? error.message : 'The report could not be submitted. Please try again.'])
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="draft-report-form" onSubmit={handleSubmit} noValidate>
      <p className={`report-type report-type-${draft.report_type}`}>
        {draft.report_type === 'lost' ? 'Lost item' : 'Found item'}
      </p>
      <h2>{draft.report_type === 'lost' ? 'Report a lost item' : 'Report a found item'}</h2>
      <label>
        Title
        <input
          value={draft.title}
          onChange={(event) => onChange({ ...draft, title: event.target.value })}
          placeholder="What item?"
          autoComplete="off"
        />
      </label>
      <label>
        Description
        <textarea
          value={draft.description}
          onChange={(event) => onChange({ ...draft, description: event.target.value })}
          placeholder="Add helpful details"
          rows={3}
        />
      </label>
      {draft.report_type === 'lost' && (
        <label>
          Uncertainty radius (meters)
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
            Estimate circle: {draft.radius_m && draft.radius_m > 0 ? `${draft.radius_m} m` : 'enter a positive radius'}
          </span>
        </label>
      )}
      <label>
        Photo (optional)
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
            Remove
          </button>
        </p>
      )}
      {errors.length > 0 && (
        <ul className="form-message form-error validation-errors" role="alert">
          {errors.map((error) => <li key={error}>{error}</li>)}
        </ul>
      )}
      <div className="draft-form-actions">
        <button type="button" className="secondary-button" onClick={onCancel}>Cancel</button>
        <button type="submit" className="primary-button" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Create report'}
        </button>
      </div>
    </form>
  )
}
