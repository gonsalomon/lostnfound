export interface CitySearchResult {
  label: string
  longitude: number
  latitude: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function getString(properties: Record<string, unknown>, key: string): string | undefined {
  const value = properties[key]
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function toCitySearchResult(feature: unknown): CitySearchResult | null {
  if (!isRecord(feature) || !isRecord(feature.geometry) || !isRecord(feature.properties)) {
    return null
  }

  const coordinates = feature.geometry.coordinates
  if (!Array.isArray(coordinates) || typeof coordinates[0] !== 'number' || typeof coordinates[1] !== 'number') {
    return null
  }

  const [longitude, latitude] = coordinates
  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
    return null
  }

  const properties = feature.properties
  const primaryName = getString(properties, 'name')
    ?? getString(properties, 'city')
    ?? getString(properties, 'locality')
    ?? getString(properties, 'town')
  if (!primaryName) {
    return null
  }

  const labelParts = [
    primaryName,
    getString(properties, 'city'),
    getString(properties, 'state'),
    getString(properties, 'country'),
  ].filter((part, index, parts): part is string => (
    part !== undefined && parts.findIndex((candidate) => candidate?.toLowerCase() === part.toLowerCase()) === index
  ))

  return {
    label: labelParts.join(', '),
    longitude,
    latitude,
  }
}

export async function searchCities(
  query: string,
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<CitySearchResult[]> {
  const normalizedQuery = query.trim()
  if (!normalizedQuery) {
    throw new Error('Enter a city name to search.')
  }

  const url = new URL('https://photon.komoot.io/api/')
  url.searchParams.set('q', normalizedQuery)
  url.searchParams.set('limit', '5')

  const response = await fetcher(url, {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) {
    throw new Error(`City search is unavailable (HTTP ${response.status}). Try again later.`)
  }

  const payload: unknown = await response.json()
  if (!isRecord(payload) || !Array.isArray(payload.features)) {
    throw new Error('City search returned an invalid response.')
  }

  return payload.features.flatMap((feature) => {
    const result = toCitySearchResult(feature)
    return result ? [result] : []
  })
}
