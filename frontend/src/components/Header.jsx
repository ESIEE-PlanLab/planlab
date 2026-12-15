import React from 'react'
import logo from '../assets/emgcu.png'
export function Header() {
  return (
    <header className="topbar">
      <div className="top-inner">
        <span className="brand">
          <img className="brand-logo" src={logo} alt="Université Gustave Eiffel" />
          PlanLab
        </span>
        <nav aria-label="Navigation principale">
          <button aria-current="page" onClick={() => window.scrollTo(0, 0)}>
            Planning
          </button>
          <button disabled title="Module indisponible">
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
