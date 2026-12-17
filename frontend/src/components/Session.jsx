import React, { createContext, useContext, useState, useEffect } from 'react'
import { auth, authEnabled, roles, passwordError } from '../services/session.js'
import { Dialog } from './Dialog.jsx'
import {
  Eye,
  EyeOff,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  LogOut,
  UserRound,
  KeyRound,
} from 'lucide-react'
import logo from '../assets/emgcu.png'
import '../styles/session.css'

const Session = createContext(null)
export const useSession = () => useContext(Session)

export function SessionGate({ children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(authEnabled)
  const [message, setMessage] = useState('')
  const [token, setToken] = useState(() => new URLSearchParams(location.hash.slice(1)).get('reset'))
  useEffect(() => {
    let current = true
    if (token) {
      history.replaceState(null, '', location.pathname + location.search)
      setChecking(false)
      return
    }
    auth
      .current()
      .then((profile) => {
        if (current) setUser(profile)
      })
      .catch((e) => {
        if (current) setMessage(e.message)
      })
      .finally(() => {
        if (current) setChecking(false)
      })
    return () => {
      current = false
    }
  }, [token])
  useEffect(() => {
    if (!user || user.demo) return
    function expired() {
      setMessage('Session expirée. Reconnectez-vous.')
      setUser(null)
    }
    window.addEventListener('planlab:expired', expired)
    return () => window.removeEventListener('planlab:expired', expired)
  }, [user])
  async function logout() {
    if (!user.demo) await auth.logout()
    setMessage('Déconnexion réussie.')
    setUser(null)
  }
  if (checking)
    return (
      <p className="loading" role="status">
        Vérification de la session…
      </p>
    )
  if (!user) return <Login {...{ message, setMessage, token, setToken }} enter={setUser} />
  return <Session.Provider value={{ user, setUser, logout }}>{children}</Session.Provider>
}

function Secret({ label, name, autoComplete = 'current-password' }) {
  const [show, setShow] = useState(false)
  return (
    <div className="secret">
      <label>
        {label} *
        <input name={name} type={show ? 'text' : 'password'} required autoComplete={autoComplete} />
      </label>
      <button
        type="button"
        aria-label={(show ? 'Masquer' : 'Afficher') + ' · ' + label}
        onClick={() => setShow(!show)}
      >
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  )
}

function NewPassword() {
  return (
    <>
      <Secret name="password" label="Nouveau mot de passe" autoComplete="new-password" />
      <Secret name="confirm" label="Confirmer le mot de passe" autoComplete="new-password" />
      <small>
        10 caractères minimum, dont une majuscule, une minuscule, un chiffre et un caractère
        spécial.
      </small>
    </>
  )
}

function Login({ message, setMessage, token, setToken, enter }) {
  const [version, setVersion] = useState(0)
  const [forgot, setForgot] = useState(false)
  const [cancel, setCancel] = useState(false)
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [role, setRole] = useState('owner')
  function back() {
    setForgot(false)
    setToken(null)
    setError('')
    setMessage('')
  }
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const { password, confirm } = Object.fromEntries(new FormData(form))
    setError('')
    setMessage('')
    setBusy(true)
    try {
      if (token) {
        const problem = passwordError(password, confirm)
        if (problem) throw Error(problem)
        await auth.reset(token, password)
        back()
        setMessage('Mot de passe modifié. Vous pouvez vous connecter.')
      } else if (forgot) {
        await auth.forgot(email.trim())
        back()
        setMessage(
          'Si un compte correspond à cette adresse, un lien de réinitialisation sera envoyé.',
        )
      } else enter(await auth.login(email.trim(), password))
    } catch (e) {
      setError(e.message)
      if (!forgot && !token) {
        form.elements.password.value = ''
        form.elements.password.focus()
      }
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="login-page">
      <div className="login-card">
        <aside className="login-brand">
          <div>
            <img className="brand-logo" src={logo} alt="Université Gustave Eiffel" />
            PlanLab
          </div>
          <div className="login-art" aria-hidden="true">
            <CalendarDays size={26} />
            <div>
              {Array.from({ length: 28 }, (_, i) => (
                <i key={i} />
              ))}
            </div>
          </div>
          <p>Laboratoire EMGCU</p>
        </aside>
        <section className="login-form">
          <h1>
            {token
              ? 'Réinitialiser le mot de passe'
              : forgot
                ? 'Mot de passe oublié ?'
                : 'Connexion'}
          </h1>
          <small>* Champs obligatoires</small>
          {message && <p role="status">{message}</p>}
          <form key={token ? 'reset' : forgot ? 'forgot' : version} onSubmit={submit}>
            {!token && (
              <label>
                Adresse e-mail *
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            )}
            {token ? <NewPassword /> : !forgot && <Secret name="password" label="Mot de passe" />}
            {error && <p role="alert">{error}</p>}
            {!token && !forgot && (
              <button
                type="button"
                className="text-button forgot"
                disabled={busy}
                onClick={() => {
                  setForgot(true)
                  setError('')
                  setMessage('')
                }}
              >
                Mot de passe oublié ?
              </button>
            )}
            <button type="submit" className="button primary" disabled={busy}>
              {busy
                ? 'Veuillez patienter…'
                : token
                  ? 'Enregistrer'
                  : forgot
                    ? 'Envoyer le lien'
                    : 'Se connecter'}{' '}
              <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={() => (token || forgot ? back() : setCancel(true))}
            >
              {token || forgot ? 'Retour à la connexion' : 'Annuler'}
            </button>
          </form>
          {import.meta.env.DEV && !authEnabled && !forgot && !token && (
            <div className="demo-access">
              <strong>Démonstration · Développement</strong>
              <small>
                {!authEnabled ? 'API de connexion non configurée. ' : ''}Aucun identifiant
                nécessaire. Modifications locales.
              </small>
              <label>
                Profil de démonstration
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  {Object.entries(roles).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={busy}
                className="button"
                onClick={() =>
                  enter({
                    demo: true,
                    id: role,
                    name: role === 'technician' ? 'Alex' : roles[role],
                    role,
                    email: role.toLowerCase() + '@demo.invalid',
                  })
                }
              >
                Ouvrir la démo
              </button>
            </div>
          )}
        </section>
      </div>
      {cancel && (
        <Dialog
          title="Annuler la connexion ?"
          onClose={() => setCancel(false)}
          onSave={() => {
            back()
            setEmail('')
            setVersion((v) => v + 1)
          }}
          submitLabel="Confirmer"
        >
          <p>Les identifiants saisis seront effacés.</p>
        </Dialog>
      )}
    </main>
  )
}

export function AccountMenu() {
  const { user, setUser, logout } = useSession()
  const [panel, setPanel] = useState('')
  const close = () => setPanel('')
  return (
    <>
      <button className="account" aria-haspopup="dialog" onClick={() => setPanel('menu')}>
        Mon compte <ChevronDown size={14} />
      </button>
      {panel === 'menu' && (
        <Dialog title="Mon compte" onClose={close}>
          <strong>
            {user.name} · {roles[user.role]}
          </strong>
          <button className="button" onClick={() => setPanel('profile')}>
            <UserRound size={16} />
            Modifier mon profil
          </button>
          <button className="button" onClick={() => setPanel('password')}>
            <KeyRound size={16} />
            Changer mon mot de passe
          </button>
          <button className="button primary" onClick={() => setPanel('logout')}>
            <LogOut size={16} />
            Se déconnecter
          </button>
        </Dialog>
      )}
      {panel === 'logout' && (
        <Dialog
          title="Se déconnecter ?"
          onClose={close}
          onSave={logout}
          submitLabel="Se déconnecter"
        >
          <p>Confirmer la déconnexion de PlanLab ?</p>
        </Dialog>
      )}
      {panel === 'profile' && (
        <Dialog
          title="Mon profil"
          onClose={close}
          onSave={async ({ firstName, lastName }) => {
            if (!firstName.trim() || !lastName.trim()) throw Error('Renseignez le prénom et le nom.')
            setUser(
              user.demo
                ? { ...user, name: firstName.trim() + ' ' + lastName.trim() }
                : await auth.profile(firstName, lastName),
            )
          }}
        >
          <small>
            {roles[user.role]}
            {user.demo ? ' · Profil de démonstration, modifications temporaires.' : ''}
          </small>
          <label>
            Prénom *<input name="firstName" required defaultValue={user.firstName ?? user.name} />
          </label>
          <label>
            Nom *<input name="lastName" required defaultValue={user.lastName ?? ''} />
          </label>
          <label>
            Adresse e-mail
            <input type="email" name="email" readOnly defaultValue={user.email} />
          </label>
          <small>L’adresse e-mail sert d’identifiant : elle ne peut pas être modifiée ici.</small>
        </Dialog>
      )}
      {panel === 'password' && (
        <Dialog
          title="Changer mon mot de passe"
          onClose={close}
          onSave={
            user.demo
              ? null
              : async ({ current, password, confirm }) => {
                  const problem = passwordError(password, confirm, current)
                  if (problem) throw Error(problem)
                  await auth.password(current, password)
                }
          }
        >
          {user.demo ? (
            <p>Les profils de démonstration n’ont pas de mot de passe.</p>
          ) : (
            <>
              <Secret label="Mot de passe actuel" name="current" />
              <NewPassword />
            </>
          )}
        </Dialog>
      )}
    </>
  )
}
