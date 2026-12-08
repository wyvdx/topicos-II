import http from 'node:http';
import crypto from 'node:crypto';

const port = Number(process.env.MOCK_LANGGRAPH_PORT || 2024);
const host = process.env.MOCK_LANGGRAPH_HOST || '127.0.0.1';

const threads = new Map();
let documents = [];

const directTerms = [
  'machado de assis',
  'capital da franca',
  'capital of france',
  'what is music',
  'o que e musica',
  '2+2',
  'quanto e',
  'ola',
  'hello',
];

const documentTerms = [
  'documento',
  'document',
  'pdf',
  'arquivo',
  'resumo',
  'cafe',
  'cafeina',
  'produtor',
  'exportador',
  'fonte',
  'texto',
];

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Api-Key, Authorization, Accept');
}

function sendJson(res, status, data) {
  setCors(res);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text) return resolve({});
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function shouldUseRag(query) {
  if (documents.length === 0) return false;

  const q = normalize(query).trim();
  if (q.length <= 2) return false;
  if (directTerms.some((term) => q.includes(term))) return false;
  if (documentTerms.some((term) => q.includes(term))) return true;

  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
  return documents.some((doc) => {
    const content = normalize(doc.pageContent);
    return words.some((word) => content.includes(word));
  });
}

function pickTopDocs(query, k) {
  const words = normalize(query)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);

  const ranked = documents.map((doc, index) => {
    const content = normalize(doc.pageContent);
    let score = 0;
    for (const word of words) {
      if (content.includes(word)) score += 1;
    }
    return { doc, score, index };
  });

  ranked.sort((a, b) => b.score - a.score || a.index - b.index);
  return ranked.slice(0, k).map((item) => item.doc);
}

function parseThreadRoute(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] !== 'threads' || parts.length < 2) return null;
  if (parts[1] === 'search') return null;

  return {
    threadId: decodeURIComponent(parts[1]),
    subpath: '/' + parts.slice(2).join('/'),
  };
}

async function handleRunWait(req, res, thread) {
  const body = await readJson(req);
  if (!body.assistant_id) {
    return sendJson(res, 400, { detail: 'assistant_id is required' });
  }

  if (body.assistant_id === 'ingestion_graph') {
    const incomingDocs = body.input?.docs;
    if (!Array.isArray(incomingDocs) || incomingDocs.length === 0) {
      return sendJson(res, 400, { detail: 'input.docs must be a non-empty array' });
    }

    const saved = incomingDocs.map((doc) => ({
      pageContent: doc.pageContent ?? '',
      metadata: {
        ...(doc.metadata || {}),
        source: doc.metadata?.filename || doc.metadata?.source || 'document.pdf',
        uuid: doc.metadata?.uuid || crypto.randomUUID(),
      },
    }));

    documents.push(...saved);
    thread.updated_at = new Date().toISOString();
    thread.values = { docs: [] };

    return sendJson(res, 200, {
      docs: [],
      ingestedCount: saved.length,
      totalDocuments: documents.length,
    });
  }

  return sendJson(res, 200, {
    status: 'success',
    thread_id: thread.thread_id,
    assistant_id: body.assistant_id,
  });
}

async function handleRunStream(req, res, thread) {
  const body = await readJson(req);
  const query = body.input?.query;
  if (!query || typeof query !== 'string') {
    return sendJson(res, 400, { detail: 'input.query is required' });
  }

  const k = Number(body.config?.configurable?.k ?? 5);
  const useRag = shouldUseRag(query);

  setCors(res);
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  const sendEvent = (name, data) => {
    res.write(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent('metadata', { run_id: crypto.randomUUID() });

  if (useRag) {
    const matched = pickTopDocs(query, k);
    const snippet = matched[0]?.pageContent?.slice(0, 140) || '';
    const firstChunk = 'Com base nos documentos enviados, ';
    const fullAnswer = `${firstChunk}${snippet || 'as informacoes relevantes foram recuperadas da base vetorial.'}`;

    sendEvent('updates', { retrieveDocuments: { documents: matched } });
    await wait(80);
    sendEvent('messages/partial', [{ type: 'ai', content: firstChunk }]);
    await wait(80);
    sendEvent('messages/partial', [{ type: 'ai', content: fullAnswer }]);
    await wait(80);
    sendEvent('updates', {
      generateResponse: { messages: [{ type: 'ai', content: fullAnswer }] },
    });
  } else {
    const firstChunk = 'Resposta direta: ';
    const fullAnswer =
      documents.length === 0
        ? `${firstChunk}nao ha documentos indexados na base para a consulta "${query}".`
        : `${firstChunk}esta e uma resposta geral para "${query}" sem necessidade de consulta documental.`;

    sendEvent('updates', { checkQueryType: { route: 'direct' } });
    sendEvent('messages/partial', [{ type: 'ai', content: firstChunk }]);
    await wait(25);
    sendEvent('messages/partial', [{ type: 'ai', content: fullAnswer }]);
    sendEvent('updates', {
      directAnswer: { messages: [{ type: 'ai', content: fullAnswer }] },
    });
  }

  sendEvent('end', {});
  res.end();
}

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const { pathname } = url;

  try {
    if (req.method === 'GET' && pathname === '/ok') {
      return sendJson(res, 200, {
        ok: true,
        mode: 'deterministic-mock',
        documentsCount: documents.length,
        threadsCount: threads.size,
      });
    }

    if (req.method === 'POST' && pathname === '/__test__/reset') {
      threads.clear();
      documents = [];
      return sendJson(res, 200, { reset: true });
    }

    if (req.method === 'GET' && pathname === '/__test__/documents') {
      return sendJson(res, 200, { count: documents.length, documents });
    }

    if (req.method === 'POST' && pathname === '/threads') {
      const body = await readJson(req);
      const now = new Date().toISOString();
      const thread = {
        thread_id: body.thread_id || crypto.randomUUID(),
        created_at: now,
        updated_at: now,
        metadata: body.metadata || {},
        status: 'idle',
        values: {},
      };
      threads.set(thread.thread_id, thread);
      return sendJson(res, 200, thread);
    }

    if (req.method === 'POST' && pathname === '/threads/search') {
      const body = await readJson(req);
      const filter = body.metadata || null;
      const limit = Number(body.limit ?? 10);
      const offset = Number(body.offset ?? 0);

      let list = Array.from(threads.values());
      if (filter && typeof filter === 'object') {
        const pairs = Object.entries(filter);
        list = list.filter((t) => pairs.every(([k, v]) => t.metadata?.[k] === v));
      }
      return sendJson(res, 200, list.slice(offset, offset + limit));
    }

    const threadRoute = parseThreadRoute(pathname);
    if (threadRoute) {
      const thread = threads.get(threadRoute.threadId);
      if (!thread) {
        return sendJson(res, 404, { detail: `Thread ${threadRoute.threadId} not found` });
      }

      if (req.method === 'GET' && threadRoute.subpath === '/') {
        return sendJson(res, 200, thread);
      }

      if (req.method === 'DELETE' && threadRoute.subpath === '/') {
        threads.delete(thread.thread_id);
        return sendJson(res, 200, { deleted: true, thread_id: thread.thread_id });
      }

      if (req.method === 'GET' && threadRoute.subpath === '/state') {
        return sendJson(res, 200, {
          values: thread.values || {},
          next: [],
          checkpoint: { thread_id: thread.thread_id },
        });
      }

      if (req.method === 'POST' && threadRoute.subpath === '/runs/wait') {
        return await handleRunWait(req, res, thread);
      }

      if (req.method === 'POST' && threadRoute.subpath === '/runs/stream') {
        return await handleRunStream(req, res, thread);
      }
    }

    return sendJson(res, 404, { detail: `Route ${req.method} ${pathname} not found` });
  } catch (err) {
    return sendJson(res, 400, {
      detail: err instanceof Error ? err.message : 'Bad request',
    });
  }
});

server.listen(port, host, () => {
  console.log(`Mock LangGraph server listening on http://${host}:${port}`);
});
