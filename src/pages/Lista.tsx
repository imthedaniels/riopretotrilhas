import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import type { Reserva, Veiculo } from '../lib/supabase'
import './Lista.css'

const SENHA_ADMIN = 'julio'
const PRECO_PESSOA = 295
const PRECO_BARRACA = 60

// Toast types
interface Toast {
  id: number
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
}

// Confirm Modal types
interface ConfirmModal {
  show: boolean
  title: string
  message: string
  onConfirm: () => void
}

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
  const [formPrecisaCarona, setFormPrecisaCarona] = useState(false)
  const [salvando, setSalvando] = useState(false)

  // Abas
  const [abaAtiva, setAbaAtiva] = useState<'reservas' | 'caronas'>('reservas')

  // Caronas
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [showVeiculoForm, setShowVeiculoForm] = useState(false)
  const [novoMotorista, setNovoMotorista] = useState('')
  const [novoVagas, setNovoVagas] = useState(4)
  const [salvandoVeiculo, setSalvandoVeiculo] = useState(false)

  // Toast notifications
  const [toasts, setToasts] = useState<Toast[]>([])
  
  // Confirm modal
  const [confirmModal, setConfirmModal] = useState<ConfirmModal>({
    show: false,
    title: '',
    message: '',
    onConfirm: () => {}
  })

  const showToast = (type: Toast['type'], message: string) => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, type, message }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 4000)
  }

  const showConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmModal({ show: true, title, message, onConfirm })
  }

  const closeConfirm = () => {
    setConfirmModal({ show: false, title: '', message: '', onConfirm: () => {} })
  }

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
    if (autenticado) {
      carregarReservas()
      carregarVeiculos()
    }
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

  const carregarVeiculos = async () => {
    const { data, error } = await supabase
      .from('veiculos')
      .select('*')
      .order('motorista', { ascending: true })
    
    if (error) console.error('Erro ao carregar veículos:', error)
    else setVeiculos(data || [])
  }

  const salvarVeiculo = async () => {
    if (!novoMotorista.trim()) {
      showToast('warning', 'Digite o nome do motorista')
      return
    }
    setSalvandoVeiculo(true)
    
    const novoVeiculo: Omit<Veiculo, 'id'> = {
      motorista: novoMotorista.trim(),
      vagas: novoVagas,
      passageiros: []
    }

    const { error } = await supabase.from('veiculos').insert([novoVeiculo])
    
    if (error) {
      console.error('Erro ao salvar veículo:', error)
      showToast('error', 'Erro ao salvar veículo')
    } else {
      showToast('success', 'Veículo cadastrado com sucesso!')
      setNovoMotorista('')
      setNovoVagas(4)
      setShowVeiculoForm(false)
      carregarVeiculos()
    }
    setSalvandoVeiculo(false)
  }

  const adicionarPassageiro = async (veiculoId: number, pessoa: string) => {
    const veiculo = veiculos.find(v => v.id === veiculoId)
    if (!veiculo) return
    
    if (veiculo.passageiros.length >= veiculo.vagas) {
      showToast('warning', 'Este veículo já está cheio!')
      return
    }

    const novosPassageiros = [...veiculo.passageiros, pessoa]
    const { error } = await supabase
      .from('veiculos')
      .update({ passageiros: novosPassageiros })
      .eq('id', veiculoId)
    
    if (error) {
      console.error('Erro ao adicionar passageiro:', error)
      showToast('error', 'Erro ao adicionar passageiro')
    } else {
      showToast('success', `${pessoa.split(' ')[0]} adicionado ao veículo!`)
      carregarVeiculos()
    }
  }

  const removerPassageiro = async (veiculoId: number, pessoa: string) => {
    const veiculo = veiculos.find(v => v.id === veiculoId)
    if (!veiculo) return

    const novosPassageiros = veiculo.passageiros.filter(p => p !== pessoa)
    const { error } = await supabase
      .from('veiculos')
      .update({ passageiros: novosPassageiros })
      .eq('id', veiculoId)
    
    if (error) {
      console.error('Erro ao remover passageiro:', error)
      showToast('error', 'Erro ao remover passageiro')
    } else {
      showToast('info', `${pessoa.split(' ')[0]} removido do veículo`)
      carregarVeiculos()
    }
  }

  const excluirVeiculo = (id: number) => {
    showConfirm('Excluir Veículo', 'Tem certeza que deseja excluir este veículo?', async () => {
      const { error } = await supabase.from('veiculos').delete().eq('id', id)
      if (error) {
        console.error('Erro ao excluir:', error)
        showToast('error', 'Erro ao excluir veículo')
      } else {
        showToast('success', 'Veículo excluído com sucesso!')
        carregarVeiculos()
      }
      closeConfirm()
    })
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
      showToast('warning', 'Adicione pelo menos uma pessoa')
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
      observacoes: formObs || undefined,
      precisa_carona: formPrecisaCarona
    }

    const { error } = await supabase.from('reservas').insert([novaReserva])
    
    if (error) {
      console.error('Erro ao salvar:', error)
      showToast('error', 'Erro ao salvar reserva')
    } else {
      showToast('success', 'Reserva salva com sucesso!')
      setFormPessoas([''])
      setFormBarracas(0)
      setFormValorPago(0)
      setFormValorPagoDisplay('')
      setFormObs('')
      setFormPrecisaCarona(false)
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
    
    if (error) {
      console.error('Erro ao atualizar:', error)
      showToast('error', 'Erro ao atualizar pagamento')
    } else {
      showToast('success', 'Pagamento completo registrado!')
      carregarReservas()
    }
  }

  const marcarParcial = async (reserva: Reserva) => {
    const metade = reserva.valor_total / 2
    const { error } = await supabase
      .from('reservas')
      .update({ valor_pago: metade, status: 'parcial' })
      .eq('id', reserva.id)
    
    if (error) {
      console.error('Erro ao atualizar:', error)
      showToast('error', 'Erro ao atualizar pagamento')
    } else {
      showToast('success', 'Pagamento de 50% registrado!')
      carregarReservas()
    }
  }

  const completarPagamento = async (reserva: Reserva) => {
    const { error } = await supabase
      .from('reservas')
      .update({ valor_pago: reserva.valor_total, status: 'pago' })
      .eq('id', reserva.id)
    
    if (error) {
      console.error('Erro ao atualizar:', error)
      showToast('error', 'Erro ao atualizar pagamento')
    } else {
      showToast('success', 'Pagamento completo! 🎉')
      carregarReservas()
    }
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
    
    if (error) {
      console.error('Erro ao atualizar:', error)
      showToast('error', 'Erro ao salvar alterações')
    } else {
      showToast('success', 'Alterações salvas com sucesso!')
      setModalReserva(null)
      carregarReservas()
    }
  }

  const excluirReserva = (id: number) => {
    showConfirm('Excluir Reserva', 'Tem certeza que deseja excluir esta reserva? Esta ação não pode ser desfeita.', async () => {
      const { error } = await supabase.from('reservas').delete().eq('id', id)
      if (error) {
        console.error('Erro ao excluir:', error)
        showToast('error', 'Erro ao excluir reserva')
      } else {
        showToast('success', 'Reserva excluída com sucesso!')
        setModalReserva(null)
        carregarReservas()
      }
      closeConfirm()
    })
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

  // Pessoas confirmadas que precisam de carona
  const reservasPrecisandoCarona = confirmados.filter(r => r.precisa_carona === true)
  const todasPessoasPrecisandoCarona = reservasPrecisandoCarona.flatMap(r => r.pessoas)
  const pessoasEmVeiculos = veiculos.flatMap(v => v.passageiros)
  const pessoasSemCarona = todasPessoasPrecisandoCarona.filter(p => !pessoasEmVeiculos.includes(p))
  const totalVagas = veiculos.reduce((acc, v) => acc + v.vagas, 0)
  const totalOcupadas = veiculos.reduce((acc, v) => acc + v.passageiros.length, 0)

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

      {/* Abas */}
      <div className="tabs">
        <button 
          className={`tab ${abaAtiva === 'reservas' ? 'active' : ''}`}
          onClick={() => setAbaAtiva('reservas')}
        >
          📋 Reservas
        </button>
        <button 
          className={`tab ${abaAtiva === 'caronas' ? 'active' : ''}`}
          onClick={() => setAbaAtiva('caronas')}
        >
          🚗 Caronas
        </button>
      </div>

      {/* ABA RESERVAS */}
      {abaAtiva === 'reservas' && (
      <>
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

          <label className="carona-checkbox-admin">
            <input 
              type="checkbox" 
              checked={formPrecisaCarona} 
              onChange={(e) => setFormPrecisaCarona(e.target.checked)}
            />
            <span className="checkmark"></span>
            <span>🚗 Precisa de carona</span>
          </label>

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
      </>
      )}

      {/* ABA CARONAS */}
      {abaAtiva === 'caronas' && (
      <>
        {/* Dashboard Caronas */}
        <div className="dashboard-cards">
          <div className="dash-card">
            <span className="dash-icon">👥</span>
            <div className="dash-info">
              <span className="dash-value">{todasPessoasPrecisandoCarona.length}</span>
              <span className="dash-label">Precisam de carona</span>
            </div>
          </div>
          <div className="dash-card">
            <span className="dash-icon">🚗</span>
            <div className="dash-info">
              <span className="dash-value">{veiculos.length}</span>
              <span className="dash-label">Veículos</span>
            </div>
          </div>
          <div className="dash-card">
            <span className="dash-icon">💺</span>
            <div className="dash-info">
              <span className="dash-value">{totalOcupadas}/{totalVagas}</span>
              <span className="dash-label">Vagas ocupadas</span>
            </div>
          </div>
          <div className="dash-card pending">
            <span className="dash-icon">❓</span>
            <div className="dash-info">
              <span className="dash-value">{pessoasSemCarona.length}</span>
              <span className="dash-label">Sem carona</span>
            </div>
          </div>
        </div>

        {/* Actions Caronas */}
        <div className="lista-actions">
          <button className="add-btn" onClick={() => setShowVeiculoForm(!showVeiculoForm)}>
            {showVeiculoForm ? '✕ Cancelar' : '+ Adicionar Veículo'}
          </button>
          <button className="refresh-btn" onClick={carregarVeiculos}>
            🔄 Atualizar
          </button>
        </div>

        {/* Form Novo Veículo */}
        {showVeiculoForm && (
          <div className="form-card">
            <h3>Novo Veículo</h3>
            <div className="form-row">
              <div className="form-group" style={{ flex: 2 }}>
                <label>Motorista</label>
                <input
                  type="text"
                  value={novoMotorista}
                  onChange={(e) => setNovoMotorista(e.target.value)}
                  placeholder="Nome do motorista"
                />
              </div>
              <div className="form-group">
                <label>Vagas</label>
                <div className="quantity-control">
                  <button type="button" className="qty-btn" onClick={() => setNovoVagas(Math.max(1, novoVagas - 1))}>−</button>
                  <span className="qty-value">{novoVagas}</span>
                  <button type="button" className="qty-btn" onClick={() => setNovoVagas(novoVagas + 1)}>+</button>
                </div>
              </div>
            </div>
            <button className="save-btn" onClick={salvarVeiculo} disabled={salvandoVeiculo}>
              {salvandoVeiculo ? 'Salvando...' : '✓ Salvar Veículo'}
            </button>
          </div>
        )}

        {/* Lista de pessoas sem carona */}
        {pessoasSemCarona.length > 0 && (
          <div className="sem-carona-section">
            <h3>Pessoas sem carona ({pessoasSemCarona.length})</h3>
            <div className="sem-carona-list">
              {pessoasSemCarona.map((pessoa, i) => (
                <span key={i} className="sem-carona-tag">{pessoa}</span>
              ))}
            </div>
          </div>
        )}

        {/* Lista de Veículos */}
        <div className="veiculos-section">
          <h3>Veículos ({veiculos.length})</h3>
          
          {veiculos.length === 0 ? (
            <p className="empty">Nenhum veículo cadastrado</p>
          ) : (
            <div className="veiculos-grid">
              {veiculos.map((veiculo) => (
                <div key={veiculo.id} className="veiculo-card">
                  <div className="veiculo-header">
                    <h4>🚗 {veiculo.motorista}</h4>
                    <span className={`vagas-badge ${veiculo.passageiros.length >= veiculo.vagas ? 'cheio' : ''}`}>
                      {veiculo.passageiros.length}/{veiculo.vagas} vagas
                    </span>
                  </div>
                  
                  <div className="veiculo-passageiros">
                    {veiculo.passageiros.length === 0 ? (
                      <p className="empty-veiculo">Nenhum passageiro</p>
                    ) : (
                      veiculo.passageiros.map((passageiro, i) => (
                        <div key={i} className="passageiro-item">
                          <span>{passageiro}</span>
                          <button 
                            className="remove-passageiro" 
                            onClick={() => removerPassageiro(veiculo.id!, passageiro)}
                            title="Remover"
                          >
                            ✕
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {veiculo.passageiros.length < veiculo.vagas && pessoasSemCarona.length > 0 && (
                    <div className="adicionar-passageiro">
                      <select 
                        defaultValue="" 
                        onChange={(e) => {
                          if (e.target.value) {
                            adicionarPassageiro(veiculo.id!, e.target.value)
                            e.target.value = ''
                          }
                        }}
                      >
                        <option value="">+ Adicionar passageiro</option>
                        {pessoasSemCarona.map((pessoa, i) => (
                          <option key={i} value={pessoa}>{pessoa}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <button 
                    className="veiculo-delete" 
                    onClick={() => excluirVeiculo(veiculo.id!)}
                  >
                    🗑️ Excluir veículo
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </>
      )}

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

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <span className="toast-icon">
              {toast.type === 'success' && '✓'}
              {toast.type === 'error' && '✕'}
              {toast.type === 'warning' && '⚠'}
              {toast.type === 'info' && 'ℹ'}
            </span>
            <span className="toast-message">{toast.message}</span>
          </div>
        ))}
      </div>

      {/* Confirm Modal */}
      {confirmModal.show && (
        <div className="modal-overlay">
          <div className="modal confirm-modal">
            <h2>{confirmModal.title}</h2>
            <p className="confirm-message">{confirmModal.message}</p>
            <div className="confirm-actions">
              <button className="modal-btn cancel" onClick={closeConfirm}>
                Cancelar
              </button>
              <button className="modal-btn delete" onClick={confirmModal.onConfirm}>
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Lista
