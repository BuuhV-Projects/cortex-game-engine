import type { Camera } from 'three';

/**
 * Câmera que desenhou o último quadro, para as ferramentas de debug (SPEC-0816). O {@link PerfTrace} a registra a cada
 * quadro, porque o `Game` já lhe passa a câmera ativa (a do jogo, ou a do editor no F2); o painel de coordenadas do HUD
 * de métricas a lê. Interno: fora da API pública.
 */
let frameCamera: Camera | null = null;

/** Registra a câmera do quadro (chamado pelo `PerfTrace.tick`). */
export function noteFrameCamera(camera: Camera): void {
  frameCamera = camera;
}

/** A câmera do último quadro, ou `null` antes do primeiro. */
export function lastFrameCamera(): Camera | null {
  return frameCamera;
}
