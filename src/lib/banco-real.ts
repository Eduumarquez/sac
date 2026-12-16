"use client";

/**
 * Banco de verdade (Supabase) com a mesma forma do banco de demonstração.
 *
 * - Carregar: lê as tabelas da academia da sessão. O RLS do banco decide o que
 *   cada pessoa recebe (o aluno só os dados dele, o personal só os alunos dele...).
 * - Gravar: as telas continuam usando `alterar(fn)`. Aqui o antes e o depois são
 *   convertidos em linhas de tabela e só as linhas novas, mudadas ou removidas
 *   vão para o banco.
 */
import { useEffect, useSyncExternalStore } from "react";
import type {
  Acesso, Agendamento, AgendamentoCobertura, Aluno, Anamnese, Aula, AvaliacaoFisica, BancoDados, Checkin,
  Cobranca, ConsultaNutricional, ContatoRetencao, CoberturaPersonal, Credito, Encaminhamento, Exame,
  FeedbackTreino, Lembrete, Meta, Nota, PedidoCancelamento, Plano, PlanoAlimentar, Produto, Profissional,
  RegistroCarga, Treino, Venda, Lead, InteracaoComercial, TarefaComercial,
} from "./tipos";
import { useSessao } from "./sessao";
import { criarClienteNavegador } from "./supabase/client";
import { registrarErro } from "./monitoramento";

export type Linha = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Referência a outra linha: só passa id válido; ids de demonstração viram null. */
export const ref = (v?: string | null) => (v && UUID.test(v) ? v : null);
const dia = (v?: string | null) => (v ? v.slice(0, 10) : null);
const nulo = <T,>(v: T | undefined) => (v === undefined ? null : v);
const num = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));
const txt = (v: unknown) => (v === null || v === undefined ? undefined : String(v));
const hora = (v: unknown) => String(v ?? "").slice(0, 5);

type Colecao = {
  tabela: string;
  /** Coluna(s) que identificam a linha para atualizar e apagar. */
  chaves: string[];
  extrair: (db: BancoDados, academiaId: string) => Linha[];
};

const porId = (tabela: string, extrair: Colecao["extrair"]): Colecao => ({ tabela, chaves: ["id"], extrair });

/** Ordem de gravação (pais antes dos filhos). Apagar segue a ordem inversa. */
export const COLECOES: Colecao[] = [
  porId("planos", (db, ac) => db.planos.map((p) => ({
    id: p.id, academia_id: ac, nome: p.nome, valor_centavos: p.valorCentavos, periodicidade_meses: p.periodicidadeMeses,
    inclui_personal: p.incluiPersonal, inclui_nutricionista: p.incluiNutricionista, descricao: p.descricao, agregador: nulo(p.agregador),
  }))),
  porId("alunos", (db, ac) => db.alunos.map((a) => ({
    id: a.id, academia_id: ac, nome: a.nome, cpf: nulo(a.cpf), telefone: a.telefone, email: a.email,
    data_nascimento: dia(a.nascimento), objetivo: a.objetivo, plano_id: ref(a.planoId), professor_id: ref(a.personalId),
    nutricionista_id: ref(a.nutricionistaId), matriculado_em: dia(a.matriculadoEm), status: a.status, origem: a.origem,
    consentimento_saude_em: nulo(a.consentimentoSaudeEm), pausado_ate: dia(a.pausadoAte),
  }))),
  { tabela: "anamneses", chaves: ["aluno_id"], extrair: (db, ac) => db.anamneses.map((x) => ({
    academia_id: ac, aluno_id: x.alunoId, respostas: x.respostas, lesoes: x.lesoes, medicamentos: x.medicamentos,
    observacoes: x.observacoes, criado_em: x.data,
  })) },
  porId("checkins", (db, ac) => db.checkins.map((c) => ({ id: c.id, academia_id: ac, aluno_id: c.alunoId, feito_em: c.data, metodo: c.via ?? "app" }))),
  porId("cobrancas", (db, ac) => db.cobrancas.map((c) => ({
    id: c.id, academia_id: ac, aluno_id: c.alunoId, valor_centavos: c.valorCentavos, vencimento: dia(c.vencimento),
    status: c.status, pago_em: nulo(c.pagoEm), metodo: nulo(c.metodo),
  }))),
  porId("lembretes_cobranca", (db, ac) => db.lembretes.map((l) => ({ id: l.id, academia_id: ac, cobranca_id: l.cobrancaId, etapa: l.etapa, enviado_em: l.data }))),
  porId("treinos", (db, ac) => db.treinos.map((t) => ({
    id: t.id, academia_id: ac, aluno_id: t.alunoId, professor_id: ref(t.personalId), nome: t.nome, criado_em: t.criadoEm,
    ativo: t.ativo, divisoes: t.divisoes,
  }))),
  porId("registros_carga", (db, ac) => db.registrosCarga.map((r) => ({
    id: r.id, academia_id: ac, aluno_id: r.alunoId, exercicio: r.exercicio, carga_kg: r.cargaKg, repeticoes: r.repeticoes, feito_em: r.data,
  }))),
  porId("avaliacoes_fisicas", (db, ac) => db.avaliacoes.map((a) => ({
    id: a.id, academia_id: ac, aluno_id: a.alunoId, personal_id: ref(a.personalId), feita_em: a.data, peso_kg: a.pesoKg,
    altura_cm: a.alturaCm, gordura_pct: nulo(a.gorduraPct), cintura_cm: nulo(a.cinturaCm), quadril_cm: nulo(a.quadrilCm),
    braco_cm: nulo(a.bracoCm), coxa_cm: nulo(a.coxaCm), massa_magra_kg: nulo(a.massaMagraKg), massa_muscular_kg: nulo(a.massaMuscularKg),
    agua_pct: nulo(a.aguaPct), gordura_visceral: nulo(a.gorduraVisceral), metabolismo_basal_kcal: nulo(a.metabolismoBasalKcal),
    origem: nulo(a.origem), observacoes: nulo(a.observacoes),
  }))),
  porId("planos_alimentares", (db, ac) => db.planosAlimentares.map((p) => ({
    id: p.id, academia_id: ac, aluno_id: p.alunoId, nutricionista_id: ref(p.nutricionistaId), criado_em: p.criadoEm, ativo: p.ativo,
    meta_kcal: p.metaKcal, proteina_g: nulo(p.proteinaG), restricoes: p.restricoes ?? [], refeicoes: p.refeicoes, orientacoes: p.orientacoes,
  }))),
  porId("consultas_nutricionais", (db, ac) => db.consultas.map((c) => ({
    id: c.id, academia_id: ac, aluno_id: c.alunoId, nutricionista_id: ref(c.nutricionistaId), feita_em: c.data,
    peso_kg: nulo(c.pesoKg), adesao: nulo(c.adesao), anotacoes: c.anotacoes, proximo_retorno: dia(c.proximoRetorno),
  }))),
  porId("contatos_retencao", (db, ac) => db.contatos.map((c) => ({
    id: c.id, academia_id: ac, aluno_id: c.alunoId, contatado_em: c.data, responsavel_id: ref(c.responsavelId), resultado: c.resultado,
  }))),
  porId("notas_equipe", (db, ac) => db.notas.map((n) => ({
    id: n.id, academia_id: ac, aluno_id: n.alunoId, autor_id: n.autorId === n.alunoId ? null : ref(n.autorId), texto: n.texto, criado_em: n.data,
  }))),
  porId("feedbacks_treino", (db, ac) => db.feedbacks.map((f) => ({
    id: f.id, academia_id: ac, aluno_id: f.alunoId, divisao: f.divisao, sensacao: f.sensacao, comentario: nulo(f.comentario), criado_em: f.data,
  }))),
  porId("metas", (db, ac) => db.metas.map((m) => ({
    id: m.id, academia_id: ac, aluno_id: m.alunoId, tipo: m.tipo, inicial: m.inicial, alvo: m.alvo, prazo: dia(m.prazo),
    criada_por: ref(m.criadaPorId), criada_em: m.criadaEm,
  }))),
  porId("pedidos_cancelamento", (db, ac) => db.cancelamentos.map((p) => ({
    id: p.id, academia_id: ac, aluno_id: p.alunoId, motivo: p.motivo, origem: p.origem, resultado: p.resultado,
    detalhe: nulo(p.detalhe), valor_mensal_centavos: p.valorMensalCentavos, criado_em: p.data,
  }))),
  porId("aulas", (db, ac) => db.aulas.map((a) => ({
    id: a.id, academia_id: ac, nome: a.nome, inicio: a.inicio, duracao_min: a.duracaoMin, profissional_id: ref(a.profissionalId), vagas: a.vagas,
  }))),
  { tabela: "reservas_aula", chaves: ["aula_id", "aluno_id"], extrair: (db, ac) =>
    db.aulas.flatMap((a) => a.inscritos.map((alunoId) => ({ aula_id: a.id, aluno_id: alunoId, academia_id: ac }))) },
  porId("agendamentos", (db, ac) => db.agendamentos.map((a) => ({
    id: a.id, academia_id: ac, aluno_id: a.alunoId, profissional_id: a.profissionalId, tipo: a.tipo, inicio: a.inicio, status: a.status,
  }))),
  porId("coberturas_personal", (db, ac) => db.coberturas.map((c) => ({
    id: c.id, academia_id: ac, personal_id: c.personalId, substituto_id: c.substitutoId, dia: dia(c.dia), inicio: c.inicio, fim: c.fim,
    status: c.status, criada_em: c.criadaEm,
  }))),
  { tabela: "coberturas_personal_alunos", chaves: ["cobertura_id", "aluno_id"], extrair: (db, ac) =>
    db.coberturas.flatMap((c) => c.alunosIds.map((alunoId) => ({ academia_id: ac, cobertura_id: c.id, aluno_id: alunoId }))) },
  { tabela: "coberturas_personal_agendamentos", chaves: ["cobertura_id", "agendamento_id"], extrair: (db, ac) =>
    db.agendamentosCobertura.map((a) => ({ academia_id: ac, cobertura_id: a.coberturaId, agendamento_id: a.agendamentoId, aluno_id: a.alunoId })) },
  porId("acessos", (db, ac) => db.acessos.map((a) => ({
    id: a.id, academia_id: ac, aluno_id: a.alunoId, via: a.via, liberado: a.liberado, motivo: nulo(a.motivo), criado_em: a.data,
  }))),
  porId("produtos", (db, ac) => db.produtos.map((p) => ({
    id: p.id, academia_id: ac, nome: p.nome, categoria: p.categoria, preco_centavos: p.precoCentavos, descricao: p.descricao,
    estoque: nulo(p.estoque), emoji: p.emoji, sessoes: nulo(p.sessoes), papel: nulo(p.papel), comissao_pct: nulo(p.comissaoPct), ativo: p.ativo,
  }))),
  porId("vendas", (db, ac) => db.vendas.map((v) => ({
    id: v.id, academia_id: ac, aluno_id: v.alunoId, data: v.data, itens: v.itens, total_centavos: v.totalCentavos, status: v.status, origem: v.origem,
  }))),
  porId("creditos", (db, ac) => db.creditos.map((c) => ({
    id: c.id, academia_id: ac, aluno_id: c.alunoId, produto_id: ref(c.produtoId), profissional_id: ref(c.profissionalId),
    sessoes_total: c.sessoesTotal, usos: c.usos, comprado_em: c.compradoEm,
  }))),
  porId("exames", (db, ac) => db.exames.map((e) => ({
    id: e.id, academia_id: ac, aluno_id: e.alunoId, data: e.data, laboratorio: nulo(e.laboratorio), arquivo_nome: nulo(e.arquivoNome),
    valores: e.valores, enviado_por: e.enviadoPor,
  }))),
  porId("encaminhamentos", (db, ac) => db.encaminhamentos.map((e) => ({
    id: e.id, academia_id: ac, aluno_id: e.alunoId, de_id: ref(e.deId), para_id: e.paraId, data: e.data, motivo: e.motivo,
    status: e.status, liberacao: nulo(e.liberacao), liberado_em: nulo(e.liberadoEm),
  }))),
  porId("leads", (db, ac) => (db.leads ?? []).map((l) => ({
    id: l.id, academia_id: ac, nome: l.nome, email: nulo(l.email), telefone: nulo(l.telefone), origem: l.origem, etapa: l.etapa,
    responsavel_id: ref(l.responsavelId), criado_em: l.criadoEm, atualizado_em: l.atualizadoEm, proximo_contato_em: nulo(l.proximoContatoEm),
    motivo_perda: nulo(l.motivoPerda), aluno_id: ref(l.alunoId),
  }))),
  porId("interacoes_comerciais", (db, ac) => (db.interacoesComerciais ?? []).map((i) => ({
    id: i.id, academia_id: ac, lead_id: i.leadId, data: i.data, autor_id: ref(i.autorId), canal: i.canal, resumo: i.resumo,
  }))),
  porId("tarefas_comerciais", (db, ac) => (db.tarefasComerciais ?? []).map((t) => ({
    id: t.id, academia_id: ac, lead_id: t.leadId, titulo: t.titulo, vence_em: t.venceEm, responsavel_id: ref(t.responsavelId), status: t.status,
  }))),
];

export type Mudanca = { tabela: string; chaves: string[]; gravar: Linha[]; apagar: Linha[] };

/** O que mudou entre dois estados, tabela a tabela, já na forma de linhas. */
export function diferencas(antes: BancoDados, depois: BancoDados, academiaId: string): Mudanca[] {
  return COLECOES.map((c) => {
    const chave = (l: Linha) => c.chaves.map((k) => String(l[k])).join("|");
    const velhas = new Map(c.extrair(antes, academiaId).map((l) => [chave(l), JSON.stringify(l)]));
    const novas = c.extrair(depois, academiaId);
    const chavesNovas = new Set(novas.map(chave));
    const gravar = novas.filter((l) => velhas.get(chave(l)) !== JSON.stringify(l));
    const apagar = c.extrair(antes, academiaId)
      .filter((l) => !chavesNovas.has(chave(l)))
      .map((l) => Object.fromEntries(c.chaves.map((k) => [k, l[k]])));
    return { tabela: c.tabela, chaves: c.chaves, gravar, apagar };
  }).filter((m) => m.gravar.length || m.apagar.length);
}

// ---------- leitura: linhas do banco -> forma usada pelas telas ----------

const PAPEL: Record<string, Profissional["papel"]> = {
  dono: "dono", recepcao: "recepcao", professor: "personal", personal: "personal",
  nutricionista: "nutricionista", fisioterapeuta: "fisioterapeuta",
};

export function montarBanco(nomeAcademia: string, t: Record<string, Linha[]>): BancoDados {
  const reservas = t.reservas_aula ?? [];
  const cobAlunos = t.coberturas_personal_alunos ?? [];
  return {
    versao: 1,
    academia: { nome: nomeAcademia },
    profissionais: (t.equipe ?? []).map((e): Profissional => {
      const papeis = ((e.papeis as string[] | null) ?? []).filter((p) => p !== "dono");
      return {
        id: String(e.id), nome: String(e.nome), papel: PAPEL[papeis[0] ?? String(e.papel)] ?? "recepcao",
        registro: txt(e.registro_profissional), telefone: txt(e.telefone),
      };
    }),
    planos: (t.planos ?? []).map((p): Plano => ({
      id: String(p.id), nome: String(p.nome), valorCentavos: Number(p.valor_centavos), periodicidadeMeses: Number(p.periodicidade_meses),
      incluiPersonal: Boolean(p.inclui_personal), incluiNutricionista: Boolean(p.inclui_nutricionista), descricao: String(p.descricao ?? ""),
      agregador: (p.agregador as Plano["agregador"]) ?? undefined,
    })),
    alunos: (t.alunos ?? []).map((a): Aluno => ({
      id: String(a.id), nome: String(a.nome), cpf: txt(a.cpf), telefone: String(a.telefone ?? ""), email: String(a.email ?? ""),
      nascimento: String(a.data_nascimento ?? ""), objetivo: (a.objetivo as Aluno["objetivo"]) ?? "saude", planoId: String(a.plano_id ?? ""),
      personalId: txt(a.professor_id), nutricionistaId: txt(a.nutricionista_id), matriculadoEm: String(a.matriculado_em),
      status: a.status as Aluno["status"], origem: a.origem === "outro" ? "direto" : (a.origem as Aluno["origem"]),
      consentimentoSaudeEm: txt(a.consentimento_saude_em), pausadoAte: txt(a.pausado_ate),
    })),
    anamneses: (t.anamneses ?? []).map((x): Anamnese => ({
      alunoId: String(x.aluno_id), data: String(x.criado_em), respostas: (x.respostas as Anamnese["respostas"]) ?? {},
      lesoes: String(x.lesoes ?? ""), medicamentos: String(x.medicamentos ?? ""), observacoes: String(x.observacoes ?? ""),
    })),
    checkins: (t.checkins ?? []).map((c): Checkin => ({
      id: String(c.id), alunoId: String(c.aluno_id), data: String(c.feito_em),
      via: (c.metodo === "qrcode" ? "qr" : c.metodo) as Checkin["via"],
    })),
    cobrancas: (t.cobrancas ?? []).map((c): Cobranca => ({
      id: String(c.id), alunoId: String(c.aluno_id), valorCentavos: Number(c.valor_centavos), vencimento: String(c.vencimento),
      status: (c.status === "cancelado" ? "pendente" : c.status) as Cobranca["status"], pagoEm: txt(c.pago_em),
      metodo: (c.metodo as Cobranca["metodo"]) ?? undefined,
    })),
    treinos: (t.treinos ?? []).map((x): Treino => ({
      id: String(x.id), alunoId: String(x.aluno_id), personalId: String(x.professor_id ?? ""), nome: String(x.nome),
      criadoEm: String(x.criado_em), ativo: Boolean(x.ativo), divisoes: (x.divisoes as Treino["divisoes"]) ?? [],
    })),
    registrosCarga: (t.registros_carga ?? []).map((r): RegistroCarga => ({
      id: String(r.id), alunoId: String(r.aluno_id), exercicio: String(r.exercicio), cargaKg: Number(r.carga_kg),
      repeticoes: Number(r.repeticoes ?? 0), data: String(r.feito_em),
    })),
    avaliacoes: (t.avaliacoes_fisicas ?? []).map((a): AvaliacaoFisica => ({
      id: String(a.id), alunoId: String(a.aluno_id), personalId: String(a.personal_id ?? ""), data: String(a.feita_em),
      pesoKg: Number(a.peso_kg), alturaCm: Number(a.altura_cm), gorduraPct: num(a.gordura_pct), cinturaCm: num(a.cintura_cm),
      quadrilCm: num(a.quadril_cm), bracoCm: num(a.braco_cm), coxaCm: num(a.coxa_cm), massaMagraKg: num(a.massa_magra_kg),
      massaMuscularKg: num(a.massa_muscular_kg), aguaPct: num(a.agua_pct), gorduraVisceral: num(a.gordura_visceral),
      metabolismoBasalKcal: num(a.metabolismo_basal_kcal), origem: (a.origem as AvaliacaoFisica["origem"]) ?? undefined,
      observacoes: txt(a.observacoes),
    })),
    planosAlimentares: (t.planos_alimentares ?? []).map((p): PlanoAlimentar => ({
      id: String(p.id), alunoId: String(p.aluno_id), nutricionistaId: String(p.nutricionista_id ?? ""), criadoEm: String(p.criado_em),
      ativo: Boolean(p.ativo), metaKcal: Number(p.meta_kcal), proteinaG: num(p.proteina_g),
      restricoes: (p.restricoes as string[] | null)?.length ? (p.restricoes as string[]) : undefined,
      refeicoes: (p.refeicoes as PlanoAlimentar["refeicoes"]) ?? [], orientacoes: String(p.orientacoes ?? ""),
    })),
    consultas: (t.consultas_nutricionais ?? []).map((c): ConsultaNutricional => ({
      id: String(c.id), alunoId: String(c.aluno_id), nutricionistaId: String(c.nutricionista_id ?? ""), data: String(c.feita_em),
      pesoKg: num(c.peso_kg), adesao: num(c.adesao) as ConsultaNutricional["adesao"], anotacoes: String(c.anotacoes ?? ""),
      proximoRetorno: txt(c.proximo_retorno),
    })),
    contatos: (t.contatos_retencao ?? []).map((c): ContatoRetencao => ({
      id: String(c.id), alunoId: String(c.aluno_id), data: String(c.contatado_em ?? c.criado_em), responsavelId: txt(c.responsavel_id),
      resultado: (["contatado", "voltou", "sem_resposta"].includes(String(c.resultado)) ? c.resultado : "contatado") as ContatoRetencao["resultado"],
    })),
    coberturas: (t.coberturas_personal ?? []).map((c): CoberturaPersonal => ({
      id: String(c.id), personalId: String(c.personal_id), substitutoId: String(c.substituto_id), dia: String(c.dia),
      inicio: hora(c.inicio), fim: hora(c.fim), status: c.status as CoberturaPersonal["status"], criadaEm: String(c.criada_em),
      alunosIds: cobAlunos.filter((x) => x.cobertura_id === c.id).map((x) => String(x.aluno_id)),
    })),
    agendamentosCobertura: (t.coberturas_personal_agendamentos ?? []).map((a): AgendamentoCobertura => ({
      coberturaId: String(a.cobertura_id), agendamentoId: String(a.agendamento_id), alunoId: String(a.aluno_id),
    })),
    notas: (t.notas_equipe ?? []).map((n): Nota => ({
      id: String(n.id), alunoId: String(n.aluno_id), autorId: String(n.autor_id ?? n.aluno_id), data: String(n.criado_em), texto: String(n.texto),
    })),
    feedbacks: (t.feedbacks_treino ?? []).map((f): FeedbackTreino => ({
      id: String(f.id), alunoId: String(f.aluno_id), data: String(f.criado_em), divisao: String(f.divisao),
      sensacao: Number(f.sensacao) as FeedbackTreino["sensacao"], comentario: txt(f.comentario),
    })),
    metas: (t.metas ?? []).map((m): Meta => ({
      id: String(m.id), alunoId: String(m.aluno_id), tipo: m.tipo as Meta["tipo"], inicial: Number(m.inicial), alvo: Number(m.alvo),
      prazo: String(m.prazo), criadaPorId: String(m.criada_por ?? ""), criadaEm: String(m.criada_em),
    })),
    cancelamentos: (t.pedidos_cancelamento ?? []).map((p): PedidoCancelamento => ({
      id: String(p.id), alunoId: String(p.aluno_id), data: String(p.criado_em), motivo: p.motivo as PedidoCancelamento["motivo"],
      origem: p.origem as PedidoCancelamento["origem"], resultado: p.resultado as PedidoCancelamento["resultado"],
      detalhe: txt(p.detalhe), valorMensalCentavos: Number(p.valor_mensal_centavos),
    })),
    aulas: (t.aulas ?? []).map((a): Aula => ({
      id: String(a.id), nome: String(a.nome), inicio: String(a.inicio), duracaoMin: Number(a.duracao_min),
      profissionalId: String(a.profissional_id ?? ""), vagas: Number(a.vagas),
      inscritos: reservas.filter((r) => r.aula_id === a.id).map((r) => String(r.aluno_id)),
    })),
    agendamentos: (t.agendamentos ?? []).map((a): Agendamento => ({
      id: String(a.id), alunoId: String(a.aluno_id), profissionalId: String(a.profissional_id), tipo: a.tipo as Agendamento["tipo"],
      inicio: String(a.inicio), status: a.status as Agendamento["status"],
    })),
    acessos: (t.acessos ?? []).map((a): Acesso => ({
      id: String(a.id), alunoId: String(a.aluno_id), data: String(a.criado_em), liberado: Boolean(a.liberado), motivo: txt(a.motivo),
      via: a.via as Acesso["via"],
    })),
    lembretes: (t.lembretes_cobranca ?? []).map((l): Lembrete => ({
      id: String(l.id), cobrancaId: String(l.cobranca_id), etapa: l.etapa as Lembrete["etapa"], data: String(l.enviado_em),
    })),
    produtos: (t.produtos ?? []).map((p): Produto => ({
      id: String(p.id), nome: String(p.nome), categoria: p.categoria as Produto["categoria"], precoCentavos: Number(p.preco_centavos),
      descricao: String(p.descricao ?? ""), estoque: num(p.estoque), emoji: String(p.emoji ?? ""), sessoes: num(p.sessoes),
      papel: (p.papel as Produto["papel"]) ?? undefined, comissaoPct: num(p.comissao_pct), ativo: Boolean(p.ativo),
    })),
    vendas: (t.vendas ?? []).map((v): Venda => ({
      id: String(v.id), alunoId: String(v.aluno_id), data: String(v.data), itens: (v.itens as Venda["itens"]) ?? [],
      totalCentavos: Number(v.total_centavos), status: v.status as Venda["status"], origem: v.origem as Venda["origem"],
    })),
    creditos: (t.creditos ?? []).map((c): Credito => ({
      id: String(c.id), alunoId: String(c.aluno_id), produtoId: String(c.produto_id ?? ""), profissionalId: txt(c.profissional_id),
      sessoesTotal: Number(c.sessoes_total), usos: (c.usos as string[]) ?? [], compradoEm: String(c.comprado_em),
    })),
    exames: (t.exames ?? []).map((e): Exame => ({
      id: String(e.id), alunoId: String(e.aluno_id), data: String(e.data), laboratorio: txt(e.laboratorio), arquivoNome: txt(e.arquivo_nome),
      valores: (e.valores as Exame["valores"]) ?? [], enviadoPor: e.enviado_por as Exame["enviadoPor"],
    })),
    encaminhamentos: (t.encaminhamentos ?? []).map((e): Encaminhamento => ({
      id: String(e.id), alunoId: String(e.aluno_id), deId: String(e.de_id ?? ""), paraId: String(e.para_id), data: String(e.data),
      motivo: String(e.motivo), status: e.status as Encaminhamento["status"], liberacao: txt(e.liberacao), liberadoEm: txt(e.liberado_em),
    })),
    leads: (t.leads ?? []).map((l): Lead => ({
      id: String(l.id), nome: String(l.nome), email: txt(l.email), telefone: txt(l.telefone), origem: l.origem as Lead["origem"],
      etapa: l.etapa as Lead["etapa"], responsavelId: txt(l.responsavel_id), criadoEm: String(l.criado_em), atualizadoEm: String(l.atualizado_em),
      proximoContatoEm: txt(l.proximo_contato_em), motivoPerda: txt(l.motivo_perda), alunoId: txt(l.aluno_id),
    })),
    interacoesComerciais: (t.interacoes_comerciais ?? []).map((i): InteracaoComercial => ({
      id: String(i.id), leadId: String(i.lead_id), data: String(i.data), autorId: txt(i.autor_id), canal: i.canal as InteracaoComercial["canal"], resumo: String(i.resumo),
    })),
    tarefasComerciais: (t.tarefas_comerciais ?? []).map((x): TarefaComercial => ({
      id: String(x.id), leadId: String(x.lead_id), titulo: String(x.titulo), venceEm: String(x.vence_em), responsavelId: txt(x.responsavel_id), status: x.status as TarefaComercial["status"],
    })),
  };
}

// ---------- estado e sincronização ----------

type Estado = { chave: string; academiaId: string; db: BancoDados | null };
let estado: Estado = { chave: "", academiaId: "", db: null };
let carregando = "";
const ouvintes = new Set<() => void>();
const avisarTelas = () => ouvintes.forEach((o) => o());
let fila: Promise<void> = Promise.resolve();
let aoFalhar: (mensagem: string) => void = () => {};

/** Mostra um aviso quando o banco recusa ou falha (definido pela camada de telas). */
export function definirAvisoDeFalha(fn: (mensagem: string) => void) { aoFalhar = fn; }

const TABELAS_LEITURA = ["equipe", ...new Set(COLECOES.map((c) => c.tabela))];

async function lerTabela(tabela: string, academiaId: string): Promise<Linha[]> {
  const supabase = criarClienteNavegador();
  const linhas: Linha[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from(tabela).select("*").eq("academia_id", academiaId).range(de, de + 999);
    if (error) throw new Error(`${tabela}: ${error.message}`);
    linhas.push(...((data ?? []) as Linha[]));
    if (!data || data.length < 1000) return linhas;
  }
}

async function carregar(chave: string, academiaId: string, nomeAcademia: string) {
  carregando = chave;
  try {
    const listas = await Promise.all(TABELAS_LEITURA.map((t) => lerTabela(t, academiaId)));
    if (carregando !== chave) return;
    const porTabela = Object.fromEntries(TABELAS_LEITURA.map((t, i) => [t, listas[i]]));
    estado = { chave, academiaId, db: montarBanco(nomeAcademia, porTabela) };
    avisarTelas();
  } catch {
    if (carregando === chave) {
      aoFalhar("Não foi possível carregar os dados da academia. Atualize a página.");
      void registrarErro("Falha ao carregar os dados da academia");
    }
  } finally {
    if (carregando === chave) carregando = "";
  }
}

/** Recarrega tudo do banco (depois de uma falha ao gravar, por exemplo). */
export function recarregarBancoReal() {
  if (!estado.chave || !estado.db) return;
  void carregar(estado.chave, estado.academiaId, estado.db.academia.nome);
}

async function gravar(mudancas: Mudanca[], academiaId: string) {
  const supabase = criarClienteNavegador();
  for (const m of [...mudancas].reverse()) {
    if (!m.apagar.length) continue;
    if (m.chaves.length === 1) {
      const { error } = await supabase.from(m.tabela).delete().in(m.chaves[0], m.apagar.map((l) => l[m.chaves[0]] as string)).eq("academia_id", academiaId);
      if (error) throw error;
    } else {
      for (const l of m.apagar) {
        const { error } = await supabase.from(m.tabela).delete().match(l as Record<string, string>);
        if (error) throw error;
      }
    }
  }
  for (const m of mudancas) {
    if (!m.gravar.length) continue;
    const { error } = await supabase.from(m.tabela).upsert(m.gravar, { onConflict: m.chaves.join(",") });
    if (error) throw error;
  }
}

/** Mensagem para quem usa o sistema quando o banco recusa uma gravação. */
export function mensagemFalhaGravacao(erro: { code?: string; message?: string } | null | undefined): string {
  const codigo = erro?.code ?? "";
  const texto = erro?.message ?? "";
  if (codigo === "42501" || /row-level security|permission/i.test(texto)) return "Seu perfil não tem permissão para esta alteração. Ela foi desfeita.";
  if (codigo === "23514" || codigo === "P0001") return `${texto} A alteração foi desfeita.`;
  if (codigo === "23505") {
    if (/checkins_um_por_dia/.test(texto)) return "Este aluno já fez check-in hoje.";
    if (/alunos_email_ativo_unico/.test(texto)) return "Já existe um aluno ativo com este e-mail nesta academia. A matrícula não foi salva.";
    return "Já existe um registro igual a este. A alteração foi desfeita.";
  }
  return "Não foi possível salvar a alteração. Os dados foram recarregados.";
}

/**
 * Aplica a alteração na tela na hora e grava no banco em seguida, em ordem.
 * A promessa diz se o banco aceitou (false: aviso mostrado e dados recarregados).
 */
export function alterarReal(fn: (db: BancoDados) => BancoDados): Promise<boolean> {
  const { db: antes, academiaId } = estado;
  if (!antes) return Promise.resolve(false);
  const depois = fn(antes);
  estado = { ...estado, db: depois };
  avisarTelas();
  const mudancas = diferencas(antes, depois, academiaId);
  if (!mudancas.length) return Promise.resolve(true);
  const resultado = fila.then(() => gravar(mudancas, academiaId)).then(() => true, (erro: { code?: string; message?: string }) => {
    aoFalhar(mensagemFalhaGravacao(erro));
    // Recusas esperadas (regras, permissão, duplicidade) não são erro do sistema.
    if (!["42501", "23514", "23505", "P0001"].includes(erro?.code ?? "")) {
      void registrarErro(`Falha ao gravar: ${erro?.message ?? "sem mensagem"}`, `código ${erro?.code ?? "?"}; tabelas ${mudancas.map((m) => m.tabela).join(", ")}`);
    }
    recarregarBancoReal();
    return false;
  });
  fila = resultado.then(() => undefined);
  return resultado;
}

function assinar(cb: () => void) {
  ouvintes.add(cb);
  return () => { ouvintes.delete(cb); };
}

/** Banco da academia da sessão atual (null enquanto carrega, ou sem academia). */
export function useBancoReal(ativo: boolean): BancoDados | null {
  const sessao = useSessao();
  const academiaId = ativo && sessao && sessao.papel !== "demo" ? sessao.academiaId : undefined;
  const chave = academiaId && sessao ? `${academiaId}:${sessao.papel}:${sessao.id ?? ""}` : "";
  const nomeAcademia = sessao?.academiaNome ?? "Academia";
  const db = useSyncExternalStore(assinar, () => (chave && estado.chave === chave ? estado.db : null), () => null);
  useEffect(() => {
    if (chave && academiaId && estado.chave !== chave && carregando !== chave) void carregar(chave, academiaId, nomeAcademia);
  }, [chave, academiaId, nomeAcademia]);
  return db;
}
