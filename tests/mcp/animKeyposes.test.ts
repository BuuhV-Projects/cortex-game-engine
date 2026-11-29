/**
 * Poses-chave → clipe assado (SPEC-0764): a spline das faixas, o ciclo e a conta que leva giro e deslocamento dos
 * eixos do modelo ao local do nó (com o `Armature` girado e em escala 0,01).
 */
import { describe, expect, it } from 'vitest'
import { parseGlb } from '../../electron/renderer/glbAnimations.js'
import { readRig, type RigNode } from '../../mcp/anim/glbSkeleton.js'
import { bakeClip, sampleTimes, sampleTrack } from '../../mcp/anim/keyposes.js'
import { quatDot, quatFromEulerDeg, quatMul, type Quat } from '../../mcp/anim/quat.js'
import { ARMATURE_SCALE, rigGlb } from './animFixture.mjs'

const PRECISION = 4
const FPS = 10
const MIN_STEP_DEG = 1.8
const MAX_STEP_DEG = 2.5
const rig = (): RigNode[] => readRig(parseGlb(rigGlb()).json)
const node = (name: string): RigNode => rig().find((n) => n.name === name)!
const quatAt = (values: Float32Array, i: number): Quat => [values[i * 4]!, values[i * 4 + 1]!, values[i * 4 + 2]!, values[i * 4 + 3]!]
/** Os dois quaternions são o mesmo giro (o sinal não importa). */
const sameRotation = (a: Quat, b: Quat): void => expect(Math.abs(quatDot(a, b))).toBeCloseTo(1, PRECISION)

describe('sampleTrack', () => {
  it('amostra de 0 à duração com as duas pontas', () => {
    expect(sampleTimes(1, FPS)).toHaveLength(FPS + 1)
    expect(sampleTimes(1, FPS).at(-1)).toBe(1)
    expect(sampleTimes(0.01, FPS)).toEqual([0, 0.01])
  })

  it('linear: meio do caminho entre duas chaves', () => {
    const [mid] = sampleTrack([{ t: 0, v: [0, 0, 0] }, { t: 1, v: [90, 10, -4] }], [0.5], { duration: 1, ease: 'linear' })
    expect(mid).toEqual([45, 5, -2])
  })

  it('smooth: passa pelas chaves e segura o valor fora delas', () => {
    const keys = [{ t: 0.2, v: [10, 0, 0] as [number, number, number] }, { t: 0.5, v: [40, 0, 0] as [number, number, number] }, { t: 0.8, v: [20, 0, 0] as [number, number, number] }]
    const out = sampleTrack(keys, [0, 0.2, 0.5, 0.8, 1], { duration: 1 })
    expect(out.map((v) => Number(v[0].toFixed(PRECISION)))).toEqual([10, 10, 40, 20, 20])
  })

  it('smooth: não para na chave do meio (a spline segue a tendência das vizinhas)', () => {
    const keys = [0, 1, 2].map((t) => ({ t, v: [t * 10, 0, 0] as [number, number, number] }))
    const [before, after] = sampleTrack(keys, [0.9, 1.1], { duration: 2 })
    // 10°/s de média: em 0,2 s em volta da chave anda ~2° (um pouco mais, porque as pontas partem paradas)
    expect(after![0] - before![0]).toBeGreaterThan(MIN_STEP_DEG)
    expect(after![0] - before![0]).toBeLessThan(MAX_STEP_DEG)
  })

  it('chaves fora de ordem e repetidas no mesmo instante: ordena e vale a última', () => {
    const out = sampleTrack([{ t: 1, v: [8, 0, 0] }, { t: 0, v: [1, 0, 0] }, { t: 0, v: [2, 0, 0] }], [0, 1], { duration: 1, ease: 'linear' })
    expect(out).toEqual([[2, 0, 0], [8, 0, 0]])
  })

  it('ciclo: o fim é igual ao começo e a volta é interpolada', () => {
    const keys = [{ t: 0, v: [0, 0, 0] as [number, number, number] }, { t: 0.5, v: [10, 0, 0] as [number, number, number] }]
    const [start, back, end] = sampleTrack(keys, [0, 0.75, 1], { duration: 1, loop: true, ease: 'linear' })
    expect(start![0]).toBeCloseTo(0, PRECISION)
    expect(back![0]).toBeCloseTo(5, PRECISION)
    expect(end![0]).toBeCloseTo(0, PRECISION)
  })

  it('ciclo: a chave em duration é descartada (é a mesma de 0)', () => {
    const keys = [{ t: 0, v: [3, 0, 0] as [number, number, number] }, { t: 1, v: [99, 0, 0] as [number, number, number] }]
    const out = sampleTrack(keys, [0, 0.5, 1], { duration: 1, loop: true })
    expect(out.map((v) => Number(v[0].toFixed(PRECISION)))).toEqual([3, 3, 3])
  })
})

describe('bakeClip', () => {
  it('rot zero grava o giro de descanso', () => {
    const clip = bakeClip({ name: 'rest', duration: 1, fps: FPS, keys: [{ t: 0, bones: { Hips: { rot: [0, 0, 0] } } }] }, rig())
    expect(clip.channels).toHaveLength(1)
    expect(clip.channels[0]).toMatchObject({ node: 'Hips', path: 'rotation', interpolation: 'LINEAR' })
    expect(clip.channels[0]!.times).toHaveLength(FPS + 1)
    sameRotation(quatAt(clip.channels[0]!.values, 0), node('Hips').rest.rotation)
  })

  it('rot é nos eixos do modelo: o giro de mundo do nó vira D · W', () => {
    const spine = node('Spine')
    const clip = bakeClip({ name: 'twist', duration: 1, fps: FPS, keys: [{ t: 0, bones: { Spine: { rot: [0, 0, 0] } } }, { t: 1, bones: { Spine: { rot: [0, 90, 0] } } }] }, rig())
    const local = quatAt(clip.channels[0]!.values, FPS)
    sameRotation(quatMul(spine.parentWorldRotation, local), quatMul(quatFromEulerDeg([0, 90, 0]), spine.worldRotation))
  })

  it('giro de volta inteira não troca de hemisfério entre amostras', () => {
    const clip = bakeClip({ name: 'spin', duration: 1, fps: FPS, ease: 'linear', keys: [{ t: 0, bones: { Prop: { rot: [0, 0, 0] } } }, { t: 1, bones: { Prop: { rot: [0, 360, 0] } } }] }, rig())
    const values = clip.channels[0]!.values
    for (let i = 1; i <= FPS; i++) expect(quatDot(quatAt(values, i - 1), quatAt(values, i))).toBeGreaterThan(0)
  })

  it('pos em metros no modelo vai ao espaço do pai, dividido pela escala dele', () => {
    const up = 0.1
    const clip = bakeClip({ name: 'bob', duration: 1, fps: FPS, keys: [{ t: 0, bones: { Hips: { pos: [0, up, 0] } } }] }, rig())
    const hips = node('Hips')
    // o Y do modelo é o −Z do Armature (girado 90° em X), e 1 m do modelo são 100 unidades dele
    const expected = [hips.rest.translation[0], hips.rest.translation[1], hips.rest.translation[2] - up / ARMATURE_SCALE]
    expect(clip.channels[0]!.path).toBe('translation')
    ;[0, 1, 2].forEach((axis) => expect(clip.channels[0]!.values[axis]).toBeCloseTo(expected[axis]!, 2))
  })

  it('pos com escala desigual no pai: cada eixo é dividido pela escala dele', () => {
    const stretched = readRig({ nodes: [{ name: 'Parent', scale: [1, 2, 4], children: [1] }, { name: 'Child', translation: [0, 1, 0] }] })
    const clip = bakeClip({ name: 'slide', duration: 1, fps: FPS, keys: [{ t: 0, bones: { Child: { pos: [1, 1, 1] } } }] }, stretched)
    expect([...clip.channels[0]!.values.slice(0, 3)]).toEqual([1, 1.5, 0.25])
    const flat = readRig({ nodes: [{ name: 'Parent', scale: [1, 0, 1], children: [1] }, { name: 'Child' }] })
    expect(() => bakeClip({ name: 'x', duration: 1, keys: [{ t: 0, bones: { Child: { pos: [0, 1, 0] } } }] }, flat)).toThrow(/escala zero/)
  })

  it('scale multiplica a escala de descanso e cada propriedade vira um canal', () => {
    const clip = bakeClip({ name: 'grow', duration: 1, fps: FPS, keys: [{ t: 0, bones: { Armature: { scale: [2, 2, 2], rot: [0, 0, 0] } } }] }, rig())
    expect(clip.channels.map((c) => c.path).sort()).toEqual(['rotation', 'scale'])
    const scale = clip.channels.find((c) => c.path === 'scale')!
    expect(scale.values[0]).toBeCloseTo(2 * ARMATURE_SCALE, PRECISION + 2)
  })

  it('acha o nó pelo nome que o three usa (espaço vira _)', () => {
    const clip = bakeClip({ name: 'arm', duration: 1, fps: FPS, keys: [{ t: 0, bones: { Right_Arm: { rot: [0, 0, -70] } } }] }, rig())
    expect(clip.channels[0]!.node).toBe('Right_Arm')
  })

  it('recusa nó que não existe, pose fora da duração e pose sem propriedade', () => {
    const bake = (keys: Parameters<typeof bakeClip>[0]['keys']): unknown => bakeClip({ name: 'x', duration: 1, keys }, rig())
    expect(() => bake([{ t: 0, bones: { Tail: { rot: [0, 0, 0] } } }])).toThrow(/nó "Tail" não existe.*Hips/)
    expect(() => bake([{ t: 2, bones: { Hips: { rot: [0, 0, 0] } } }])).toThrow(/fora de 0 a 1/)
    expect(() => bake([{ t: 0, bones: { Hips: {} } }])).toThrow(/nenhuma pose/)
  })
})
