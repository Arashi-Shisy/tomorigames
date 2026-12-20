const icons = {
  undo: <path strokeWidth="5" d="M14 7 4 16l10 9M5 16h20a11 10 0 0 1 0 20h-8"/>,
  sound: <><path fill="currentColor" d="M5 15h6l10-9q3-2 3 2v24q0 4-3 2l-10-9H5q-2 0-2-2v-6q0-2 2-2Z"/><path d="M29 14q5 6 0 12m5-17q9 11 0 22"/></>,
  muted: <><path fill="currentColor" d="M5 15h6l10-9q3-2 3 2v24q0 4-3 2l-10-9H5q-2 0-2-2v-6q0-2 2-2Z"/><path d="m29 16 8 8m0-8-8 8"/></>,
  home: <path fill="currentColor" fillRule="evenodd" d="M3 18 18 4q2-2 4 0l15 14q2 3-1 3h-4v12q0 3-3 3H11q-3 0-3-3V21H4q-3 0-1-3Zm12 2v11h10V20Z"/>,
  reset: <path strokeWidth="5" d="M33 14a14 14 0 1 0 0 13M34 5v11H23"/>,
  play: <path fill="currentColor" d="M8 7q0-5 5-2l21 12q5 3 0 6L13 35q-5 3-5-2Z"/>,
  next: <path strokeWidth="6" d="m14 7 13 13-13 13"/>,
}
export function Icon({ name }: {name: keyof typeof icons}) {
  return <svg viewBox="0 0 42 40" stroke="currentColor" strokeWidth="3.2" fill="none"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}
