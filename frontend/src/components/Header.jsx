import React from 'react'
import logo from '../assets/emgcu.png'

/** Bandeau du haut. `page` est la page affichée, `onNavigate(page)` change de page. */
export function Header({ page, onNavigate }) {
  return (
    <header className="topbar">
      <div className="top-inner">
        <span className="brand">
          <img className="brand-logo" src={logo} alt="Université Gustave Eiffel" />
          PlanLab
        </span>
        <nav aria-label="Navigation principale">
          <button
            aria-current={page === 'planning' ? 'page' : undefined}
            onClick={() => onNavigate('planning')}
          >
            Planning
          </button>
          <button
            aria-current={page === 'projects' || page === 'project-create' ? 'page' : undefined}
            onClick={() => onNavigate('projects')}
          >
            Projets
          </button>
        </nav>
        <button className="account" disabled title="Compte indisponible">
          Mon compte
        </button>
      </div>
    </header>
  )
}
