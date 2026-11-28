//! Consultas ao mundo: raycast e pares de contato do narrow-phase.

use rapier3d::prelude::*;

use crate::collider::{pack_collider, unpack_collider};
use crate::{pack_handle, unpack_handle, World};

// ─── Raycast de mundo (SPEC-0216) ───────────────────────────────────────────
// O `followGround` do carro lança um raio por roda pra colar o chassi no chão.
// Sem isto o sistema do carro lançava exceção TODO frame, e a exceção subia até
// o rAF e abortava o tick inteiro do jogo (carro parado, pickups sem girar, UI
// sem responder).

/// Máscara de `filterFlags`, espelhando o `QueryFilterFlags` do Rapier.
const FILTER_EXCLUDE_FIXED: u32 = 1;
const FILTER_EXCLUDE_DYNAMIC: u32 = 2;
const FILTER_EXCLUDE_KINEMATIC: u32 = 4;
const FILTER_EXCLUDE_SENSORS: u32 = 8;

/// Lança um raio no mundo. `1` = acertou (resultado no scratch), `0` = não.
///
/// Scratch no acerto: [0] distância (time of impact), [1..3] normal,
/// [4] handle do collider, [5] handle do corpo dono (-1 se não tiver).
///
/// O filtro roda DENTRO do Rapier (`QueryFilter`): ele poda durante a
/// travessia, em vez de devolver um acerto pro JS descartar depois.
///
/// # Safety: `world` deve vir de `rn_world_new` e estar vivo.
#[no_mangle]
#[allow(clippy::too_many_arguments)]
pub unsafe extern "C" fn rn_world_cast_ray(
    world: *mut World,
    ox: f64, oy: f64, oz: f64,
    dx: f64, dy: f64, dz: f64,
    max_toi: f64,
    solid: f64,
    filter_flags: f64,
    exclude_body: f64,
) -> f64 {
    let w = &mut *world;
    let ray = Ray::new(
        point![ox as f32, oy as f32, oz as f32],
        vector![dx as f32, dy as f32, dz as f32],
    );

    let bits = filter_flags as u32;
    let mut flags = QueryFilterFlags::empty();
    if bits & FILTER_EXCLUDE_FIXED != 0 {
        flags |= QueryFilterFlags::EXCLUDE_FIXED;
    }
    if bits & FILTER_EXCLUDE_DYNAMIC != 0 {
        flags |= QueryFilterFlags::EXCLUDE_DYNAMIC;
    }
    if bits & FILTER_EXCLUDE_KINEMATIC != 0 {
        flags |= QueryFilterFlags::EXCLUDE_KINEMATIC;
    }
    if bits & FILTER_EXCLUDE_SENSORS != 0 {
        flags |= QueryFilterFlags::EXCLUDE_SENSORS;
    }
    let filter = QueryFilter {
        flags,
        // `exclude_body < 0` = sem exclusão (o JS manda -1). É como o carro
        // evita acertar o próprio chassi.
        exclude_rigid_body: if exclude_body >= 0.0 {
            Some(unpack_handle(exclude_body))
        } else {
            None
        },
        ..QueryFilter::default()
    };

    let Some((collider_handle, intersection)) = w.query_pipeline.cast_ray_and_get_normal(
        &w.bodies,
        &w.colliders,
        &ray,
        max_toi as f32,
        solid != 0.0,
        filter,
    ) else {
        return 0.0;
    };

    w.scratch[0] = intersection.time_of_impact as f64;
    w.scratch[1] = intersection.normal.x as f64;
    w.scratch[2] = intersection.normal.y as f64;
    w.scratch[3] = intersection.normal.z as f64;
    w.scratch[4] = pack_collider(collider_handle);
    w.scratch[5] = w
        .colliders
        .get(collider_handle)
        .and_then(|c| c.parent())
        .map_or(-1.0, pack_handle);
    1.0
}

/// Colliders in a narrow-phase pair with `collider` (any pair, active contact or
/// not, like rapier3d-compat's `contactPairsWith`), paged through the scratch:
/// writes up to `scratch.len()` handles starting at pair `start`, returns how many
/// (SPEC-0393). The caller repeats with `start += written` while the page is full.
/// # Safety: `world` alive.
#[no_mangle]
pub unsafe extern "C" fn rn_world_contact_pairs_with(world: *mut World, collider: f64, start: f64) -> f64 {
    let w = &mut *world;
    let me = unpack_collider(collider);
    let mut written = 0;
    for pair in w.narrow_phase.contact_pairs_with(me).skip(start as usize) {
        if written == w.scratch.len() {
            break;
        }
        let other = if pair.collider1 == me { pair.collider2 } else { pair.collider1 };
        w.scratch[written] = pack_collider(other);
        written += 1;
    }
    written as f64
}

/// Manifold `manifold` of the (c1, c2) pair: returns its point count and writes
/// `scratch[0]` = 1 when the pair is flipped (Rapier's collider1 is `c2`) and the
/// point distances in `scratch[1..]` (at most `scratch.len() - 1`). -1 when there
/// is no such pair or manifold (SPEC-0393).
/// # Safety: `world` alive.
#[no_mangle]
pub unsafe extern "C" fn rn_world_contact_pair(world: *mut World, c1: f64, c2: f64, manifold: f64) -> f64 {
    let w = &mut *world;
    let (h1, h2) = (unpack_collider(c1), unpack_collider(c2));
    let Some(pair) = w.narrow_phase.contact_pair(h1, h2) else {
        return -1.0;
    };
    let Some(m) = pair.manifolds.get(manifold as usize) else {
        return -1.0;
    };
    w.scratch[0] = if pair.collider1 == h1 { 0.0 } else { 1.0 };
    let count = m.points.len().min(w.scratch.len() - 1);
    for (i, point) in m.points.iter().take(count).enumerate() {
        w.scratch[1 + i] = point.dist as f64;
    }
    count as f64
}
