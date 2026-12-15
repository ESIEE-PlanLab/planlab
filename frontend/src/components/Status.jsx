import React from 'react'
import { PLANNING_STATUSES, displayStatus } from '../tasks.js'
export function Status({ task }) {
  const value = displayStatus(task)
  return <span className={'status status-' + value}>{PLANNING_STATUSES[value]}</span>
}
