type EscapeHandler = () => void

const stack: EscapeHandler[] = []
let listening = false

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  const top = stack[stack.length - 1]
  if (!top) return
  event.preventDefault()
  event.stopPropagation()
  top()
}

export function pushModalEscape(handler: EscapeHandler) {
  stack.push(handler)
  if (!listening) {
    window.addEventListener('keydown', onKeyDown, true)
    listening = true
  }
  return () => {
    const index = stack.lastIndexOf(handler)
    if (index >= 0) stack.splice(index, 1)
    if (stack.length === 0 && listening) {
      window.removeEventListener('keydown', onKeyDown, true)
      listening = false
    }
  }
}
