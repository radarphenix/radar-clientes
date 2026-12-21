// Nomes parecidos: a mesma máquina se repete muitas vezes e só o número de série muda. Ao digitar, a tela
// mostra o que já existe, mesmo com erro de digitação, acento, palavras em outra ordem ou pela metade.
export const normalizar = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

const trios = (p) => { const s = `  ${p} `; const r = new Set(); for (let i = 0; i < s.length - 2; i++) r.add(s.slice(i, i + 3)); return r }
function semelhanca(a, b) {   // coeficiente de Dice sobre grupos de 3 letras
  if (a === b) return 1
  const x = trios(a), y = trios(b)
  let comuns = 0
  for (const t of x) if (y.has(t)) comuns++
  return (2 * comuns) / (x.size + y.size)
}
const temNumero = (p) => /\d/.test(p)

/** 0 a 1: quanto do que foi digitado existe na máquina (nome, fabricante e modelo). */
export function nota(digitado, equipamento) {
  const palavras = normalizar(digitado).split(' ').filter((p) => p.length > 1 || temNumero(p))
  if (!palavras.length) return 0
  const alvo = normalizar([equipamento.descricao, equipamento.fabricante, equipamento.modelo].join(' ')).split(' ')
  let soma = 0, peso = 0
  for (const p of palavras) {
    let melhor = 0
    for (const a of alvo) {
      // número (12v, 500w, gsr120) é o que diferencia modelos: ou bate, ou não conta
      const n = temNumero(p) || temNumero(a) ? (a === p ? 1 : a.startsWith(p) && p.length > 1 ? 0.9 : 0) : a.startsWith(p) ? Math.max(0.9, semelhanca(p, a)) : semelhanca(p, a)
      if (n > melhor) melhor = n
    }
    soma += (melhor >= 0.4 ? melhor : 0) * p.length; peso += p.length
  }
  return soma / peso
}

/** Máquinas já cadastradas parecidas com o digitado, da mais para a menos parecida. */
export function parecidos(digitado, equipamentos, { minimo = 0.45, limite = 6 } = {}) {
  if (normalizar(digitado).length < 2) return []
  return equipamentos.map((e) => ({ equipamento: e, nota: nota(digitado, e) }))
    .filter((r) => r.nota >= minimo)
    .sort((a, b) => b.nota - a.nota || a.equipamento.descricao.localeCompare(b.equipamento.descricao, 'pt-BR'))
    .slice(0, limite)
}
