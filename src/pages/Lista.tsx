import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { Reserva } from '../lib/supabase'
import './Lista.css'

const SENHA_ADMIN = 'julio'
const PRECO_PESSOA = 295
const PRECO_BARRACA = 60

function Lista() {
  const [autenticado, setAutenticado] = useState(false)
  const [senhaInput, setSenhaInput] = useState('')
  const [senhaErro, setSenhaErro] = useState(false)
  
  const [reservas, setReservas] = useState<Reserva[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  
  // Modal states
  const [modalReserva, setModalReserva] = useState<Reserva | null>(null)
  const [modalMode, setModalMode] = useState<'view' | 'edit'>('view')
  const [showListaSimples, setShowListaSimples] = useState(false)
  const [editValorPago, setEditValorPago] = useState(0)
  const [editValorPagoDisplay, setEditValorPagoDisplay] = useState('')
  const [editObs, setEditObs] = useState('')
  
  // Form state
  const [formPessoas, setFormPessoas] = useState<string[]>([''])
  const [formBarracas, setFormBarracas] = useState(0)
  const [formValorPago, setFormValorPago] = useState(0)
  const [formValorPagoDisplay, setFormValorPagoDisplay] = useState('')
  const [formObs, setFormObs] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Máscara de moeda
  const handleValorChange = (valor: string, setValor: (v: number) => void, setDisplay: (v: string) => void) => {
    const apenasNumeros = valor.replace(/\D/g, '')
    const centavos = parseInt(apenasNumeros || '0', 10)
    const reais = centavos / 100
    setValor(reais)
    if (apenasNumeros === '') {
      setDisplay('')
    } else {
      setDisplay(reais.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }))
    }
  }

  useEffect(() => {
    const auth = localStorage.getItem('lista_auth')
    if (auth === 'true') setAutenticado(true)
  }, [])

  useEffect(() => {
    if (autenticado) carregarReservas()
  }, [autenticado])

  const verificarSenha = () => {
    if (senhaInput === SENHA_ADMIN) {
      setAutenticado(true)
      localStorage.setItem('lista_auth', 'true')
      setSenhaErro(false)
    } else {
      setSenhaErro(true)
    }
  }

  const logout = () => {
    setAutenticado(false)
    localStorage.removeItem('lista_auth')
  }

  const carregarReservas = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('reservas')
      .select('*')
      .order('data_reserva', { ascending: false })
    
    if (error) console.error('Erro ao carregar reservas:', error)
    else setReservas(data || [])
    setLoading(false)
  }

  const calcularValorTotal = () => {
    const pessoasValidas = formPessoas.filter(p => p.trim() !== '')
    return (pessoasValidas.length * PRECO_PESSOA) + (formBarracas * PRECO_BARRACA)
  }

  const adicionarPessoa = () => setFormPessoas([...formPessoas, ''])
  
  const removerPessoa = (index: number) => {
    if (formPessoas.length > 1) setFormPessoas(formPessoas.filter((_, i) => i !== index))
  }

  const atualizarPessoa = (index: number, valor: string) => {
    const novasPessoas = [...formPessoas]
    novasPessoas[index] = valor
    setFormPessoas(novasPessoas)
  }

  const salvarReserva = async () => {
    const pessoasValidas = formPessoas.filter(p => p.trim() !== '')
    if (pessoasValidas.length === 0) {
      alert('Adicione pelo menos uma pessoa')
      return
    }

    setSalvando(true)
    const valorTotal = calcularValorTotal()
    
    let status: 'pendente' | 'parcial' | 'pago' = 'pendente'
    if (formValorPago >= valorTotal) status = 'pago'
    else if (formValorPago > 0) status = 'parcial'

    const novaReserva: Omit<Reserva, 'id'> = {
      nome: pessoasValidas[0],
      pessoas: pessoasValidas,
      quantidade_pessoas: pessoasValidas.length,
      quantidade_barracas: formBarracas,
      valor_total: valorTotal,
      valor_pago: formValorPago,
      status,
      data_reserva: new Date().toISOString(),
      observacoes: formObs || undefined
    }

    const { error } = await supabase.from('reservas').insert([novaReserva])
    
    if (error) {
      console.error('Erro ao salvar:', error)
      alert('Erro ao salvar reserva')
    } else {
      setFormPessoas([''])
      setFormBarracas(0)
      setFormValorPago(0)
      setFormValorPagoDisplay('')
      setFormObs('')
      setShowForm(false)
      carregarReservas()
    }
    setSalvando(false)
  }

  const marcarComoPago = async (reserva: Reserva) => {
    const { error } = await supabase
      .from('reservas')
      .update({ valor_pago: reserva.valor_total, status: 'pago' })
      .eq('id', reserva.id)
    
    if (error) console.error('Erro ao atualizar:', error)
    else carregarReservas()
  }

  const marcarParcial = async (reserva: Reserva) => {
    const metade = reserva.valor_total / 2
    const { error } = await supabase
      .from('reservas')
      .update({ valor_pago: metade, status: 'parcial' })
      .eq('id', reserva.id)
    
    if (error) console.error('Erro ao atualizar:', error)
    else carregarReservas()
  }

  const completarPagamento = async (reserva: Reserva) => {
    const { error } = await supabase
      .from('reservas')
      .update({ valor_pago: reserva.valor_total, status: 'pago' })
      .eq('id', reserva.id)
    
    if (error) console.error('Erro ao atualizar:', error)
    else carregarReservas()
  }

  const salvarEdicao = async () => {
    if (!modalReserva) return
    
    let status: 'pendente' | 'parcial' | 'pago' = 'pendente'
    if (editValorPago >= modalReserva.valor_total) status = 'pago'
    else if (editValorPago > 0) status = 'parcial'

    const { error } = await supabase
      .from('reservas')
      .update({ valor_pago: editValorPago, status, observacoes: editObs || null })
      .eq('id', modalReserva.id)
    
    if (error) console.error('Erro ao atualizar:', error)
    else {
      setModalReserva(null)
      carregarReservas()
    }
  }

  const excluirReserva = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir esta reserva?')) return
    const { error } = await supabase.from('reservas').delete().eq('id', id)
    if (error) console.error('Erro ao excluir:', error)
    else {
      setModalReserva(null)
      carregarReservas()
    }
  }

  const abrirModal = (reserva: Reserva, mode: 'view' | 'edit') => {
    setModalReserva(reserva)
    setModalMode(mode)
    setEditValorPago(reserva.valor_pago)
    setEditValorPagoDisplay(reserva.valor_pago > 0 ? formatCurrency(reserva.valor_pago) : '')
    setEditObs(reserva.observacoes || '')
  }

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  // Lista de confirmados (quem já pagou qualquer valor)
  const confirmados = reservas.filter(r => r.valor_pago > 0)

  // Cálculos do dashboard (todas as reservas)
  const totalPessoas = reservas.reduce((acc, r) => acc + r.quantidade_pessoas, 0)
  const totalBarracas = reservas.reduce((acc, r) => acc + r.quantidade_barracas, 0)
  const valorTotalEsperado = reservas.reduce((acc, r) => acc + r.valor_total, 0)
  const valorTotalRecebido = reservas.reduce((acc, r) => acc + r.valor_pago, 0)
  const valorPendente = valorTotalEsperado - valorTotalRecebido

  // Cálculos dos confirmados
  const totalPessoasConfirmadas = confirmados.reduce((acc, r) => acc + r.quantidade_pessoas, 0)
  const totalBarracasConfirmadas = confirmados.reduce((acc, r) => acc + r.quantidade_barracas, 0)

  // Tela de login
  if (!autenticado) {
    return (
      <div className="lista-container">
        <div className="login-box">
          <h1>Área Restrita</h1>
          <p>Digite a senha para acessar</p>
          <input
            type="password"
            value={senhaInput}
            onChange={(e) => setSenhaInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && verificarSenha()}
            placeholder="Senha"
            className={senhaErro ? 'error' : ''}
          />
          {senhaErro && <span className="error-msg">Senha incorreta</span>}
          <button onClick={verificarSenha}>Entrar</button>
        </div>
      </div>
    )
  }

  return (
    <div className="lista-container">
      <header className="lista-header">
        <h1>Painel de Reservas</h1>
        <p>Carnaval 2026 - Camping Botucatu</p>
        <div className="header-buttons">
          <button className="lista-simples-btn" onClick={() => setShowListaSimples(true)}>Ver confirmados</button>
          <button className="logout-btn" onClick={logout}>Sair</button>
        </div>
      </header>

      {/* Dashboard Cards */}
      <div className="dashboard-cards">
        <div className="dash-card">
          <span className="dash-icon">👥</span>
          <div className="dash-info">
            <span className="dash-value">{totalPessoas}</span>
            <span className="dash-label">Pessoas</span>
          </div>
        </div>
        <div className="dash-card">
          <span className="dash-icon">⛺</span>
          <div className="dash-info">
            <span className="dash-value">{totalBarracas}</span>
            <span className="dash-label">Barracas</span>
          </div>
        </div>
        <div className="dash-card">
          <span className="dash-icon">💰</span>
          <div className="dash-info">
            <span className="dash-value">{formatCurrency(valorTotalRecebido)}</span>
            <span className="dash-label">Recebido</span>
          </div>
        </div>
        <div className="dash-card pending">
          <span className="dash-icon">⏳</span>
          <div className="dash-info">
            <span className="dash-value">{formatCurrency(valorPendente)}</span>
            <span className="dash-label">Pendente</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="lista-actions">
        <button className="add-btn" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancelar' : '+ Adicionar Reserva'}
        </button>
        <button className="refresh-btn" onClick={carregarReservas}>
          🔄 Atualizar
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="form-card">
          <h3>Nova Reserva</h3>

          <div className="form-group">
            <label>Participantes</label>
            {formPessoas.map((pessoa, index) => (
              <div key={index} className="pessoa-row">
                <input
                  type="text"
                  value={pessoa}
                  onChange={(e) => atualizarPessoa(index, e.target.value)}
                  placeholder={`Nome completo ${index + 1}`}
                />
                {formPessoas.length > 1 && (
                  <button className="remove-pessoa" onClick={() => removerPessoa(index)}>✕</button>
                )}
              </div>
            ))}
            <button className="add-pessoa-btn" onClick={adicionarPessoa}>+ Adicionar pessoa</button>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Barracas alugadas</label>
              <div className="quantity-control">
                <button type="button" className="qty-btn" onClick={() => setFormBarracas(Math.max(0, formBarracas - 1))}>−</button>
                <span className="qty-value">{formBarracas}</span>
                <button type="button" className="qty-btn" onClick={() => setFormBarracas(formBarracas + 1)}>+</button>
              </div>
            </div>
            <div className="form-group">
              <label>Valor já pago</label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="R$ 0,00"
                value={formValorPagoDisplay}
                onChange={(e) => handleValorChange(e.target.value, setFormValorPago, setFormValorPagoDisplay)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Observações</label>
            <textarea
              value={formObs}
              onChange={(e) => setFormObs(e.target.value)}
              placeholder="Observações opcionais..."
            />
          </div>

          <div className="form-total">
            <span>Valor Total:</span>
            <strong>{formatCurrency(calcularValorTotal())}</strong>
          </div>

          <button className="save-btn" onClick={salvarReserva} disabled={salvando}>
            {salvando ? 'Salvando...' : '✓ Salvar Reserva'}
          </button>
        </div>
      )}

      {/* Tabela de Reservas */}
      <div className="reservas-section">
        <h3>Reservas ({reservas.length})</h3>
        
        {loading ? (
          <p className="loading">Carregando...</p>
        ) : reservas.length === 0 ? (
          <p className="empty">Nenhuma reserva cadastrada</p>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="table-container">
              <table className="reservas-table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Pessoas</th>
                    <th>Barracas</th>
                    <th>Total</th>
                    <th>Pago</th>
                    <th>Status</th>
                    <th>Data</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {reservas.map((reserva) => (
                    <tr key={reserva.id} className={reserva.status}>
                      <td className="td-nome">{reserva.nome}</td>
                      <td>{reserva.quantidade_pessoas}</td>
                      <td>{reserva.quantidade_barracas}</td>
                      <td>{formatCurrency(reserva.valor_total)}</td>
                      <td className="td-pago">{formatCurrency(reserva.valor_pago)}</td>
                      <td>
                        <span className={`status-badge ${reserva.status}`}>
                          {reserva.status === 'pago' ? 'Completo' : reserva.status === 'parcial' ? 'Parcial' : 'Aguardando'}
                        </span>
                      </td>
                      <td>{new Date(reserva.data_reserva).toLocaleDateString('pt-BR')}</td>
                      <td className="td-actions">
                        <button className="action-btn view" onClick={() => abrirModal(reserva, 'view')} title="Ver detalhes">👁️</button>
                        <button className="action-btn edit" onClick={() => abrirModal(reserva, 'edit')} title="Editar">✏️</button>
                        {reserva.status === 'pendente' && (
                          <button className="action-btn partial" onClick={() => marcarParcial(reserva)} title="Confirmar 50%">50%</button>
                        )}
                        {reserva.status === 'parcial' && (
                          <button className="action-btn paid" onClick={() => completarPagamento(reserva)} title="Completar pagamento">✓</button>
                        )}
                        <button className="action-btn delete" onClick={() => excluirReserva(reserva.id!)} title="Excluir">🗑️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="mobile-cards">
              {reservas.map((reserva) => (
                <div key={reserva.id} className={`mobile-card ${reserva.status}`}>
                  <div className="mobile-card-header">
                    <h4>{reserva.nome}</h4>
                    <span className={`status-badge ${reserva.status}`}>
                      {reserva.status === 'pago' ? 'Pagamento Completo' : reserva.status === 'parcial' ? 'Pagamento Parcial' : 'Aguardando pagamento'}
                    </span>
                  </div>
                  <div className="mobile-card-info">
                    <span>👥 {reserva.quantidade_pessoas} pessoas</span>
                    {reserva.quantidade_barracas > 0 && <span>⛺ {reserva.quantidade_barracas}</span>}
                  </div>
                  <div className="mobile-card-values">
                    <div>
                      <small>Total</small>
                      <strong>{formatCurrency(reserva.valor_total)}</strong>
                    </div>
                    <div>
                      <small>Pago</small>
                      <strong className="pago">{formatCurrency(reserva.valor_pago)}</strong>
                    </div>
                    <div>
                      <small>Falta</small>
                      <strong className="falta">{formatCurrency(reserva.valor_total - reserva.valor_pago)}</strong>
                    </div>
                  </div>
                  <div className="mobile-card-actions">
                    <button className="action-btn view" onClick={() => abrirModal(reserva, 'view')}>👁️ Ver</button>
                    <button className="action-btn edit" onClick={() => abrirModal(reserva, 'edit')}>✏️ Editar</button>
                    {reserva.status === 'pendente' && (
                      <button className="action-btn partial" onClick={() => marcarParcial(reserva)}>50% Pago</button>
                    )}
                    {reserva.status === 'parcial' && (
                      <button className="action-btn paid" onClick={() => completarPagamento(reserva)}>Tudo pago</button>
                    )}
                    <button className="action-btn delete" onClick={() => excluirReserva(reserva.id!)}>🗑️ Excluir</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Modal */}
      {modalReserva && (
        <div className="modal-overlay">
          <div className="modal">
            <button className="modal-close" onClick={() => setModalReserva(null)}>✕</button>
            
            <h2>{modalMode === 'view' ? '📋 Detalhes da Reserva' : '✏️ Editar Reserva'}</h2>
            
            <div className="modal-content">
              <div className="modal-field">
                <label>Nome</label>
                <p>{modalReserva.nome}</p>
              </div>

              <div className="modal-field">
                <label>Participantes ({modalReserva.quantidade_pessoas})</label>
                <ul className="participantes-list">
                  {modalReserva.pessoas.map((pessoa, i) => (
                    <li key={i}>{pessoa}</li>
                  ))}
                </ul>
              </div>

              {modalReserva.quantidade_barracas > 0 && (
                <div className="modal-field">
                  <label>Barracas</label>
                  <p>⛺ {modalReserva.quantidade_barracas} barraca(s)</p>
                </div>
              )}

              <div className="modal-financeiro">
                <div className="fin-row">
                  <span>Valor Total</span>
                  <strong>{formatCurrency(modalReserva.valor_total)}</strong>
                </div>
                
                {modalMode === 'view' ? (
                  <>
                    <div className="fin-row">
                      <span>Valor Pago</span>
                      <strong className="pago">{formatCurrency(modalReserva.valor_pago)}</strong>
                    </div>
                    <div className="fin-row">
                      <span>Valor Pendente</span>
                      <strong className="pendente">{formatCurrency(modalReserva.valor_total - modalReserva.valor_pago)}</strong>
                    </div>
                  </>
                ) : (
                  <div className="fin-row edit">
                    <span>Valor Pago</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="R$ 0,00"
                      value={editValorPagoDisplay}
                      onChange={(e) => handleValorChange(e.target.value, setEditValorPago, setEditValorPagoDisplay)}
                    />
                  </div>
                )}
              </div>

              {modalMode === 'view' ? (
                modalReserva.observacoes && (
                  <div className="modal-field">
                    <label>Observações</label>
                    <p className="obs">{modalReserva.observacoes}</p>
                  </div>
                )
              ) : (
                <div className="modal-field">
                  <label>Observações</label>
                  <textarea
                    value={editObs}
                    onChange={(e) => setEditObs(e.target.value)}
                    placeholder="Observações..."
                  />
                </div>
              )}

              <div className="modal-field">
                <label>Data da Reserva</label>
                <p>{new Date(modalReserva.data_reserva).toLocaleDateString('pt-BR', { 
                  day: '2-digit', 
                  month: '2-digit', 
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}</p>
              </div>
            </div>

            <div className="modal-actions">
              {modalMode === 'view' ? (
                <>
                  <button className="modal-btn edit" onClick={() => setModalMode('edit')}>✏️ Editar</button>
                  {modalReserva.status !== 'pago' && (
                    <button className="modal-btn paid" onClick={() => { marcarComoPago(modalReserva); setModalReserva(null); }}>✓ Marcar como Pago</button>
                  )}
                  <button className="modal-btn delete" onClick={() => excluirReserva(modalReserva.id!)}>🗑️ Excluir</button>
                </>
              ) : (
                <>
                  <button className="modal-btn cancel" onClick={() => setModalMode('view')}>Cancelar</button>
                  <button className="modal-btn save" onClick={salvarEdicao}>💾 Salvar Alterações</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Lista de Confirmados */}
      {showListaSimples && (
        <div className="modal-overlay">
          <div className="modal lista-simples-modal">
            <button className="modal-close" onClick={() => setShowListaSimples(false)}>✕</button>
            
            <h2>Lista de Confirmados</h2>
            
            <div className="lista-simples-resumo">
              <span><strong>{totalPessoasConfirmadas}</strong> pessoas</span>
              <span><strong>{totalBarracasConfirmadas}</strong> barracas</span>
              <span><strong>{confirmados.length}</strong> reservas</span>
            </div>

            <div className="lista-simples-content">
              {confirmados.length === 0 ? (
                <p className="empty" style={{ padding: '30px 0' }}>Nenhum confirmado ainda</p>
              ) : (
                confirmados.map((reserva, index) => (
                  <div key={reserva.id} className="lista-simples-item">
                    <span className="lista-simples-num">{index + 1}</span>
                    <div className="lista-simples-info">
                      <strong>{reserva.nome}</strong>
                      <span>{reserva.quantidade_pessoas} pessoa{reserva.quantidade_pessoas > 1 ? 's' : ''}{reserva.quantidade_barracas > 0 && ` • ${reserva.quantidade_barracas} barraca${reserva.quantidade_barracas > 1 ? 's' : ''}`}</span>
                    </div>
                    <span className={`status-dot ${reserva.status}`}></span>
                  </div>
                ))
              )}
            </div>

            <button className="modal-btn cancel" onClick={() => setShowListaSimples(false)} style={{ width: '100%', marginTop: '20px' }}>
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Lista
