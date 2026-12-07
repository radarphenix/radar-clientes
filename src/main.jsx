import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import FormularioPromocao from './FormularioPromocao.jsx'
import FeiraVestePhenix from './FeiraVestePhenix.jsx'
import CadastroProdutosAvulso from './CadastroProdutosAvulso.jsx'
import { iniciarVerificacaoAtualizacao, iniciarAtualizacaoRadar } from './atualizacaoApp.js'
import { telaLivreParaRecarregar } from './saidaProtegida.js'
import { registrarAcessoPromocao } from './eventosVestePhenix.js'

// Página pública sem login e sem menu — só alcançável pelo link direto.
const ROTA_PROMOCAO_VESTE_PHENIX = '/promo/veste-phenix'
const ROTA_FEIRA_VESTE_PHENIX = '/feira/veste-phenix'
// Link avulso do cadastro de produtos para vendedores — sufixo aleatório para não ser adivinhado.
const ROTA_CADASTRO_PRODUTOS = '/feira/cp-nrkdyzu'
// O Radar mora em /radar/ (escopo do app instalado). Quem entra pela raiz — links
// antigos, e-mails de recuperação de senha, instalações antigas — vai para /radar/
// sem recarregar, preservando ?query e #hash (tokens do Supabase Auth).
const ROTA_RADAR = '/radar'
const rotaInicial = window.location.pathname.replace(/\/+$/, '') || '/'
if (rotaInicial === '/') {
  window.history.replaceState(window.history.state, '', `${ROTA_RADAR}/${window.location.search}${window.location.hash}`)
}
const rota = window.location.pathname.replace(/\/+$/, '') || '/'
const ehPromocao = rota === ROTA_PROMOCAO_VESTE_PHENIX
const ehFeiraVestePhenix = rota === ROTA_FEIRA_VESTE_PHENIX
const ehCadastroProdutos = rota === ROTA_CADASTRO_PRODUTOS
// Página do celular do QR Code da Inspeção (sem login: o código da janela aberta no computador autoriza).
const ROTA_INSPECAO_CELULAR = '/inspecao/celular'
const ehInspecaoCelular = rota === ROTA_INSPECAO_CELULAR
// eslint-disable-next-line react-refresh/only-export-components -- arquivo de entrada, não é recarregado a quente
const InspecaoCelular = lazy(() => import('./inspecao/Celular.jsx'))
if (ehInspecaoCelular) {
  document.title = 'Fotos da Inspeção - Phenix'
  document.querySelector('link[rel="manifest"]')?.remove()
}
// Página do celular do MWRecebimentoTelas (desktop no GO-Global), mesmo esquema sem login.
const ROTA_RECEB_CELULAR = '/recebimento/celular'
const ehRecebCelular = rota === ROTA_RECEB_CELULAR
// eslint-disable-next-line react-refresh/only-export-components -- arquivo de entrada, não é recarregado a quente
const RecebCelular = lazy(() => import('./recebimento/CelularRecebimento.jsx'))
if (ehRecebCelular) {
  document.title = 'Fotos da conferência - Phenix'
  document.querySelector('link[rel="manifest"]')?.remove()
}

function identidadeVestePhenix(titulo) {
  document.title = titulo
  const favicon = document.querySelector('link[rel="icon"]')
  if (favicon) favicon.href = '/favicon-veste-phenix.png'
  const appleTouchIcon = document.querySelector('link[rel="apple-touch-icon"]')
  if (appleTouchIcon) appleTouchIcon.href = '/veste-phenix-apple-touch-180x180.png'
  const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]')
  if (appleTitle) appleTitle.setAttribute('content', 'Veste Phenix')
  const themeColor = document.querySelector('meta[name="theme-color"]')
  if (themeColor) themeColor.setAttribute('content', '#0e5886')
}

if (ehPromocao) {
  identidadeVestePhenix('Veste Phenix — 30 anos')
  // Página pública de inscrição: não oferece instalar o Radar.
  document.querySelector('link[rel="manifest"]')?.remove()
  // Contador de acessos (QR code: link com ?origem=qrcode).
  registrarAcessoPromocao()
}

// A feira tem página própria (feira/veste-phenix.html) com manifesto, ícones e título
// do Veste Phenix já no HTML — trocar o manifesto via script não funciona para instalar.
if (ehFeiraVestePhenix) identidadeVestePhenix('Veste Phenix — Feira')
if (ehCadastroProdutos) {
  identidadeVestePhenix('Veste Phenix — Cadastro de Produtos')
  // Não oferece instalar o Radar nem aparece em buscadores.
  document.querySelector('link[rel="manifest"]')?.remove()
  const robots = document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex, nofollow'
  document.head.appendChild(robots)
}
// Tablets da feira ficam abertos o dia todo: buscam versão nova e recarregam em momento seguro.
if (ehPromocao || ehFeiraVestePhenix) iniciarVerificacaoAtualizacao()
// Radar (instalado ou aba): troca de versão ao voltar após 15+ min fora, sem edição aberta;
// e recarrega na hora se a aba pedir código de um deploy antigo que já sumiu.
else if (!ehCadastroProdutos && !ehInspecaoCelular && !ehRecebCelular) iniciarAtualizacaoRadar(telaLivreParaRecarregar)
else iniciarVerificacaoAtualizacao()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {ehInspecaoCelular ? <Suspense fallback={null}><InspecaoCelular /></Suspense>
      : ehRecebCelular ? <Suspense fallback={null}><RecebCelular /></Suspense>
      : ehPromocao ? <FormularioPromocao /> : ehFeiraVestePhenix ? <FeiraVestePhenix /> : ehCadastroProdutos ? <CadastroProdutosAvulso /> : <App />}
  </StrictMode>,
)
