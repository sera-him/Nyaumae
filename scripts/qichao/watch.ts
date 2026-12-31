import { spawn } from 'node:child_process';
import path from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';

// Vite's SPA fallback does not treat a nested public/ directory as its own
// application document. Preserve the trailing slash for relative module URLs.
function qichaoEntry(req:IncomingMessage,res:ServerResponse,next:()=>void){
  const raw=req.url??'';const [path,query]=raw.split('?',2);
  if(path==='/qichao'){res.writeHead(302,{Location:'/qichao/'+(query?'?'+query:'')});res.end();return;}
  if(path==='/qichao/')req.url='/qichao/index.html'+(query?'?'+query:'');
  next();
}

// The build still runs in a new Node process. A long-lived Vite module cache
// must never supply yesterday's text to a newly forged volume.
export function qichaoSync(): Plugin {
  return {
    name: 'qichao-shared-content',
    configurePreviewServer(server){server.middlewares.use(qichaoEntry);},
    configureServer(server: ViteDevServer) {
      server.middlewares.use(qichaoEntry);
      let timer: ReturnType<typeof setTimeout> | undefined;
      let busy = false;
      let queued = false;
      let closed = false;
      const run = () => {
        if (closed) return;
        if (busy) { queued = true; return; }
        busy = true;
        const worker = spawn(process.execPath, [
          '--experimental-strip-types', '--import', './tests/ts-resolve-hooks.mjs',
          'scripts/qichao/forge.mjs',
        ], { cwd: server.config.root, stdio: 'inherit' });
        worker.on('error', err => server.config.logger.error(err.message));
        worker.on('close', code => {
          busy = false;
          if (code) server.config.logger.error('栖潮市数据构建失败，请检查上方错误。');
          if (queued) { queued = false; run(); }
        });
      };
      const changed = (event: string, file: string) => {
        if (!['add','change','unlink'].includes(event)) return;
        const rel = path.relative(server.config.root, file).replaceAll('\\', '/');
        if (rel.includes('/generated/')) return;
        if (!/^(src\/.+\.(ts|tsx|json|md)|public\/stories-content\/.+\.txt|public\/qichao\/placements\.js)$/.test(rel)) return;
        clearTimeout(timer);
        timer = setTimeout(run, 400);
      };
      server.watcher.on('all', changed);
      server.httpServer?.once('close', () => {
        closed = true;
        clearTimeout(timer);
        server.watcher.off('all', changed);
      });
    },
  };
}
