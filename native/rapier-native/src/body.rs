//! Corpos rígidos: criar, ler, gravar, massa explícita e remover (rn_body_*).

use rapier3d::prelude::*;

use crate::collider::pack_collider;
use crate::{pack_handle, unpack_handle, World};

/// kind: 0 = dynamic, 1 = fixed, 2 = kinematicPositionBased
#[no_mangle]
pub unsafe extern "C" fn rn_body_create(
    world: *mut World,
    kind: f64,
    x: f64,
    y: f64,
    z: f64,
    can_sleep: f64,
) -> f64 {
    let w = &mut *world;
    let mut builder = match kind as i32 {
        1 => RigidBodyBuilder::fixed(),
        2 => RigidBodyBuilder::kinematic_position_based(),
        _ => RigidBodyBuilder::dynamic(),
    };
    builder = builder
        .translation(vector![x as f32, y as f32, z as f32])
        .can_sleep(can_sleep != 0.0);
    pack_handle(w.bodies.insert(builder))
}

/// what: 0 = translation · 1 = rotation (xyzw) · 2 = linvel · 3 = angvel ·
/// 4 = tipo · 5 = nº colliders · 6 = massa · 7 = ligado (0/1) ·
/// 8 = dormindo (0/1)
/// Resultado no scratch.
#[no_mangle]
pub unsafe extern "C" fn rn_body_get(world: *mut World, body: f64, what: f64) {
    let w = &mut *world;
    let Some(rb) = w.bodies.get(unpack_handle(body)) else {
        return;
    };
    match what as i32 {
        1 => {
            let r = rb.rotation();
            w.scratch[0] = r.i as f64;
            w.scratch[1] = r.j as f64;
            w.scratch[2] = r.k as f64;
            w.scratch[3] = r.w as f64;
        }
        2 => {
            let v = rb.linvel();
            w.scratch[0] = v.x as f64;
            w.scratch[1] = v.y as f64;
            w.scratch[2] = v.z as f64;
        }
        3 => {
            let v = rb.angvel();
            w.scratch[0] = v.x as f64;
            w.scratch[1] = v.y as f64;
            w.scratch[2] = v.z as f64;
        }
        // 4 = tipo do corpo (0 dinamico, 1 fixo, 2 cinematico) — o jogo usa pra
        // achar o chassi entre os corpos que o veiculo criou (SPEC-0209).
        4 => {
            w.scratch[0] = match rb.body_type() {
                RigidBodyType::Dynamic => 0.0,
                RigidBodyType::Fixed => 1.0,
                _ => 2.0,
            };
        }
        5 => w.scratch[0] = rb.colliders().len() as f64,
        // 6 = massa. O kart-racer usa pra dosar o impulso de frenagem da IA
        // (`-missingBrake * body.mass()`), todo frame (SPEC-0216).
        6 => w.scratch[0] = rb.mass() as f64,
        // 7 = ligado? (0/1). Par de leitura do `setEnabled` (SPEC-0314).
        7 => w.scratch[0] = if rb.is_enabled() { 1.0 } else { 0.0 },
        // 8 = dormindo? (0/1) — o `isSleeping()` do browser (SPEC-0337). Sem
        // ele, sonda que perguntava `isSleeping?.()` contava todo corpo acordado.
        8 => w.scratch[0] = if rb.is_sleeping() { 1.0 } else { 0.0 },
        _ => {
            let t = rb.translation();
            w.scratch[0] = t.x as f64;
            w.scratch[1] = t.y as f64;
            w.scratch[2] = t.z as f64;
        }
    }
}

/// Handle do collider `index` do corpo (-1 se nao existe).
/// # Safety: `world` vivo.
#[no_mangle]
pub unsafe extern "C" fn rn_body_collider(world: *mut World, body: f64, index: f64) -> f64 {
    let w = &*world;
    let Some(rb) = w.bodies.get(unpack_handle(body)) else {
        return -1.0;
    };
    match rb.colliders().get(index as usize) {
        Some(handle) => pack_collider(*handle),
        None => -1.0,
    }
}

/// what: 0 setTranslation(x,y,z) · 1 setRotation(x,y,z,w) · 2 setLinvel ·
/// 3 setAngvel · 4 setNextKinematicTranslation · 5 applyImpulse ·
/// 6 applyTorqueImpulse · 7 wakeUp · 8 resetForces · 9 resetTorques ·
/// 10 setEnabledRotations · 11 setEnabled · 12..15 tipo/CCD/amortecimento ·
/// 16 sleep. Outro código: nada (SPEC-0660).
#[no_mangle]
pub unsafe extern "C" fn rn_body_set(
    world: *mut World,
    body: f64,
    what: f64,
    x: f64,
    y: f64,
    z: f64,
    qw: f64,
    wake: f64,
) {
    let w = &mut *world;
    let Some(rb) = w.bodies.get_mut(unpack_handle(body)) else {
        return;
    };
    let v = vector![x as f32, y as f32, z as f32];
    let wake_up = wake != 0.0;
    match what as i32 {
        1 => rb.set_rotation(
            Rotation::from_quaternion(nalgebra::Quaternion::new(
                qw as f32, x as f32, y as f32, z as f32,
            )),
            wake_up,
        ),
        2 => rb.set_linvel(v, wake_up),
        3 => rb.set_angvel(v, wake_up),
        4 => rb.set_next_kinematic_translation(v.into()),
        5 => rb.apply_impulse(v, wake_up),
        6 => rb.apply_torque_impulse(v, wake_up),
        7 => rb.wake_up(true),
        // 8/9 = zerar forcas/torques acumulados; 10 = travar eixos de rotacao
        // (o carro so gira em Y) — x/y/z vem como 0/1 (SPEC-0209).
        8 => rb.reset_forces(wake_up),
        9 => rb.reset_torques(wake_up),
        10 => rb.set_enabled_rotations(x != 0.0, y != 0.0, z != 0.0, wake_up),
        // 11 = liga/desliga o corpo e seus colliders (x = 0/1). O DDD 61 desliga
        // troncos por célula no boot e veículos de serviço fora do turno (SPEC-0314).
        11 => rb.set_enabled(x != 0.0),
        // 12..15: what BreakableProps (DDD 61) does to a pooled prop body (SPEC-0394).
        // 12 = body type in Rapier's RigidBodyType numbering (x).
        12 => rb.set_body_type(body_type_from(x), wake_up),
        13 => rb.enable_ccd(x != 0.0),
        14 => rb.set_linear_damping(x as f32),
        15 => rb.set_angular_damping(x as f32),
        // 16 = dormir (o carro parado da frota, SPEC-0655).
        16 => rb.sleep(),
        0 => rb.set_translation(v, wake_up),
        // Código desconhecido não faz nada (SPEC-0660): com o shim mais novo que a DLL, o
        // braço padrão antigo (translação) levava pra origem todo carro que pedia `sleep`.
        _ => {}
    }
}

/// Massa/centro de massa/inércia EXPLÍCITOS de um corpo (SPEC-0209). O veículo
/// usa isto pra baixar o centro de massa (anti-capotamento) e afrouxar a
/// inércia de guinada — sem isso o carro roda no eixo errado nas curvas.
///
/// O frame da inércia principal é a identidade (o engine sempre passa
/// quaternion identidade); expor um frame arbitrário custaria 4 f64 a mais por
/// chamada sem uso hoje.
/// # Safety: `world` vivo, `body` um handle válido.
#[no_mangle]
#[allow(clippy::too_many_arguments)]
pub unsafe extern "C" fn rn_body_mass_props(
    world: *mut World,
    body: f64,
    mass: f64,
    cx: f64, cy: f64, cz: f64,
    ix: f64, iy: f64, iz: f64,
    wake: f64,
) {
    let w = &mut *world;
    let Some(rb) = w.bodies.get_mut(unpack_handle(body)) else {
        return;
    };
    let props = MassProperties::new(
        point![cx as f32, cy as f32, cz as f32],
        mass as f32,
        vector![ix as f32, iy as f32, iz as f32],
    );
    rb.set_additional_mass_properties(props, wake != 0.0);
}

/// Remove o corpo (e os colliders dele) do mundo. O kart-racer usa no respawn,
/// pra limpar o que sobrou do carro anterior (SPEC-0216).
/// # Safety: `world` vivo.
#[no_mangle]
pub unsafe extern "C" fn rn_body_remove(world: *mut World, body: f64) {
    let w = &mut *world;
    w.bodies.remove(
        unpack_handle(body),
        &mut w.islands,
        &mut w.colliders,
        &mut w.impulse_joints,
        &mut w.multibody_joints,
        true, // remove os colliders junto
    );
}

/// rapier3d-compat's `RigidBodyType` numbering (Dynamic 0, Fixed 1, KinematicPositionBased 2,
/// KinematicVelocityBased 3) to Rapier's enum; anything else is Dynamic.
fn body_type_from(code: f64) -> RigidBodyType {
    match code as i32 {
        1 => RigidBodyType::Fixed,
        2 => RigidBodyType::KinematicPositionBased,
        3 => RigidBodyType::KinematicVelocityBased,
        _ => RigidBodyType::Dynamic,
    }
}
