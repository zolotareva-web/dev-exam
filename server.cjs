const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const root = __dirname;
const port = Number(process.env.PORT || 8080);
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };
const publicFiles = new Set(['index.html', 'app.js', 'exam-guard.js', 'questions.js', 'style.css','javascript-exam.js','exams/javascript.js','exams/registry.js']);
const server = http.createServer((req, res) => {
  let name;
  try { name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/+/, '') || 'index.html'; }
  catch { res.writeHead(400).end(); return; }
  const file = path.resolve(root, name);
  const assets = path.join(root, 'assets') + path.sep;
  if ((!publicFiles.has(name) && !file.startsWith(assets)) || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404).end(); return;
  }
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
      'Content-Length': stat.size, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res);
  });
});
server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Порт ${port} занят. Закройте предыдущий запуск или задайте другой PORT.` : err.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${port}`;
  console.log(`DevExam: ${url}\nИнтернет не требуется. Для остановки нажмите Ctrl+C.`);
  if (process.argv.includes('--open') && process.platform === 'win32') {
    execFile('powershell.exe', ['-NoProfile', '-Command', `Start-Process '${url}'`]);
  }
});
