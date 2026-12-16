import type { Feature, FeatureCollection, Polygon } from 'geojson'
import type { Report } from './database.types'

type RadiusReport = Pick<Report, 'id' | 'report_type' | 'latitude' | 'longitude' | 'radius_m'>

const EARTH_RADIUS_METERS = 6_371_008.8
const CIRCLE_STEPS = 64

function destination(latitude: number, longitude: number, distance: number, bearing: number): [number, number] {
  const angularDistance = distance / EARTH_RADIUS_METERS
  const bearingRadians = (bearing * Math.PI) / 180
  const latitudeRadians = (latitude * Math.PI) / 180
  const longitudeRadians = (longitude * Math.PI) / 180

  const destinationLatitude = Math.asin(
    Math.sin(latitudeRadians) * Math.cos(angularDistance)
      + Math.cos(latitudeRadians) * Math.sin(angularDistance) * Math.cos(bearingRadians),
  )
  const destinationLongitude = longitudeRadians + Math.atan2(
    Math.sin(bearingRadians) * Math.sin(angularDistance) * Math.cos(latitudeRadians),
    Math.cos(angularDistance) - Math.sin(latitudeRadians) * Math.sin(destinationLatitude),
  )
  const longitudeDegrees = ((destinationLongitude * 180 / Math.PI + 540) % 360) - 180

  return [longitudeDegrees, destinationLatitude * 180 / Math.PI]
}

export function createLostRadiusFeatures(reports: readonly RadiusReport[]): FeatureCollection<Polygon, { reportId: string }> {
  const features: Feature<Polygon, { reportId: string }>[] = []
  for (const report of reports) {
    const radius = report.radius_m
    if (report.report_type !== 'lost' || radius === null || radius <= 0) {
      continue
    }

    const ring: [number, number][] = Array.from({ length: CIRCLE_STEPS + 1 }, (_, step) => (
      destination(report.latitude, report.longitude, radius, (step * 360) / CIRCLE_STEPS)
    ))

    features.push({
      type: 'Feature',
      properties: { reportId: report.id },
      geometry: { type: 'Polygon', coordinates: [ring] },
    })
  }

  return { type: 'FeatureCollection', features }
}
