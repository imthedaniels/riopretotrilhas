import { useState, useEffect } from 'react'
import './App.css'
import { supabase } from './lib/supabase'

// Importar imagens da galeria
import img1 from './assets/images/a (1).jpeg'
import img2 from './assets/images/a (2).jpeg'
import img3 from './assets/images/a (3).jpeg'
import img4 from './assets/images/a (4).jpeg'
import img5 from './assets/images/a (5).jpeg'
import img6 from './assets/images/a (6).jpeg'
import img7 from './assets/images/a (7).jpeg'
import img8 from './assets/images/a (8).jpeg'
import img9 from './assets/images/a (9).jpeg'
import img10 from './assets/images/a (10).jpeg'
import img11 from './assets/images/a (11).jpeg'
import img12 from './assets/images/a (12).jpeg'
import img13 from './assets/images/a (13).jpeg'
import img14 from './assets/images/a (14).jpeg'
import img15 from './assets/images/a (15).jpeg'
import img16 from './assets/images/a (16).jpeg'
import img17 from './assets/images/a (17).jpeg'
import img18 from './assets/images/a (18).jpeg'

const galleryImages = [
  img1, img2, img3, img4, img5, img6, img7, img8, img9,
  img10, img11, img12, img13, img14, img15, img16, img17, img18
]

const PRICE_PER_PERSON = 295
const TENT_PRICE = 60
const WHATSAPP_NUMBER = '5517997312002'
const PIX_KEY = '13134630869'

interface Person {
  id: number
  name: string
}

function App() {
  const [people, setPeople] = useState<Person[]>([{ id: 1, name: '' }])
  const [tentCount, setTentCount] = useState(0)
  const [precisaCarona, setPrecisaCarona] = useState(false)
  const [pixCopied, setPixCopied] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [enviando, setEnviando] = useState(false)

  const openLightbox = (index: number) => setLightboxIndex(index)
  const closeLightbox = () => setLightboxIndex(null)
  const nextImage = () => setLightboxIndex(prev => prev !== null ? (prev + 1) % galleryImages.length : null)
  const prevImage = () => setLightboxIndex(prev => prev !== null ? (prev - 1 + galleryImages.length) % galleryImages.length : null)

  // Keyboard navigation for lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowRight') nextImage()
      if (e.key === 'ArrowLeft') prevImage()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [lightboxIndex])

  const copyPix = () => {
    navigator.clipboard.writeText(PIX_KEY)
    setPixCopied(true)
    setTimeout(() => setPixCopied(false), 2000)
  }

  const addPerson = () => {
    const newId = people.length > 0 ? Math.max(...people.map(p => p.id)) + 1 : 1
    setPeople([...people, { id: newId, name: '' }])
  }

  const removePerson = (id: number) => {
    if (people.length > 1) {
      setPeople(people.filter(p => p.id !== id))
    }
  }

  const updatePersonName = (id: number, name: string) => {
    setPeople(people.map(p => p.id === id ? { ...p, name } : p))
  }

  const peopleTotal = people.length * PRICE_PER_PERSON
  const tentTotal = tentCount * TENT_PRICE
  const total = peopleTotal + tentTotal

  const isFullName = (name: string) => {
    const words = name.trim().split(/\s+/).filter(w => w.length > 0)
    return words.length >= 2
  }

  const validPeople = people.filter(p => p.name.trim() !== '' && isFullName(p.name))
  const hasIncompleteName = people.some(p => p.name.trim() !== '' && !isFullName(p.name))
  const canSubmit = validPeople.length > 0 && !hasIncompleteName

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  const sendWhatsApp = async () => {
    if (enviando) return
    setEnviando(true)

    try {
      // Salvar reserva no banco antes de abrir WhatsApp
      const nomesPessoas = validPeople.map(p => p.name.trim())
      const reserva = {
        nome: nomesPessoas[0], // Primeiro nome como identificador
        pessoas: nomesPessoas,
        quantidade_pessoas: validPeople.length,
        quantidade_barracas: tentCount,
        valor_total: total,
        valor_pago: 0,
        status: 'pendente' as const,
        data_reserva: new Date().toISOString(),
        precisa_carona: precisaCarona,
      }

      const { error } = await supabase.from('reservas').insert([reserva])
      
      if (error) {
        console.error('Erro ao salvar reserva:', error)
        // Continua mesmo se der erro, para não bloquear o usuário
      }

      // Montar mensagem do WhatsApp
      const names = validPeople.map(p => `- ${p.name.trim()}`).join('\n')
      const halfPayment = total / 2
      
      let message = `*RESERVA - CARNAVAL 2026 CAMPING BOTUCATU*\n\n`
      message += `*Participantes (${validPeople.length}):*\n${names}\n\n`
      message += `*Valores:*\n`
      message += `- ${validPeople.length} pessoa${validPeople.length > 1 ? 's' : ''} x R$ 295,00 = ${formatCurrency(peopleTotal)}\n`
      
      if (tentCount > 0) {
        message += `- ${tentCount} barraca${tentCount > 1 ? 's' : ''} x R$ 60,00 = ${formatCurrency(tentTotal)}\n`
      }
      
      message += `\n*TOTAL: ${formatCurrency(total)}*\n\n`
      message += `----------------------------\n`
      message += `*PAGAMENTO:*\n`
      message += `- 50% na reserva: *${formatCurrency(halfPayment)}*\n`
      message += `- Restante ate 06/02: *${formatCurrency(halfPayment)}*\n\n`
      message += `*PIX:* ${PIX_KEY}\n`
      message += `*Nome:* Claudia Maria Perini\n\n`
      message += `----------------------------\n`
      message += `*DADOS DO EVENTO:*\n`
      message += `Data: 14 a 17 de Fevereiro 2026\n`
      message += `Ponto de encontro: Posto Chiesa Brasilia - Av. Fernando Costa\n`
      message += `Horario de saida: 4h\n\n`
      message += `----------------------------\n`
      message += `Ultimo dia para reservar: *06/02/2026*\n\n`
      message += `Envie os comprovantes de pagamento neste mesmo numero!`

      const encodedMessage = encodeURIComponent(message)
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMessage}`, '_blank')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      {/* Hero Section */}
      <section className="hero">
        <div className="logo-container">
          <img src="/logo-fundo.png" alt="Rio Preto Trilhas" className="logo" />
        </div>
        <h1 className="hero-title">
          <span className="gradient-text">CARNAVAL 2026</span>
        </h1>
        <h2 className="hero-subtitle">CAMPING EM BOTUCATU</h2>
        <div className="hero-date">
          <CalendarIcon />
          14 a 17 de Fevereiro 2026
        </div>
        <div className="scroll-indicator">
          <span>Continue descendo</span>
          <ChevronDownIcon />
        </div>
      </section>

      {/* Main Content */}
      <main className="main-content">
        {/* Info Section */}
        <section className="section">
          <h2 className="section-title">
            <MapPinIcon />
            <span className="gradient-text">INFORMAÇÕES</span>
          </h2>
          <div className="info-grid">
            <div className="info-card">
              <div className="info-card-icon">
                <MapPinIcon />
              </div>
              <h3>Ponto de Encontro</h3>
              <p>Posto Chiesa Brasilia – Av. Fernando Costa</p>
            </div>
            <div className="info-card">
              <div className="info-card-icon">
                <ClockIcon />
              </div>
              <h3>Horário de Saída</h3>
              <p><strong>4h da manhã</strong></p>
            </div>
            <div className="info-card">
              <div className="info-card-icon">
                <CalendarIcon />
              </div>
              <h3>Duração</h3>
              <p><strong>4 dias</strong> de aventura</p>
            </div>
            <div className="info-card">
              <div className="info-card-icon">
                <UsersIcon />
              </div>
              <h3>Aceita Pet</h3>
              <p>Traga seu <strong>amigo peludo!</strong></p>
            </div>
          </div>
        </section>

        {/* Gallery Section */}
        <section className="section gallery-section">
          <h2 className="section-title">
            <CameraIcon />
            <span className="gradient-text">GALERIA DE FOTOS</span>
          </h2>
          <p className="gallery-subtitle">Confira momentos incríveis das nossas aventuras!</p>
          <div className="gallery-grid">
            {galleryImages.slice(0, 4).map((img, index) => (
              <div 
                key={index} 
                className="gallery-item"
                onClick={() => openLightbox(index)}
              >
                <img src={img} alt={`Foto ${index + 1}`} loading="lazy" />
                <div className="gallery-overlay">
                  <ZoomIcon />
                </div>
              </div>
            ))}
          </div>
          <button className="gallery-see-more" onClick={() => openLightbox(0)}>
            <CameraIcon />
            Veja todas as fotos
          </button>
        </section>

        {/* Lightbox */}
        {lightboxIndex !== null && (
          <div className="lightbox" onClick={closeLightbox}>
            {/* Desktop close button */}
            <button className="lightbox-close desktop-only" onClick={(e) => { e.stopPropagation(); closeLightbox(); }} aria-label="Fechar">
              <CloseIcon />
            </button>
            {/* Desktop nav - left */}
            <button className="lightbox-nav lightbox-prev desktop-only" onClick={(e) => { e.stopPropagation(); prevImage(); }} aria-label="Anterior">
              <ChevronLeftIcon />
            </button>
            <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
              {/* Mobile close button - on top of image */}
              <button className="lightbox-close mobile-only" onClick={closeLightbox} aria-label="Fechar">
                <CloseIcon />
              </button>
              <img src={galleryImages[lightboxIndex]} alt={`Foto ${lightboxIndex + 1}`} />
              <div className="lightbox-counter">{lightboxIndex + 1} / {galleryImages.length}</div>
              {/* Mobile nav - below image */}
              <div className="lightbox-mobile-nav">
                <button className="lightbox-nav" onClick={prevImage} aria-label="Anterior">
                  <ChevronLeftIcon />
                </button>
                <button className="lightbox-nav" onClick={nextImage} aria-label="Próxima">
                  <ChevronRightIcon />
                </button>
              </div>
            </div>
            {/* Desktop nav - right */}
            <button className="lightbox-nav lightbox-next desktop-only" onClick={(e) => { e.stopPropagation(); nextImage(); }} aria-label="Próxima">
              <ChevronRightIcon />
            </button>
          </div>
        )}

        {/* Schedule Section */}
        <section className="section">
          <h2 className="section-title">
            <CalendarIcon />
            <span className="gradient-text">PROGRAMAÇÃO</span>
          </h2>
          <div className="schedule">
            <div className="schedule-day">
              <div className="schedule-day-header">
                <div className="schedule-day-number">14</div>
                <div className="schedule-day-info">
                  <h3>Sábado</h3>
                  <span>Dia de Chegada</span>
                </div>
              </div>
              <div className="schedule-day-content">
                <p>Passar o dia no Camping e curtir o local com vários atrativos!</p>
              </div>
            </div>
            <div className="schedule-day">
              <div className="schedule-day-header">
                <div className="schedule-day-number">15</div>
                <div className="schedule-day-info">
                  <h3>Domingo</h3>
                  <span>Trilha & Mirante</span>
                </div>
              </div>
              <div className="schedule-day-content">
                <p>Vamos de carro até o <strong>Espaço Indiana</strong> e lá faremos a trilha até o <strong>Mirante da Base das Nuvens</strong>, com opção da Cachoeira Indiana (dependendo do tempo).</p>
              </div>
            </div>
            <div className="schedule-day">
              <div className="schedule-day-header">
                <div className="schedule-day-number">16</div>
                <div className="schedule-day-info">
                  <h3>Segunda-feira</h3>
                  <span>Trilha no Camping</span>
                </div>
              </div>
              <div className="schedule-day-content">
                <p>Trilha na área do camping, explorando a natureza local.</p>
              </div>
            </div>
            <div className="schedule-day">
              <div className="schedule-day-header">
                <div className="schedule-day-number">17</div>
                <div className="schedule-day-info">
                  <h3>Terça-feira</h3>
                  <span>Retorno</span>
                </div>
              </div>
              <div className="schedule-day-content">
                <p>Fim do passeio - retorno para casa com muitas histórias! 🌲</p>
              </div>
            </div>
          </div>
        </section>

        {/* Attractions Section */}
        <section className="section">
          <h2 className="section-title">
            <StarIcon />
            <span className="gradient-text">ATRATIVOS DO CAMPING</span>
          </h2>
          
          <h3 style={{ marginBottom: '20px', color: 'var(--white-muted)', fontFamily: 'Outfit, sans-serif', fontSize: '1.1rem' }}>
            ✨ Inclusos na estadia
          </h3>
          <div className="attractions-grid" style={{ marginBottom: '30px' }}>
            <div className="attraction-item">
              <SoccerIcon />
              <span>Espiribol</span>
            </div>
            <div className="attraction-item">
              <WaterIcon />
              <span>Lagos Ornamentais</span>
            </div>
            <div className="attraction-item">
              <AnimalIcon />
              <span>Exposição de Animais</span>
            </div>
            <div className="attraction-item">
              <SwimIcon />
              <span>Rio para Banho</span>
            </div>
            <div className="attraction-item">
              <PoolIcon />
              <span>Piscina</span>
            </div>
            <div className="attraction-item">
              <HammockIcon />
              <span>Redário</span>
            </div>
            <div className="attraction-item">
              <SoccerIcon />
              <span>Campo de Futebol</span>
            </div>
            <div className="attraction-item">
              <FishIcon />
              <span>Pesca no Rio</span>
            </div>
          </div>

          <h3 style={{ marginBottom: '20px', color: 'var(--white-muted)', fontFamily: 'Outfit, sans-serif', fontSize: '1.1rem' }}>
            💰 Atrativos pagos à parte
          </h3>
          <div className="attractions-grid">
            <div className="attraction-item paid">
              <HorseIcon />
              <span>Passeio de Cavalo/Búfalo</span>
              <div className="price">R$ 18,00</div>
            </div>
            <div className="attraction-item paid">
              <FishIcon />
              <span>Pesque e Solte</span>
              <div className="price">R$ 15,00/vara</div>
            </div>
            <div className="attraction-item paid">
              <ZiplineIcon />
              <span>Tirolesa</span>
              <div className="price">R$ 29,00</div>
            </div>
            <div className="attraction-item paid">
              <ClimbIcon />
              <span>Parede de Escalada</span>
              <div className="price">R$ 29,00</div>
            </div>
            <div className="attraction-item paid">
              <QuadIcon />
              <span>Quadriciclo</span>
              <div className="price">R$ 58,00</div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section className="section">
          <h2 className="section-title">
            <DollarIcon />
            <span className="gradient-text">INVESTIMENTO</span>
          </h2>
          
          <div className="pricing-box">
            <div className="pricing-amount">R$ 295,00</div>
            <div className="pricing-label">por pessoa</div>
            <div className="pricing-includes">
              <span><CheckIcon /> 3 noites de acampamento</span>
            </div>
            <p className="pricing-note">* Refeições não inclusas</p>
          </div>

          <div className="notice-boxes-grid">
            <div className="notice-box compact">
              <h4><TentIcon /> Locação de Barracas</h4>
              <div className="notice-tags">
                <span className="notice-tag highlight"><strong>R$ 60,00</strong> por barraca</span>
                <span className="notice-tag">2 adultos + 1 criança</span>
                <span className="notice-tag">Inclui colchão</span>
              </div>
            </div>

            <div className="notice-box compact">
              <h4><CampfireIcon /> Estrutura do Camping</h4>
              <div className="notice-tags">
                <span className="notice-tag">Chuveiro quente</span>
                <span className="notice-tag">Cozinha comunitária</span>
                <span className="notice-tag">Tomadas 220V</span>
                <span className="notice-tag">Wi-Fi</span>
                <span className="notice-tag">Fogueira</span>
                <span className="notice-tag">Restaurante e bar</span>
                <span className="notice-tag">Gelo, lenha e carvão</span>
              </div>
            </div>
          </div>

          <div className="notice-box compact warning no-margin">
            <h4><InfoIcon /> Importante</h4>
            <div className="notice-tags">
              <span className="notice-tag warn">Bebidas cobradas à parte</span>
              <span className="notice-tag warn">Refeições em grupo</span>
              <span className="notice-tag warn">Parceria na cozinha 🤝</span>
              <span className="notice-tag warn">Compras divididas</span>
            </div>
          </div>
        </section>
      </main>

      {/* Registration Section */}
      <section className="registration-section" id="registration">
        <div className="registration-card">
          <div className="registration-header">
            <h2 className="gradient-text">FAÇA SUA RESERVA</h2>
            <p>Preencha os dados dos participantes</p>
          </div>

          <div className="person-list">
            {people.map((person, index) => {
              const hasText = person.name.trim() !== ''
              const isIncomplete = hasText && !isFullName(person.name)
              return (
                <div key={person.id} className="person-item" style={{ animationDelay: `${index * 0.1}s` }}>
                  <div className="person-number">{index + 1}</div>
                  <div className="person-input-wrapper">
                    <input
                      type="text"
                      className={`person-input ${isIncomplete ? 'invalid' : ''}`}
                      placeholder="Nome completo"
                      value={person.name}
                      onChange={(e) => updatePersonName(person.id, e.target.value)}
                    />
                    {isIncomplete && (
                      <span className="input-error">Digite o nome completo (nome e sobrenome)</span>
                    )}
                  </div>
                  {people.length > 1 && (
                    <button className="remove-btn" onClick={() => removePerson(person.id)}>
                      <TrashIcon />
                    </button>
                  )}
                </div>
              )
            })}
            <button className="add-person-btn" onClick={addPerson}>
              <PlusIcon />
              Adicionar pessoa
            </button>
          </div>

          <div className="tent-section">
            <div className="tent-header">
              <TentIcon />
              <h4>Locação de Barracas</h4>
              <span>R$ 60,00/un.</span>
            </div>
            <div className="tent-controls">
              <span>Comporta 2 adultos + 1 criança</span>
              <div className="quantity-control">
                <button 
                  className="quantity-btn" 
                  onClick={() => setTentCount(Math.max(0, tentCount - 1))}
                >
                  −
                </button>
                <span className="quantity-value">{tentCount}</span>
                <button 
                  className="quantity-btn" 
                  onClick={() => setTentCount(tentCount + 1)}
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="carona-section">
            <label className="carona-checkbox">
              <input 
                type="checkbox" 
                checked={precisaCarona} 
                onChange={(e) => setPrecisaCarona(e.target.checked)}
              />
              <span className="carona-checkmark"></span>
              <div className="carona-label">
                <span className="carona-title">🚗 {people.length > 1 ? 'Precisamos de carona' : 'Preciso de carona'}</span>
                <span className="carona-desc">Marque se {people.length > 1 ? 'precisarem' : 'precisar'} de transporte até o camping</span>
              </div>
            </label>
          </div>

          <div className="total-section">
            <div className="total-header">
              <ReceiptIcon />
              <span>Resumo da Reserva</span>
            </div>
            
            <div className="total-items">
              <div className="total-row">
                <div className="total-row-label">
                  <UsersIcon />
                  <span>{people.length} pessoa{people.length > 1 ? 's' : ''}</span>
                </div>
                <div className="total-row-calc">
                  <span className="calc-detail">{people.length} × R$ 295</span>
                  <span className="calc-result">{formatCurrency(peopleTotal)}</span>
                </div>
              </div>
              
              {tentCount > 0 && (
                <div className="total-row">
                  <div className="total-row-label">
                    <TentIcon />
                    <span>{tentCount} barraca{tentCount > 1 ? 's' : ''}</span>
                  </div>
                  <div className="total-row-calc">
                    <span className="calc-detail">{tentCount} × R$ 60</span>
                    <span className="calc-result">{formatCurrency(tentTotal)}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="total-divider"></div>

            <div className="total-final">
              <span>TOTAL</span>
              <span className="total-value">{formatCurrency(total)}</span>
            </div>

            <div className="payment-breakdown">
              <div className="payment-item now">
                <div className="payment-item-label">
                  <span className="payment-badge">AGORA</span>
                  <span>50% na reserva</span>
                </div>
                <span className="payment-item-value">{formatCurrency(total / 2)}</span>
              </div>
              <div className="payment-item later">
                <div className="payment-item-label">
                  <span className="payment-badge">ATÉ 06/02</span>
                  <span>Restante</span>
                </div>
                <span className="payment-item-value">{formatCurrency(total / 2)}</span>
              </div>
            </div>
      </div>

          <button 
            className="whatsapp-btn" 
            onClick={sendWhatsApp}
            disabled={!canSubmit || enviando}
          >
            <WhatsAppIcon />
            {enviando ? 'Salvando reserva...' : canSubmit ? 'Enviar Reserva pelo WhatsApp' : 'Preencha ao menos um nome'}
          </button>

          <div className="payment-info">
            <h4><DollarIcon /> Condições de Pagamento</h4>
            <p>• 50% na reserva</p>
            <p>• Restante até <strong>06/02/2026</strong></p>
            <div className="pix-container">
              <span>PIX:</span>
              <button className="pix-copy" onClick={copyPix}>
                <span className="pix-number">{PIX_KEY}</span>
                {pixCopied ? <CheckIcon /> : <CopyIcon />}
        </button>
              {pixCopied && <span className="pix-copied">Copiado!</span>}
            </div>
            <p style={{ marginTop: '5px', fontSize: '0.9rem' }}>Cláudia Maria Perini</p>
            <div className="deadline">
              ⚠️ Último dia para reservar: <strong>06/02/2026</strong>
            </div>
            <p className="camping-note">📍 O local do camping será informado no grupo da viagem</p>
          </div>
      </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <p>🏕️ Rio Preto Trilhas © 2026</p>
        <p className="made-by">Feito com <span className="heart">❤️</span> por Daniel</p>
      </footer>
    </>
  )
}

// Icons
const CalendarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
  </svg>
)

const ChevronDownIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
  </svg>
)

const MapPinIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
  </svg>
)

const ClockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

const UsersIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
  </svg>
)

const StarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
  </svg>
)

const DollarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
)

const CopyIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
  </svg>
)

const ReceiptIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 14.25l6-6m4.5-3.493V21.75l-3.75-1.5-3.75 1.5-3.75-1.5-3.75 1.5V4.757c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0c1.1.128 1.907 1.077 1.907 2.185zM9.75 9h.008v.008H9.75V9zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 4.5h.008v.008h-.008V13.5zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
  </svg>
)

const TentIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2 22L12 3l10 19H2z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 22V10" />
  </svg>
)

const CampfireIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1A3.75 3.75 0 0012 18z" />
  </svg>
)

const InfoIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
  </svg>
)

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
)

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
  </svg>
)

const WhatsAppIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
)

const SoccerIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 0v4m0 14v-4m8-6h-4M6 12H2m15.07-5.07l-2.83 2.83M8.76 15.24l-2.83 2.83m11.14 0l-2.83-2.83M8.76 8.76L5.93 5.93" />
  </svg>
)

const WaterIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c-4.5 6-7 9.5-7 13a7 7 0 1014 0c0-3.5-2.5-7-7-13z" />
  </svg>
)

const AnimalIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.633 10.5c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 012.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 00.322-1.672V3a.75.75 0 01.75-.75A2.25 2.25 0 0116.5 4.5c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 01-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 00-1.423-.23H3.75" />
  </svg>
)

const SwimIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2 17c1.5 1.5 3.5 1.5 5 0s3.5-1.5 5 0 3.5 1.5 5 0 3.5-1.5 5 0M2 21c1.5 1.5 3.5 1.5 5 0s3.5-1.5 5 0 3.5 1.5 5 0 3.5-1.5 5 0M12 3a3 3 0 100 6 3 3 0 000-6zm-5 8l2 3 3-5 4 5 3-3" />
  </svg>
)

const PoolIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2 12h2a2 2 0 012 2v6a2 2 0 01-2 2H2v-10zm20 0h-2a2 2 0 00-2 2v6a2 2 0 002 2h2v-10zM7 4v8m10-8v8M7 4a3 3 0 016 0M11 4a3 3 0 016 0" />
  </svg>
)

const HammockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8c3 6 15 6 18 0M3 8l3-4m15 4l-3-4M6 16c4 4 8 4 12 0" />
  </svg>
)

const FishIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-2 0-4 1-6 3 2 2 4 3 6 3s4-1 6-3c-2-2-4-3-6-3zm-6 3c-2-1-4-1-4 0 0 1 2 1 4 0zm12 0c2-1 4-1 4 0 0 1-2 1-4 0zM9 11a1 1 0 100-2 1 1 0 000 2z" />
  </svg>
)

const HorseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 3c2 0 4 1 5 3l3 1v3l-2 1c0 2-1 4-3 5l1 5h-3l-1-4h-2l-1 4H7l1-5c-2-1-3-3-3-5L3 10V7l3-1c1-2 3-3 5-3h2zm1 5a1 1 0 100-2 1 1 0 000 2z" />
  </svg>
)

const ZiplineIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4l16 8M12 12v8M8 20h8M12 6a2 2 0 100-4 2 2 0 000 4z" />
  </svg>
)

const ClimbIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18M8 7h8M8 12h8M8 17h8M4 21h16" />
  </svg>
)

const QuadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 17a2 2 0 100-4 2 2 0 000 4zm14 0a2 2 0 100-4 2 2 0 000 4zM5 15h14M8 11l2-4h4l2 4M7 11h10v4H7v-4z" />
  </svg>
)

const CameraIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
  </svg>
)

const ZoomIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607zM10.5 7.5v6m3-3h-6" />
  </svg>
)

const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
)

const ChevronLeftIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
  </svg>
)

const ChevronRightIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
  </svg>
)

export default App
