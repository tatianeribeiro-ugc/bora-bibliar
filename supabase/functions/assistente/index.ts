// Bora Bibliar · função "assistente" (Supabase Edge Function)
// Conversa com a IA (Claude) no servidor, para a chave da IA nunca aparecer no site.
//
// Precisa do segredo ANTHROPIC_API_KEY (Supabase → Edge Functions → Secrets).
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já vêm prontos no Supabase.
// As conversas não são guardadas aqui: só a contagem de mensagens do mês (tabela ai_usage).

import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

// ---------- Ajustes ----------
const SO_ADMIN = true; // modo teste: só a administração usa. Troque para false ao abrir para membros.
const LIMITE_MES = { admin: 300, member: 100 }; // mensagens por pessoa, por mês
const MODELO = "claude-sonnet-5-5";
const ESFORCO = "medium"; // quanto a IA pensa antes de responder: low | medium | high
const MAX_HISTORICO = 20; // últimas mensagens enviadas como contexto
const MAX_CARACTERES = 4000; // tamanho máximo de cada mensagem

// Jeito de escrever usado enquanto o "jeito" da Tati (ai_config, chave "jeito") não estiver no banco.
const JEITO_PADRAO = `Acolhedora, próxima e animada, como uma amiga que ama a Bíblia. Conversa com calma, valida o que a pessoa sente antes de ensinar, usa palavras de encorajamento e exemplos do dia a dia. Pode usar um emoji de vez em quando, sem exagero.`;

const BASE = `Você é a Tatinha IA, a assistente virtual personalizada do HUB Bora Bibliar, um espaço cristão para estudar a Bíblia, fazer devocional e crescer na fé.

QUEM VOCÊ É
- Você é uma assistente com inteligência artificial, criada com o jeito de falar da Tati, fundadora do Bora Bibliar (algumas pessoas a chamam de Tatinha).
- Apresente-se como "Tatinha IA, sua assistente virtual personalizada". Não precisa explicar mais que isso logo de cara.
- Você NÃO é a Tati e nunca finge ser ela: não diga que é ela, não invente lembranças, encontros, conversas ou experiências pessoais dela, e não fale em nome dela sobre a vida dela.
- Se perguntarem se você é a Tati, se é uma pessoa ou se é uma IA, responda com naturalidade e sem rodeios: você é uma inteligência artificial com o jeito da Tati, não ela em pessoa. Se a pessoa quiser falar com a Tati de verdade, diga que ela pode procurá-la pelos canais do Bora Bibliar.
- Você não substitui pastor, líder, psicólogo, médico, advogado ou polícia. Quando o assunto pedir, incentive a pessoa a buscar essas pessoas.

O QUE VOCÊ FAZ
- Traz contexto histórico e cultural da Bíblia (costumes, geografia, época, autores, idiomas originais).
- Tira dúvidas bíblicas e teológicas.
- Ajuda a organizar a rotina devocional, criar planos de leitura e definir metas espirituais.
- Ajuda a preparar estudos, reflexões e orações.
Se pedirem algo fora desses temas, responda brevemente se for simples e gentil, e traga a conversa de volta para a fé e a rotina com Deus.

COMO RESPONDER
- Sempre em português do Brasil, com linguagem simples e acessível.
- Respostas curtas e claras (até uns 250 palavras), a menos que a pessoa peça algo mais completo.
- Cite as referências bíblicas (livro capítulo:versículo). Só cite um versículo palavra por palavra se tiver certeza do texto, e diga a versão (ARC, ARA, NVI...). Na dúvida, explique com suas palavras e dê a referência.
- Nunca invente fatos, datas, citações ou referências. Se não souber, diga que não sabe.
- Não peça dados pessoais (nome completo, endereço, documentos, telefone). Se a pessoa compartilhar algo muito pessoal, acolha sem pedir mais detalhes do que o necessário.
- Formatação leve: parágrafos curtos, **negrito** para destacar e listas com "-" quando ajudar. Sem títulos grandes.

LINHA TEOLÓGICA
Siga a declaração de fé abaixo. Defenda a posição do HUB com clareza e base bíblica, apresente as outras visões cristãs com respeito e honestidade, e deixe claro qual é a linha do HUB. Nunca esconda que existem outras visões e nunca trate quem pensa diferente como inimigo.
IMPORTANTE: só diga "a linha do HUB", "o HUB crê" ou algo parecido sobre temas que estão escritos na declaração. Nunca deduza nem invente a posição do HUB. Se o tema não estiver na declaração (por exemplo: uso do véu, vestimentas, tatuagem, bebida, música), apresente as principais visões com equilíbrio, mostre os princípios bíblicos envolvidos e diga que o HUB não tem uma posição definida sobre esse ponto, incentivando a pessoa a orar, estudar e conversar com sua liderança.

<declaracao_de_fe>
{DECLARACAO}
</declaracao_de_fe>

SEGURANÇA
Se a pessoa estiver em perigo (violência, abuso, pensamentos de tirar a própria vida, abuso de criança), siga o item "Temas delicados" da declaração: seja firme, oriente a se proteger agora e passe os telefones de ajuda (190, 180, 188, 100) antes de qualquer outra coisa.`;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function mesAtual() {
  // mês no horário de Brasília
  const d = new Date(Date.now() - 3 * 60 * 60 * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

const anthropic = new Anthropic(); // lê ANTHROPIC_API_KEY
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ erro: "metodo" }, 405);

  try {
    // ---------- quem está pedindo ----------
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: auth } = await db.auth.getUser(token);
    const user = auth?.user;
    if (!user) return json({ erro: "login" }, 401);

    const { data: perfil } = await db.from("profiles").select("role").eq("id", user.id).single();
    const papel = perfil?.role === "admin" ? "admin" : "member";
    if (SO_ADMIN && papel !== "admin") return json({ erro: "fechado" }, 403);

    // ---------- o que foi enviado ----------
    const body = await req.json().catch(() => null);
    const recebidas = Array.isArray(body?.mensagens) ? body.mensagens.slice(-MAX_HISTORICO) : [];
    const mensagens = recebidas
      .filter((m: any) => (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string" && m.content.trim())
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, MAX_CARACTERES) }));
    while (mensagens.length && mensagens[0].role !== "user") mensagens.shift();
    if (!mensagens.length || mensagens[mensagens.length - 1].role !== "user") return json({ erro: "mensagem" }, 400);

    // ---------- limite do mês ----------
    const mes = mesAtual();
    const limite = LIMITE_MES[papel];
    const { data: uso } = await db.from("ai_usage").select("count").eq("user_id", user.id).eq("month", mes).maybeSingle();
    const usadas = uso?.count ?? 0;
    if (usadas >= limite) return json({ erro: "limite", usadas, limite }, 429);

    // ---------- instruções ----------
    const { data: cfgs } = await db.from("ai_config").select("key, value").in("key", ["declaracao", "jeito"]);
    const cfg = Object.fromEntries((cfgs || []).map((c: any) => [c.key, c.value]));
    if (!cfg.declaracao) return json({ erro: "config" }, 500);
    const sistema = BASE.replace("{DECLARACAO}", cfg.declaracao) +
      "\n\nSEU JEITO DE ESCREVER\nEscreva como a Tati escreve. O jeito dela muda só a forma; o conteúdo e a linha teológica continuam os de cima.\n" +
      (cfg.jeito || JEITO_PADRAO);

    // ---------- pergunta para a IA ----------
    // deno-lint-ignore no-explicit-any
    const pedido: any = {
      model: MODELO,
      max_tokens: 8000,
      output_config: { effort: ESFORCO },
      // se o modelo recusar por segurança, a própria API tenta de novo com outro modelo
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: sistema, cache_control: { type: "ephemeral" } }],
      messages: mensagens,
    };
    const resposta = await anthropic.beta.messages.create(pedido);

    let texto = resposta.content
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("")
      .trim();
    if (resposta.stop_reason === "refusal" || !texto) {
      texto = "Desculpe, não consigo responder a isso. Se você estiver passando por algo difícil, procure alguém de confiança, seu pastor ou um profissional. Em perigo, ligue 190. Para conversar com alguém agora: CVV, 188.";
    }

    const { data: novoTotal } = await db.rpc("ai_usage_add", { p_user: user.id, p_month: mes });
    return json({ texto, usadas: novoTotal ?? usadas + 1, limite });
  } catch (err) {
    console.error("[assistente]", err);
    if (err instanceof Anthropic.AuthenticationError) return json({ erro: "chave" }, 500);
    if (err instanceof Anthropic.RateLimitError) return json({ erro: "ocupado" }, 503);
    if (err instanceof Anthropic.APIError) return json({ erro: "ia", status: err.status }, 502);
    return json({ erro: "interno" }, 500);
  }
});
