// Planos de devocional por tema (Meu devocional). A pessoa escolhe entre o plano padrão de 30 dias e estes.
// TEMAS: { id, nome, emoji, cuidado? } — "cuidado" aparece no topo do plano (temas sensíveis).
// PLANOS_TEMA: { id, tema, titulo, desc, completo?, dias: [{ ref, tema, pensar }] }
//   completo: true → só no Hub completo (aparece com cadeado no gratuito).
// Pra acrescentar um plano novo, é só copiar um bloco, trocar o id (único) e marcar completo: true.

const TEMAS_DEVO = [
  { id: 'amor', nome: 'Amor', emoji: '❤️' },
  { id: 'ansiedade', nome: 'Ansiedade', emoji: '🌬️',
    cuidado: 'Se a ansiedade estiver tirando seu sono, sua fome ou sua paz por muito tempo, procure também ajuda: converse com seu pastor e com um psicólogo. Cuidar da mente também é cuidar da vida que Deus te deu. 💛' },
  { id: 'cura', nome: 'Cura', emoji: '🩹' },
  { id: 'raiva', nome: 'Raiva', emoji: '🔥' },
  { id: 'esperanca', nome: 'Esperança', emoji: '🌅' },
  { id: 'depressao', nome: 'Depressão', emoji: '🌧️',
    cuidado: 'Fé e tratamento andam juntos. Se a tristeza não passa, procure seu pastor e um profissional de saúde (psicólogo ou médico). Se em algum momento você pensar em tirar a própria vida, ligue agora para o CVV: 188 (grátis, 24h) ou acesse cvv.org.br. Você não está só. 💛' },
  { id: 'medo', nome: 'Medo', emoji: '🛡️' },
  { id: 'paz', nome: 'Paz', emoji: '🕊️' },
  { id: 'estresse', nome: 'Estresse', emoji: '🫖' },
  { id: 'paciencia', nome: 'Paciência', emoji: '🌱' },
  { id: 'inveja', nome: 'Inveja', emoji: '🪞' },
  { id: 'perda', nome: 'Perda', emoji: '🤍',
    cuidado: 'O luto tem o seu tempo. Não precisa ter pressa nem fingir que está tudo bem. Se a dor ficar pesada demais, procure seu pastor e um psicólogo pra caminhar com você.' },
  { id: 'alegria', nome: 'Alegria', emoji: '☀️' },
  { id: 'orgulho', nome: 'Orgulho', emoji: '🙇' },
  { id: 'duvida', nome: 'Dúvida', emoji: '❓' },
  { id: 'tentacao', nome: 'Tentação', emoji: '⚔️' },
  { id: 'novo', nome: 'Novo na fé', emoji: '👣' },
];

const PLANOS_TEMA = [
  { id: 'amor-1', tema: 'amor', titulo: 'Amados para amar', desc: '7 dias pra entender o amor de Deus e aprender a amar como Ele.', dias: [
    { ref: '1 João 4:7-19', tema: 'Deus é amor', pensar: 'Onde você já viu o amor de Deus te alcançar primeiro?' },
    { ref: 'Romanos 5:1-8', tema: 'Amados quando ainda éramos pecadores', pensar: 'O que muda saber que Deus não esperou você melhorar pra te amar?' },
    { ref: 'Lucas 15:11-32', tema: 'O pai que corre ao encontro', pensar: 'Com qual dos dois filhos você mais se identifica hoje?' },
    { ref: '1 Coríntios 13', tema: 'O amor é paciente', pensar: 'Qual característica do amor está mais difícil de praticar agora?' },
    { ref: 'João 15:9-17', tema: 'Permaneçam no meu amor', pensar: 'O que significa, na prática, permanecer no amor de Jesus?' },
    { ref: 'Mateus 5:43-48', tema: 'Amar até os inimigos', pensar: 'Por quem você pode orar hoje, mesmo sendo difícil?' },
    { ref: 'Romanos 8:31-39', tema: 'Nada nos separa do amor de Deus', pensar: 'Que medo este texto desmonta em você?' },
  ] },

  { id: 'ansiedade-1', tema: 'ansiedade', titulo: 'Lançando as ansiedades', desc: '7 dias pra trocar a preocupação pela oração.', dias: [
    { ref: 'Filipenses 4:4-9', tema: 'Não andem ansiosos por coisa alguma', pensar: 'O que você pode transformar em oração hoje, em vez de ficar remoendo?' },
    { ref: 'Mateus 6:25-34', tema: 'Olhem as aves do céu', pensar: 'Qual preocupação com o amanhã está roubando o seu hoje?' },
    { ref: '1 Pedro 5:6-11', tema: 'Lancem sobre Ele toda a ansiedade', pensar: 'O que você precisa entregar a Deus e não pegar de volta?' },
    { ref: 'Salmos 46', tema: 'Aquietem-se e saibam que eu sou Deus', pensar: 'Como seria parar 5 minutos hoje só pra estar com Deus, em silêncio?' },
    { ref: 'Isaías 41:10-13', tema: 'Eu te seguro pela mão', pensar: 'Em que área você precisa ouvir Deus dizer: “eu te ajudo”?' },
    { ref: 'Lucas 10:38-42', tema: 'Marta e Maria', pensar: 'Quais “muitas coisas” têm tirado sua paz, e qual é a única necessária?' },
    { ref: 'Salmos 23', tema: 'O Senhor é o meu pastor', pensar: 'Qual verso deste salmo você quer levar com você esta semana?' },
  ] },

  { id: 'cura-1', tema: 'cura', titulo: 'O Deus que cura', desc: '7 dias com o Deus que restaura o corpo, a alma e a história.', dias: [
    { ref: 'Êxodo 15:22-27', tema: 'Eu sou o Senhor que os cura', pensar: 'Que “água amarga” você quer entregar a Deus?' },
    { ref: 'Marcos 5:24-34', tema: 'A mulher que tocou no manto de Jesus', pensar: 'O que tem te impedido de chegar perto de Jesus?' },
    { ref: 'Salmos 103:1-14', tema: 'Ele cura todas as tuas doenças', pensar: 'Quais benefícios de Deus você não quer esquecer?' },
    { ref: 'Isaías 53:3-6', tema: 'Pelas suas feridas fomos curados', pensar: 'O que Jesus carregou no seu lugar?' },
    { ref: '2 Coríntios 12:7-10', tema: 'Minha graça é suficiente', pensar: 'Como a graça de Deus te sustenta enquanto a resposta não chega?' },
    { ref: 'Tiago 5:13-16', tema: 'Orem uns pelos outros', pensar: 'Com quem você pode dividir sua dor pra orarem juntos?' },
    { ref: 'Apocalipse 21:1-5', tema: 'Não haverá mais dor', pensar: 'Que esperança essa promessa traz pro seu hoje?' },
  ] },

  { id: 'raiva-1', tema: 'raiva', titulo: 'Irem-se e não pequem', desc: '5 dias pra tratar a raiva antes que ela trate você.', dias: [
    { ref: 'Efésios 4:26-32', tema: 'Não deem lugar ao diabo', pensar: 'Tem alguma raiva que você está deixando “dormir” com você?' },
    { ref: 'Tiago 1:19-21', tema: 'Prontos para ouvir, tardios para se irar', pensar: 'Em que situação você precisa ouvir mais e falar menos?' },
    { ref: 'Provérbios 15:1-4', tema: 'A resposta calma desvia a fúria', pensar: 'Como você pode responder com mansidão hoje?' },
    { ref: 'Gênesis 4:1-16', tema: 'Caim e o pecado à porta', pensar: 'O que acontece quando a raiva não é tratada a tempo?' },
    { ref: 'Mateus 18:21-35', tema: 'Perdoar setenta vezes sete', pensar: 'Quem você precisa começar a perdoar, mesmo que aos poucos?' },
  ] },

  { id: 'esperanca-1', tema: 'esperanca', titulo: 'Esperança que não decepciona', desc: '7 dias pra reacender a esperança em Deus.', dias: [
    { ref: 'Lamentações 3:19-26', tema: 'As misericórdias se renovam a cada manhã', pensar: 'Que misericórdia nova você consegue notar hoje?' },
    { ref: 'Romanos 15:4-13', tema: 'O Deus da esperança', pensar: 'O que te ajuda a transbordar de esperança?' },
    { ref: 'Jeremias 29:10-14', tema: 'Planos de fazer prosperar', pensar: 'Como confiar nos planos de Deus num tempo de espera?' },
    { ref: 'Salmos 42', tema: 'Por que você está assim tão triste, ó minha alma?', pensar: 'O que você diria pra sua alma hoje?' },
    { ref: 'Isaías 40:27-31', tema: 'Os que esperam no Senhor renovam as forças', pensar: 'Onde você está precisando de forças renovadas?' },
    { ref: 'Hebreus 6:13-20', tema: 'Âncora da alma', pensar: 'Em que a sua vida está ancorada hoje?' },
    { ref: '1 Pedro 1:3-9', tema: 'Uma esperança viva', pensar: 'Como a ressurreição de Jesus muda o jeito de olhar seus problemas?' },
  ] },

  { id: 'depressao-1', tema: 'depressao', titulo: 'Quando a alma pesa', desc: '7 dias de colo de Deus pra quando a tristeza não passa.', dias: [
    { ref: '1 Reis 19:1-8', tema: 'Elias debaixo da árvore', pensar: 'Deus cuidou primeiro do corpo de Elias: sono e comida. Do que você precisa cuidar?' },
    { ref: 'Salmos 13', tema: 'Até quando, Senhor?', pensar: 'Que tal contar pra Deus, com toda sinceridade, como você está?' },
    { ref: 'Salmos 34:15-22', tema: 'Perto dos que têm o coração quebrantado', pensar: 'O que significa Deus estar perto de você agora?' },
    { ref: 'Mateus 11:25-30', tema: 'Venham a mim os cansados', pensar: 'Que peso você pode entregar a Jesus hoje?' },
    { ref: 'Salmos 139:1-18', tema: 'Conhecido por inteiro', pensar: 'Qual verso te lembra do quanto Deus te conhece e te quer bem?' },
    { ref: 'João 11:17-44', tema: 'Jesus chorou', pensar: 'O que te consola em saber que Jesus chora com quem chora?' },
    { ref: '2 Coríntios 4:7-18', tema: 'Atribulados, mas não desanimados', pensar: 'O que é “aquilo que não se vê” que te sustenta?' },
  ] },

  { id: 'medo-1', tema: 'medo', titulo: 'Não tenha medo', desc: '5 dias pra trocar o medo pela confiança.', dias: [
    { ref: 'Josué 1:1-9', tema: 'Seja forte e corajoso', pensar: 'Qual passo Deus está te chamando a dar com coragem?' },
    { ref: 'Salmos 27', tema: 'O Senhor é a minha luz e a minha salvação', pensar: 'Do que você tem medo, e quem Deus é pra você nisso?' },
    { ref: 'Marcos 4:35-41', tema: 'Jesus acalma a tempestade', pensar: 'Qual tempestade precisa ouvir “Aquiete-se!” hoje?' },
    { ref: '2 Timóteo 1:6-12', tema: 'Espírito de poder, de amor e de equilíbrio', pensar: 'Que dom você tem deixado de usar por medo?' },
    { ref: 'Salmos 91', tema: 'Debaixo das suas asas', pensar: 'O que é “habitar no abrigo do Altíssimo” no seu dia a dia?' },
  ] },

  { id: 'paz-1', tema: 'paz', titulo: 'A paz que excede o entendimento', desc: '5 dias pra receber e espalhar a paz de Cristo.', dias: [
    { ref: 'João 14:25-31', tema: 'Deixo-lhes a minha paz', pensar: 'Qual a diferença entre a paz de Jesus e a paz que o mundo oferece?' },
    { ref: 'Isaías 26:1-4', tema: 'Paz perfeita', pensar: 'Em que os seus pensamentos têm se firmado ultimamente?' },
    { ref: 'Romanos 5:1-5', tema: 'Paz com Deus', pensar: 'Como vive alguém que já está em paz com Deus?' },
    { ref: 'Colossenses 3:12-17', tema: 'Que a paz de Cristo seja o juiz', pensar: 'Que decisão sua precisa passar pelo “juiz” da paz?' },
    { ref: 'Mateus 5:1-12', tema: 'Felizes os pacificadores', pensar: 'Onde você pode levar paz esta semana?' },
  ] },

  { id: 'estresse-1', tema: 'estresse', titulo: 'Descanso para a alma', desc: '5 dias pra desacelerar com Deus.', dias: [
    { ref: 'Mateus 11:28-30', tema: 'O meu jugo é suave', pensar: 'Que peso você carrega que não é seu?' },
    { ref: 'Êxodo 18:13-24', tema: 'O conselho de Jetro a Moisés', pensar: 'O que você precisa dividir ou pedir ajuda pra fazer?' },
    { ref: 'Marcos 6:30-32', tema: 'Venham comigo e descansem um pouco', pensar: 'Quando foi seu último descanso de verdade?' },
    { ref: 'Salmos 127', tema: 'Se o Senhor não edificar a casa', pensar: 'Onde você tem tentado construir tudo só na sua força?' },
    { ref: 'Gênesis 2:1-3 e Êxodo 20:8-11', tema: 'O descanso que Deus criou', pensar: 'Como separar um tempo de descanso na sua semana?' },
  ] },

  { id: 'paciencia-1', tema: 'paciencia', titulo: 'Esperar com fé', desc: '5 dias pra aprender a esperar o tempo de Deus.', dias: [
    { ref: 'Salmos 40:1-5', tema: 'Esperei com paciência pelo Senhor', pensar: 'O que você está esperando de Deus hoje?' },
    { ref: 'Tiago 5:7-11', tema: 'Como o agricultor que espera', pensar: 'Que “semente” você plantou e ainda espera ver brotar?' },
    { ref: 'Gênesis 15:1-6 e 21:1-7', tema: 'Abraão e a promessa', pensar: 'O que a história de Abraão te ensina sobre o tempo de Deus?' },
    { ref: 'Gálatas 6:7-10', tema: 'Não nos cansemos de fazer o bem', pensar: 'Em que bem você está quase desistindo de fazer?' },
    { ref: 'Romanos 12:9-21', tema: 'Pacientes na tribulação', pensar: 'Qual destes conselhos você mais precisa praticar?' },
  ] },

  { id: 'inveja-1', tema: 'inveja', titulo: 'Coração contente', desc: '5 dias pra trocar a comparação pela gratidão.', dias: [
    { ref: 'Gênesis 37:1-11', tema: 'José e seus irmãos', pensar: 'Como a inveja começou pequena e foi crescendo?' },
    { ref: 'Salmos 73', tema: 'Quase escorreguei', pensar: 'O que mudou quando o salmista entrou no santuário de Deus?' },
    { ref: '1 Samuel 18:5-16', tema: 'Saul tem inveja de Davi', pensar: 'Quando a vitória do outro te incomoda, o que isso revela?' },
    { ref: 'Filipenses 4:10-13', tema: 'Aprendi a estar contente', pensar: 'Por quais três coisas você pode agradecer agora?' },
    { ref: '1 Coríntios 12:12-27', tema: 'Um só corpo, muitos membros', pensar: 'Como celebrar o dom do outro sem diminuir o seu?' },
  ] },

  { id: 'perda-1', tema: 'perda', titulo: 'Consolo no luto', desc: '7 dias de consolo pra quem perdeu alguém ou algo importante.', dias: [
    { ref: 'Salmos 34:17-18 e Mateus 5:4', tema: 'Felizes os que choram', pensar: 'Você tem se permitido chorar diante de Deus?' },
    { ref: 'João 11:17-27', tema: 'Eu sou a ressurreição e a vida', pensar: 'Como você responde à pergunta de Jesus: “Você crê nisso?”' },
    { ref: '2 Samuel 12:15-23', tema: 'Davi depois da perda', pensar: 'O que Davi faz depois da perda, e o que isso te ensina?' },
    { ref: 'Rute 1:1-18', tema: 'Rute e Noemi', pensar: 'Quem Deus colocou do seu lado neste tempo?' },
    { ref: '1 Tessalonicenses 4:13-18', tema: 'Não como os que não têm esperança', pensar: 'Como a esperança muda o jeito de sentir a saudade?' },
    { ref: '2 Coríntios 1:3-7', tema: 'O Deus de toda consolação', pensar: 'De que forma Deus tem te consolado?' },
    { ref: 'Isaías 61:1-3', tema: 'Óleo de alegria em vez de pranto', pensar: 'O que você quer pedir a Deus para este tempo?' },
  ] },

  { id: 'alegria-1', tema: 'alegria', titulo: 'Alegria no Senhor', desc: '5 dias pra redescobrir a alegria que não depende das circunstâncias.', dias: [
    { ref: 'Neemias 8:9-12', tema: 'A alegria do Senhor é a nossa força', pensar: 'O que te faz celebrar a Palavra de Deus?' },
    { ref: 'Salmos 16', tema: 'Na tua presença há plenitude de alegria', pensar: 'Onde você tem buscado alegria?' },
    { ref: 'Lucas 15:1-10', tema: 'Alegria no céu', pensar: 'O que alegra o coração de Deus?' },
    { ref: 'Habacuque 3:17-19', tema: 'Ainda que a figueira não floresça', pensar: 'Como se alegrar em Deus quando falta alguma coisa?' },
    { ref: 'Atos 16:22-34', tema: 'Paulo e Silas cantam na prisão', pensar: 'Que louvor você pode cantar hoje, mesmo na dificuldade?' },
  ] },

  { id: 'orgulho-1', tema: 'orgulho', titulo: 'Coração humilde', desc: '5 dias olhando pra humildade de Jesus.', dias: [
    { ref: 'Filipenses 2:1-11', tema: 'O exemplo de Cristo', pensar: 'Com quem você pode agir com mais humildade esta semana?' },
    { ref: 'Lucas 18:9-14', tema: 'O fariseu e o publicano', pensar: 'Com qual dessas duas orações a sua mais se parece?' },
    { ref: 'Daniel 4:28-37', tema: 'Nabucodonosor aprende a lição', pensar: 'O que você tem chamado só de “conquista minha”?' },
    { ref: 'Tiago 4:6-10', tema: 'Deus se opõe aos orgulhosos', pensar: 'O que significa se humilhar diante de Deus hoje?' },
    { ref: 'Miqueias 6:6-8', tema: 'Andar humildemente com Deus', pensar: 'Qual das três coisas você quer praticar esta semana?' },
  ] },

  { id: 'duvida-1', tema: 'duvida', titulo: 'Fé que pergunta', desc: '7 dias pra levar suas dúvidas pra perto de Jesus.', dias: [
    { ref: 'Marcos 9:14-29', tema: 'Ajuda-me a vencer a minha incredulidade', pensar: 'Que oração sincera você pode fazer hoje?' },
    { ref: 'João 20:19-29', tema: 'Tomé', pensar: 'Como Jesus tratou as dúvidas de Tomé?' },
    { ref: 'Mateus 14:22-33', tema: 'Pedro anda sobre as águas', pensar: 'Pra onde você tem olhado: pro vento ou pra Jesus?' },
    { ref: 'Mateus 11:1-11', tema: 'A pergunta de João Batista', pensar: 'Até os grandes da fé tiveram dúvidas. O que Jesus responde?' },
    { ref: 'Tiago 1:2-8', tema: 'Peça sabedoria a Deus', pensar: 'Que sabedoria você precisa pedir hoje?' },
    { ref: 'Salmos 77', tema: 'Vou me lembrar das obras do Senhor', pensar: 'Que obras de Deus na sua história você pode relembrar?' },
    { ref: 'Romanos 4:16-25', tema: 'Abraão creu contra toda esperança', pensar: 'O que te ajuda a fortalecer a fé?' },
  ] },

  { id: 'tentacao-1', tema: 'tentacao', titulo: 'Firmes na tentação', desc: '5 dias pra aprender com Jesus a resistir.', dias: [
    { ref: 'Mateus 4:1-11', tema: 'Jesus é tentado no deserto', pensar: 'Como Jesus usou a Palavra pra resistir?' },
    { ref: '1 Coríntios 10:12-13', tema: 'Deus providencia um escape', pensar: 'Qual é o “escape” que você precisa usar?' },
    { ref: 'Gênesis 39:1-12', tema: 'José foge', pensar: 'Do que você precisa fugir, em vez de negociar?' },
    { ref: 'Tiago 1:12-18', tema: 'Feliz quem persevera na provação', pensar: 'Onde a tentação costuma começar em você?' },
    { ref: 'Hebreus 4:14-16', tema: 'Um sumo sacerdote que nos entende', pensar: 'Como é saber que Jesus te entende e te ajuda?' },
  ] },

  { id: 'novo-1', tema: 'novo', titulo: 'Primeiros passos', desc: '10 dias com o básico da caminhada com Jesus.', dias: [
    { ref: 'João 3:1-17', tema: 'Nascer de novo', pensar: 'O que significa começar uma vida nova com Jesus?' },
    { ref: 'Efésios 2:1-10', tema: 'Salvos pela graça', pensar: 'Por que a salvação é presente, e não prêmio?' },
    { ref: '2 Coríntios 5:14-21', tema: 'Nova criação', pensar: 'O que já ficou pra trás, e o que é novo na sua vida?' },
    { ref: 'Lucas 11:1-13', tema: 'Senhor, ensina-nos a orar', pensar: 'Como você pode conversar com Deus hoje, do seu jeito?' },
    { ref: 'Salmos 119:97-105', tema: 'Lâmpada para os meus pés', pensar: 'Que lugar a Bíblia vai ter na sua rotina?' },
    { ref: 'João 14:15-27', tema: 'O Espírito Santo, o Conselheiro', pensar: 'O que Jesus promete sobre o Espírito Santo?' },
    { ref: 'Atos 2:37-47', tema: 'A igreja que nasce', pensar: 'Por que caminhar junto com outros irmãos é importante?' },
    { ref: 'Romanos 12:1-2', tema: 'Mente renovada', pensar: 'Que área do seu jeito de pensar Deus quer renovar?' },
    { ref: '1 João 1:5–2:2', tema: 'Quando a gente erra', pensar: 'O que fazer quando você peca, depois de conhecer Jesus?' },
    { ref: 'Mateus 28:16-20', tema: 'Jesus está conosco todos os dias', pensar: 'Com quem você pode compartilhar o que está vivendo?' },
  ] },
];

// Plano padrão (30 dias) + temas, num formato só.
const PlanosDevo = (() => {
  const PADRAO = { id: 'padrao30', titulo: 'Plano de 30 dias', desc: 'Uma caminhada pelos grandes textos da Bíblia, um por dia.', dias: PLANO_30 };
  const byId = (id) => (id === 'padrao30' || !id ? PADRAO : PLANOS_TEMA.find((p) => p.id === id) || PADRAO);
  const temaOf = (p) => TEMAS_DEVO.find((t) => t.id === p.tema) || null;
  const doTema = (temaId) => PLANOS_TEMA.filter((p) => p.tema === temaId);
  return { PADRAO, byId, temaOf, doTema };
})();
