import { useState, type ReactNode } from 'react'
import Map from 'react-map-gl/maplibre'
import mapLibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { DEFAULT_CITY_VIEW } from './map-location'

interface MapCanvasProps {
  mapStyleUrl: string
  onClick?: (point: { longitude: number; latitude: number }) => void
  children?: ReactNode
}

export default function MapCanvas({ mapStyleUrl, onClick, children }: MapCanvasProps) {
  const [mapError, setMapError] = useState('')
  const [isLoaded, setIsLoaded] = useState(false)

  return (
    <section className="map-frame" aria-label="Mapa de objetos perdidos y encontrados">
      <Map
        initialViewState={DEFAULT_CITY_VIEW}
        mapStyle={mapStyleUrl}
        workerUrl={mapLibreWorkerUrl}
        attributionControl={{ compact: true }}
        onClick={(event) => onClick?.({ longitude: event.lngLat.lng, latitude: event.lngLat.lat })}
        onLoad={() => {
          setMapError('')
          setIsLoaded(true)
        }}
        onError={(event) => {
          setMapError(event.error.message)
          setIsLoaded(false)
        }}
      >
        {children}
      </Map>
      {!isLoaded && !mapError && (
        <div className="map-status" role="status">Cargando el mapa…</div>
      )}
      {mapError && (
        <div className="map-status map-error" role="alert">
          No se pudo cargar el mapa. Revisa la URL del estilo del mapa y tu conexión.
          <span>{mapError}</span>
        </div>
      )}
    </section>
  )
}
