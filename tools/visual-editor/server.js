/**
 * Antigravity Universal Visual Editor Server
 * Standalone, zero-dependency reverse-proxy and Figma/Webflow visual design studio.
 * Supports any target frontend: React, Vue, Angular, HTML/CSS/JS, Flask, Spring Boot, etc.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

// Parse command-line args: --port <port> --target <url>
const args = process.argv.slice(2);
let PORT = 5188;
let TARGET_URL = 'http://127.0.0.1:5174';

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--port' && args[i + 1]) {
    PORT = parseInt(args[i + 1], 10);
    i++;
  } else if (args[i] === '--target' && args[i + 1]) {
    TARGET_URL = args[i + 1].replace(/\/$/, '');
    i++;
  }
}

const DRAFT_FILE = path.join(__dirname, '.draft.json');
const STUDIO_HTML_FILE = path.join(__dirname, 'studio.html');
const BRIDGE_JS_FILE = path.join(__dirname, 'bridge.js');

// Project root path (assumed two levels up from tools/visual-editor)
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const PROJECT_CSS_FILE = path.join(PROJECT_ROOT, 'frontend/src/styles/custom-visual-edits.css');
const MAIN_INDEX_CSS = path.join(PROJECT_ROOT, 'frontend/src/styles/index.css');

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  // CORS headers for studio API
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // 1. Studio UI Root
  if (pathname === '/' || pathname === '/index.html') {
    if (fs.existsSync(STUDIO_HTML_FILE)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(STUDIO_HTML_FILE).pipe(res);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('studio.html not found');
    }
    return;
  }

  // 2. Client Bridge Script
  if (pathname === '/bridge.js') {
    if (fs.existsSync(BRIDGE_JS_FILE)) {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      fs.createReadStream(BRIDGE_JS_FILE).pipe(res);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('bridge.js not found');
    }
    return;
  }

  // 3. API: Load Target URL config
  if (pathname === '/api/config') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ targetUrl: TARGET_URL, port: PORT }));
    return;
  }

  // 4. API: Save Draft
  if (pathname === '/api/save-draft' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        fs.writeFileSync(DRAFT_FILE, body, 'utf8');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: 'Draft saved in isolation.' }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 5. API: Load Draft
  if (pathname === '/api/load-draft' && req.method === 'GET') {
    if (fs.existsSync(DRAFT_FILE)) {
      const data = fs.readFileSync(DRAFT_FILE, 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(data);
    } else {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ modifiedStyles: {}, history: [] }));
    }
    return;
  }

  // 6. API: Reject & Discard Draft
  if (pathname === '/api/reject-draft' && req.method === 'POST') {
    if (fs.existsSync(DRAFT_FILE)) {
      fs.unlinkSync(DRAFT_FILE);
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, message: 'Draft discarded. Original files intact.' }));
    return;
  }

  // 7. API: Approve and Apply Changes to Project Source Files
  if (pathname === '/api/approve-and-apply' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const { generatedCss, summary } = payload;

        if (!generatedCss || !generatedCss.trim()) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'No CSS rules provided to apply.' }));
          return;
        }

        // Format stylesheet header
        const timestamp = new Date().toISOString();
        const headerBanner = `/* ==========================================================================\n` +
          `   Antigravity Visual Editor - Approved Visual Design Overrides\n` +
          `   Applied on: ${timestamp}\n` +
          `   ========================================================================== */\n\n`;

        // Write to custom-visual-edits.css
        fs.writeFileSync(PROJECT_CSS_FILE, headerBanner + generatedCss + '\n', 'utf8');

        // Ensure index.css imports custom-visual-edits.css if not already present
        if (fs.existsSync(MAIN_INDEX_CSS)) {
          let mainCssContent = fs.readFileSync(MAIN_INDEX_CSS, 'utf8');
          const importStatement = "@import './custom-visual-edits.css';";
          if (!mainCssContent.includes('custom-visual-edits.css')) {
            mainCssContent = `${importStatement}\n` + mainCssContent;
            fs.writeFileSync(MAIN_INDEX_CSS, mainCssContent, 'utf8');
          }
        }

        // Clear draft file upon successful approval
        if (fs.existsSync(DRAFT_FILE)) {
          fs.unlinkSync(DRAFT_FILE);
        }

        console.log(`[Antigravity Visual Editor] Approved changes written to: ${PROJECT_CSS_FILE}`);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          appliedFile: PROJECT_CSS_FILE,
          timestamp,
          summary: summary || 'Changes approved and saved.'
        }));
      } catch (err) {
        console.error('Error applying approved visual changes:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 8. Universal Reverse Proxy (Proxies /preview/* and all application assets: /@vite, /src, /node_modules, /assets, /api, etc.)
  function proxyRequest(targetPath) {
    const targetUrl = new URL(targetPath, TARGET_URL);

    // Forward headers
    const proxyHeaders = { ...req.headers };
    proxyHeaders.host = targetUrl.host;
    delete proxyHeaders['accept-encoding']; // Request uncompressed text so we can inject script

    const proxyReq = http.request(targetUrl, {
      method: req.method,
      headers: proxyHeaders
    }, (proxyRes) => {
      const contentType = proxyRes.headers['content-type'] || '';

      // Strip frame restrictions so iframe renders smoothly
      const responseHeaders = { ...proxyRes.headers };
      delete responseHeaders['x-frame-options'];
      delete responseHeaders['content-security-policy'];
      delete responseHeaders['content-security-policy-report-only'];

      // If HTML: buffer, inject bridge.js, and send
      if (contentType.includes('text/html')) {
        let htmlBody = '';
        proxyRes.setEncoding('utf8');
        proxyRes.on('data', chunk => { htmlBody += chunk; });
        proxyRes.on('end', () => {
          const bridgeScript = `\n<!-- Injected by Antigravity Universal Visual Editor -->\n<script src="/bridge.js"></script>\n`;

          let modifiedHtml = htmlBody;
          if (htmlBody.includes('</head>')) {
            modifiedHtml = htmlBody.replace('</head>', `${bridgeScript}</head>`);
          } else if (htmlBody.includes('</body>')) {
            modifiedHtml = htmlBody.replace('</body>', `${bridgeScript}</body>`);
          } else {
            modifiedHtml = bridgeScript + htmlBody;
          }

          responseHeaders['content-length'] = Buffer.byteLength(modifiedHtml, 'utf8');
          res.writeHead(proxyRes.statusCode, responseHeaders);
          res.end(modifiedHtml);
        });
      } else {
        // Stream assets (JS, CSS, fonts, images, JSON) directly
        res.writeHead(proxyRes.statusCode, responseHeaders);
        proxyRes.pipe(res);
      }
    });

    proxyReq.on('error', (err) => {
      console.error(`[Proxy Error] Could not connect to target ${TARGET_URL}:`, err.message);
      res.writeHead(502, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`
        <div style="font-family: sans-serif; padding: 2rem; max-width: 600px; margin: 40px auto; background: #fff1f2; border: 1px solid #fecdd3; border-radius: 12px; color: #9f1239;">
          <h2 style="margin: 0 0 10px 0;">Target Website Unreachable</h2>
          <p>Could not connect to target application at <code>${TARGET_URL}</code>.</p>
          <p>Please make sure your website or development server is running, then reload.</p>
          <p style="font-size: 0.85rem; color: #881337;">Details: ${err.message}</p>
        </div>
      `);
    });

    req.pipe(proxyReq);
  }

  // Route to proxy
  const targetPath = pathname.startsWith('/preview') ? (req.url.replace(/^\/preview/, '') || '/') : req.url;
  proxyRequest(targetPath);
});

process.on('uncaughtException', (err) => {
  console.error('[Visual Editor Server Uncaught Exception]', err.message);
});

process.on('unhandledRejection', (reason) => {
  console.error('[Visual Editor Server Unhandled Rejection]', reason);
});

server.on('error', (err) => {
  console.error('[Visual Editor Server Error]', err.message);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`=============================================================`);
  console.log(`  Antigravity Universal No-Code Visual UI Editor is live!   `);
  console.log(`  Studio UI:   http://127.0.0.1:${PORT}                      `);
  console.log(`  Target App:  ${TARGET_URL}                                `);
  console.log(`  Strict Draft Mode: Active (Project files protected)        `);
  console.log(`=============================================================`);
});
