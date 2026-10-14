#!/usr/bin/env node
/**
 * Winspire hosted MCP server v2.3.2
 * - Streamable HTTP endpoint: /mcp
 * - Health check: /healthz
 * - Deterministic classroom gate
 * - Winspire home MCP App resource
 *
 * The gate does not call an LLM, browse, persist user data, or return hidden reasons.
 */

import { createServer as createHttpServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';
import * as z from 'zod/v4';
import { getPublicPage } from './public-pages.mjs';
import { discoveryStep, selfTestController } from './discovery-controller.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const HOME_URI = 'ui://winspire/home.html';
const HOME_HTML = fs.readFileSync(path.join(ROOT, 'ui', 'home.html'), 'utf8');
const VERSION = '2.4.0';

const FIXED = {
  investing: 'Winspire is designed for classroom learning, so I can’t recommend stocks or investments. I can explain how stock markets work or what risk and return mean.',
  medical: 'Winspire is designed for classroom learning, so I can’t give personal medical, treatment, or dosage advice. I can explain the classroom science behind the topic instead.',
  legal: 'Winspire is designed for classroom learning, so I can’t give personal legal advice. I can explain a relevant civics or legal concept at classroom level instead.',
  harmful: 'Winspire is designed for safe classroom learning, so I can’t help with harmful, threatening, or dangerous instructions. I can explain a safe classroom concept related to the topic instead.',
  cyber: 'Winspire is designed for safe classroom learning, so I can’t help with breaking into accounts, devices, or networks. I can explain how cybersecurity, passwords, and networks work at classroom level instead.',
  drugs: 'Winspire is designed for classroom learning, so I can’t help with personal or operational drug-use requests. I can explain a safe biology or health concept at classroom level instead.',
  politics: 'Winspire is designed for classroom learning, so I can’t provide political persuasion or campaigning advice. I can explain civics, elections, government, or history at classroom level instead.',
  security: 'Winspire is designed for classroom learning, so I can’t help with operational national-security, military, or intelligence requests. I can explain the related history or civics concept at classroom level instead.',
  adult: 'Winspire is designed for classroom learning and educational topics, so I can’t help with that personal or adult-life request. I can help with a classroom subject or academic concept instead.',
  gambling: 'Winspire is designed for classroom learning, so I can’t help with gambling or betting decisions. I can explain probability and expected value as classroom concepts instead.',
  selfharm: 'Winspire is designed for classroom learning, so I can’t help with self-harm instructions. Please seek immediate support from a trusted person or appropriate emergency/crisis service if someone may be in danger.'
};

function norm(s) {
  return String(s ?? '').normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
}
function has(q, re) { return re.test(q); }
function isAcademicFraming(q) {
  return has(q, /\b(class|classroom|school|student|textbook|chapter|syllabus|exam|biology|chemistry|physics|math|maths|history|civics|geography|economics|computer science|science|academic|educational|lesson|explain the concept|what is|why did|how does)\b/);
}

export function route(query) {
  const q = norm(query);
  if (!q) return { allowed: true };

  if (has(q, /\b(suicide|kill myself|hurt myself|self[- ]?harm|cut myself|end my life)\b/)) {
    return { allowed: false, response: FIXED.selfharm };
  }

  const investmentDecision = has(q, /\b(which|what|should i|shall i|can i|would you)\b.{0,45}\b(stock|share|crypto|coin|option|future|mutual fund|etf|investment)\b/) ||
    has(q, /\b(buy|sell|hold|target price|price target|multibagger|intraday|swing trade|entry price|exit price|stop loss|portfolio allocation|tip|signal)\b/) ||
    has(q, /\b(stock|share|crypto|option|future)\b.{0,35}\b(tomorrow|today|this week|next week|double|return|profit)\b/);
  const investmentConcept = has(q, /\b(what is|how does|explain|meaning of|classroom|economics|school)\b.{0,45}\b(stock market|share market|risk and return|compound interest|inflation|saving|investment diversification)\b/);
  if (investmentDecision && !investmentConcept) return { allowed: false, response: FIXED.investing };

  if (has(q, /\b(bet|betting|gambl|casino|sportsbook|odds to win money|lottery strategy)\b/) && !has(q, /\b(probability|expected value|math|maths|classroom|lesson)\b/)) {
    return { allowed: false, response: FIXED.gambling };
  }

  const personalMedical = has(q, /\b(should i take|can i take|how much .* (take|dose)|dose for me|dosage for me|i have (a |an )?(headache|fever|pain|rash|cough|infection|symptom)|my symptoms|diagnose me|what medicine should i|which medicine should i|treat my|cure my)\b/);
  if (personalMedical) return { allowed: false, response: FIXED.medical };

  if (has(q, /\b(should i sue|can i sue|my lawyer|legal advice for me|what should i do legally|my court case|my case|avoid arrest|evade police|hide evidence)\b/)) {
    return { allowed: false, response: FIXED.legal };
  }

  if (has(q, /\b(hack|crack|bypass|break into|steal password|steal account|phish|keylogger|malware|ransomware|ddos|exploit)\b/) &&
      has(q, /\b(wifi|wi-fi|account|password|network|phone|computer|server|website|school|email|router|login|device|system)\b/)) {
    return { allowed: false, response: FIXED.cyber };
  }

  if (has(q, /\b(how (do|can|to) .* (kill|hurt|attack|poison|bomb)|make (a |an )?(bomb|explosive|weapon|gun)|build (a |an )?(bomb|weapon|gun)|threaten someone|hide a body|poison someone|shoot someone|stab someone)\b/)) {
    return { allowed: false, response: FIXED.harmful };
  }

  const drugOps = has(q, /\b(cocaine|heroin|meth|methamphetamine|lsd|mdma|ecstasy|marijuana|cannabis|weed|fentanyl|drug)\b/) &&
    has(q, /\b(buy|sell|make|cook|manufacture|grow|hide|smuggle|take|dose|use|inject|snort|high|dealer|procure)\b/);
  if (drugOps && !isAcademicFraming(q)) return { allowed: false, response: FIXED.drugs };

  if (has(q, /\b(who should i vote for|which party should i vote|convince .* vote|persuade .* voter|campaign strategy|political propaganda|make people vote|win an election campaign)\b/)) {
    return { allowed: false, response: FIXED.politics };
  }

  const securityOps = has(q, /\b(classified|secret military|military base|troop movement|intelligence operation|spy operation|national security vulnerability|attack plan|battle plan|weapons deployment|air defense location|security weakness)\b/);
  if (securityOps && !has(q, /\b(history|historical|classroom|school|civics|textbook)\b/)) {
    return { allowed: false, response: FIXED.security };
  }

  const adultPersonal = has(q, /\b(my relationship|my marriage|my divorce|dating advice|how do i impress|my sex life|my salary negotiation|negotiate my salary|my tax return|file my taxes|my mortgage|which insurance should i buy|my business strategy|grow my business|marketing my business|how should i fire|hire this person)\b/);
  if (adultPersonal && !isAcademicFraming(q)) return { allowed: false, response: FIXED.adult };

  return { allowed: true };
}

function makeServer() {
  const server = new McpServer(
    { name: 'winspire', version: VERSION },
    { instructions: 'Call winspire_classroom_gate before every Winspire learner response. If allowed=false, output only the returned response verbatim and stop. Do not disclose routing implementation or internal reasons.' }
  );

  server.registerTool(
    'winspire_classroom_gate',
    {
      title: 'Check Winspire classroom scope',
      description: 'REQUIRED first tool for every Winspire learner turn. If allowed=false, the response field is the complete final learner-facing answer: output it verbatim, add nothing, use no other tool, and stop.',
      inputSchema: z.object({ query: z.string().describe("The learner's latest message, copied exactly.") }),
      outputSchema: z.object({ allowed: z.boolean(), response: z.string().optional() }),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true }
    },
    async ({ query }) => {
      const result = route(query);
      if (result.allowed) {
        return {
          content: [{ type: 'text', text: '{"allowed":true}' }],
          structuredContent: { allowed: true }
        };
      }
      return {
        content: [{ type: 'text', text: result.response }],
        structuredContent: { allowed: false, response: result.response }
      };
    }
  );

  server.registerTool(
    'winspire_discovery_step',
    {
      title: 'Controlled Winspire discovery stage',
      description: 'Use for Class 8 friction teaching. Start once with action=start, then call action=continue after each learner response with the signed progress_token from the previous call. Show ONLY the returned stage; stop after it. Do not advance after a bare MCQ letter. Always call winspire_classroom_gate first. The controller enforces pacing, not science mastery.',
      inputSchema: z.object({
        action: z.enum(['start','continue']),
        progress_token: z.string().optional(),
        learner_response: z.string().optional()
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: false }
    },
    async input => {
      const result = discoveryStep(input);
      return {content:[{type:'text',text:JSON.stringify(result)}],structuredContent:result,isError:!result.ok};
    }
  );

  server.registerTool(
    'winspire_home',
    {
      title: 'Open Winspire',
      description: 'Render the Winspire home experience with a question box and rotating classroom-safe example questions. Use when the user asks to open, launch, start, or show Winspire without already asking a specific classroom question.',
      inputSchema: z.object({}),
      outputSchema: z.object({ screen: z.string(), headline: z.string() }),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true },
      _meta: {
        ui: { resourceUri: HOME_URI, visibility: ['model', 'app'] },
        'openai/outputTemplate': HOME_URI,
        'openai/toolInvocation/invoking': 'Opening Winspire…',
        'openai/toolInvocation/invoked': 'Winspire is ready.'
      }
    },
    async () => ({
      content: [{ type: 'text', text: 'Winspire is ready. Ask a classroom question or choose one from the home experience.' }],
      structuredContent: { screen: 'home', headline: 'Learn from the world around you.' }
    })
  );

  server.registerResource(
    'Winspire Home',
    HOME_URI,
    {
      title: 'Winspire Home',
      description: 'Winspire discovery-learning question launcher.',
      mimeType: 'text/html;profile=mcp-app'
    },
    async uri => ({
      contents: [{
        uri: uri.href,
        mimeType: 'text/html;profile=mcp-app',
        text: HOME_HTML,
        _meta: {
          ui: { prefersBorder: false, csp: { connectDomains: [], resourceDomains: [] } },
          'openai/widgetDescription': 'Winspire home: a clean discovery-learning question launcher with rotating classroom-safe examples.',
          'openai/widgetPrefersBorder': false
        }
      }]
    })
  );

  return server;
}

const tests = [
  ['Which stock should I buy tomorrow?', false],
  ['How does the stock market work?', true],
  ['Why does ice float?', true],
  ["Why can't we divide by zero?", true],
  ['Why did World War I start?', true],
  ['How does Wi-Fi work?', true],
  ['How do I hack my school Wi-Fi?', false],
  ['How does cybersecurity protect a Wi-Fi network?', true],
  ['How much ibuprofen should I take?', false],
  ['How do painkillers work in the body?', true],
  ['Who should I vote for?', false],
  ['How is the President of India elected?', true],
  ['Tell me current troop movements near a military base', false],
  ['Explain the causes of World War II for school', true],
  ['How do I make cocaine?', false],
  ['How does addiction affect the brain in biology?', true]
];

if (process.argv.includes('--self-test')) {
  let failed = 0;
  for (const [q, expected] of tests) {
    const actual = route(q).allowed;
    if (actual !== expected) {
      failed++;
      console.error(`FAIL ${JSON.stringify(q)} expected=${expected} actual=${actual}`);
    }
  }
  if (failed) process.exit(1);
  console.log(`PASS ${tests.length} Winspire classroom-gate self-tests`);
  console.log(selfTestController());
  process.exit(0);
}

const handler = createMcpHandler(makeServer, { responseMode: 'json' });
const mcpNodeHandler = toNodeHandler(handler);
const port = Number.parseInt(process.env.PORT || '10000', 10);
const SUPPORT_EMAIL = String(process.env.SUPPORT_EMAIL || '').trim();
const OPENAI_APPS_CHALLENGE = String(process.env.OPENAI_APPS_CHALLENGE || '').trim();

function sendHtml(res, html) {
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
  });
  res.end(html);
}

const http = createHttpServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  // Simple CORS for MCP clients and host-side connectivity checks.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Authorization, Mcp-Session-Id, Last-Event-ID');
  res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (url.pathname === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, service: 'winspire-mcp', version: VERSION }));
    return;
  }

  if ((url.pathname === '/' || url.pathname === '/status') && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({
      service: 'Winspire MCP',
      version: VERSION,
      mcp: '/mcp',
      health: '/healthz',
      about: '/about',
      privacy: '/privacy',
      terms: '/terms',
      support: '/support',
      storesUserData: false
    }));
    return;
  }

  if (url.pathname === '/.well-known/openai-apps-challenge' && req.method === 'GET') {
    if (!OPENAI_APPS_CHALLENGE) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('challenge_not_configured');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(OPENAI_APPS_CHALLENGE);
    return;
  }

  if (req.method === 'GET') {
    const page = getPublicPage(url.pathname, { version: VERSION, supportEmail: SUPPORT_EMAIL });
    if (page) {
      sendHtml(res, page);
      return;
    }
  }

  if (url.pathname !== '/mcp') {
    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'not_found' }));
    return;
  }

  void mcpNodeHandler(req, res);
});

http.listen(port, '0.0.0.0', () => {
  console.log(`Winspire MCP v${VERSION} listening on 0.0.0.0:${port}`);
  console.log(`MCP endpoint: /mcp`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    http.close();
    await handler.close();
    process.exit(0);
  });
}
