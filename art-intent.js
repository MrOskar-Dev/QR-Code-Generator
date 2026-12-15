// Keep the original text for the illustrator. Normalise only for matching.
export function fold(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('\u0142','l')
}

export function frameBrief(prompt) {
  const text = fold(prompt)
  const command = /(?:^|[,:\s]+(?:a |and |ale |but |with a |with |z )?)(?:(?:sam\s+|the\s+)?(?:kod(?:em|u)?\s+)?qr(?:[- ]?code)?\s*(?=[:\-]|\b(?:zrob|ma byc|powinien|w stylu|ze? |should|itself|with |in the style|style|ma miec))|(?:style|make|design|zrob)\s+(?:the |kod )?qr\b)/
  const scene = [], styles = []
  for (const line of prompt.normalize('NFC').match(/[^.!?;\n]+[.!?;\n]*/g) || []) {
    const part=line.trim()
    const match = command.exec(fold(part))
    if (!match) { scene.push(part); continue }
    const prefix=part.slice(0,match.index)
    if (!/^(?:w (?:tej )?oprawie )?(?:umiesc|wstaw|dodaj|place|insert|add)$/i.test(fold(prefix.trim())))
      scene.push(prefix)
    styles.push(part.slice(match.index).replace(/^[,;:\s]+/,''))
  }
  const backdrop = /\b(?:with (?:a |the )?background|in (?:a |the )?(?:forest|room|village)|z tlem|na tle|w lesie|with .* backdrop)\b/.test(text)
  const cutout = /\b(?:transparent (?:background|png)|transparent(?=[.!?,]|$)|without (?:a |the )?background|remove (?:the )?background|no background|bez tla|usun tlo|przezroczyst\w* (?:tlo|png)|wytnij tlo)\b/.test(text)
  return {scene:scene.join(' ').trim() || 'A simple decorative frame',style:styles.join(' '),backdrop,cutout}
}
