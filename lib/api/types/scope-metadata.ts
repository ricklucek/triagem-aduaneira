export interface PrepostoAdminContact {
  id: string;
  nome: string;
  localidade: string;
  operacao: "IMPORTACAO" | "EXPORTACAO";
  contatoNome?: string;
  telefone?: string;
  email?: string;
  valor: number;
  observacoes?: string;
}

export interface AdminSettingsResponse {
  salarioMinimoVigente: number;
  dadosBancariosCasco: {
    banco: string;
    nome_banco?: string;
    agencia: string;
    conta: string;
  };
  prepostosContatos?: PrepostoAdminContact[];
}

export interface ScopeResponsible {
  id: string;
  nome: string;
  email: string;
  role: string;
  setor: string;
}

export interface ScopeMetadataResponse {
  informacoesFixas: AdminSettingsResponse;
  responsaveis: ScopeResponsible[];
}

export type UpdateAdminSettingsPayload = AdminSettingsResponse;
