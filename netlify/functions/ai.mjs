const MODEL = 'llama-3.3-70b-versatile';
const API_URL = 'https://api.groq.com/openai/v1/chat/completions';

const headers = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store'
};

export default async (request) => {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Método não permitido.' }), { status: 405, headers });
  }

  const apiKey = Netlify.env.get('GROQ_API_KEY');
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'A configuração segura GROQ_API_KEY ainda não foi adicionada no Netlify.' }), { status: 503, headers });
  }

  try {
    const body = await request.json();
    let messages = [];
    const language = body.lang === 'en' ? 'English' : 'Português do Brasil';

    if (body.type === 'chat' && Array.isArray(body.messages)) {
      messages = body.messages
        .filter(m => ['user', 'assistant'].includes(m.role) && typeof m.text === 'string')
        .slice(-16)
        .map(m => ({ role: m.role, content: m.text.slice(0, 6000) }));
    } else if (body.type === 'tool' && typeof body.prompt === 'string') {
      messages = [{ role: 'user', content: body.prompt.slice(0, 6000) }];
    } else {
      return new Response(JSON.stringify({ error: 'Solicitação inválida.' }), { status: 400, headers });
    }

    if (!messages.length) {
      return new Response(JSON.stringify({ error: 'Digite uma mensagem para começar.' }), { status: 400, headers });
    }

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: 'system',
            content: `Você é o NEXA AI, um assistente útil, claro e profissional. Responda sempre em ${language}, salvo se o usuário pedir outro idioma. Para tarefas de negócios, marketing e criação de conteúdo, dê respostas práticas, organizadas e honestas. Não invente fatos nem afirme ter executado ações externas.`
          },
          ...messages
        ],
        temperature: 0.7,
        max_tokens: 1200
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = response.status === 429
        ? 'O limite de utilização da Groq foi atingido. Aguarde e tente novamente.'
        : response.status === 401
          ? 'A chave Groq configurada no Netlify não foi aceita. Confira a variável GROQ_API_KEY.'
          : 'Não foi possível obter uma resposta da IA neste momento.';
      return new Response(JSON.stringify({ error: message }), { status: response.status === 429 ? 429 : 502, headers });
    }

    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error('Resposta vazia do provedor');
    return new Response(JSON.stringify({ text }), { status: 200, headers });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Erro ao processar a solicitação. Tente novamente.' }), { status: 500, headers });
  }
};
