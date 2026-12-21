export const quando = (d) => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
export const identificacao = (u) => [u.numero_serie && `Série ${u.numero_serie}`, u.plaqueta && `Plaqueta ${u.plaqueta}`].filter(Boolean).join(' · ')
export const fabricanteModelo = (e) => [e.fabricante, e.modelo].filter(Boolean).join(' ')
