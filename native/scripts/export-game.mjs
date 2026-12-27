// Export CortexNative de um jogo (ADR-0101): gera uma pasta DISTRIBUÍVEL
// (dist-native/) com exe + dlls + fonte + boot.hbc + assets — o export PC
// oficial; no console os mesmos artefatos vão pro pacote GDK.
//
// Uso: node native/scripts/export-game.mjs <gameDir>
//   (cwd = raiz do repo do engine; requer native/build compilado e
//    rapier-native buildado — ver docs/cortex-native/architecture.md)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packDir } from './pak.mjs';
import { cookAssets } from './cook-assets.mjs';
import { cookTexturesOf } from './cook-textures.mjs';
import { cookEncoderPreflight, ERR_COOK_ENCODER_INSTALL } from './cook-preflight.mjs';
import { usedPackageAssets, assertPackageModels, packageAssetFilter } from './package-usage.mjs';
import { prepareDist } from './fs-clean.mjs';
import { whoLocks } from './who-locks.mjs';
import { readGameConfig, steamAppIdOf } from './game-config.mjs';
import { embedIcon } from './embed-icon.mjs';
import { copyLooseDirs, looseDirsOf } from './copy-loose-dirs.mjs';
import { staleHostBinaries, staleHostMessage } from './host-freshness.mjs';
import { exitFlushed } from './exit-flushed.mjs';

// Raiz do engine derivada do PRÓPRIO script (roda de qualquer cwd — ex.:
// spawnado pelo Studio com cwd do projeto).
const engineRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
// --steam: usa o host buildado com CORTEX_STEAM (native/build-steam) + inclui a
// steam_api64.dll. O app id vem do `steamAppId` do cortex.json do PROJETO
// (ADR-0174) — sem ele o export para AQUI. O steam_appid.txt (dev) NÃO vai pro
// release: ele sobrepõe o id que o cliente Steam informa, e a Valve manda tirar.
const steam = args.includes('--steam');
// --debug: export em MODO DEBUG — o jogo mostra o HUD de métricas na tela
// (FPS/frame ms, CPU, memória, GPU — src/ui/DebugHud.ts). Vira o define
// __CORTEX_DEBUG_HUD no bundle; o runtime é o mesmo do release.
const debugHud = args.includes('--debug');
// --editor: bundle COM o modo editor (F2) — para o preview nativo do Studio
// (SPEC-0202). Jamais no export de produção: o editor pesa e não é jogo.
const withEditor = args.includes('--editor');
// --xbox: host GDK (native/build-gdk, CORTEX_GDK) + gera MicrosoftGame.config +
// logos (app model GDK / Gaming.Desktop.x64). O alvo de console (Scarlett) exige
// GXDK+ID@Xbox — ver architecture.md; hoje produz o pacote do app model no PC.
const gdk = args.includes('--xbox');
// --out <dir>: pasta de saída do export. Omitido = `<gameDir>/dist-native`
// (default histórico). O dev escolhe onde salvar o build — útil pra manter várias
// versões, exportar pra uma pasta de distribuição, ou contornar uma dist-native
// travada (Explorer/antivírus segurando um handle).
const outFlagIdx = args.indexOf('--out');
const outArg = outFlagIdx >= 0 ? args[outFlagIdx + 1] : null;
// Posicional = o 1º arg sem `--` que NÃO seja o valor de `--out`.
const positional = args.filter((a, i) => !a.startsWith('--') && (outFlagIdx === -1 || i !== outFlagIdx + 1));
const gameDir = positional[0] ? path.resolve(positional[0]) : null;
if (!gameDir || !fs.existsSync(path.join(gameDir, 'main.ts'))) {
  console.error('uso: node native/scripts/export-game.mjs <gameDir com main.ts> [--out <dir>] [--steam|--xbox] [--debug] [--editor]');
  process.exit(1);
}

// Marcador de etapa legível por máquina — o Studio (main.ts) faz parse destas
// linhas pra alimentar o modal de progresso do export. As chaves batem com os
// passos exibidos: prepare → bundle → bytecode → runtime → assets → done.
const step = (key) => console.log(`[export:step] ${key}`);
// Detalhe dentro da etapa (SPEC-0699): `{ phase: 'cook', done, total, file, tex }`
// ou `{ phase: 'pack' }` — vira a barra + a linha "o que está fazendo" do modal.
const progress = (info) => console.log(`[export:progress] ${JSON.stringify(info)}`);

const gameName = path.basename(gameDir);
// Identidade do jogo (ADR-0126): `id` estável (saves) + `name` de exibição, do
// cortex.json com fallback pro slug. O EXE é FIXO `launcher.exe` — o "nome do
// jogo" não vira mais o nome do arquivo; ele aparece no título da janela, no
// Meus Programas (via recurso do exe, fase do ícone) e no DisplayName do console.
const game = readGameConfig(gameDir);
// PORTÃO do export Steam (ADR-0174): sem app id declarado não há build. É a
// última fronteira antes do artefato que vai pro SteamPipe — deixar passar
// produziria um jogo que sobe pro app errado (ou nenhum) e só quebra na mão do
// jogador. Fora do `--steam` o campo é simplesmente ignorado.
if (steam) {
  const appId = steamAppIdOf(game);
  if (appId === null) {
    console.error(
      '[export] --steam exige o App ID da Steam, e este projeto não declara um.\n' +
        `         Abra o projeto no Studio › Configurações do jogo › Steam App ID,\n` +
        `         ou edite "steamAppId" em ${path.join(gameDir, 'cortex.json')}.\n` +
        '         O número aparece no Steamworks ao criar o app (use 480 para testar).',
    );
    process.exit(1);
  }
  // Normaliza pra número: o cortex.json do dist é o que o host lê em runtime.
  game.steamAppId = appId;
}
// Pastas soltas (SPEC-0733): `languages` + `cortex.json.looseDirs`. Valida
// AQUI, antes do build: nome inválido reprova o export em vez de sumir em silêncio.
// A lista de imagens soltas cozidas (SPEC-0755) é validada junto.
let looseDirs;
let cookTextures;
try {
  looseDirs = looseDirsOf(game);
  cookTextures = cookTexturesOf(game.cookTextures);
} catch (err) {
  console.error(`[export] ${err.message}`);
  process.exit(1);
}
const EXE_NAME = 'launcher.exe';
// Saída: `--out <dir>` (resolvido) ou o `dist-native` do projeto.
const dist = outArg ? path.resolve(outArg) : path.join(gameDir, 'dist-native');
// Host por alvo: build-steam (CORTEX_STEAM) / build-gdk (CORTEX_GDK) / build (desktop).
const hostBuild = path.join(engineRoot, 'native', steam ? 'build-steam' : gdk ? 'build-gdk' : 'build');
if (!fs.existsSync(path.join(hostBuild, 'cortex_host.exe'))) {
  console.error(
    `[export] host não buildado em ${hostBuild}` +
      (steam
        ? '\n         O host Steam NÃO vem no Studio instalado: o Steamworks SDK fica\n' +
          '         atrás de login de parceiro, então o CI não pode compilá-lo.\n' +
          '         Exporte pra Steam a partir do repo do engine, com o host buildado:\n' +
          '           cmake -G Ninja -S native -B native/build-steam -DCMAKE_BUILD_TYPE=Release -DCORTEX_STEAM=ON\n' +
          '           cmake --build native/build-steam\n' +
          '         (usando clang-cl por caminho completo — ver architecture.md).'
        : gdk ? ' — build o host com -DCORTEX_GDK=ON primeiro (ver architecture.md).' : '.'),
  );
  process.exit(1);
}
// Host ou DLL do Rapier compilados antes da última mudança nos fontes não vão pro export
// (SPEC-0660): a DLL velha teleportava pra origem todo carro que dormia.
const staleHost = staleHostBinaries(engineRoot, hostBuild);
if (staleHost.length > 0) {
  console.error(staleHostMessage(staleHost, hostBuild));
  process.exit(1);
}
// Sem o encoder basis WASM o cook sairia sem KTX2: para antes de compilar (SPEC-0821). O basisu nativo, se faltar
// a uma fonte acima do teto do WASM, para o export no cook.
const encoderCheck = cookEncoderPreflight();
if (!encoderCheck.ok) {
  console.error(encoderCheck.message);
  process.exit(1);
}
// hermesc do MESMO build do runtime embutido (ADR-0122 — o bytecode é acoplado
// à versão do VM; upstream buildado como subprojeto do host).
const hermesc = path.join(hostBuild, 'bin', 'hermesc.exe');

// Erros de arquivo TRAVADO no Windows (o jogo exportado aberto, ou o Explorer
// na pasta, segurando o exe/dll/asset). A causa nº 1 de export falho: dá uma
// mensagem CLARA e acionável em vez de um stack cru — e, quando dá, pergunta ao
// Windows QUEM segura a pasta (nome + PID) em vez de só chutar o jogo.
const LOCK_CODES = new Set(['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY']);
function guardLocks(label, fn) {
  try {
    fn();
  } catch (err) {
    if (LOCK_CODES.has(err.code)) {
      console.error(
        `\n[export] FALHOU no passo "${label}": um arquivo em dist-native está TRAVADO (${err.code}).`,
      );
      // Quem, de fato, segura a pasta/arquivo (Restart Manager — best-effort).
      const targets = [...new Set([dist, err.path].filter(Boolean))];
      const holders = whoLocks(targets);
      if (holders.length) {
        console.error('[export] Processos segurando dist-native:');
        for (const h of holders) console.error(`  • ${h.name} (PID ${h.pid}) — ${h.kind}`);
        console.error(
          '[export] Feche esses processos (ou encerre o PID no Gerenciador de Tarefas) e exporte de novo.',
        );
      } else {
        console.error(
          `[export] Não identifiquei o processo (pode ser antivírus ou o indexador do Windows). ` +
            `Confira se o jogo exportado (${EXE_NAME}) está aberto, feche o Explorer/terminal na ` +
            `pasta dist-native, aguarde alguns segundos e exporte de novo.`,
        );
      }
      process.exit(1);
    }
    throw err;
  }
}

// Esvazia dist-native sem apagar a própria pasta (evita o delete-pending do
// Windows) — ver fs-clean.mjs. Um arquivo TRAVADO (o jogo exportado aberto)
// propaga o lock, e o guardLocks o traduz na mensagem acionável.
step('prepare');
guardLocks('limpar dist-native', () => prepareDist(dist));

// 1. bundle do jogo (esbuild + babel — mesmo pipeline do dev)
step('bundle');
console.log(`[export] bundle de ${gameName}...`);
const bundlePath = path.join(dist, 'boot.bundle.js');
execFileSync(
  process.execPath,
  [path.join(engineRoot, 'native', 'scripts', 'bundle.mjs'), bundlePath, path.join(gameDir, 'main.ts')],
  {
    stdio: 'inherit',
    cwd: engineRoot,
    env: {
      ...process.env,
      ...(debugHud ? { CORTEX_DEBUG_HUD: '1' } : {}),
      ...(withEditor ? { CORTEX_WITH_EDITOR: '1' } : {}),
    },
  },
);
if (debugHud) console.log('[export] modo DEBUG: HUD de métricas ligado no bundle');
if (withEditor) console.log('[export] modo EDITOR: F2 incluído no bundle (preview nativo)');

// 2. bytecode Hermes
step('bytecode');
console.log('[export] hermesc → boot.hbc...');
execFileSync(hermesc, ['-emit-binary', '-O', '-w', '-out', path.join(dist, 'boot.hbc'), bundlePath], {
  stdio: 'inherit',
});
fs.rmSync(bundlePath);

// 3. runtime: exe (renomeado pro jogo) + dlls + fonte
step('runtime');
console.log(
  `[export] runtime...${steam ? ' (modo Steam)' : ''} — ${EXE_NAME} · ` +
    `"${game.name}" (id: ${game.id})`,
);
const runtimeFiles = [
  ['cortex_host.exe', EXE_NAME],
  ['SDL3.dll', 'SDL3.dll'],
  ['wgpu_native.dll', 'wgpu_native.dll'],
  // (sem hermes.dll — o runtime upstream é estático no exe, ADR-0122)
  ['rapier_native.dll', 'rapier_native.dll'],
  ['Roboto-Medium.ttf', 'Roboto-Medium.ttf'],
];
// Modo Steam: a steam_api64.dll fica ao lado do exe. O app id está BAKED no host
// (build) — o steam_appid.txt (dev/480) NÃO vai pro release (a Steam informa o id).
if (steam) runtimeFiles.push(['steam_api64.dll', 'steam_api64.dll']);
// DXC (SPEC-0731): o host compila os shaders com ele quando está ao lado do exe; sem ele, FXC.
if (fs.existsSync(path.join(hostBuild, 'dxcompiler.dll'))) {
  runtimeFiles.push(['dxcompiler.dll', 'dxcompiler.dll']);
}
guardLocks('runtime', () => {
  for (const [from, to] of runtimeFiles) {
    fs.copyFileSync(path.join(hostBuild, from), path.join(dist, to));
  }
});

// Ícone + nome de exibição no launcher.exe (SPEC-0127): se o jogo declara um
// `icon` no cortex.json, deriva o .ico e embute (com ProductName/FileDescription
// = nome). Best-effort — falha aqui não derruba o export (o exe só fica com o
// ícone/identidade padrão do host).
if (game.icon) {
  const pngPath = path.join(gameDir, game.icon);
  const r = await embedIcon(path.join(dist, EXE_NAME), pngPath, { productName: game.name });
  if (r.ok) console.log(`[export] ícone + identidade embutidos (${path.basename(game.icon)})`);
  else console.warn(`[export] ícone não aplicado — ${r.reason}`);
}

// Modo Xbox/GDK: gera o MicrosoftGame.config + logos (app model GDK). Registrar
// p/ rodar: `wdapp register <dist>\MicrosoftGame.config` (Modo Dev). Alvo de
// console (Scarlett) exige GXDK+ID@Xbox (recompilar) — ver architecture.md.
if (gdk) {
  const { writeGdkPackageFiles } = await import('./gdk-package.mjs');
  writeGdkPackageFiles(dist, game.name, EXE_NAME);
  console.log('[export] MicrosoftGame.config + logos (GDK) gerados');
}

// 4. assets do jogo: assets/ vira um CONTAINER assets.pak (ADR-0104) — 1 arquivo
// em vez de centenas soltos, com XOR leve (barreira contra extração casual). O
// host lê dele via __cortexReadFile (files.cpp); no dev fica solto. Cenas
// (JSON) + cortex.json seguem soltos (config pequena).
step('assets');
console.log('[export] assets → assets.pak...');
const assetsDir = path.join(gameDir, 'assets');
const usedPackages = usedPackageAssets(gameDir);
try {
  assertPackageModels(assetsDir, usedPackages); // SPEC-0831: para antes de sair um jogo sem o cenário
} catch (err) {
  console.error(`[export] ERRO: ${err.message}`);
  process.exit(1);
}
if (fs.existsSync(assetsDir)) {
  // "Cook" (ADR-0108): converte texturas de GLB pra KTX2 numa CÓPIA (assets/
  // fonte fica PNG). Cache por hash em .cortex-cache/ — re-export só reconverte
  // o que mudou. O host lê KTX2 via transcoder C++ (não precisa de WASM).
  console.log('[export] cozinhando texturas (GLB → KTX2)...');
  // Cozinha FORA do dist-native, num temp do SO único por processo. Se o
  // dist-native estiver travado (Explorer aberto, exe de um export anterior,
  // antivírus indexando), o `prepare` só consegue sobrescrever — deixando um
  // `.cooked-assets` velho e travado lá dentro que fazia o mkdir das subpastas
  // do cook estourar EPERM. Em %TEMP% não há essa disputa; só o pak final entra
  // no dist (via guardLocks). Único por PID: cada export é um processo novo.
  const cookedDir = path.join(os.tmpdir(), `cortex-cook-${process.pid}`);
  fs.rmSync(cookedDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  const cacheDir = path.join(gameDir, '.cortex-cache', 'ktx2');
  // CORTEX_NO_COOK: pula a conversão KTX2 e empacota os assets CRUS (PNG/JPG). Só
  // pra debug (isolar problemas de textura KTX2 no host). Prod SEMPRE cozinha.
  const skipCook = process.env.CORTEX_NO_COOK === '1';
  let packSrc = cookedDir;
  if (skipCook) {
    console.log('[export] CORTEX_NO_COOK=1 — pulando cook, empacotando assets CRUS (PNG)');
    packSrc = assetsDir;
  } else {
    // Pacotes (SPEC-0641 §6, SPEC-0831): só os materiais e modelos citados pelo jogo entram.
    // CORTEX_EXPORT_ALL_PACKAGES=1 desliga o filtro (diagnóstico).
    const include = process.env.CORTEX_EXPORT_ALL_PACKAGES === '1' ? undefined : packageAssetFilter(usedPackages);
    // Encoder que falta ou não roda no meio do cook para o export (SPEC-0821).
    const cs = await cookAssets(assetsDir, cookedDir, cacheDir, (p) => progress({ phase: 'cook', ...p }), include, {
      cookTextures,
    }).catch((err) => {
      if (err?.code !== ERR_COOK_ENCODER_INSTALL) throw err;
      console.error(err.message);
      // O cozido parcial em %TEMP% pode ter GB: sai junto (best-effort, como a limpeza do fim).
      try {
        fs.rmSync(cookedDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
      } catch (rmErr) {
        console.warn(`[export] não deu pra limpar ${path.basename(cookedDir)} (${rmErr.code}) — inofensivo.`);
      }
      process.exit(1);
    });
    if (cs.skipped) console.log(`[export] pacotes: ${usedPackages.materials.size} materiais e ${usedPackages.models.size} modelos usados, ${cs.skipped} arquivos de pacote fora do pak`);
    console.log(
      `[export] cook: ${cs.glbConverted} GLB convertidos (+${cs.glbCached} do cache, ${cs.glbNoTex} sem textura) · ` +
        `assets ${(cs.before / 1e6).toFixed(1)} → ${(cs.after / 1e6).toFixed(1)} MB`,
    );
    // SPEC-0750: textura que não virou KTX2 chega à GPU em RGBA8 — o resumo conta.
    if (cs.texKept) console.log(`[export] cook: ${cs.texKept} textura(s) mantida(s) sem KTX2 ${JSON.stringify(cs.texKeptReasons)}`);
    // SPEC-0755: as imagens soltas da lista `cookTextures`.
    if (cookTextures.length) {
      const kept = cs.looseKept ? ` · ${cs.looseKept} mantida(s) ${JSON.stringify(cs.looseKeptReasons)}` : '';
      console.log(
        `[export] cook: ${cs.looseConverted} imagem(ns) solta(s) em KTX2 (+${cs.looseCached} do cache)${kept} · ` +
          `${(cs.looseBefore / 1e6).toFixed(1)} → ${(cs.looseAfter / 1e6).toFixed(1)} MB`,
      );
    }
  }
  progress({ phase: 'pack' });
  guardLocks('assets', () => {
    const r = packDir(packSrc, path.join(dist, 'assets.pak'), 'assets/');
    console.log(`[export] assets.pak: ${r.files} arquivos, ${(r.bytes / 1e6).toFixed(1)} MB`);
  });
  // Limpeza do temp é BEST-EFFORT: no Windows um antivírus/handle pode segurar um
  // arquivo (EPERM/EBUSY) logo após gravar. Não é fatal — o pak já foi gerado. Um
  // eventual resíduo em %TEMP%\cortex-cook-* é do SO limpar. Só avisa.
  try {
    fs.rmSync(cookedDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch (err) {
    console.warn(`[export] não deu pra limpar ${path.basename(cookedDir)} (${err.code}) — inofensivo.`);
  }
}
guardLocks('assets', () => {
  const scenesDir = path.join(gameDir, 'scenes');
  if (fs.existsSync(scenesDir)) {
    for (const entry of fs.readdirSync(scenesDir, { recursive: true })) {
      const rel = String(entry);
      if (!rel.endsWith('.json')) continue;
      const target = path.join(dist, 'scenes', rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(scenesDir, rel), target);
    }
  }
  // cortex.json RESOLVIDO (id/name garantidos) — o host lê `id` pros saves e
  // `name` pro título. Copiar o cru deixaria projetos antigos (só `{engine}`)
  // sem `id`, e o host cairia no basename do exe (`launcher`) → saves colidindo
  // entre jogos. O `icon` fica fora do runtime (é usado só no export).
  {
    // `icon`, `looseDirs` e `cookTextures` só servem ao export — não vão pro runtime.
    const { icon, looseDirs: _looseDirs, cookTextures: _cookTextures, ...rest } = game;
    void icon;
    void _looseDirs;
    void _cookTextures;
    // O app id só faz sentido no build Steam: no export PC/Xbox ele viraria
    // ruído (o host loga "app ignorado" a cada boot) e sugeriria uma integração
    // que aquele binário não tem.
    if (!steam) delete rest.steamAppId;
    // `debug: true` só no export COM métricas (--debug): é o que autoriza o
    // host a gravar o perf-log.txt na pasta (TDR-0004/SPEC-0152) — o jogador
    // final não ganha arquivo de telemetria na pasta do jogo.
    if (debugHud) rest.debug = true;
    // Alvo do export (ADR-0164): o JS lê pra ligar/desligar recursos só-de-PC,
    // como a tela de Controles (remapeamento) — que não vai no console.
    rest.platform = gdk ? 'xbox' : steam ? 'steam' : 'pc';
    fs.writeFileSync(path.join(dist, 'cortex.json'), JSON.stringify(rest, null, 2) + '\n');
  }
  const iniSrc = path.join(gameDir, 'config.ini');
  if (fs.existsSync(iniSrc)) fs.copyFileSync(iniSrc, path.join(dist, 'config.ini'));
  // Pastas soltas (SPEC-0733): languages/ INTEIRA (SPEC-0124, ADR-0187) + as
  // declaradas em cortex.json.looseDirs (ex.: radios/) vão pro dist fora do
  // assets.pak, de propósito, pra trocar o conteúdo sem rebuild.
  for (const { dir, files } of copyLooseDirs(gameDir, dist, looseDirs)) {
    console.log(`[export] ${dir}: ${files} arquivos`);
  }
});

step('done');
const files = fs.readdirSync(dist);
console.log(`[export] OK → ${dist} (${files.length} itens na raiz)`);
console.log(`[export] rode: ${path.join(dist, EXE_NAME)}`);
// Sai explícito: o encerramento natural do Node do Electron às vezes aborta no
// Windows depois do export pronto (PostQueuedCompletionStatus, SPEC-0741).
exitFlushed(0);
