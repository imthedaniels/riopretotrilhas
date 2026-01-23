import { createClient } from '@supabase/supabase-js'

// Substitua com suas credenciais do Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'SUA_URL_AQUI'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'SUA_ANON_KEY_AQUI'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Tipos
export interface Reserva {
  id?: number
  nome: string
  pessoas: string[] // Array com nomes das pessoas
  quantidade_pessoas: number
  quantidade_barracas: number
  valor_total: number
  valor_pago: number
  status: 'pendente' | 'parcial' | 'pago'
  data_reserva: string
  observacoes?: string
  precisa_carona?: boolean
}

export interface Veiculo {
  id?: number
  motorista: string
  vagas: number
  passageiros: string[] // Array com nomes dos passageiros
}

