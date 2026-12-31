// 用已有 Vite 构建的全站样式生成离线试玩页。不会修改 dist 或发布站点。
// node scripts/build-game-playtest.mjs [dist] [output-directory]
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const { build } = createRequire(import.meta.resolve('vite'))('esbuild');
const root = resolve(import.meta.dirname, '..');
const assets = resolve(process.argv[2] ?? join(root, 'dist'), 'assets');
const out = resolve(process.argv[3] ?? join(root, '.tmp/playtests'));
const mainCSS = (await readdir(assets)).find(name => /^index-.*\.css$/.test(name));
if (!mainCSS) throw new Error('Build the Vite app first. No index stylesheet in ' + assets);
const cleanCSS = css => css.replace(/@import[^;]*;/g, '').replace(/url\((?!["']?data:)[^)]+\)/g, 'none');
const theme = cleanCSS(await readFile(join(assets, mainCSS), 'utf8'));
const options = {
  absWorkingDir: root, bundle: true, write: false, minify: true, platform: 'browser', format: 'iife',
  tsconfig: 'tsconfig.app.json', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', 'import.meta': '{"env":{"BASE_URL":"/"}}' },
  target: ['es2022'], charset: 'utf8', legalComments: 'inline',
};

await mkdir(out, { recursive: true });
for (const [name, title, component, workerPath] of [
  ['compound-chess', '复合象棋', 'sections/ChessRules', 'chess/ai.worker.ts'],
  ['skill-tic-tac-toe', '技能井字棋 · 概率三子棋', 'sections/SkillTicTacToe', 'ttt3/ai.worker.ts'],
  ['box-battle', '箱子对决', 'sections/BoxDuel', null],
  ['neural-clash', '神经交锋', 'pages/NeuralClash', 'neuralClash/clash.worker.ts'],
]) {
  const worker = workerPath ? (await build({ ...options, entryPoints: ['src/game/' + workerPath] })).outputFiles[0].text : '';
  const result = await build({
    ...options,
    stdin: {
      contents: [
        "import {createRoot} from 'react-dom/client';",
        "import {MemoryRouter} from 'react-router';",
        "import Game from './src/" + component + "';",
        "createRoot(document.getElementById('root')).render(<MemoryRouter><Game /></MemoryRouter>);",
      ].join('\n'),
      loader: 'tsx', resolveDir: root,
    },
    outfile: name + '.js',
    plugins: [{
      name: 'playtest-offline',
      setup(b) {
        b.onLoad({ filter: /[\\/]game[\\/](chess|neuralClash|ttt3)[\\/]request(Move)?\.ts$/ }, async args => {
          const src = await readFile(args.path, 'utf8');
          // file: 页面使用已打包的经典 Worker，避免浏览器拒绝从空来源加载模块。
          const target = /new Worker\(new URL\('\.\/[^']+\.worker\.ts', import\.meta\.url\), \{ type: 'module' \}\)/;
          if (!target.test(src)) throw new Error('Worker import changed in ' + args.path);
          const inline = 'const playtestURL = URL.createObjectURL(new Blob([' + JSON.stringify(worker) +
            '], { type: "text/javascript" }));\n';
          return { loader: 'ts', contents: inline + src.replace(target, 'new Worker(playtestURL)') };
        });
        b.onResolve({ filter: /^@\/contexts\/MusicContext$/ }, () => ({ path: 'music', namespace: 'offline' }));
        b.onResolve({ filter: /^@\/components\/ParticleField$/ }, () => ({ path: 'particles', namespace: 'offline' }));
        b.onLoad({ filter: /^music$/, namespace: 'offline' }, () => ({ contents: 'export const useMusic=()=>({currentTrack:null,playTrack:()=>{}});' }));
        b.onLoad({ filter: /^particles$/, namespace: 'offline' }, () => ({ contents: 'export default function Field(){return null;}' }));
        // 试玩页不包含全站词条跳转。
        b.onResolve({ filter: /^@\/lib\/semanticHighlight$/ }, () => ({ path: 'highlight', namespace: 'offline' }));
        b.onLoad({ filter: /.*/, namespace: 'offline' }, () => ({ contents: 'export const semanticHighlight = text => text;' }));
      },
    }],
  });
  const code = result.outputFiles.find(f => f.path.endsWith('.js')).text.replaceAll(/<\/script/gi, '<\\/script');
  const css = cleanCSS(result.outputFiles.find(f => f.path.endsWith('.css'))?.text ?? '');
  const html = [
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\' blob:; img-src data:; font-src data:; worker-src blob:; connect-src \'none\'">',
    '<title>' + title + ' · Nyaumæ</title><style>', theme, css,
    'body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 25% 0%,#192443,transparent 52rem),#0b1222}',
    '#chess,#skill-ttt{padding-top:clamp(20px,4vh,44px);padding-bottom:32px}',
    '#chess>div>div.mb-10,#chess>div>div.mb-8{margin-bottom:18px}',
    '</style></head><body><div id="root"></div><script>' + code + '</script></body></html>',
  ].join('\n');
  const dest = join(out, name + '.html');
  await writeFile(dest, html);
  console.log('Built', dest);
}
