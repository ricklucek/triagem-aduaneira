import { EscopoForm } from "./types";

export const escopoFormDefault: EscopoForm = {
  sobreEmpresa: {
    razaoSocial: "",
    nomeResumido: "",
    cnpj: "",
    inscricaoEstadual: "",
    inscricaoMunicipal: "",
    enderecoCompletoEscritorio: "",
    enderecoCompletoArmazem: "",
    cnaePrincipal: "",
    cnaeSecundario: "",
    regimeTributacao: "SIMPLES_NACIONAL",
    responsavelComercial: "",
    modalidadeRadar: "RADAR_INATIVO",
  },

  contatos: [
    {
      nome: "",
      cargoDepartamento: "",
      email: "",
      telefone: "",
    },
  ],

  operacao: {
    tipos: [],
  },

  servicos: {},

  financeiro: {
    preferencia: "TRANSFERENCIA",
    dadosBancariosClienteDevolucaoSaldo: [
      {
        banco: "",
        agencia: "",
        conta: "",
      },
    ],
    observacoesFinanceiro: "",
  },

  geral: {
    descricao: "",
  },
};
