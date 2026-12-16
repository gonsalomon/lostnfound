import assert from 'node:assert/strict'
import test from 'node:test'
import { searchCities } from '../src/city-search.ts'

test('city search queries Photon and returns valid labeled locations', async () => {
  let requestedUrl
  const results = await searchCities(' Tandil, Argentina ', undefined, async (url, options) => {
    requestedUrl = new URL(url)
    assert.equal(options.headers.Accept, 'application/json')
    return new Response(JSON.stringify({
      features: [
        {
          geometry: { coordinates: [-59.1332, -37.3217] },
          properties: { name: 'Tandil', state: 'Buenos Aires Province', country: 'Argentina' },
        },
        {
          geometry: { coordinates: [200, 0] },
          properties: { name: 'Invalid coordinate' },
        },
        {
          geometry: { coordinates: [0, 0] },
          properties: {},
        },
      ],
    }), { status: 200 })
  })

  assert.equal(requestedUrl.origin, 'https://photon.komoot.io')
  assert.equal(requestedUrl.searchParams.get('q'), 'Tandil, Argentina')
  assert.equal(requestedUrl.searchParams.get('limit'), '5')
  assert.deepEqual(results, [{
    label: 'Tandil, Buenos Aires Province, Argentina',
    longitude: -59.1332,
    latitude: -37.3217,
  }])
})

test('city search surfaces HTTP failures and rejects empty queries', async () => {
  await assert.rejects(searchCities('Tandil', undefined, async () => (
    new Response('', { status: 503 })
  )), /HTTP 503/)
  await assert.rejects(searchCities('   ', undefined, async () => {
    throw new Error('fetch should not be called for an empty query')
  }), /Ingresa el nombre de una ciudad/)
})
