//! Colliders: formas, trimesh, grade de alturas, grupos e leitura/escrita
//! de propriedades (rn_collider_*), e o empacotamento do handle de collider.

use rapier3d::prelude::*;

use crate::{pack_handle, unpack_handle, World};

/// shape_kind: 0 = cuboid(a,b,c) · 1 = ball(a) · 2 = capsule(halfHeight=a, r=b)
/// mass_mode: 0 = default · 1 = density(valor) · 2 = mass(valor)
#[no_mangle]
pub unsafe extern "C" fn rn_collider_shape(
    world: *mut World,
    body: f64,
    shape_kind: f64,
    a: f64,
    b: f64,
    c: f64,
    friction: f64,
    restitution: f64,
    sensor: f64,
    mass_mode: f64,
    mass_value: f64,
    ox: f64,
    oy: f64,
    oz: f64,
) -> f64 {
    let w = &mut *world;
    let mut builder = match shape_kind as i32 {
        1 => ColliderBuilder::ball(a as f32),
        2 => ColliderBuilder::capsule_y(a as f32, b as f32),
        _ => ColliderBuilder::cuboid(a as f32, b as f32, c as f32),
    };
    if friction >= 0.0 {
        builder = builder.friction(friction as f32);
    }
    if restitution >= 0.0 {
        builder = builder.restitution(restitution as f32);
    }
    if sensor != 0.0 {
        builder = builder.sensor(true);
    }
    match mass_mode as i32 {
        1 => builder = builder.density(mass_value as f32),
        2 => builder = builder.mass(mass_value as f32),
        _ => {}
    }
    builder = builder.translation(vector![ox as f32, oy as f32, oz as f32]);
    let handle =
        w.colliders
            .insert_with_parent(builder, unpack_handle(body), &mut w.bodies);
    let (index, generation) = handle.into_raw_parts();
    (index as u64 + ((generation as u64) << 32)) as f64
}

/// # Safety: verts aponta pra nverts*3 f32; indices pra nidx u32 (múltiplo de 3).
#[no_mangle]
pub unsafe extern "C" fn rn_collider_trimesh(
    world: *mut World,
    body: f64,
    verts: *const f32,
    nverts: usize,
    indices: *const u32,
    nidx: usize,
) -> f64 {
    let w = &mut *world;
    let vertices: Vec<Point<Real>> = (0..nverts)
        .map(|i| {
            point![
                *verts.add(i * 3),
                *verts.add(i * 3 + 1),
                *verts.add(i * 3 + 2)
            ]
        })
        .collect();
    let tris: Vec<[u32; 3]> = (0..nidx / 3)
        .map(|i| {
            [
                *indices.add(i * 3),
                *indices.add(i * 3 + 1),
                *indices.add(i * 3 + 2),
            ]
        })
        .collect();
    let builder = ColliderBuilder::trimesh(vertices, tris);
    let handle =
        w.colliders
            .insert_with_parent(builder, unpack_handle(body), &mut w.bodies);
    let (index, generation) = handle.into_raw_parts();
    (index as u64 + ((generation as u64) << 32)) as f64
}

/// Grade de alturas (SPEC-0759), na ordem do `ColliderDesc.heightfield` do
/// rapier3d-compat: `nrows` × `ncols` células, `heights` com
/// (nrows+1)·(ncols+1) alturas em column-major (a linha anda em Z, a coluna
/// em X) e a escala do parry. Sem `ZIGZAG_SUBDIVISION`: a diagonal padrão
/// (p10–p01) já é a do `gridIndex` do Terrain. Devolve -1 com grade vazia.
///
/// # Safety: heights aponta pra (nrows+1)·(ncols+1) f32.
#[no_mangle]
pub unsafe extern "C" fn rn_collider_heightfield(
    world: *mut World,
    body: f64,
    heights: *const f32,
    nrows: usize,
    ncols: usize,
    sx: f64,
    sy: f64,
    sz: f64,
) -> f64 {
    if nrows == 0 || ncols == 0 || heights.is_null() {
        return -1.0;
    }
    let w = &mut *world;
    let slice = std::slice::from_raw_parts(heights, (nrows + 1) * (ncols + 1));
    let matrix = rapier3d::na::DMatrix::from_column_slice(nrows + 1, ncols + 1, slice);
    let builder = ColliderBuilder::heightfield(matrix, vector![sx as f32, sy as f32, sz as f32]);
    let handle =
        w.colliders
            .insert_with_parent(builder, unpack_handle(body), &mut w.bodies);
    let (index, generation) = handle.into_raw_parts();
    (index as u64 + ((generation as u64) << 32)) as f64
}

pub(crate) fn pack_collider(handle: ColliderHandle) -> f64 {
    let (index, generation) = handle.into_raw_parts();
    (index as u64 + ((generation as u64) << 32)) as f64
}

pub(crate) fn unpack_collider(packed: f64) -> ColliderHandle {
    let raw = packed as u64;
    ColliderHandle::from_raw_parts(raw as u32, (raw >> 32) as u32)
}

/// Grupos de colisao de um collider, no formato do rapier-compat
/// (memberships nos 16 bits altos, filtro nos baixos). `set != 0` grava.
/// # Safety: `world` vivo.
#[no_mangle]
pub unsafe extern "C" fn rn_collider_groups(
    world: *mut World,
    collider: f64,
    set: f64,
    value: f64,
) -> f64 {
    let w = &mut *world;
    let handle = unpack_collider(collider);
    if set != 0.0 {
        if let Some(c) = w.colliders.get_mut(handle) {
            let bits = value as u32;
            c.set_collision_groups(InteractionGroups::new(
                Group::from_bits_truncate(bits >> 16),
                Group::from_bits_truncate(bits & 0xffff),
            ));
        }
        return value;
    }
    match w.colliders.get(handle) {
        Some(c) => {
            let g = c.collision_groups();
            ((g.memberships.bits() << 16) | (g.filter.bits() & 0xffff)) as f64
        }
        None => 0.0,
    }
}

/// Propriedades do collider: 0 = é sensor, 1 = handle do corpo dono (-1 se não
/// tiver). É o que um `filterPredicate` precisa pra decidir.
/// # Safety: `world` vivo.
#[no_mangle]
pub unsafe extern "C" fn rn_collider_get(world: *mut World, collider: f64, what: f64) -> f64 {
    let w = &*world;
    let Some(c) = w.colliders.get(unpack_collider(collider)) else {
        return -1.0;
    };
    match what as i32 {
        0 => {
            if c.is_sensor() {
                1.0
            } else {
                0.0
            }
        }
        1 => c.parent().map_or(-1.0, pack_handle),
        _ => -1.0,
    }
}

/// Codes of `rn_collider_set` — mirrored in rapier-compat.js (a contract between both ends).
pub(crate) const COLLIDER_SET_RADIUS: i32 = 0;
pub(crate) const COLLIDER_SET_HALF_HEIGHT: i32 = 1;
pub(crate) const COLLIDER_SET_DENSITY: i32 = 2;
pub(crate) const COLLIDER_SET_FRICTION: i32 = 3;
pub(crate) const COLLIDER_SET_RESTITUTION: i32 = 4;

/// Collider setters of rapier3d-compat (SPEC-0394): radius (capsule or ball),
/// half height (Y capsule), density, friction, restitution. A shape or density
/// change makes Rapier recompute the parent's mass on the next step.
/// # Safety: `world` alive.
#[no_mangle]
pub unsafe extern "C" fn rn_collider_set(world: *mut World, collider: f64, what: f64, value: f64) {
    let w = &mut *world;
    let Some(c) = w.colliders.get_mut(unpack_collider(collider)) else {
        return;
    };
    let v = value as Real;
    match what as i32 {
        COLLIDER_SET_RADIUS => {
            let shape = c.shape_mut();
            if let Some(capsule) = shape.as_capsule_mut() {
                capsule.radius = v;
            } else if let Some(ball) = shape.as_ball_mut() {
                ball.radius = v;
            }
        }
        COLLIDER_SET_HALF_HEIGHT => {
            if let Some(capsule) = c.shape_mut().as_capsule_mut() {
                capsule.segment = Segment::new(point![0.0, -v, 0.0], point![0.0, v, 0.0]);
            }
        }
        COLLIDER_SET_DENSITY => c.set_density(v),
        COLLIDER_SET_FRICTION => c.set_friction(v),
        COLLIDER_SET_RESTITUTION => c.set_restitution(v),
        _ => {}
    }
}
