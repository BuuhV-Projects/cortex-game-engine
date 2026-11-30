/**
 * Sistema de horário (SPEC-0796): hora travada ou ciclo rápido, aplicado nas luzes, na neblina e na exposição.
 *
 * Opcional: a engine nunca cria um `TimeOfDay` sozinha — sem ele, nada muda. Só ESCREVE valores em objetos que
 * já existem (cor/intensidade/posição da luz, cores do hemisfério, cor/near/far da `Fog`, intensidades da cena,
 * exposição). Nunca troca o tipo de `scene.fog` nem o `environment`: no host nativo isso recompilaria pipelines.
 */
import { Color, SRGBColorSpace, Vector3, type AmbientLight, type DirectionalLight, type Fog, type HemisphereLight } from 'three';
import { debug } from '../core/debug.js';
import { enableNativeToneMapping, nativeToneMappingActive } from '../core/nativePostFX.js';
import type { Renderer } from '../core/Renderer.js';
import type { Scene } from '../core/Scene.js';
import { AMBIENT_FILL_KEY } from './NativeOutdoorLighting.js';
import {
  HOURS_PER_DAY,
  createTimeOfDayCurve,
  createTimeOfDaySample,
  wrapHour,
  type CelestialPath,
  type TimeOfDayCurve,
  type TimeOfDayKeyframe,
  type TimeOfDayRgb,
  type TimeOfDaySample,
} from './timeOfDayCurve.js';

/** Duração padrão do ciclo completo (s): um dia em 3 minutos. */
export const DEFAULT_TIME_OF_DAY_CYCLE_SECONDS = 180;
/** Hora inicial do ciclo quando o modo não diz outra. */
export const DEFAULT_TIME_OF_DAY_START_HOUR = 12;
/** Distância luz→alvo usada quando a luz está em cima do alvo (não dá para medir a do jogo). */
const FALLBACK_LIGHT_DISTANCE = 100;
/** Variação de exposição abaixo da qual o composite do host não é reconfigurado. */
const EXPOSURE_EPSILON = 1e-4;

/**
 * O que o `TimeOfDay` usa de um pós-processamento. Duck-typed: qualquer método ausente é pulado. O `PostFX`
 * da engine tem `setExposure`; `setHeightFog`/`setSunShafts` vêm com a SPEC-0792/0793 e só AJUSTAM um efeito
 * que o `PostFX` já foi criado com — nunca o ligam (sem a opção, o grafo/WGSL ficam os de antes).
 */
export interface TimeOfDayPostFX {
  /** Exposição do tone mapping (no nativo, a do composite do host). */
  setExposure?(exposure: number): void;
  /** Cor e densidade da neblina de altura, ao vivo. */
  setHeightFog?(partial: { color: Color; density: number }): void;
  /** Intensidade dos raios de sol/lua, ao vivo. */
  setSunShafts?(partial: { intensity: number }): void;
}

/** Hora travada: não anda com o tempo (`setHour` troca a trava). */
export interface TimeOfDayLockedMode {
  lockedHour: number;
}

/** Ciclo: o dia completo dura `cycleSeconds` (padrão {@link DEFAULT_TIME_OF_DAY_CYCLE_SECONDS}). */
export interface TimeOfDayCycleMode {
  cycleSeconds?: number;
  /** Hora em que o ciclo começa. Padrão {@link DEFAULT_TIME_OF_DAY_START_HOUR}. */
  startHour?: number;
}

/** Modo do horário. */
export type TimeOfDayMode = TimeOfDayLockedMode | TimeOfDayCycleMode;

/** Opções de {@link TimeOfDay}. */
export interface TimeOfDayOptions {
  /** As luzes do jogo — o retorno do `setupOutdoorLighting` serve. O hemisfério é opcional. */
  lighting: { sun: DirectionalLight; hemisphere?: HemisphereLight | null; ambient?: AmbientLight | null };
  /** A cena (neblina e intensidades de environment/fundo). */
  scene: Scene;
  /** O renderer (exposição do three quando não há `postfx` nem tone mapping do host). */
  renderer: Renderer;
  /** Pós-processamento opcional: exposição, neblina de altura e raios. */
  postfx?: TimeOfDayPostFX | null;
  /** Tabela do dia. Padrão `DEFAULT_TIME_OF_DAY_KEYFRAMES`. */
  keyframes?: readonly TimeOfDayKeyframe[];
  /** Trajetória do sol/lua. Padrão `DEFAULT_CELESTIAL_PATH`. */
  path?: Readonly<CelestialPath>;
  /** Hora travada ou ciclo. Padrão: ciclo de {@link DEFAULT_TIME_OF_DAY_CYCLE_SECONDS} s. */
  mode?: TimeOfDayMode;
}

function isLocked(mode: TimeOfDayMode): mode is TimeOfDayLockedMode {
  return typeof (mode as TimeOfDayLockedMode).lockedHour === 'number';
}

/** Cor sRGB 0–1 da curva → espaço de trabalho do three (o mesmo caminho de `new Color(0xRRGGBB)`). */
function setSrgb(target: Color, rgb: TimeOfDayRgb): Color {
  return target.setRGB(rgb[0], rgb[1], rgb[2], SRGBColorSpace);
}

/**
 * Hora do dia aplicada na cena: sol de dia e lua de noite na MESMA `DirectionalLight`, hemisfério, neblina
 * linear, exposição, `environmentIntensity`/`backgroundIntensity` e, com `postfx`, neblina de altura e raios.
 *
 * - Hora travada (`{ lockedHour }`): aplica uma vez; `update` só reaplica a neblina linear se a `Fog` ainda não
 *   existia (o editor a tira da cena enquanto está ativo, SPEC-0804).
 * - Ciclo (`{ cycleSeconds }`): chame `update(dt)` por quadro; o dia dá a volta em `cycleSeconds`.
 *
 * `scene.fog` só é escrita se já for uma `Fog` (linear): crie-a antes, com a cor/near/far que quiser.
 * O `ambient` (opcional em `lighting`) é escalado por `ambientScale`. No host nativo com o renderer próprio,
 * o hemisfério reaplica o preenchimento ambiente do `setupOutdoorLighting` (SPEC-0645), também escalado, e a
 * exposição vai pelo composite do host só se o tone mapping do preset já estiver ligado lá.
 *
 * @example
 * const lighting = setupOutdoorLighting(renderer, scene)
 * scene.getThreeScene().fog = new Fog(0xbfd8ea, 60, 500)
 * const time = new TimeOfDay({ lighting, scene, renderer, mode: { cycleSeconds: 180 } })
 * game.onUpdate((dt) => time.update(dt))
 */
export class TimeOfDay {
  private readonly _curve: TimeOfDayCurve;
  private readonly _sample: TimeOfDaySample = createTimeOfDaySample();
  private readonly _sun: DirectionalLight;
  private readonly _hemisphere: HemisphereLight | null;
  private readonly _ambient: AmbientLight | null;
  /** Intensidade do `ambient` como o jogo criou: o `ambientScale` do keyframe multiplica ela. */
  private readonly _ambientBase: number;
  private readonly _scene: Scene;
  private readonly _renderer: Renderer;
  private readonly _postfx: TimeOfDayPostFX | null;
  private readonly _distance: number;
  private readonly _cycleSeconds: number;
  private readonly _heightFogColor = new Color();
  private readonly _heightFog = { color: this._heightFogColor, density: 0 };
  private readonly _shafts = { intensity: 0 };
  private readonly _fill = new Color();
  private readonly _direction = new Vector3();
  private _locked: boolean;
  private _hour: number;
  private _nativeExposure = Number.NaN;
  private _warnedFog = false;
  /** A última aplicação não achou uma `Fog` linear: em hora travada, o `update` tenta de novo (SPEC-0804). */
  private _fogPending = false;

  constructor(options: TimeOfDayOptions) {
    const mode = options.mode ?? {};
    this._curve = createTimeOfDayCurve(options.keyframes, options.path);
    this._sun = options.lighting.sun;
    this._hemisphere = options.lighting.hemisphere ?? null;
    this._ambient = options.lighting.ambient ?? null;
    this._ambientBase = this._ambient?.intensity ?? 0;
    this._scene = options.scene;
    this._renderer = options.renderer;
    this._postfx = options.postfx ?? null;
    this._distance = this._sun.position.distanceTo(this._sun.target.position) || FALLBACK_LIGHT_DISTANCE;
    this._locked = isLocked(mode);
    this._cycleSeconds = isLocked(mode) ? DEFAULT_TIME_OF_DAY_CYCLE_SECONDS : (mode.cycleSeconds ?? DEFAULT_TIME_OF_DAY_CYCLE_SECONDS);
    if (!(this._cycleSeconds > 0)) throw new Error(`timeOfDay: cycleSeconds precisa ser > 0 (veio ${this._cycleSeconds})`);
    this._hour = wrapHour(isLocked(mode) ? mode.lockedHour : (mode.startHour ?? DEFAULT_TIME_OF_DAY_START_HOUR));
    debug('scene', `timeOfDay: ${this._locked ? `travado às ${this._hour}h` : `ciclo de ${this._cycleSeconds}s`}`);
    this._apply();
  }

  /** Hora atual, em [0, 24). */
  get hour(): number {
    return this._hour;
  }

  /** Está em hora travada? */
  get locked(): boolean {
    return this._locked;
  }

  /** Últimos valores aplicados (só leitura; reusado a cada quadro). */
  get sample(): Readonly<TimeOfDaySample> {
    return this._sample;
  }

  /**
   * Avança o ciclo `dt` segundos e reaplica. Em hora travada não avança: só reaplica os valores de cena enquanto a
   * `Fog` linear não existir (SPEC-0804).
   */
  update(dt: number): void {
    if (this._locked) {
      if (this._fogPending) this._applyScene(this._sample);
      return;
    }
    if (!(dt > 0)) return;
    this._hour = wrapHour(this._hour + (dt * HOURS_PER_DAY) / this._cycleSeconds);
    this._apply();
  }

  /** Vai para a hora `hour` e aplica. Em hora travada, troca a trava; no ciclo, o ciclo segue dali. */
  setHour(hour: number): void {
    this._hour = wrapHour(hour);
    this._apply();
  }

  private _apply(): void {
    const s = this._curve.sample(this._hour, this._sample);
    this._applyLight(s);
    if (this._hemisphere) this._applyHemisphere(this._hemisphere, s);
    if (this._ambient) this._ambient.intensity = this._ambientBase * s.ambientScale;
    this._applyScene(s);
    this._applyExposure(s.exposure);
    const postfx = this._postfx;
    if (postfx?.setHeightFog) {
      setSrgb(this._heightFogColor, s.heightFogColor);
      this._heightFog.density = s.heightFogDensity;
      postfx.setHeightFog(this._heightFog);
    }
    if (postfx?.setSunShafts) {
      this._shafts.intensity = s.shaftsIntensity;
      postfx.setSunShafts(this._shafts);
    }
  }

  private _applyLight(s: TimeOfDaySample): void {
    const sun = this._sun;
    setSrgb(sun.color, s.lightColor);
    sun.intensity = s.lightIntensity;
    const d = s.lightDirection;
    sun.position.copy(sun.target.position).addScaledVector(this._direction.set(d[0], d[1], d[2]), this._distance);
  }

  /**
   * No host nativo o ambiente do preset mora DENTRO das cores do hemisfério (`foldIntoHemisphere`): reaplica
   * `cor·I + fill·ambientScale` com intensidade 1, senão o ambiente some ao reescrever as cores.
   */
  private _applyHemisphere(h: HemisphereLight, s: TimeOfDaySample): void {
    setSrgb(h.color, s.skyColor);
    setSrgb(h.groundColor, s.groundColor);
    const fill = h.userData[AMBIENT_FILL_KEY];
    if (!(fill instanceof Color)) {
      h.intensity = s.hemisphereIntensity;
      return;
    }
    const scaledFill = this._fill.copy(fill).multiplyScalar(s.ambientScale);
    h.color.multiplyScalar(s.hemisphereIntensity).add(scaledFill);
    h.groundColor.multiplyScalar(s.hemisphereIntensity).add(scaledFill);
    h.intensity = 1;
  }

  private _applyScene(s: TimeOfDaySample): void {
    const three = this._scene.getThreeScene();
    three.environmentIntensity = s.environmentIntensity;
    three.backgroundIntensity = s.backgroundIntensity;
    const fog = three.fog as Fog | null;
    this._fogPending = !fog?.isFog;
    if (fog?.isFog) {
      setSrgb(fog.color, s.fogColor);
      fog.near = s.fogNear;
      fog.far = s.fogFar;
    } else if (!this._warnedFog) {
      this._warnedFog = true;
      debug('scene', 'timeOfDay: scene.fog não é uma Fog linear — a neblina fica como está (o tipo nunca é trocado)');
    }
  }

  /**
   * `postfx.setExposure` > `toneMappingExposure` do three (+ composite do host, se o tone mapping do preset já
   * está ligado lá). Nunca LIGA o tone mapping do host: num jogo sem `setupOutdoorLighting` o visual não muda.
   */
  private _applyExposure(exposure: number): void {
    if (this._postfx?.setExposure) {
      this._postfx.setExposure(exposure);
      return;
    }
    this._renderer.threeRenderer.toneMappingExposure = exposure;
    if (!nativeToneMappingActive()) return;
    // reconfigura o composite só quando muda: hora travada não chama o host a cada quadro
    if (Math.abs(exposure - this._nativeExposure) < EXPOSURE_EPSILON) return;
    this._nativeExposure = exposure;
    enableNativeToneMapping(exposure);
  }
}
