import { z } from "zod";
import { areCanonicalCnaeLines, isCanonicalCnae } from "./cnae";
import { getIcmsDestinations } from "./destination";

export const SimNaoSchema = z.enum(["SIM", "NAO"]);
export const ContaPagamentoSchema = z.enum(["CASCO", "CLIENTE"]);
export const IntegralBeneficioSchema = z.enum(["INTEGRAL", "BENEFICIO"]);
const ICMS_DESTINACOES_SCHEMA = [
  "REVENDA",
  "INDUSTRIALIZACAO",
  "USO_E_CONSUMO",
  "ATIVO_IMOBILIZADO",
] as const;

export const RegimeTributacaoSchema = z.enum([
  "SIMPLES_NACIONAL",
  "LUCRO_PRESUMIDO",
  "LUCRO_REAL",
  "LUCRO_PRESUMIDO_OU_REAL",
]);

export const ResponsavelComercialSchema = z
  .string()
  .trim()
  .min(1, "Responsável comercial é obrigatório");
export const TipoOperacaoSchema = z.enum(["IMPORTACAO", "EXPORTACAO"]);
export const AnalistaResponsavelSchema = z
  .string()
  .trim()
  .min(1, "Analista é obrigatório");
export const AnuenciaImportacaoSchema = z.enum([
  "ANVISA",
  "MAPA",
  "IBAMA",
  "DFPC",
  "DPF",
  "MARINHA_AERONAUTICA",
  "CTMSP_CNEN",
  "MDIC_SECEX",
  "BACEN",
  "RFB",
  "INMETRO",
  "CNPQ_MCTI",
  "ICMBIO",
  "ANP",
  "ANTT_ANTAQ_ANAC",
]);
export const DestinacaoSchema = z.array(z.string().trim().min(1)).default([]);
export const SubtipoConsumoItemSchema = z.enum([
  "ATIVO_IMOBILIZADO_FIXO",
  "INSUMOS_PARA_INDUSTRIALIZACAO",
  "USO_E_CONSUMO",
]);
export const SubtipoConsumoSchema = z
  .array(SubtipoConsumoItemSchema)
  .default([]);
export const PortoFronteiraExportacaoSchema = z.enum([
  "FOZ_DO_IGUACU",
  "URUGUAIANA",
  "JAGUARAO",
  "CHUI",
  "CORUMBA",
]);

export const ContaBancariaSchema = z.object({
  banco: z.string().trim().optional().default(""),
  agencia: z.string().trim().optional().default(""),
  conta: z.string().trim().optional().default(""),
});

export const ContatoSchema = z.object({
  nome: z.string().trim().optional().default(""),
  cargoDepartamento: z.string().trim().optional().default(""),
  email: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || z.email().safeParse(value).success,
      "E-mail inválido. Informe um endereço válido ou deixe em branco.",
    )
    .optional()
    .default(""),
  telefone: z.string().trim().optional().default(""),
});

export const NcmItemSchema = z.object({
  codigo: z.string().trim().min(1, "NCM é obrigatório"),
  possuiBeneficio: z.enum(["SIM", "NAO"]).optional().nullable(),
  descricaoBeneficio: z.string().trim().optional().nullable(),
});

const BeneficioTributoSchema = z
  .object({
    regime: IntegralBeneficioSchema.optional(),
    detalheBeneficio: z.string().trim().optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (!value.regime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["regime"],
        message: "Selecione o regime do tributo",
      });
    }

    if (value.regime === "BENEFICIO" && !value.detalheBeneficio) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["detalheBeneficio"],
        message: "Detalhe do benefício é obrigatório",
      });
    }
  });

const ServicoDataSchema = z.string().trim().optional().nullable();

const ServicoValorOuSalarioSchema = z
  .object({
    habilitado: z.boolean(),
    tipoValor: z.enum(["MEIO_SALARIO_MINIMO", "SALARIO_MINIMO", "OUTRO", ""]),
    valor: z.number().optional().nullable(),
    observacao: z.string().trim().optional().nullable(),
    ultimaAtualizacao: ServicoDataSchema,
  })
  .superRefine((value, ctx) => {
    if (!value.habilitado) return;

    if (!value.tipoValor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tipoValor"],
        message: "Tipo de valor é obrigatório",
      });
    }

    if (
      value.tipoValor === "OUTRO" &&
      (value.valor == null || value.valor <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["valor"],
        message: "Informe um valor maior que zero",
      });
    }
  });

const ModalidadeServicoSchema = z.enum(["SIM", "NAO", "CASO_A_CASO"]);

const ServicoValorSimplesSchema = z
  .object({
    habilitado: z.boolean(),
    modalidade: ModalidadeServicoSchema.optional().nullable(),
    valor: z.number().optional().nullable(),
    observacao: z.string().trim().optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (!value.habilitado) return;
    if (!value.modalidade) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modalidade"],
        message: "Modalidade é obrigatória",
      });
    }
  });

const PrepostoTarifaEscolhidaSchema = z.object({
  id: z.string().trim(),
  codigo: z.string().trim().optional().nullable(),
  tipo: z.string().trim(),
  operacao: z.enum(["IMPORTACAO", "EXPORTACAO", "AMBAS"]),
  valor: z.number().optional().nullable(),
  valorDescricao: z.string().trim().optional().nullable(),
  condicao: z.string().trim(),
  principal: z.boolean(),
  moeda: z.string().trim().default("BRL"),
  observacoes: z.string().trim().optional().nullable(),
});

const PrepostoCredenciadoEscolhaSchema = z.object({
  id: z.string().trim(),
  nome: z.string().trim(),
  cpfMascarado: z.string().trim().optional().nullable(),
  registroRfb: z.string().trim().optional().nullable(),
  categoria: z.string().trim().optional().nullable(),
});

const PrepostoEscolhaSchema = z.object({
  id: z.string().trim().optional().nullable(),
  localidadeId: z.string().trim().optional().nullable(),
  nome: z.string().trim().optional().nullable(),
  cidade: z.string().trim().optional().nullable(),
  uf: z.string().trim().optional().nullable(),
  contatoNome: z.string().trim().optional().nullable(),
  telefone: z.string().trim().optional().nullable(),
  email: z.string().trim().optional().nullable(),
  valor: z.number().optional().nullable(),
  valorDescricao: z.string().trim().optional().nullable(),
  moeda: z.string().trim().optional().nullable(),
  descricaoLocal: z.string().trim().optional().nullable(),
  tarifaSelecionada: PrepostoTarifaEscolhidaSchema.optional().nullable(),
  tarifasDisponiveis: z
    .array(PrepostoTarifaEscolhidaSchema)
    .optional()
    .default([]),
  credenciados: z
    .array(PrepostoCredenciadoEscolhaSchema)
    .optional()
    .default([]),
  origem: z.enum(["API", "MANUAL"]).default("MANUAL"),
});

const ServicoPrepostoSchema = z
  .object({
    habilitado: z.boolean(),
    valor: z.number().optional().nullable(),
    modalidade: ModalidadeServicoSchema.optional().nullable(),
    inclusoNoDesembaracoCasco: SimNaoSchema.optional().nullable(),
    cidadesLiberacao: z.array(z.string().trim().min(1)).default([]),
    outroPorto: z.string().trim().optional().nullable(),
    outraFronteira: z.string().trim().optional().nullable(),
    prepostoSelecionado: PrepostoEscolhaSchema.optional().nullable(),
    observacao: z.string().trim().optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (!value.habilitado) return;

    if (!value.modalidade) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modalidade"],
        message: "Modalidade é obrigatória",
      });
    }
    if (!value.inclusoNoDesembaracoCasco) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["inclusoNoDesembaracoCasco"],
        message: "Informe se o preposto está incluso no desembaraço",
      });
    }
    if (
      (value.valor === null || value.valor === undefined) &&
      (value.prepostoSelecionado?.valor === null ||
        value.prepostoSelecionado?.valor === undefined) &&
      !value.prepostoSelecionado?.valorDescricao &&
      !value.prepostoSelecionado?.tarifaSelecionada?.valorDescricao
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["valor"],
        message: "Valor do preposto é obrigatório",
      });
    }

    if (
      value.prepostoSelecionado?.tarifasDisponiveis?.length &&
      !value.prepostoSelecionado.tarifaSelecionada
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["prepostoSelecionado", "tarifaSelecionada"],
        message: "Selecione a tarifa aplicada",
      });
    }
  });

const ServicoFreteInternacionalSchema = z
  .object({
    habilitado: z.boolean(),
    modalidade: ModalidadeServicoSchema.optional().nullable(),
    responsavelFrete: z
      .enum(["CASCO", "TERCEIRO", "CASO_A_CASO"])
      .default("CASCO"),
    prestadoresTerceiros: z
      .array(
        z.object({
          empresa: z.string().trim().optional().default(""),
          nomeSistema: z.string().trim().optional().default(""),
          url: z
            .union([z.literal(""), z.string().trim().url("URL inválida")])
            .optional()
            .default(""),
          login: z.string().trim().optional().default(""),
          senha: z.string().optional().default(""),
          contato: z.string().trim().optional().default(""),
          observacoes: z.string().trim().optional().default(""),
        }),
      )
      .default([]),
    ptaxNegociado: z.string().trim().optional().nullable(),
    observacao: z.string().trim().optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (!value.habilitado) return;

    if (value.responsavelFrete === "TERCEIRO") {
      if (value.prestadoresTerceiros.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["prestadoresTerceiros"],
          message: "Adicione ao menos um prestador terceiro",
        });
      }

      value.prestadoresTerceiros.forEach((prestador, index) => {
        if (!prestador.empresa) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["prestadoresTerceiros", index, "empresa"],
            message: "Empresa é obrigatória",
          });
        }
        if (!prestador.login) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["prestadoresTerceiros", index, "login"],
            message: "Login é obrigatório",
          });
        }
        if (!prestador.senha) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["prestadoresTerceiros", index, "senha"],
            message: "Senha é obrigatória",
          });
        }
      });
    }

    if (value.modalidade !== "NAO" && !value.ptaxNegociado) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ptaxNegociado"],
        message: "% PTAX negociada é obrigatória",
      });
    }
    if (!value.modalidade) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modalidade"],
        message: "Modalidade é obrigatória",
      });
    }
  });

const ServicoSeguroSchema = z
  .object({
    habilitado: z.boolean(),
    modalidade: ModalidadeServicoSchema.optional().nullable(),
    valorMinimo: z.number().optional().nullable(),
    percentualSobreCfr: z.number().optional().nullable(),
    dataInclusaoApolice: z.string().trim().optional().nullable(),
    descricaoComplementar: z.string().trim().optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (!value.habilitado) return;
    if (!value.modalidade) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modalidade"],
        message: "Modalidade é obrigatória",
      });
    }
  });

const ServicoFreteRodoviarioSchema = z
  .object({
    habilitado: z.boolean(),
    modalidade: ModalidadeServicoSchema.optional().nullable(),
    observacaoGeral: z.string().trim().optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (!value.habilitado || value.modalidade == "NAO") return;
    if (!value.modalidade) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modalidade"],
        message: "Modalidade é obrigatória",
      });
    }
  });

const RegimeEspecialItemSchema = z.object({
  nomeRegime: z.string().trim().min(1, "Nome do regime é obrigatório"),
  valor: z.number().positive("Valor deve ser maior que zero"),
});

const OutroCertificadoItemSchema = z.object({
  chave: z.string().trim().min(1, "Nome do certificado é obrigatório"),
  valor: z.number().positive("Valor é obrigatório"),
});

const ServicoOutrosCertificadosSchema = z
  .object({
    habilitado: z.boolean(),
    itens: z.array(OutroCertificadoItemSchema).default([]),
  })
  .superRefine((value, ctx) => {
    if (!value.habilitado) return;
    if (value.itens.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["itens"],
        message: "Adicione ao menos um certificado",
      });
    }
  });

export const ImportacaoSchema = z
  .object({
    analistaDA: z
      .array(AnalistaResponsavelSchema)
      .min(1, "Analista DA é obrigatório"),
    analistaAE: z.array(AnalistaResponsavelSchema).default([]),
    produtosImportados: z
      .string()
      .trim()
      .min(1, "Produtos importados é obrigatório"),
    ncms: z
      .array(
        z.object({
          codigo: z.string().trim().optional().nullable(),
          possuiBeneficio: z.enum(["SIM", "NAO"]).optional().nullable(),
          descricaoBeneficio: z.string().trim().optional().nullable(),
        }),
      )
      .default([]),
    observacaoNcms: z.string().trim().optional().nullable(),
    vinculoComExportador: SimNaoSchema,
    modaisEntrada: z
      .array(z.enum(["AEREO", "MARITIMO", "RODOVIARIO"]))
      .default([]),
    locaisEntrada: z.array(z.string().trim().min(1)).default([]),
    cidadesLocaisEntrada: z.array(z.string().trim().min(1)).default([]),
    outroLocalEntrada: z.string().trim().optional().nullable(),
    modaisDesembaraco: z
      .array(z.enum(["AEREO", "MARITIMO", "RODOVIARIO"]))
      .default([]),
    locaisDesembaraco: z.array(z.string().trim().min(1)).default([]),
    cidadesLocaisDesembaraco: z.array(z.string().trim().min(1)).default([]),
    outroLocalDesembaraco: z.string().trim().optional().nullable(),
    necessidadeDta: SimNaoSchema.optional().nullable(),
    necessidadeDtc: SimNaoSchema.optional().nullable(),
    necessidadeLiLpco: SimNaoSchema,
    anuencias: z.array(AnuenciaImportacaoSchema).default([]),
    outroOrgaoAnuente: z.string().trim().optional().nullable(),
    impostosFederais: z.object({
      contaPagamento: ContaPagamentoSchema,
      dadosContaCliente: ContaBancariaSchema.optional(),
      ii: BeneficioTributoSchema,
      ipi: BeneficioTributoSchema,
      pis: BeneficioTributoSchema,
      cofins: BeneficioTributoSchema,
      observacao: z.string().trim().optional().nullable(),
    }),
    afrmm: z.object({
      contaPagamento: ContaPagamentoSchema.optional(),
      dadosContaCliente: ContaBancariaSchema.optional(),
      regime: IntegralBeneficioSchema.optional(),
      detalheBeneficio: z.string().trim().optional().nullable(),
      observacao: z.string().trim().optional().nullable(),
    }),
    icms: z.object({
      contaPagamento: ContaPagamentoSchema.optional(),
      dadosContaCliente: ContaBancariaSchema.optional(),
      regime: IntegralBeneficioSchema.optional(),
      observacao: z.string().trim().optional().nullable(),
      porDestinacao: z
        .object({
          REVENDA: z
            .object({
              regime: IntegralBeneficioSchema.optional(),
              recolhida: z.string().trim().optional().nullable(),
              efetiva: z.string().trim().optional().nullable(),
            })
            .optional(),
          INDUSTRIALIZACAO: z
            .object({
              regime: IntegralBeneficioSchema.optional(),
              recolhida: z.string().trim().optional().nullable(),
              efetiva: z.string().trim().optional().nullable(),
            })
            .optional(),
          USO_E_CONSUMO: z
            .object({
              regime: IntegralBeneficioSchema.optional(),
              recolhida: z.string().trim().optional().nullable(),
              efetiva: z.string().trim().optional().nullable(),
            })
            .optional(),
          ATIVO_IMOBILIZADO: z
            .object({
              regime: IntegralBeneficioSchema.optional(),
              recolhida: z.string().trim().optional().nullable(),
              efetiva: z.string().trim().optional().nullable(),
            })
            .optional(),
        })
        .optional(),
    }),
    destinacao: DestinacaoSchema,
    subtipoConsumo: SubtipoConsumoSchema,
  })
  .superRefine((value, ctx) => {
    if (value.locaisEntrada.length === 0 && !value.outroLocalEntrada) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["locaisEntrada"],
        message: "Selecione ao menos um local de entrada ou informe outro",
      });
    }
    if (value.locaisDesembaraco.length === 0 && !value.outroLocalDesembaraco) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["locaisDesembaraco"],
        message: "Selecione ao menos um local de desembaraço ou informe outro",
      });
    }
    if (
      value.impostosFederais.contaPagamento === "CLIENTE" &&
      !value.impostosFederais.dadosContaCliente
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["impostosFederais", "dadosContaCliente"],
        message: "Dados da conta do cliente são obrigatórios",
      });
    }
    if (!value.afrmm.regime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["afrmm", "regime"],
        message: "Selecione o regime do AFRMM",
      });
    }
    if (value.afrmm.regime === "BENEFICIO" && !value.afrmm.detalheBeneficio) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["afrmm", "detalheBeneficio"],
        message: "Detalhe do benefício é obrigatório",
      });
    }
    if (!value.icms.regime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["icms", "regime"],
        message: "Selecione o regime do ICMS",
      });
    }
    getIcmsDestinations(value.destinacao, value.subtipoConsumo).forEach(
      (destino) => {
        if (
          ICMS_DESTINACOES_SCHEMA.includes(
            destino as (typeof ICMS_DESTINACOES_SCHEMA)[number],
          ) &&
          !value.icms.porDestinacao?.[
            destino as (typeof ICMS_DESTINACOES_SCHEMA)[number]
          ]?.regime
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["icms", "porDestinacao", destino, "regime"],
            message: "Selecione o regime desta destinação",
          });
        }
      },
    );
    if (!value.necessidadeDta) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["necessidadeDta"],
        message: "Necessidade de DTA é obrigatória",
      });
    }
    if (!value.necessidadeDtc) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["necessidadeDtc"],
        message: "Necessidade de DTC é obrigatória",
      });
    }
    if (
      value.destinacao.includes("CONSUMO") &&
      value.subtipoConsumo.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["subtipoConsumo"],
        message: "Subtipo de consumo é obrigatório",
      });
    }
  });

export const ExportacaoSchema = z
  .object({
    analistaDA: z
      .array(AnalistaResponsavelSchema)
      .min(1, "Analista DA é obrigatório"),
    analistaAE: z.array(AnalistaResponsavelSchema).default([]),
    produtosExportados: z
      .string()
      .trim()
      .min(1, "Produtos exportados é obrigatório"),
    ncms: z
      .array(
        z.object({
          codigo: z.string().trim().optional().nullable(),
          possuiBeneficio: z.enum(["SIM", "NAO"]).optional().nullable(),
          descricaoBeneficio: z.string().trim().optional().nullable(),
        }),
      )
      .default([]),
    observacaoNcms: z.string().trim().optional().nullable(),
    modaisSaida: z
      .array(z.enum(["AEREO", "MARITIMO", "RODOVIARIO"]))
      .default([]),
    urfsDespacho: z.array(z.string().trim().min(1)).default([]),
    outraUrfDespacho: z.string().trim().optional().nullable(),
    urfsEmbarque: z.array(z.string().trim().min(1)).default([]),
    outraUrfEmbarque: z.string().trim().optional().nullable(),
    destinacao: DestinacaoSchema,
    subtipoConsumo: SubtipoConsumoSchema,
  })
  .superRefine((value, ctx) => {
    if (
      value.destinacao.includes("CONSUMO") &&
      value.subtipoConsumo.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["subtipoConsumo"],
        message: "Subtipo de consumo é obrigatório",
      });
    }
  });

export const ServicosImportacaoSchema = z.object({
  despachoAduaneiroImportacao: ServicoValorOuSalarioSchema,
  preposto: ServicoPrepostoSchema,
  emissaoLiLpco: ServicoValorSimplesSchema,
  cadastroCatalogoProdutos: ServicoValorSimplesSchema,
  assessoria: ServicoValorOuSalarioSchema,
  freteInternacional: ServicoFreteInternacionalSchema,
  seguroInternacional: ServicoSeguroSchema,
  freteRodoviario: ServicoFreteRodoviarioSchema,
  regimeEspecial: z.array(RegimeEspecialItemSchema).default([]),
  emissaoNfe: ServicoValorSimplesSchema,
});

export const ServicosExportacaoSchema = z.object({
  despachoAduaneiroExportacao: ServicoValorOuSalarioSchema,
  preposto: ServicoPrepostoSchema,
  certificadoOrigem: ServicoValorSimplesSchema,
  certificadoFitossanitario: ServicoValorSimplesSchema,
  outrosCertificados: ServicoOutrosCertificadosSchema,
  assessoria: ServicoValorOuSalarioSchema,
  freteInternacional: ServicoFreteInternacionalSchema,
  seguroInternacional: ServicoSeguroSchema,
  freteRodoviario: ServicoFreteRodoviarioSchema,
  regimeEspecial: z.array(RegimeEspecialItemSchema).default([]),
});

export const EscopoSchema = z
  .object({
    sobreEmpresa: z.object({
      razaoSocial: z.string().trim().min(1, "Razão social é obrigatória"),
      nomeResumido: z.string().trim().optional().nullable(),
      cnpj: z.string().trim().min(14, "CNPJ é obrigatório"),
      inscricaoEstadual: z.string().trim().optional().nullable(),
      inscricaoMunicipal: z.string().trim().optional().nullable(),
      enderecoCompletoEscritorio: z
        .string()
        .trim()
        .min(1, "Endereço do escritório é obrigatório"),
      enderecoCompletoArmazem: z.string().trim().optional().nullable(),
      cnaePrincipal: z
        .string()
        .trim()
        .min(1, "CNAE principal é obrigatório")
        .refine(isCanonicalCnae, "Informe no formato 0000-0/00 - Descrição"),
      cnaeSecundario: z
        .string()
        .trim()
        .optional()
        .nullable()
        .refine(
          areCanonicalCnaeLines,
          "Informe um CNAE por linha no formato 0000-0/00 - Descrição",
        ),
      regimeTributacao: RegimeTributacaoSchema,
      responsavelComercial: ResponsavelComercialSchema,
      modalidadeRadar: z.enum([
        "RADAR_INATIVO",
        "RADAR_LIMITADO_50K",
        "RADAR_LIMITADO_150K",
        "RADAR_ILIMITADO",
      ]),
    }),
    contatos: z.array(ContatoSchema).default([]),
    operacao: z.object({
      tipos: z
        .array(TipoOperacaoSchema)
        .min(1, "Selecione ao menos uma operação"),
      importacao: ImportacaoSchema.optional(),
      exportacao: ExportacaoSchema.optional(),
    }),
    servicos: z.object({
      importacao: ServicosImportacaoSchema.optional(),
      exportacao: ServicosExportacaoSchema.optional(),
    }),
    financeiro: z.object({
      preferencia: z
        .enum(["TRANSFERENCIA", "TRANSFERECIA", "BOLETO", "PIX"])
        .default("TRANSFERENCIA"),
      dadosBancariosClienteDevolucaoSaldo: z
        .array(ContaBancariaSchema)
        .default([]),
      chavePIXClienteDevolucaoSaldo: z.string().trim().optional().nullable(),
      observacoesFinanceiro: z.string().trim().optional().nullable(),
    }),
    geral: z.object({
      descricao: z.string().trim().optional().nullable(),
    }),
  })
  .superRefine((value, ctx) => {
    const temImportacao = value.operacao.tipos.includes("IMPORTACAO");
    const temExportacao = value.operacao.tipos.includes("EXPORTACAO");

    if (temImportacao && !value.operacao.importacao) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["operacao", "importacao"],
        message: "Bloco de importação é obrigatório",
      });
    }
    if (temImportacao && !value.servicos.importacao) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["servicos", "importacao"],
        message: "Serviços de importação são obrigatórios",
      });
    }
    if (temExportacao && !value.operacao.exportacao) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["operacao", "exportacao"],
        message: "Bloco de exportação é obrigatório",
      });
    }
    if (temExportacao && !value.servicos.exportacao) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["servicos", "exportacao"],
        message: "Serviços de exportação são obrigatórios",
      });
    }
  });
