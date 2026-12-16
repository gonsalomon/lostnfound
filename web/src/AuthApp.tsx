import { useEffect, useState, type FormEvent } from 'react'
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import ReportMap from './ReportMap'
import type { Database } from './database.types'
import type { RuntimeConfig } from './config'
import { getAuthViewState } from './auth-state'

interface AuthAppProps {
  config: RuntimeConfig
}

export type AppSupabaseClient = SupabaseClient<Database>

let cachedClient: AppSupabaseClient | null = null
let cachedClientConfig = ''

function getSupabaseClient(config: RuntimeConfig): AppSupabaseClient {
  const configKey = JSON.stringify([config.supabaseUrl, config.supabasePublishableKey])
  if (!cachedClient || cachedClientConfig !== configKey) {
    cachedClient = createClient<Database>(config.supabaseUrl, config.supabasePublishableKey)
    cachedClientConfig = configKey
  }
  return cachedClient
}

function AuthenticationForm({ client }: { client: AppSupabaseClient }) {
  const [isRegistering, setIsRegistering] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [infoMessage, setInfoMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setInfoMessage('')
    setIsSubmitting(true)

    try {
      const { data, error } = isRegistering
        ? await client.auth.signUp({ email, password })
        : await client.auth.signInWithPassword({ email, password })

      if (error) {
        setErrorMessage(error.message)
      } else if (isRegistering && !data.session) {
        setInfoMessage('Revisa tu correo para confirmar la cuenta y luego inicia sesión.')
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'La autenticación falló. Inténtalo de nuevo.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="eyebrow">MAPA DE OBJETOS PERDIDOS Y ENCONTRADOS</p>
        <h1 id="auth-title">{isRegistering ? 'Crea tu cuenta' : 'Te damos la bienvenida'}</h1>
        <p className="auth-intro">Inicia sesión para explorar el mapa y publicar objetos perdidos o encontrados.</p>
        <form onSubmit={handleSubmit}>
          <label>
            Correo electrónico
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {errorMessage && <p className="form-message form-error" role="alert">{errorMessage}</p>}
          {infoMessage && <p className="form-message" role="status">{infoMessage}</p>}
          <button className="primary-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Espera…' : isRegistering ? 'Crear cuenta' : 'Iniciar sesión'}
          </button>
        </form>
        <p className="auth-switch">
          {isRegistering ? '¿Ya tienes una cuenta?' : '¿Primera vez en el mapa?'}{' '}
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setIsRegistering(!isRegistering)
              setErrorMessage('')
              setInfoMessage('')
            }}
          >
            {isRegistering ? 'Iniciar sesión' : 'Crear una cuenta'}
          </button>
        </p>
      </section>
    </main>
  )
}

function SignedInView({ client, session, mapStyleUrl }: {
  client: AppSupabaseClient
  session: Session
  mapStyleUrl: string
}) {
  const [errorMessage, setErrorMessage] = useState('')

  async function signOut() {
    setErrorMessage('')
    try {
      const { error } = await client.auth.signOut()
      if (error) {
        setErrorMessage(error.message)
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo cerrar la sesión. Inténtalo de nuevo.')
    }
  }

  return (
    <main className="signed-in-page">
      <header className="app-header">
        <div>
          <p className="eyebrow">MAPA DE OBJETOS PERDIDOS Y ENCONTRADOS</p>
          <h1>Bienvenido al mapa</h1>
        </div>
        <div className="account-actions">
          <span>{session.user.email}</span>
          <button className="secondary-button" type="button" onClick={signOut}>Cerrar sesión</button>
        </div>
      </header>
      {errorMessage && <p className="form-message form-error" role="alert">{errorMessage}</p>}
      <ReportMap client={client} mapStyleUrl={mapStyleUrl} userId={session.user.id} />
    </main>
  )
}

export default function AuthApp({ config }: AuthAppProps) {
  const client = getSupabaseClient(config)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const viewState = getAuthViewState(isLoading, session !== null)

  useEffect(() => {
    let active = true
    let authEventReceived = false
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        authEventReceived = true
        setSession(nextSession)
        setIsLoading(false)
      }
    })

    void client.auth.getSession().then(({ data, error }) => {
      if (!active) {
        return
      }

      if (error) {
        setSessionError(error.message)
      } else if (!authEventReceived) {
        setSession(data.session)
      }
      setIsLoading(false)
    }).catch((error: unknown) => {
      if (active) {
        setSessionError(error instanceof Error ? error.message : 'No se pudo restaurar tu sesión.')
        setIsLoading(false)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [client])

  if (viewState === 'loading') {
    return <main className="auth-page" role="status">Restaurando tu sesión…</main>
  }

  if (viewState === 'signed-out') {
    return (
      <>
        {sessionError && <p className="session-error" role="alert">{sessionError}</p>}
        <AuthenticationForm client={client} />
      </>
    )
  }

  if (!session) {
    return <main className="auth-page" role="alert">No se pudo restaurar tu sesión. Inicia sesión de nuevo.</main>
  }

  return <SignedInView client={client} session={session} mapStyleUrl={config.mapStyleUrl} />
}
