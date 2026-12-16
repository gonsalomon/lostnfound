interface Environment {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
  VITE_MAP_STYLE_URL?: string
}

export interface RuntimeConfig {
  supabaseUrl: string
  supabasePublishableKey: string
  mapStyleUrl: string
}

export type RuntimeConfigResult =
  | { status: 'ready'; config: RuntimeConfig }
  | { status: 'invalid'; errors: string[] }

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function readRuntimeConfig(environment: Environment): RuntimeConfigResult {
  const supabaseUrl = environment.VITE_SUPABASE_URL?.trim()
  const supabasePublishableKey = environment.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  const mapStyleUrl = environment.VITE_MAP_STYLE_URL?.trim()
  const errors: string[] = []

  if (!supabaseUrl) {
    errors.push('VITE_SUPABASE_URL is required.')
  } else if (!isHttpUrl(supabaseUrl)) {
    errors.push('VITE_SUPABASE_URL must be a valid HTTP or HTTPS URL.')
  }

  if (!supabasePublishableKey) {
    errors.push('VITE_SUPABASE_PUBLISHABLE_KEY is required.')
  }

  if (!mapStyleUrl) {
    errors.push('VITE_MAP_STYLE_URL is required.')
  } else if (!isHttpUrl(mapStyleUrl)) {
    errors.push('VITE_MAP_STYLE_URL must be a valid HTTP or HTTPS URL.')
  }

  if (errors.length > 0 || !supabaseUrl || !supabasePublishableKey || !mapStyleUrl) {
    return { status: 'invalid', errors }
  }

  return {
    status: 'ready',
    config: {
      supabaseUrl,
      supabasePublishableKey,
      mapStyleUrl,
    },
  }
}
