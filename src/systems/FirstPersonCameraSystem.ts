import * as THREE from 'three';
import { System } from '../ecs/System.js';
import { Entity } from '../ecs/Entity.js';
import { TransformComponent } from '../components/TransformComponent.js';
import { CharacterBodyComponent } from '../components/CharacterBodyComponent.js';
import { Object3DComponent } from '../components/Object3DComponent.js';
import type { InputManager } from '../core/InputManager.js';
import type { InputActions } from '../input/InputActions.js';

/** Opções do {@link FirstPersonCameraSystem}. */
export interface FirstPersonCameraOptions {
  /** Velocidade de caminhada no plano (unidades/s). Default `6`. */
  moveSpeed?: number;
  /** Altura dos olhos acima dos **pés** do personagem. Default `1.6`. */
  eyeHeight?: number;
  /** Sensibilidade do mouse (rad por pixel de movimento). Default `0.0022`. */
  sensitivity?: number;
  /**
   * Velocidade do giro pelo **analógico direito** (rad/s com o stick no fundo),
   * via ações `lookLeft/lookRight/lookUp/lookDown`. Só vale com `actions`.
   * Default `2.6` (SPEC-0779).
   */
  lookSpeed?: number;
  /**
   * Predicado de **pausa** (ex.: `() => game.editorActive`). Quando `true`, o
   * sistema não move/olha (e **mostra** o mesh do player pra editar). Diferente do
   * `System.pauseWhen` (que o World usa pra PULAR o update): aqui o update **sempre
   * roda** pra poder restaurar a visibilidade do corpo ao voltar pro editor.
   */
  pauseWhen?: () => boolean;
  /**
   * **Ações de input remapeáveis** (ADR-0164) — passe `game.actions` pra que
   * andar e pular sigam os bindings do jogador. Sem isso, valem WASD/setas e
   * Espaço fixos. `null` força o modo fixo mesmo indo pelo `setupFirstPerson`.
   */
  actions?: InputActions | null;
  /**
   * **Corrida** (SPEC-0788, opt-in): velocidade (unidades/s) enquanto corre. Um toque na ação `sprint` liga a
   * corrida até o movimento parar; segurar a ação também corre. Só vale com `actions`. Ausente = sem corrida.
   */
  sprintSpeed?: number;
}

/** Limite do pitch (olhar p/ cima/baixo) — ~85°, evita virar de cabeça pra baixo. */
const PITCH_LIMIT = Math.PI / 2 - 0.08;
/** Velocidade padrão do giro pelo stick direito (rad/s) — SPEC-0779. */
const DEFAULT_LOOK_SPEED = 2.6;
/** Milissegundos por segundo (o `deltaTime` do World vem em ms). */
const MS_PER_SECOND = 1000;

/** Prende o pitch ao {@link PITCH_LIMIT}. */
function clampPitch(pitch: number): number {
  return Math.min(PITCH_LIMIT, Math.max(-PITCH_LIMIT, pitch));
}

/**
 * Câmera + controle de **primeira pessoa** (FPS). Mira o único {@link Entity} com
 * {@link TransformComponent} + {@link CharacterBodyComponent} (o player cápsula) e:
 *
 * - **Mouse-look** (com *pointer lock*): mover o mouse gira a visão — yaw em torno
 *   do Y, pitch em torno do X (clampado). O cursor trava ao **clicar no canvas**.
 * - **Analógico direito** (com `actions`): gira a visão a `lookSpeed` rad/s, no
 *   mesmo sentido do mouse, sem precisar de pointer lock (SPEC-0779).
 * - **Andar** (WASD/setas): no plano XZ relativo a pra onde se olha (frente/trás +
 *   strafe); escreve a posição e a `rotationY` no transform. A física vertical
 *   (gravidade/pulo/aterrar no terreno) fica com o {@link CharacterBodyComponent} +
 *   `CharacterPhysicsSystem`.
 * - **Pular**: Espaço (na borda de pressão) chama `characterBody.jump()`.
 * - **Câmera**: posicionada na **altura dos olhos** (pés + `eyeHeight`), olhando na
 *   direção (yaw, pitch). Como a câmera fica DENTRO do corpo, o **mesh do player é
 *   escondido enquanto joga** (senão a câmera vê o interior da cápsula) e mostrado
 *   no editor (pra dar pra selecionar/editar o nó).
 *
 * Roda em `priority = 20` (depois da física, priority 5) pra usar o Y já integrado.
 * O giro é legível por {@link yaw}/{@link pitch} e gravável por {@link setLook}
 * (ex.: mira travada no inimigo); o personagem vira junto.
 *
 * @example
 * // tipicamente via setupFirstPerson(game), mas dá pra montar à mão:
 * const fps = new FirstPersonCameraSystem(game.camera, game.input, game.canvas, {
 *   moveSpeed: 6,
 *   pauseWhen: () => game.editorActive,
 * })
 * game.world.addSystem(fps)
 */
export class FirstPersonCameraSystem extends System {
  override readonly profileLabel = 'FirstPersonCameraSystem';
  static override requiredComponents = [TransformComponent, CharacterBodyComponent];
  override priority = 20;

  private readonly moveSpeed: number;
  private readonly eyeHeight: number;
  private readonly sensitivity: number;
  private readonly lookSpeed: number;
  private readonly sprintSpeed?: number;
  /** Corrida ligada por toque, até o movimento parar (SPEC-0788). */
  private sprintLatched = false;
  private _sprinting = false;
  /** Pausa interna (NÃO é o `System.pauseWhen` — ver {@link FirstPersonCameraOptions.pauseWhen}). */
  private readonly shouldPause?: () => boolean;
  /** Mapa de ações remapeáveis; `undefined` = teclas fixas de sempre. */
  private readonly actions?: InputActions;

  /** Handler do `mousedown` no canvas — guardado pra remover no {@link dispose}. */
  private onCanvasMouseDown?: () => void;

  private _yaw = 0;
  private _pitch = 0;
  /** Nasce `true` (SPEC-0156): botão segurado do menu não pula no 1º tick. */
  private prevJump = true;

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly input: InputManager,
    private readonly canvas: HTMLElement,
    options: FirstPersonCameraOptions = {},
  ) {
    super();
    this.moveSpeed = options.moveSpeed ?? 6;
    this.eyeHeight = options.eyeHeight ?? 1.6;
    this.sensitivity = options.sensitivity ?? 0.0022;
    this.lookSpeed = options.lookSpeed ?? DEFAULT_LOOK_SPEED;
    this.sprintSpeed = options.sprintSpeed;
    this.shouldPause = options.pauseWhen;
    this.actions = options.actions ?? undefined;

    // Trava o cursor ao clicar no canvas (só no jogo — não enquanto o editor/pause
    // está ativo, pra não roubar o mouse de quem está editando no F2).
    if (typeof document !== 'undefined') {
      this.onCanvasMouseDown = (): void => {
        if (this.shouldPause?.()) return;
        if (document.pointerLockElement !== this.canvas) this.canvas.requestPointerLock?.();
      };
      this.canvas.addEventListener('mousedown', this.onCanvasMouseDown);
    }
  }

  /** Está correndo neste quadro (SPEC-0788). Sempre `false` sem `sprintSpeed`. */
  get sprinting(): boolean {
    return this._sprinting;
  }

  /** Toque liga até parar de andar; segurar também corre. Devolve se corre neste quadro. */
  private updateSprint(moving: boolean): boolean {
    if (this.sprintSpeed === undefined || !this.actions) return (this._sprinting = false);
    if (!moving) this.sprintLatched = false;
    else if (this.actions.pressed('sprint')) this.sprintLatched = true;
    this._sprinting = moving && (this.sprintLatched || this.actions.isDown('sprint'));
    return this._sprinting;
  }

  /**
   * Remove o listener de `mousedown` do canvas — chamado pelo {@link World.clear}
   * na troca de fase. Sem isto, a closure retém este system (e a câmera) da fase
   * anterior a cada troca (SPEC-0152).
   */
  override dispose(): void {
    if (this.onCanvasMouseDown) this.canvas.removeEventListener('mousedown', this.onCanvasMouseDown);
    this.onCanvasMouseDown = undefined;
  }

  /** Ângulo horizontal (rad). `0` = olhando pra −Z; positivo gira pra esquerda. */
  get yaw(): number {
    return this._yaw;
  }

  /** Ângulo vertical (rad). `0` = horizonte; positivo = pra cima. */
  get pitch(): number {
    return this._pitch;
  }

  /**
   * Define o giro da visão (rad) — ex.: mira travada no inimigo. O pitch é preso
   * a ~±85°. O personagem vira junto (o movimento e `rotationY` usam o yaw).
   *
   * @example
   * fps.setLook(Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)))
   */
  setLook(yaw: number, pitch: number): void {
    this._yaw = yaw;
    this._pitch = clampPitch(pitch);
  }

  override update(entities: Entity[], deltaTime: number): void {
    const player = entities[0];
    if (!player) return;

    const t = player.getComponent(TransformComponent)!;
    const body = player.getComponent(CharacterBodyComponent)!;
    const obj = player.getComponent(Object3DComponent)?.object;

    // Em 1ª pessoa a câmera fica DENTRO do corpo: esconde o mesh do player enquanto
    // JOGA (senão a câmera vê o interior da cápsula vermelha) e MOSTRA quando pausado
    // (editor/pause) pra dar pra selecionar/editar o nó. `paused` = editor/pause ativo,
    // então `visible = paused`. O update SEMPRE roda (pausa interna, não via
    // System.pauseWhen) pra conseguir RESTAURAR a visibilidade ao voltar pro editor.
    const paused = this.shouldPause?.() ?? false;
    if (obj) obj.visible = paused;
    if (paused) {
      // Botão de pulo usado pra navegar o menu não pode virar borda no 1º
      // frame livre (pulo fantasma ao despausar) — SPEC-0156.
      this.prevJump = true;
      this.actions?.consume('jump');
      // pausado não corre: quem lê `sprinting` (animação, balanço da arma) não mostra corrida no menu (SPEC-0788)
      this._sprinting = false;
      this.sprintLatched = false;
      return;
    }

    const dt = deltaTime / MS_PER_SECOND;

    // ── Mouse-look (só com pointer lock, senão consome o delta sem girar) ──────
    const md = this.input.getMouseDelta();
    if (typeof document !== 'undefined' && document.pointerLockElement === this.canvas) {
      this._yaw -= md.x * this.sensitivity;
      this._pitch -= md.y * this.sensitivity;
    }
    // ── Analógico direito (sem pointer lock; mesmo sentido do mouse) ──────────
    if (this.actions) {
      const turn = this.lookSpeed * dt;
      this._yaw -= this.actions.axis('lookLeft', 'lookRight') * turn;
      this._pitch -= this.actions.axis('lookUp', 'lookDown') * turn;
    }
    this._pitch = clampPitch(this._pitch);

    // ── Posiciona a câmera ANTES de aplicar o movimento deste frame ───────────
    // A câmera usa a posição JÁ corrigida pela física (gravidade/chão/parede rodam
    // em priority 5, antes daqui). Posicionar antes de mover o player evita mostrar
    // a câmera "dentro" da parede por 1 frame (a depenetração de parede do
    // CharacterPhysicsSystem corrige a penetração do frame anterior). Custo: ~16ms
    // de lag visual imperceptível. Ver CharacterPhysicsSystem (colisão de parede).
    this.camera.position.set(t.x, t.y + this.eyeHeight, t.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this._pitch, this._yaw, 0);

    // ── Caminhada no plano XZ, relativa ao yaw ────────────────────────────────
    const sin = Math.sin(this._yaw);
    const cos = Math.cos(this._yaw);
    // Frente (pra onde olha, projetada no chão) e direita (strafe).
    const fx = -sin, fz = -cos;
    const rx = cos, rz = -sin;
    let mx = 0, mz = 0;
    const k = this.input;
    if (this.actions) {
      // Por AÇÃO remapeável (ADR-0164): teclado e stick no mesmo caminho.
      const strafe = this.actions.axis('moveLeft', 'moveRight');
      const forward = this.actions.axis('moveBack', 'moveForward');
      mx = fx * forward + rx * strafe;
      mz = fz * forward + rz * strafe;
    } else {
      if (k.isKeyDown('w') || k.isKeyDown('ArrowUp')) { mx += fx; mz += fz; }
      if (k.isKeyDown('s') || k.isKeyDown('ArrowDown')) { mx -= fx; mz -= fz; }
      if (k.isKeyDown('d') || k.isKeyDown('ArrowRight')) { mx += rx; mz += rz; }
      if (k.isKeyDown('a') || k.isKeyDown('ArrowLeft')) { mx -= rx; mz -= rz; }
    }
    const len = Math.hypot(mx, mz);
    const speed = this.updateSprint(len > 0) ? this.sprintSpeed! : this.moveSpeed;
    if (len > 0) {
      const step = (speed * dt) / len;
      t.x += mx * step;
      t.z += mz * step;
    }
    t.rotationY = this._yaw;

    // ── Pulo (borda de pressão) ───────────────────────────────────────────────
    if (this.actions) {
      if (this.actions.pressed('jump')) body.jump();
    } else {
      const jumpDown = k.isKeyDown(' ');
      if (jumpDown && !this.prevJump) body.jump();
      this.prevJump = jumpDown;
    }
  }
}
