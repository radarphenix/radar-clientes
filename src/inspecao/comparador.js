// O que mudou entre duas revisões - tradução de Services/Comparador.cs do desktop.
// Recebe dois retratos de inspecao_revisoes (inspeção + detalhamentos com fotos).

const vazio = (s) => (s.length ? s.replace(/\r/g, '').replace(/\n/g, ' ⏎ ') : '(vazio)')

function campos(r, grupo, antes = [], depois = []) {
  const mapa = (l) => Object.fromEntries(l.map((c) => [c.rotulo, (c.valor || '').trim()]))
  const a = mapa(antes), d = mapa(depois)
  for (const rotulo of new Set([...Object.keys(a), ...Object.keys(d)])) {
    const va = a[rotulo] || '', vd = d[rotulo] || ''
    if (va !== vd) r.push({ item: `${grupo} - ${rotulo}`, antes: vazio(va), depois: vazio(vd) })
  }
}

const resumo = (d) => `${d.titulo || '(sem título)'} - ${(d.fotos || []).length} foto(s)`

export function comparar(antes, depois) {
  const r = []
  const texto = (item, a, d) => { a = (a || '').trim(); d = (d || '').trim(); if (a !== d) r.push({ item, antes: vazio(a), depois: vazio(d) }) }
  texto('Título', antes.titulo, depois.titulo)
  campos(r, 'Dados gerais', antes.dados_gerais, depois.dados_gerais)
  campos(r, 'Inf. técnicas', antes.informacoes_tecnicas, depois.informacoes_tecnicas)
  campos(r, 'Inf. técnicas saída', antes.informacoes_tecnicas_saida, depois.informacoes_tecnicas_saida)
  // aba Serviços na tela (só no Radar): dados, corte/emenda e parecer
  const sa = antes.servicos || {}, sd = depois.servicos || {}
  campos(r, 'Serviços', sa.campos || [], sd.campos || [])
  const op = (o) => (o ? `${o.tipo === 'emenda' ? 'Emenda' : 'Corte'} ${o.dimensao || ''}: ${o.antes || '?'} ${o.tipo === 'emenda' ? '+' : '-'} ${o.variacao || '?'} ${o.unidade || ''}${(o.obs || '').trim() ? ` (${o.obs.trim()})` : ''}` : '')
  const oa = sa.operacoes || [], od = sd.operacoes || []
  for (let i = 0; i < Math.max(oa.length, od.length); i++) {
    if (op(oa[i]) !== op(od[i])) r.push({ item: `Serviços - operação ${i + 1}`, antes: oa[i] ? op(oa[i]) : '(não existia)', depois: od[i] ? op(od[i]) : '(removida)' })
  }
  texto('Serviços - parecer', sa.parecer, sd.parecer)
  // itens comparados dentro de cada aba (a posição de um item de serviço não muda por causa do recebimento)
  const daAba = (l, s) => l.filter((x) => (x.aba === 'servicos') === s)
  detalhes(r, texto, daAba(antes.detalhamentos || [], false), daAba(depois.detalhamentos || [], false), 'Detalhamento')
  detalhes(r, texto, daAba(antes.detalhamentos || [], true), daAba(depois.detalhamentos || [], true), 'Serviços - item')
  texto('Conclusão', antes.conclusao, depois.conclusao)
  texto('Elaborado por', antes.elaborado_por, depois.elaborado_por)
  texto('Aprovado por', antes.aprovado_por, depois.aprovado_por)
  texto('Setor', antes.setor, depois.setor)
  return r
}

function detalhes(r, texto, da, dd, nome) {
  for (let i = 0; i < Math.max(da.length, dd.length); i++) {
    const a = da[i], d = dd[i], item = `${nome} ${i + 1}`
    if (!a) { r.push({ item, antes: '(não existia)', depois: resumo(d) }); continue }
    if (!d) { r.push({ item, antes: resumo(a), depois: '(removido)' }); continue }
    texto(`${item} - título`, a.titulo, d.titulo)
    texto(`${item} - descrição`, a.texto, d.texto)
    const fa = (a.fotos || []).map((f) => f.id).join('|'), fd = (d.fotos || []).map((f) => f.id).join('|')
    if (fa !== fd) {
      r.push({ item: `${item} - fotos`, antes: `${(a.fotos || []).length} foto(s)`,
        depois: `${(d.fotos || []).length} foto(s)${(a.fotos || []).length === (d.fotos || []).length ? ' (trocadas ou reordenadas)' : ''}` })
    } else {
      const ma = JSON.stringify((a.fotos || []).map((f) => f.extras?.marcas || []))
      const md = JSON.stringify((d.fotos || []).map((f) => f.extras?.marcas || []))
      if (ma !== md) r.push({ item: `${item} - fotos`, antes: 'marcações anteriores', depois: 'marcações alteradas' })
    }
  }
}
