import { useEffect, useState } from 'react'
import { Layer, Marker, Popup, Source } from 'react-map-gl/maplibre'
import type { AppSupabaseClient } from './AuthApp'
import type { Report, ReportType } from './database.types'
import MapCanvas from './MapCanvas'
import CitySearchControl from './CitySearchControl'
import ReportDraftForm from './ReportDraftForm'
import { createLostRadiusFeatures } from './report-geometry'
import type { ReportDraftValues } from './report-validation'
import { saveReport } from './save-report'
import { deleteReport, isReportAdmin } from './moderation'

const reportColumns = 'id,report_type,title,description,latitude,longitude,radius_m,photo_path,creator_id,created_at'

function ReportPopup({ client, report, isAdmin, onClose, onDeleted }: {
  client: AppSupabaseClient
  report: Report
  isAdmin: boolean
  onClose: () => void
  onDeleted: (report: Report) => Promise<void>
}) {
  const [photoUrl, setPhotoUrl] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDelete() {
    if (!window.confirm(`¿Eliminar el reporte "${report.title}"? Esta acción no se puede deshacer.`)) {
      return
    }

    setDeleteError('')
    setIsDeleting(true)
    try {
      await onDeleted(report)
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'No se pudo eliminar el reporte.')
    } finally {
      setIsDeleting(false)
    }
  }

  useEffect(() => {
    let active = true
    setPhotoUrl('')
    setPhotoError('')

    if (report.photo_path) {
      void client.storage
        .from('report-photos')
        .createSignedUrl(report.photo_path, 3600)
        .then(({ data, error }) => {
          if (!active) {
            return
          }
          if (error) {
            setPhotoError(error.message)
          } else {
            setPhotoUrl(data.signedUrl)
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setPhotoError(error instanceof Error ? error.message : 'No se pudo cargar la foto.')
          }
        })
    }

    return () => {
      active = false
    }
  }, [client, report.photo_path])

  return (
    <Popup
      longitude={report.longitude}
      latitude={report.latitude}
      anchor="top"
      closeButton
      closeOnClick={false}
      onClose={onClose}
      maxWidth="20rem"
    >
      <article className="report-popup">
        <p className={`report-type report-type-${report.report_type}`}>
          {report.report_type === 'lost' ? 'Objeto perdido' : 'Objeto encontrado'}
        </p>
        <h2>{report.title}</h2>
        <p>{report.description}</p>
        {report.photo_path && !photoUrl && !photoError && (
          <p role="status">Cargando foto…</p>
        )}
        {photoUrl && <img className="report-photo" src={photoUrl} alt={report.title} />}
        {photoError && <p className="form-message form-error" role="alert">Foto no disponible: {photoError}</p>}
        {deleteError && <p className="form-message form-error" role="alert">{deleteError}</p>}
        {isAdmin && (
          <button
            type="button"
            className="secondary-button"
            disabled={isDeleting}
            onClick={() => void handleDelete()}
          >
            {isDeleting ? 'Eliminando…' : 'Eliminar reporte'}
          </button>
        )}
      </article>
    </Popup>
  )
}

export default function ReportMap({ client, mapStyleUrl, userId }: {
  client: AppSupabaseClient
  mapStyleUrl: string
  userId: string
}) {
  const [reports, setReports] = useState<Report[]>([])
  const [selectedReport, setSelectedReport] = useState<Report | null>(null)
  const [creationMode, setCreationMode] = useState<ReportType | null>(null)
  const [draft, setDraft] = useState<(ReportDraftValues & { id: 'draft' }) | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [moderationMessage, setModerationMessage] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const radiusFeatures = createLostRadiusFeatures(draft ? [...reports, draft] : reports)

  function selectMapPoint(point: { longitude: number; latitude: number }) {
    if (!creationMode) {
      return
    }

    setSelectedReport(null)
    setDraft({
      id: 'draft',
      report_type: creationMode,
      latitude: point.latitude,
      longitude: point.longitude,
      radius_m: creationMode === 'lost' ? 250 : null,
      title: '',
      description: '',
      photo: null,
    })
  }

  function toggleCreationMode(reportType: ReportType) {
    setSelectedReport(null)
    setDraft(null)
    setCreationMode((current) => current === reportType ? null : reportType)
  }

  async function submitDraft(reportDraft: ReportDraftValues) {
    const savedReport = await saveReport(client, userId, reportDraft)
    setReports((currentReports) => [savedReport, ...currentReports])
    setSelectedReport(savedReport)
    setDraft(null)
    setCreationMode(null)
  }

  async function handleDeletedReport(report: Report) {
    const result = await deleteReport(client, report)
    setReports((currentReports) => currentReports.filter((currentReport) => currentReport.id !== report.id))
    setSelectedReport(null)
    if (result.photoError) {
      setModerationMessage(`El reporte fue eliminado, pero no se pudo eliminar la foto: ${result.photoError}`)
    } else {
      setModerationMessage('Reporte eliminado correctamente.')
    }
  }

  useEffect(() => {
    let active = true
    void isReportAdmin(client)
      .then((admin) => {
        if (active) {
          setIsAdmin(admin)
        }
      })
      .catch(() => {
        if (active) {
          setIsAdmin(false)
        }
      })
    return () => {
      active = false
    }
  }, [client])

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setErrorMessage('')

    async function loadReports() {
      try {
        const { data, error } = await client
          .from('reports')
          .select(reportColumns)
          .order('created_at', { ascending: false })

        if (!active) {
          return
        }
        if (error) {
          setErrorMessage(error.message)
        } else {
          setReports(data ?? [])
        }
      } catch (error) {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : 'No se pudieron cargar los reportes.')
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadReports()

    return () => {
      active = false
    }
  }, [client, refreshKey])

  return (
    <section className="report-map">
      <div className="report-mode-controls" role="group" aria-label="Elegir tipo de reporte">
        <span>Elige un tipo de reporte y luego selecciona un punto en el mapa.</span>
        <button
          type="button"
          className={`mode-button mode-button-lost${creationMode === 'lost' ? ' is-active' : ''}`}
          aria-pressed={creationMode === 'lost'}
          onClick={() => toggleCreationMode('lost')}
        >
          Agregar objeto perdido
        </button>
        <button
          type="button"
          className={`mode-button mode-button-found${creationMode === 'found' ? ' is-active' : ''}`}
          aria-pressed={creationMode === 'found'}
          onClick={() => toggleCreationMode('found')}
        >
          Agregar objeto encontrado
        </button>
      </div>
      <MapCanvas mapStyleUrl={mapStyleUrl} onClick={selectMapPoint}>
        <CitySearchControl />
        <Source id="lost-report-radius" type="geojson" data={radiusFeatures}>
          <Layer
            id="lost-report-radius-fill"
            type="fill"
            paint={{ 'fill-color': '#d87946', 'fill-opacity': 0.18 }}
          />
          <Layer
            id="lost-report-radius-outline"
            type="line"
            paint={{ 'line-color': '#b9572b', 'line-width': 2, 'line-opacity': 0.8 }}
          />
        </Source>
        {reports.map((report) => (
          <Marker
            key={report.id}
            longitude={report.longitude}
            latitude={report.latitude}
            anchor="bottom"
            onClick={(event) => {
              event.originalEvent.stopPropagation()
              setDraft(null)
              setSelectedReport(report)
            }}
          >
            <button
              type="button"
              className={`report-marker report-marker-${report.report_type}`}
              aria-label={`Ver reporte de ${report.report_type === 'lost' ? 'objeto perdido' : 'objeto encontrado'}: ${report.title}`}
            >
              <span className="report-marker-content" aria-hidden="true">
                {report.report_type === 'lost' ? '?' : '!'}
              </span>
            </button>
          </Marker>
        ))}
        {draft && (
          <>
            <Marker
              longitude={draft.longitude}
              latitude={draft.latitude}
              anchor="bottom"
            >
              <span
                className={`report-marker report-marker-preview report-marker-${draft.report_type}`}
                aria-label={`Vista previa de la ubicación del reporte de ${draft.report_type === 'lost' ? 'objeto perdido' : 'objeto encontrado'}`}
              >
                <span className="report-marker-content" aria-hidden="true">
                  {draft.report_type === 'lost' ? '?' : '!'}
                </span>
              </span>
            </Marker>
            <Popup
              longitude={draft.longitude}
              latitude={draft.latitude}
              anchor="top"
              closeButton
              closeOnClick={false}
              onClose={() => setDraft(null)}
              maxWidth="22rem"
            >
              <ReportDraftForm
                draft={draft}
                onChange={(nextDraft) => setDraft({ ...nextDraft, id: 'draft' })}
                onSubmit={submitDraft}
                onCancel={() => setDraft(null)}
              />
            </Popup>
          </>
        )}
        {selectedReport && (
          <ReportPopup
            client={client}
            report={selectedReport}
            isAdmin={isAdmin}
            onClose={() => setSelectedReport(null)}
            onDeleted={handleDeletedReport}
          />
        )}
      </MapCanvas>
      <div className="report-map-status">
        {moderationMessage && <p role="status">{moderationMessage}</p>}
        {isLoading && <p role="status">Cargando reportes…</p>}
        {!isLoading && !errorMessage && (
          <p role="status">{reports.length} {reports.length === 1 ? 'reporte' : 'reportes'}</p>
        )}
        {errorMessage && (
          <div className="report-load-error" role="alert">
            <p>No se pudieron cargar los reportes: {errorMessage}</p>
            <button type="button" className="text-button" onClick={() => setRefreshKey((key) => key + 1)}>
              Intentar de nuevo
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
