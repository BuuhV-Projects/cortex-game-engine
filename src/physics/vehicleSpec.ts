/** Specs do veículo raycast (ADR-0081), fora do `RapierPhysics.ts` pelo limite de linhas. */
import type { Vec3Like } from './RapierPhysics.js';

/** Uma roda do `Vehicle` (posição relativa ao chassi + flags). */
export interface VehicleWheelSpec {
  /** Posição da roda relativa ao centro do chassi. */
  position: Vec3Like;
  /** Raio da roda (m). */
  radius: number;
  /** Esterça? (dianteiras = `true`). */
  steering?: boolean;
  /** Tem tração (motor)? */
  powered?: boolean;
  /** Multiplica o grip desta roda (ex.: traseira 0.7 = escapa mais → sobreesterço). Default 1. */
  gripScale?: number;
}

/** Config de `RapierPhysics.createVehicle` (ADR-0081). */
export interface VehicleSpec {
  position?: Vec3Like;
  /** Meia-extensão do chassi (box collider) — ex.: carro 4.85×1.4×2.27 → {2.42,0.7,1.13}. */
  chassisHalfExtents: Vec3Like;
  /**
   * Desloca a CAIXA do chassi em relação à origem do corpo (= origem do `.glb`).
   * **Importante:** se a origem do modelo fica embaixo (nas rodas), suba a caixa
   * (`{x:0,y:~0.6,z:0}`) pra ela ficar ACIMA das rodas — senão a caixa encosta no chão
   * antes das rodas e o carro **flutua**. Default `{0,0,0}`.
   */
  chassisOffset?: Vec3Like;
  /**
   * Centro de massa EXPLÍCITO (relativo à origem do corpo). **Baixo = anti-capotamento**
   * (carro estável em curva rápida); ex.: `{x:0,y:0,z:0}` (nível das rodas) ou negativo.
   * Quando definido, a massa vem daqui (o collider fica sem massa). Default: CM automático
   * do collider (no centro da caixa — alto, capota fácil).
   */
  centerOfMass?: Vec3Like;
  /**
   * Escala da inércia de GUINADA (curva). `< 1` = carro mais ágil/leve pra virar (arcade);
   * `1` = físico (pode dar entendimento — vira a roda mas o carro custa a rodar). Default 1.
   * Só com `centerOfMass` definido. Editável ao vivo via `Vehicle.setMassProperties`.
   */
  yawInertiaScale?: number;
  /** Massa do chassi (kg). Default 1200. */
  mass?: number;
  /** Atrito do chassi ao raspar. Default 0.4. */
  chassisFriction?: number;
  /** As rodas (tipicamente 4: FL/FR dianteiras steering, RL/RR traseiras powered). */
  wheels: VehicleWheelSpec[];
  suspensionRestLength?: number; // default 0.3
  suspensionStiffness?: number; // default 24
  suspensionCompression?: number; // default 0.82
  suspensionRelaxation?: number; // default 0.88
  maxSuspensionTravel?: number; // default 0.3
  /** Grip lateral/longitudinal. Maior = mais aderente (arcade). Default 2.5. */
  frictionSlip?: number;
}
