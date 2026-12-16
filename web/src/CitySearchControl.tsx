import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useMap } from 'react-map-gl/maplibre'
import { searchCities, type CitySearchResult } from './city-search'
import { CITY_FOCUS_ZOOM } from './map-location'

export default function CitySearchControl() {
  const { current: map } = useMap()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<CitySearchResult[]>([])
  const [selectedCity, setSelectedCity] = useState('Tandil, Buenos Aires Province, Argentina')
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
          setErrorMessage('No matching cities found. Try adding the country name.')
        }
      }
    } catch (error) {
      if (currentSearch.current === controller && !controller.signal.aborted) {
        setErrorMessage(error instanceof Error ? error.message : 'City search failed. Please try again.')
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
        <label htmlFor="city-search">Go to a city</label>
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
            placeholder="e.g. Tandil, Argentina"
            autoComplete="off"
          />
          <button type="submit" disabled={isSearching}>
            {isSearching ? 'Searching…' : 'Search'}
          </button>
        </div>
      </form>
      <p className="city-search-current" role="status">Centered near {selectedCity}</p>
      {errorMessage && <p className="city-search-error" role="alert">{errorMessage}</p>}
      {results.length > 0 && (
        <ul className="city-search-results" aria-label="City search results">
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
