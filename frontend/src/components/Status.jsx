import React from 'react'
import { useTeam } from './Team.jsx'
import { PLANNING_STATUSES, displayStatus } from '../tasks.js'
export function Status({ task }) {
  const value = useTeam()?.state(task) ?? displayStatus(task)
  return <span className={'status status-' + value}>{PLANNING_STATUSES[value]}</span>
}
