import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useMap } from 'react-map-gl/maplibre'
import { searchCities, type CitySearchResult } from './city-search'
import { CITY_FOCUS_ZOOM } from './map-location'

export default function CitySearchControl() {
  const { current: map } = useMap()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<CitySearchResult[]>([])
  const [selectedCity, setSelectedCity] = useState('Tandil, Provincia de Buenos Aires, Argentina')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const currentSearch = useRef<AbortController | null>(null)

  useEffect(() => () => currentSearch.current?.abort(), [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    event.stopPropagation()
    currentSearch.current?.abort()

    const controller = new AbortController()
    currentSearch.current = controller
    setResults([])
    setErrorMessage('')
    setIsSearching(true)

    try {
      const cities = await searchCities(query, controller.signal)
      if (currentSearch.current === controller) {
        setResults(cities)
        if (cities.length === 0) {
          setErrorMessage('No se encontraron ciudades coincidentes. Prueba agregar el nombre del país.')
        }
      }
    } catch (error) {
      if (currentSearch.current === controller && !controller.signal.aborted) {
        setErrorMessage(error instanceof Error ? error.message : 'La búsqueda de ciudades falló. Inténtalo de nuevo.')
      }
    } finally {
      if (currentSearch.current === controller) {
        currentSearch.current = null
        setIsSearching(false)
      }
    }
  }

  function chooseCity(city: CitySearchResult) {
    map?.flyTo({
      center: [city.longitude, city.latitude],
      zoom: CITY_FOCUS_ZOOM,
      duration: 1200,
    })
    setSelectedCity(city.label)
    setResults([])
    setErrorMessage('')
  }

  return (
    <div className="city-search-control" onClick={(event) => event.stopPropagation()}>
      <form className="city-search-form" onSubmit={handleSubmit}>
        <label htmlFor="city-search">Ir a una ciudad</label>
        <div className="city-search-input-row">
          <input
            id="city-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setResults([])
              setErrorMessage('')
            }}
            placeholder="ej. Tandil, Argentina"
            autoComplete="off"
          />
          <button type="submit" disabled={isSearching}>
            {isSearching ? 'Buscando…' : 'Buscar'}
          </button>
        </div>
      </form>
      <p className="city-search-current" role="status">Centrado cerca de {selectedCity}</p>
      {errorMessage && <p className="city-search-error" role="alert">{errorMessage}</p>}
      {results.length > 0 && (
        <ul className="city-search-results" aria-label="Resultados de búsqueda de ciudades">
          {results.map((city) => (
            <li key={`${city.label}:${city.longitude}:${city.latitude}`}>
              <button type="button" onClick={() => chooseCity(city)}>
                {city.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
