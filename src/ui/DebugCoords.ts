import { Vector3, type Camera } from 'three';
import type { UiLayer } from './runtime/UiLayer.js';
import { UiLabel, UiPanel } from './runtime/widgets.js';
import { lastFrameCamera } from '../core/debugCamera.js';

/**
 * **Coordenadas no HUD de métricas** (SPEC-0816): no canto superior direito, a posição de mundo da câmera que desenha
 * o quadro e o rumo para onde ela olha, para achar no mapa o lugar de um print. Faz parte do {@link DebugHud}: só existe
 * com as métricas ligadas. Liga e desliga com {@link COORDS_TOGGLE_KEY}.
 */

/** Tecla que liga/desliga o painel (convenção de coordenadas em jogos de PC). */
export const COORDS_TOGGLE_KEY = 'F3';
/** Intervalo de atualização do texto (ms). */
const UPDATE_MS = 250;
/** Casas decimais das coordenadas (m). */
const DECIMALS = 1;
const FULL_TURN_DEG = 360;
const HALF_TURN_DEG = 180;
/** Pontos cardeais e colaterais a cada 45°, a partir do norte (−Z), no sentido horário visto de cima. */
const CARDINALS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'] as const;
const CARDINAL_STEP_DEG = FULL_TURN_DEG / CARDINALS.length;

/** Layout do painel (canto superior direito); o HUD do jogo costuma usar o topo à esquerda. */
const PANEL = {
  x: -10,
  y: 10,
  width: 330,
  height: 34,
  padX: 12,
  padY: 9,
  opacity: 0.55,
  cornerRadius: 6,
  background: '#000000',
  fontSize: 14,
  color: '#8ef58a',
} as const;

/**
 * Texto do painel: `X 65.0  Y 4.2  Z 150.0  ·  167° S`. Rumo de 0° no norte (−Z), 90° no leste (+X).
 * @param position posição de mundo da câmera
 * @param forward direção de mundo para onde ela olha
 */
export function formatCoords(position: { x: number; y: number; z: number }, forward: { x: number; z: number }): string {
  const deg = (Math.atan2(forward.x, -forward.z) * HALF_TURN_DEG) / Math.PI;
  const heading = ((deg % FULL_TURN_DEG) + FULL_TURN_DEG) % FULL_TURN_DEG;
  const cardinal = CARDINALS[Math.round(heading / CARDINAL_STEP_DEG) % CARDINALS.length];
  const f = (v: number): string => v.toFixed(DECIMALS);
  return `X ${f(position.x)}  Y ${f(position.y)}  Z ${f(position.z)}  ·  ${Math.round(heading) % FULL_TURN_DEG}° ${cardinal}`;
}

/**
 * Estado do F3 e o painel que ele comanda, no módulo: o `Game` recria o HUD a cada troca de fase, e um ouvinte de
 * teclado por instância se acumularia. Um ouvinte só, instalado uma vez; o estado do F3 sobrevive à troca de fase.
 */
let coordsEnabled = true;
let current: DebugCoords | null = null;
let keyInstalled = false;
function installToggleKey(): void {
  if (keyInstalled) return;
  const doc = (globalThis as { document?: { addEventListener?: (t: string, f: (e: { key?: string }) => void) => void } }).document;
  if (!doc?.addEventListener) return;
  doc.addEventListener('keydown', (e) => {
    if (e.key === COORDS_TOGGLE_KEY) current?.setEnabled(!coordsEnabled);
  });
  keyInstalled = true;
}

/** Painel de coordenadas do HUD de métricas. */
export class DebugCoords {
  private readonly panel: UiPanel;
  private readonly label: UiLabel;
  private readonly position = new Vector3();
  private readonly forward = new Vector3();
  private elapsed = UPDATE_MS;
  private hudVisible = true;

  /** @param ui camada de UI de runtime. @param camera de onde ler (padrão: a câmera do último quadro). */
  constructor(ui: UiLayer, private readonly camera: () => Camera | null = lastFrameCamera) {
    this.panel = ui.add(new UiPanel({ anchor: 'top-right', x: PANEL.x, y: PANEL.y, width: PANEL.width, height: PANEL.height, background: PANEL.background, opacity: PANEL.opacity, cornerRadius: PANEL.cornerRadius }));
    this.label = ui.add(new UiLabel({ anchor: 'top-right', x: PANEL.x - PANEL.padX, y: PANEL.y + PANEL.padY, width: PANEL.width - 2 * PANEL.padX, text: '…', fontSize: PANEL.fontSize, color: PANEL.color }));
    current = this;
    installToggleKey();
    this.sync();
  }

  /** O painel está ligado (F3)? */
  get isEnabled(): boolean {
    return coordsEnabled;
  }

  /** Liga/desliga o painel (o F3 chama isto). */
  setEnabled(enabled: boolean): void {
    coordsEnabled = enabled;
    this.sync();
  }

  /** Acompanha a visibilidade do HUD de métricas inteiro. */
  setHudVisible(visible: boolean): void {
    this.hudVisible = visible;
    this.sync();
  }

  /** Alimente 1×/quadro com o delta em ms. */
  frame(deltaMs: number): void {
    if (!coordsEnabled || !this.hudVisible) return;
    this.elapsed += deltaMs;
    if (this.elapsed < UPDATE_MS) return;
    this.elapsed = 0;
    const cam = this.camera();
    if (!cam) return;
    cam.getWorldPosition(this.position);
    cam.getWorldDirection(this.forward);
    this.label.set({ text: formatCoords(this.position, this.forward) });
  }

  private sync(): void {
    const visible = coordsEnabled && this.hudVisible;
    this.panel.set({ visible });
    this.label.set({ visible });
    // ao voltar, atualiza já no próximo quadro
    this.elapsed = UPDATE_MS;
  }
}
