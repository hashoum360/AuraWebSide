const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, 'store');
const manifest = require('./store/generated/build.json');
const allowed = new Set(['index.html', 'assets/styles.css', 'assets/studio.js', 'engine/viewer.js',
  ...Object.keys(manifest.assets).map(name => 'generated/' + name),
  ...Object.keys(manifest.sources).filter(name => /^generated\/[\w-]+\.js$/.test(name))]);
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png'};
http.createServer((req,res) => {
  const route = req.url.split('?')[0];
  const name = route === '/' ? 'index.html' : route.slice(1);
  if (!allowed.has(name) || !['HEAD','GET'].includes(req.method)) {
    res.writeHead(404).end();
    return;
  }
  const file = fs.createReadStream(path.join(root,name));
  file.on('error',()=> { if(!res.headersSent) res.writeHead(500); res.end(); });
  file.on('open',()=>{
    res.writeHead(200,{'Content-Type':types[path.extname(name)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});
    if(req.method==='HEAD'){file.destroy();res.end();}
    else file.pipe(res);
  });
}).listen(process.env.PORT || 3000, '0.0.0.0');
