const EFFECTIVE_DATE = '8 September 2026';

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function layout(title, body, version) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(title)} · Winspire</title>
<style>
:root{--ink:#071b43;--muted:#53657f;--blue:#246bfe;--line:#e6edf7;--soft:#f7faff}
*{box-sizing:border-box}html,body{margin:0;background:#fff;color:var(--ink);font-family:Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;line-height:1.6}
a{color:var(--blue)}.wrap{max-width:860px;margin:0 auto;padding:34px 24px 64px}.brand{font-weight:800;font-size:23px;letter-spacing:-.02em;text-decoration:none;color:var(--ink)}
nav{display:flex;gap:18px;flex-wrap:wrap;font-size:14px;margin-top:10px}header{border-bottom:1px solid var(--line);padding-bottom:22px;margin-bottom:40px}
h1{font-size:clamp(36px,7vw,58px);line-height:1.04;letter-spacing:-.045em;margin:0 0 18px}h2{font-size:24px;margin:34px 0 8px}h3{font-size:18px;margin:26px 0 6px}p,li{font-size:16px;color:#263c5f}.lead{font-size:20px;color:var(--muted);max-width:720px}.card{background:var(--soft);border:1px solid var(--line);border-radius:18px;padding:20px 22px;margin:22px 0}.small{font-size:13px;color:#708098}footer{border-top:1px solid var(--line);margin-top:46px;padding-top:20px;color:#708098;font-size:13px}ul{padding-left:22px}code{background:#f2f5fa;padding:2px 6px;border-radius:6px}
</style>
</head>
<body><main class="wrap"><header><a class="brand" href="/about">Winspire</a><nav><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/support">Support</a></nav></header>${body}<footer>Winspire · Version ${esc(version)} · General-audience educational use.</footer></main></body></html>`;
}

function supportBlock(supportEmail) {
  if (!supportEmail) {
    return '<div class="card"><strong>Support contact is not configured yet.</strong><p>This deployment is still in pre-submission setup. The publisher must configure a public support email before submitting Winspire for directory review.</p></div>';
  }
  const e = esc(supportEmail);
  return `<div class="card"><strong>Email support</strong><p><a href="mailto:${e}">${e}</a></p></div>`;
}

export function getPublicPage(pathname, { version, supportEmail }) {
  if (pathname === '/about') {
    return layout('About', `
<h1>Learn from the world around you.</h1>
<p class="lead">Ask a question. Explore what you see. Understand why it happens.</p>
<p>Winspire is a discovery-based learning experience for students and curious learners. It helps people explore classroom subjects by reasoning from familiar observations, patterns, evidence, and questions instead of starting with a wall of textbook definitions.</p>
<div class="card"><strong>Ask → Discover → Understand → Wonder again.</strong><p>Winspire guides one meaningful mental step at a time, gives the learner a chance to form the explanation in their own words, and then offers optional related questions and practice.</p></div>
<h2>Focused educational scope</h2>
<p>Winspire is designed for classroom subjects and safe academic learning. It does not provide personal investment recommendations, personal medical treatment or dosage advice, personal legal advice, dangerous operational instructions, political persuasion, or other high-risk personal guidance.</p>
<h2>Sources and learning quality</h2>
<p>When factual verification is needed, Winspire is designed to prefer authoritative sources such as official institutions, recognized education bodies, universities, peer-reviewed research, and established scientific or international organizations.</p>
<h2>General audience</h2>
<p>Winspire is intended for general-audience educational use and is not specifically directed at children under 13. Use of ChatGPT or Codex remains subject to the host service's eligibility requirements and terms.</p>
`, version);
  }

  if (pathname === '/privacy') {
    return layout('Privacy Policy', `
<h1>Privacy Policy</h1><p class="small">Effective ${EFFECTIVE_DATE}</p>
<p>This policy describes data handling by the Winspire MCP service. OpenAI separately handles information under its own terms and privacy policies when you use ChatGPT or Codex.</p>
<h2>Data Winspire processes</h2>
<ul><li><strong>Task input:</strong> when the classroom-scope tool is called, Winspire receives the latest learner query needed to decide whether the request is within Winspire's educational scope.</li><li><strong>Technical request data:</strong> hosting infrastructure may process standard network and service information such as IP address, request timing, protocol headers, and operational error information.</li><li><strong>No account profile:</strong> this version of Winspire does not create a Winspire account, student profile, advertising profile, or tracking profile.</li></ul>
<h2>Why the data is used</h2>
<p>The learner query is used only to apply the classroom-scope gate and return the corresponding result. Technical information is used to deliver, secure, troubleshoot, and operate the service.</p>
<h2>Recipients</h2>
<p>Winspire uses Render as its hosting provider. Requests also pass through OpenAI when the plugin is used in ChatGPT or Codex. Winspire does not sell personal data and does not provide learner query data to advertisers.</p>
<h2>Retention</h2>
<ul><li><strong>Learner query content:</strong> the Winspire application does not write learner queries to a database or file and does not intentionally log raw learner query text. Query content is processed in memory for the request and is not retained by the Winspire application after request completion.</li><li><strong>Service logs:</strong> Render currently retains service logs for up to 7 days on this workspace plan. Winspire's application logs are designed not to contain raw learner query text. Hosting infrastructure may still retain standard technical service information within that period.</li></ul>
<h2>Cookies and tracking</h2><p>The Winspire MCP service and its current home UI do not set advertising cookies and do not use analytics or cross-site tracking scripts.</p>
<h2>User controls</h2><p>Because this version does not maintain a learner-profile or query database, there is normally no stored learner content for Winspire to retrieve or delete at the application layer. For privacy questions or a request concerning technical records, contact support.</p>
<h2>Age and audience</h2><p>Winspire is intended for general-audience educational use and is not specifically directed at children under 13. Users should use ChatGPT or Codex only when eligible under the host service's applicable terms and controls.</p>
<h2>Security</h2><p>Winspire minimizes data collection, validates scope inputs server-side, uses HTTPS through its hosting provider, and exposes read-only MCP tools in this release.</p>
<h2>Changes</h2><p>If Winspire materially changes its data practices, this policy will be updated before those changes are used for public service.</p>
${supportBlock(supportEmail)}
`, version);
  }

  if (pathname === '/terms') {
    return layout('Terms of Use', `
<h1>Terms of Use</h1><p class="small">Effective ${EFFECTIVE_DATE}</p>
<h2>Educational purpose</h2><p>Winspire provides a discovery-based educational experience for classroom subjects and academic concepts. It is not a substitute for professional medical, legal, financial, emergency, or other high-risk advice.</p>
<h2>Safe use</h2><p>Do not use Winspire to seek harmful operational instructions, unauthorized access, political persuasion, personal investment or trading recommendations, personal medical treatment or dosage advice, or other requests outside its educational scope.</p>
<h2>Accuracy and sources</h2><p>Winspire is designed to use trustworthy sources when verification is available, but educational explanations can still contain errors or omissions. Important facts should be checked against appropriate authoritative sources.</p>
<h2>Availability</h2><p>The service may occasionally be unavailable because of maintenance, hosting interruptions, rate limits, or upstream platform issues. No uninterrupted-availability guarantee is made.</p>
<h2>Accounts, purchases, and advertising</h2><p>This release does not create Winspire user accounts, conduct purchases, or serve advertisements.</p>
<h2>Audience</h2><p>Winspire is intended for general-audience educational use and is not specifically directed at children under 13. Use of ChatGPT or Codex remains subject to the host service's eligibility requirements and terms.</p>
<h2>Changes</h2><p>These terms may be updated when the product changes. Material changes will be reflected on this page.</p>
${supportBlock(supportEmail)}
`, version);
  }

  if (pathname === '/support') {
    return layout('Support', `
<h1>Winspire Support</h1><p class="lead">Need help with Winspire, a privacy question, or a problem with the learning experience?</p>
${supportBlock(supportEmail)}
<h2>When reporting a problem</h2><p>Please describe what you were trying to do and the learner-facing error you saw. Do not send passwords, authentication tokens, government identifiers, medical records, or other sensitive personal information.</p>
`, version);
  }

  return null;
}
