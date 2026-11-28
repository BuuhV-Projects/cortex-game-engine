//! C ABI do Rapier pro host CortexNative.
//!
//! Desenho: superfície MÍNIMA e achatada (ponteiros/f64), espelhando só o
//! que o engine usa (src/physics/RapierPhysics.ts). Resultados vetoriais
//! saem pelo `scratch` (16 f64 por mundo) que o C++ expõe ao JS como
//! Float64Array externo — zero marshaling por chamada.
//! Handles de corpo: (index, generation) do Rapier empacotados num f64
//! (index + generation·2^32 — cabe sem perda até 2^53).

use rapier3d::prelude::*;

mod body;
mod collider;
mod query;
mod vehicle;

#[cfg(test)]
mod tests;

pub use body::*;
pub use collider::*;
pub use query::*;
pub use vehicle::*;

pub struct World {
    gravity: Vector<Real>,
    integration_parameters: IntegrationParameters,
    physics_pipeline: PhysicsPipeline,
    islands: IslandManager,
    broad_phase: DefaultBroadPhase,
    narrow_phase: NarrowPhase,
    bodies: RigidBodySet,
    colliders: ColliderSet,
    impulse_joints: ImpulseJointSet,
    multibody_joints: MultibodyJointSet,
    ccd_solver: CCDSolver,
    query_pipeline: QueryPipeline,
    scratch: [f64; 16],
}

fn pack_handle(handle: RigidBodyHandle) -> f64 {
    let (index, generation) = handle.into_raw_parts();
    (index as u64 + ((generation as u64) << 32)) as f64
}

fn unpack_handle(packed: f64) -> RigidBodyHandle {
    let raw = packed as u64;
    RigidBodyHandle::from_raw_parts(raw as u32, (raw >> 32) as u32)
}

#[no_mangle]
pub extern "C" fn rn_world_new(gx: f64, gy: f64, gz: f64) -> *mut World {
    Box::into_raw(Box::new(World {
        gravity: vector![gx as f32, gy as f32, gz as f32],
        integration_parameters: IntegrationParameters::default(),
        physics_pipeline: PhysicsPipeline::new(),
        islands: IslandManager::new(),
        broad_phase: DefaultBroadPhase::new(),
        narrow_phase: NarrowPhase::new(),
        bodies: RigidBodySet::new(),
        colliders: ColliderSet::new(),
        impulse_joints: ImpulseJointSet::new(),
        multibody_joints: MultibodyJointSet::new(),
        ccd_solver: CCDSolver::new(),
        query_pipeline: QueryPipeline::new(),
        scratch: [0.0; 16],
    }))
}

/// # Safety: `world` deve vir de rn_world_new e não ter sido liberado.
#[no_mangle]
pub unsafe extern "C" fn rn_world_free(world: *mut World) {
    if !world.is_null() {
        drop(Box::from_raw(world));
    }
}

#[no_mangle]
pub unsafe extern "C" fn rn_world_scratch(world: *mut World) -> *mut f64 {
    (*world).scratch.as_mut_ptr()
}

#[no_mangle]
pub unsafe extern "C" fn rn_world_step(world: *mut World) {
    let w = &mut *world;
    w.physics_pipeline.step(
        &w.gravity,
        &w.integration_parameters,
        &mut w.islands,
        &mut w.broad_phase,
        &mut w.narrow_phase,
        &mut w.bodies,
        &mut w.colliders,
        &mut w.impulse_joints,
        &mut w.multibody_joints,
        &mut w.ccd_solver,
        Some(&mut w.query_pipeline),
        &(),
        &(),
    );
}

/// Timestep do mundo (s) — o `world.timestep` do rapier3d-compat.
///
/// Sem este par o passo nativo ficava preso no padrão de 1/60 e o
/// `RapierPhysics.advance` do engine (passo semi-fixo, ADR-0257) virava
/// no-op em silêncio: a 75 fps o carro andava 25% rápido demais SÓ no export.
///
/// # Safety: `world` deve vir de rn_world_new e não ter sido liberado.
#[no_mangle]
pub unsafe extern "C" fn rn_world_timestep(world: *mut World) -> f64 {
    (*world).integration_parameters.dt as f64
}

/// # Safety: `world` deve vir de rn_world_new e não ter sido liberado.
#[no_mangle]
pub unsafe extern "C" fn rn_world_set_timestep(world: *mut World, dt: f64) {
    (*world).integration_parameters.dt = dt as Real;
}
