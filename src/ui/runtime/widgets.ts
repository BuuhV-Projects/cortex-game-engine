/**
 * Widgets da UI de runtime (ADR-0102): o catálogo mínimo que HUD/menu/diálogo
 * de jogo precisam — Panel (caixa), Label (texto) e Button (focável, navegável
 * por gamepad/teclado). Widgets são DADOS + flag de sujeira; quem desenha é o
 * backend ({@link UiBackend}).
 *
 * Mutação SEMPRE via `set(...)` (marca o widget sujo pro backend re-sincronizar
 * só o que mudou — no console, re-rasterizar texto tem custo real).
 */
import type { UiAnchor } from './layout.js';

let nextWidgetId = 1;

/** Props comuns a todo widget (posicionamento ancorado + visibilidade). */
/**
 * Afim 2D no formato do CSS `matrix(a, b, c, d, e, f)`: `(x, y) = (a·px + c·py + e, b·px + d·py + f)`.
 * Usada por {@link UiCanvas.contentTransform} (SPEC-0820).
 */
export type UiAffine = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

export interface UiWidgetProps {
  anchor?: UiAnchor;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  visible?: boolean;
  opacity?: number;
}

/** Base dos widgets: identidade, âncora/offset/tamanho e flag de sujeira. */
export abstract class UiWidget {
  readonly id = nextWidgetId++;
  anchor: UiAnchor = 'top-left';
  x = 0;
  y = 0;
  /** Tamanho declarado (Panel/Button). Labels medem no backend. */
  width = 0;
  height = 0;
  visible = true;
  opacity = 1;
  /** Tamanho MEDIDO pelo backend (texto rasterizado) — leitura. */
  measuredWidth = 0;
  measuredHeight = 0;
  /** Sujo = backend precisa re-sincronizar este widget. */
  dirty = true;

  /** Aplica props e marca o widget pra re-sincronização. */
  set(props: Partial<this>): this {
    Object.assign(this, props);
    this.dirty = true;
    return this;
  }
}

/**
 * Caixa (fundo de HUD, card de menu, faixa de banner). O estilo é um SUBSET
 * do CSS **com os MESMOS nomes do HTML5** (filosofia DOM-lite: não reinventar
 * — `background`, `borderRadius`, `boxShadow`...), que os DOIS backends
 * desenham igual (ADR-0102). Toda cor aceita alpha (`#rrggbbaa`/`rgba(...)`).
 */
export class UiPanel extends UiWidget {
  /**
   * `background` do CSS: cor (`#rrggbb`, `#rrggbbaa`, `rgba(...)`) OU
   * gradiente `linear-gradient(180deg|90deg, c1, c2)` (180deg = topo→base,
   * 90deg = esquerda→direita — únicos ângulos do subset).
   */
  background = '#000000';
  /** @deprecated Use `background: 'linear-gradient(180deg, c1, c2)'` (CSS). */
  backgroundTo: string | null = null;
  /** Raio dos cantos em px (0 = reto). Nome legado de {@link borderRadius}. */
  cornerRadius = 0;
  /** `border-radius` do CSS (px). Alias primário de {@link cornerRadius}. */
  get borderRadius(): number {
    return this.cornerRadius;
  }
  set borderRadius(value: number) {
    this.cornerRadius = value;
  }
  /** `border-width` do CSS (px; 0 = sem borda). */
  borderWidth = 0;
  /** `border-color` do CSS. */
  borderColor = '#ffffff';
  /**
   * `box-shadow` do CSS, no subset SOMBRA DURA: `"0 Npx 0 <cor>"` (a sombra
   * chapada dos botões cartoon) ou `"none"`. Sem blur/spread — os dois
   * backends desenham uma cópia da caixa deslocada N px pra baixo.
   */
  boxShadow = 'none';
  /**
   * URL de uma **imagem de fundo** (ex.: arte do menu). Cobre o painel
   * ("cover" — preenche sem distorcer, corta o excedente) por cima da
   * cor/gradiente (que ficam de fallback enquanto a imagem carrega). `null` =
   * sem imagem. Funciona nos dois backends (DOM: `background-image`; console:
   * quad texturizado). Atributo `image` no template.
   */
  backgroundImage: string | null = null;
  /**
   * Painel de fundo do tamanho do viewport (atributo `fill` do template). Quando
   * `true`, o UiLayer redimensiona width/height pro viewport ATUAL a cada frame —
   * sem isso o painel ficaria travado no tamanho de quando foi criado e não
   * cobriria a tela após um resize (ex.: entrar em fullscreen).
   */
  fill = false;
  constructor(
    props: UiWidgetProps &
      Partial<
        Pick<
          UiPanel,
          | 'background'
          | 'backgroundTo'
          | 'cornerRadius'
          | 'borderRadius'
          | 'borderWidth'
          | 'borderColor'
          | 'backgroundImage'
          | 'boxShadow'
        >
      > = {},
  ) {
    super();
    Object.assign(this, props);
  }
}

/** Texto de uma linha (contador, título, banner). */
export class UiLabel extends UiWidget {
  text = '';
  /** Altura da fonte em px. */
  fontSize = 18;
  /** Cor CSS do texto. */
  color = '#ffffff';
  /**
   * `font-family` do CSS: família registrada por `loadUiFont` (ou `@font-face`
   * no template). `null` = Roboto Medium da UI. Família não registrada também
   * cai na Roboto. ADR-0715.
   */
  fontFamily: string | null = null;
  constructor(
    props: UiWidgetProps & Partial<Pick<UiLabel, 'text' | 'fontSize' | 'color' | 'fontFamily'>> = {},
  ) {
    super();
    Object.assign(this, props);
  }
}

/** Botão focável: Label + fundo + `onPress` (Enter/A com foco). */
export class UiButton extends UiLabel {
  /** `background` do CSS: cor OU `linear-gradient(180deg, c1, c2)`. */
  background = '#222233';
  /** Fundo quando focado (o `:focus` do CSS): cor ou gradiente. */
  focusBackground = '#5546a8';
  /** Raio dos cantos em px. Nome legado de {@link borderRadius}. */
  cornerRadius = 10;
  /** `border-radius` do CSS (px). Alias primário de {@link cornerRadius}. */
  get borderRadius(): number {
    return this.cornerRadius;
  }
  set borderRadius(value: number) {
    this.cornerRadius = value;
  }
  /** `border-width` do CSS — borda CONSTANTE (moldura dos botões cartoon). 0 = sem. */
  borderWidth = 0;
  /** `border-color` do CSS (borda constante). */
  borderColor = '#ffffff';
  /** Borda quando FOCADO (destaque de seleção; vence a constante). 0 = sem. */
  focusBorderWidth = 0;
  /** Cor da borda de foco. */
  focusBorderColor = '#ffd94d';
  /** `box-shadow` do CSS (subset `"0 Npx 0 <cor>"` — sombra dura) ou `"none"`. */
  boxShadow = 'none';
  /** `text-align` do CSS dentro do botão (`left`/`right` respeitam `paddingX`). */
  textAlign: 'center' | 'left' | 'right' = 'center';
  paddingX = 14;
  paddingY = 8;
  focused = false;
  /**
   * Entra na navegação por d-pad/setas? `false` pra botões acionados só por
   * clique/atalho (ex.: "Fases" durante o gameplay — senão o A do pulo
   * ativaria o botão focado).
   */
  focusable = true;
  onPress: (() => void) | null = null;
  constructor(
    props: UiWidgetProps &
      Partial<
        Pick<
          UiButton,
          | 'text'
          | 'fontSize'
          | 'color'
          | 'fontFamily'
          | 'background'
          | 'focusBackground'
          | 'cornerRadius'
          | 'borderRadius'
          | 'borderWidth'
          | 'borderColor'
          | 'focusBorderWidth'
          | 'focusBorderColor'
          | 'boxShadow'
          | 'textAlign'
          | 'paddingX'
          | 'paddingY'
          | 'onPress'
          | 'focusable'
        >
      > = {},
  ) {
    super();
    Object.assign(this, props);
  }
}

/**
 * `<canvas>` da UI de runtime (ADR-0315): dono de um `HTMLCanvasElement` real
 * onde o jogo desenha com `getContext('2d')` — radar, minimapa, minigame. No
 * browser o backend DOM põe o PRÓPRIO elemento na tela; no host nativo o
 * backend renderer sobe os pixels pra uma textura sempre que o canvas muda.
 *
 * `width`/`height` do widget = tamanho EXIBIDO (0 = o do bitmap); o bitmap é o
 * `canvas.width/height` (atributos `width`/`height` do template). O bitmap é
 * esticado pro tamanho exibido (`object-fit: fill`, como no HTML5) dentro da
 * borda. Fundo default `transparent`, como o canvas do HTML5.
 *
 * Com {@link UiCanvas.contentTransform} o bitmap é girado/escalado/deslocado
 * dentro do widget pela GPU (ADR-0819, SPEC-0820): a arte sobe uma vez e por
 * quadro só a matriz muda — o caminho de minimapa/radar sem redesenhar.
 *
 * @example
 * const hud = await loadUiTemplate(game.ui, 'assets/ui/hud.html');
 * const g = (hud.get('radar') as UiCanvas).canvas.getContext('2d')!;
 * g.fillRect(0, 0, 10, 10); // aparece no Studio e no export nativo
 *
 * @example
 * // mapa grande pintado uma vez, girado em volta do ponto (mx, my) do bitmap
 * const c = Math.cos(a), s = Math.sin(a);
 * map.set({ contentTransform: [k * c, k * s, -k * s, k * c, r - k * (c * mx - s * my), r - k * (s * mx + c * my)] });
 */
export class UiCanvas extends UiPanel {
  /** O elemento canvas (desenhe nele como no browser). */
  readonly canvas: HTMLCanvasElement;
  /** `pointer-events` do CSS: `none` deixa o clique passar pro jogo (só no DOM). */
  pointerEvents: 'auto' | 'none' = 'auto';
  /**
   * Afim que leva o pixel do bitmap ao pixel do conteúdo do widget (CSS
   * `matrix(a, b, c, d, e, f)`, origem em cima à esquerda): `x = a·px + c·py + e`,
   * `y = b·px + d·py + f`. O que sai do conteúdo é cortado pelo retângulo e pelo
   * `cornerRadius`; o que o bitmap não cobre fica transparente. `null` = bitmap
   * esticado no conteúdo (padrão). Troque com `set()` (marca sujo; não re-sobe
   * os pixels). SPEC-0820.
   */
  contentTransform: UiAffine | null = null;
  /** Cadeia de mips na textura (bitmap grande visto bem reduzido). Vale ao criar a textura. SPEC-0820. */
  mipmaps = false;
  constructor(
    props: UiWidgetProps &
      Partial<Pick<UiCanvas, 'background' | 'cornerRadius' | 'borderWidth' | 'borderColor' | 'boxShadow' | 'pointerEvents' | 'contentTransform' | 'mipmaps'>> & {
        canvas?: HTMLCanvasElement;
      } = {},
  ) {
    super();
    const { canvas, ...rest } = props;
    this.background = 'transparent';
    this.canvas = canvas ?? document.createElement('canvas');
    Object.assign(this, rest);
  }
}
