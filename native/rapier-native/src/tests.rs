//! Testes do C ABI (cargo test).

use super::*;
use crate::collider::{unpack_collider, COLLIDER_SET_DENSITY, COLLIDER_SET_FRICTION, COLLIDER_SET_HALF_HEIGHT, COLLIDER_SET_RADIUS, COLLIDER_SET_RESTITUTION};

const GRAVITY: f64 = -10.0;
const TIMESTEP: f64 = 1.0 / 75.0;
/// Folga do f32 do Rapier.
const F32_TOLERANCE: f64 = 1e-5;

#[test]
fn timestep_round_trips() {
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        rn_world_set_timestep(w, TIMESTEP);
        assert!((rn_world_timestep(w) - TIMESTEP).abs() < F32_TOLERANCE);
        rn_world_free(w);
    }
}

/// O que importa não é o valor guardado, é o passo usá-lo: um corpo em
/// queda livre ganha g·dt por passo — g/75, e não o g/60 do padrão.
#[test]
fn step_integrates_with_the_timestep() {
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        rn_world_set_timestep(w, TIMESTEP);
        let handle = unpack_handle(rn_body_create(w, 0.0, 0.0, 0.0, 0.0, 0.0));
        {
            let world = &mut *w;
            world
                .colliders
                .insert_with_parent(ColliderBuilder::ball(0.5).build(), handle, &mut world.bodies);
        }
        rn_world_step(w);
        let vy = {
            let world = &*w;
            world.bodies[handle].linvel().y as f64
        };
        assert!((vy - GRAVITY * TIMESTEP).abs() < F32_TOLERANCE, "vy = {vy}");
        rn_world_free(w);
    }
}

/// Corpo apoiado posto para dormir pelo código 16 continua dormindo nos passos seguintes (SPEC-0655).
#[test]
fn sleep_code_keeps_a_resting_body_asleep() {
    const SLEEP: f64 = 16.0;
    const SETTLE_STEPS: usize = 120;
    const AFTER_STEPS: usize = 30;
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        let ground = unpack_handle(rn_body_create(w, 1.0, 0.0, -0.5, 0.0, 1.0));
        let body = rn_body_create(w, 0.0, 0.0, 0.6, 0.0, 1.0);
        let handle = unpack_handle(body);
        {
            let world = &mut *w;
            world.colliders.insert_with_parent(ColliderBuilder::cuboid(50.0, 0.5, 50.0).build(), ground, &mut world.bodies);
            world.colliders.insert_with_parent(ColliderBuilder::cuboid(1.0, 0.5, 2.0).build(), handle, &mut world.bodies);
        }
        for _ in 0..SETTLE_STEPS {
            rn_world_step(w);
        }
        rn_body_set(w, body, SLEEP, 0.0, 0.0, 0.0, 0.0, 0.0);
        for i in 0..AFTER_STEPS {
            rn_world_step(w);
            assert!((&*w).bodies[handle].is_sleeping(), "acordou no passo {i}");
        }
        rn_world_free(w);
    }
}

/// Código desconhecido não mexe no corpo; o 0 continua sendo a translação (SPEC-0660).
/// Antes o braço padrão era `set_translation`: shim novo com DLL velha teleportava pra origem.
#[test]
fn unknown_code_leaves_the_body_and_zero_still_translates() {
    const SET_TRANSLATION: f64 = 0.0;
    const UNKNOWN: f64 = 99.0;
    const FAR: f64 = 25.0;
    const MOVED: f64 = -7.0;
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        let body = rn_body_create(w, 0.0, FAR, FAR, FAR, 1.0);
        let handle = unpack_handle(body);
        rn_body_set(w, body, UNKNOWN, 0.0, 0.0, 0.0, 0.0, 1.0);
        let t = (&*w).bodies[handle].translation();
        assert_eq!([t.x as f64, t.y as f64, t.z as f64], [FAR, FAR, FAR], "código desconhecido moveu o corpo");
        rn_body_set(w, body, SET_TRANSLATION, MOVED, MOVED, MOVED, 0.0, 1.0);
        let t = (&*w).bodies[handle].translation();
        assert_eq!([t.x as f64, t.y as f64, t.z as f64], [MOVED, MOVED, MOVED]);
        rn_world_free(w);
    }
}

/// Corpo desligado não cai (sai da simulação) e o `is_enabled` volta pelo
/// código 7; religado, volta a integrar (SPEC-0314).
#[test]
fn set_enabled_freezes_and_resumes_the_body() {
    const SET_ENABLED: f64 = 11.0;
    const GET_ENABLED: f64 = 7.0;
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        let body = rn_body_create(w, 0.0, 0.0, 0.0, 0.0, 0.0);
        let handle = unpack_handle(body);
        {
            let world = &mut *w;
            world
                .colliders
                .insert_with_parent(ColliderBuilder::ball(0.5).build(), handle, &mut world.bodies);
        }
        rn_body_set(w, body, SET_ENABLED, 0.0, 0.0, 0.0, 0.0, 1.0);
        rn_body_get(w, body, GET_ENABLED);
        assert_eq!((&*w).scratch[0], 0.0);
        rn_world_step(w);
        assert_eq!((&*w).bodies[handle].linvel().y, 0.0, "desligado não pode cair");

        rn_body_set(w, body, SET_ENABLED, 1.0, 0.0, 0.0, 0.0, 1.0);
        rn_body_get(w, body, GET_ENABLED);
        assert_eq!((&*w).scratch[0], 1.0);
        rn_world_step(w);
        assert!((&*w).bodies[handle].linvel().y < 0.0, "religado volta a cair");
        rn_world_free(w);
    }
}

const SET_NEXT_KINEMATIC: f64 = 4.0;
const GET_SLEEPING: f64 = 8.0;
const KIND_DYNAMIC: f64 = 0.0;
const KIND_FIXED: f64 = 1.0;
const KIND_KINEMATIC: f64 = 2.0;
const CAN_SLEEP: f64 = 1.0;
/// Passos de sobra pra um corpo parado dormir / o mundo assentar.
const SETTLE_STEPS: usize = 300;
const CAR_HALF: (f32, f32, f32) = (0.9, 0.7, 2.0);
const NO_EXCLUDE: f64 = -1.0;
const RAY_LEN: f64 = 100.0;

unsafe fn add_box(w: *mut World, kind: f64, x: f64, y: f64, z: f64, half: (f32, f32, f32)) -> f64 {
    let body = rn_body_create(w, kind, x, y, z, CAN_SLEEP);
    let world = &mut *w;
    world.colliders.insert_with_parent(
        ColliderBuilder::cuboid(half.0, half.1, half.2).build(),
        unpack_handle(body),
        &mut world.bodies,
    );
    body
}

/// Raio de cima pra baixo em (x, z): devolve o corpo acertado, ou None.
unsafe fn ray_down(w: *mut World, x: f64, z: f64) -> Option<f64> {
    let hit = rn_world_cast_ray(w, x, 50.0, z, 0.0, -1.0, 0.0, RAY_LEN, 1.0, 0.0, NO_EXCLUDE);
    if hit != 1.0 {
        return None;
    }
    let collider = (&*w).scratch[4];
    Some(rn_collider_get(w, collider, 1.0))
}

/// `isSleeping` pelo código 8: dinâmico parado dorme; cinemático não (no
/// Rapier ele nunca dorme — igual no browser) (SPEC-0337).
#[test]
fn is_sleeping_reports_rapier_state() {
    unsafe {
        let w = rn_world_new(0.0, 0.0, 0.0);
        let dynamic = add_box(w, KIND_DYNAMIC, 0.0, 0.0, 0.0, CAR_HALF);
        let kinematic = add_box(w, KIND_KINEMATIC, 10.0, 0.0, 0.0, CAR_HALF);
        for _ in 0..SETTLE_STEPS {
            rn_world_step(w);
        }
        rn_body_get(w, dynamic, GET_SLEEPING);
        assert_eq!((&*w).scratch[0], 1.0, "dinâmico parado dorme");
        rn_body_get(w, kinematic, GET_SLEEPING);
        assert_eq!((&*w).scratch[0], 0.0, "cinemático não dorme");
        rn_world_free(w);
    }
}

/// Patch do Rapier (SPEC-0337): cinemático que ficou parado não tem o
/// collider atualizado — mas quando volta a andar, o collider vai junto
/// (o raio acha o carro na posição nova, e não na antiga).
#[test]
fn idle_kinematic_moves_its_collider_when_commanded_again() {
    const START_X: f64 = 0.0;
    const MOVED_X: f64 = 30.0;
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        let car = add_box(w, KIND_KINEMATIC, START_X, 0.0, 0.0, CAR_HALF);
        for _ in 0..SETTLE_STEPS {
            rn_world_step(w);
        }
        assert_eq!(ray_down(w, START_X, 0.0), Some(car));
        rn_body_set(w, car, SET_NEXT_KINEMATIC, MOVED_X, 0.0, 0.0, 0.0, 1.0);
        rn_world_step(w);
        assert_eq!(ray_down(w, MOVED_X, 0.0), Some(car), "collider foi junto");
        assert_eq!(ray_down(w, START_X, 0.0), None, "não ficou fantasma na pose antiga");
        rn_world_free(w);
    }
}

/// Patch do broad-phase (SPEC-0337): sub-região só é reordenada quando a
/// região-mãe teve trabalho. O caso que DEPENDE disso: um corpo grande
/// (camada maior do multi-SAP) andando por cima de corpos pequenos (camada
/// menor). Se a sub-região não fosse reordenada, o par não apareceria e o
/// bloco atravessaria as caixas sem empurrar.
#[test]
fn big_kinematic_still_pushes_small_bodies() {
    const GROUND_HALF: f32 = 500.0;
    const BLOCK_HALF: f32 = 30.0;
    const BLOCK_START_X: f64 = -80.0;
    const BLOCK_SPEED: f64 = 0.25;
    const SWEEP_STEPS: usize = 600;
    const BOXES: usize = 8;
    // Caixas no FUNDO da sub-região [0, 25) m da camada delas (região de
    // 25 m pra uma caixa de 1 m): o bloco entra na sub-região sem tocar
    // nelas e só as encontra andando lá dentro — o caso que exige reordenar.
    const BOX_FIRST_X: f64 = 15.0;
    const BOX_SPACING: f64 = 1.2;
    const BOX_HALF: f32 = 0.5;
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        add_box(w, KIND_FIXED, 0.0, -0.5, 0.0, (GROUND_HALF, 0.5, GROUND_HALF));
        let boxes: Vec<f64> = (0..BOXES)
            .map(|k| add_box(w, KIND_DYNAMIC, BOX_FIRST_X + k as f64 * BOX_SPACING, BOX_HALF as f64, 0.0, (BOX_HALF, BOX_HALF, BOX_HALF)))
            .collect();
        let block = add_box(w, KIND_KINEMATIC, BLOCK_START_X, 1.0, 0.0, (BLOCK_HALF, 1.0, BLOCK_HALF));
        for _ in 0..SETTLE_STEPS {
            rn_world_step(w); // caixas assentam e dormem; mundo parado
        }
        for step in 1..=SWEEP_STEPS {
            let x = BLOCK_START_X + step as f64 * BLOCK_SPEED;
            rn_body_set(w, block, SET_NEXT_KINEMATIC, x, 1.0, 0.0, 0.0, 1.0);
            rn_world_step(w);
        }
        let block_back = BLOCK_START_X + SWEEP_STEPS as f64 * BLOCK_SPEED - BLOCK_HALF as f64;
        for (k, b) in boxes.iter().enumerate() {
            rn_body_get(w, *b, 0.0);
            let x = (&*w).scratch[0];
            let y = (&*w).scratch[1];
            // empurrada pra frente do bloco, ou jogada por cima dele — nunca dentro
            let inside = x > block_back && x < block_back + 2.0 * BLOCK_HALF as f64 && y < 2.0;
            assert!(!inside, "caixa {k} ficou dentro do bloco (x = {x}, y = {y})");
        }
        rn_world_free(w);
    }
}

/// Instrumento (ignorado no `cargo test`): custo do passo numa cidade
/// sintética parada — 1.250 fixos, 220 cinemáticos parados, 7 dinâmicos.
/// `cargo test --release bench_idle_city -- --ignored --nocapture`.
/// Com o Rapier sem patch: ~0,7–1,2 ms/passo; com o patch: ~0,06 (SPEC-0337).
#[test]
#[ignore]
fn bench_idle_city() {
    const FIXED: usize = 1250;
    const KINEMATIC: usize = 220;
    const DYNAMIC: usize = 7;
    const CITY: f64 = 1800.0;
    const WARMUP: usize = 120;
    const STEPS: usize = 3000;
    const US_PER_S: f64 = 1e6;
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        add_box(w, KIND_FIXED, 0.0, -0.5, 0.0, (1000.0, 0.5, 1000.0));
        let mut seed: u32 = 12345;
        let mut rnd = || {
            seed = seed.wrapping_mul(1103515245).wrapping_add(12345);
            ((seed >> 8) as f64) / 16777216.0
        };
        for _ in 0..FIXED {
            let (x, z, sx, sz) = (rnd() * CITY - CITY / 2.0, rnd() * CITY - CITY / 2.0, 3.0 + rnd() * 8.0, 3.0 + rnd() * 8.0);
            add_box(w, KIND_FIXED, x, 5.0, z, (sx as f32, 5.0, sz as f32));
        }
        for _ in 0..KINEMATIC {
            let (x, z) = (rnd() * CITY - CITY / 2.0, rnd() * CITY - CITY / 2.0);
            add_box(w, KIND_KINEMATIC, x, 0.7, z, CAR_HALF);
        }
        for k in 0..DYNAMIC {
            add_box(w, KIND_DYNAMIC, k as f64 * 10.0, 0.7, 0.0, CAR_HALF);
        }
        for _ in 0..WARMUP {
            rn_world_step(w);
        }
        let t = std::time::Instant::now();
        for _ in 0..STEPS {
            rn_world_step(w);
        }
        println!("bench_idle_city: {:.1} us/passo", t.elapsed().as_secs_f64() * US_PER_S / STEPS as f64);
        rn_world_free(w);
    }
}
/// A box resting on the floor forms a contact pair whose manifold touches
/// (distance <= 0 up to the contact margin), seen from either side (SPEC-0393).
#[test]
fn contact_pair_reports_a_resting_box() {
    const FLOOR_HALF: (f32, f32, f32) = (10.0, 0.5, 10.0);
    const BOX_HALF: (f32, f32, f32) = (0.5, 0.5, 0.5);
    const TOUCH_DIST: f64 = 0.01;
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        let floor = add_box(w, KIND_FIXED, 0.0, 0.0, 0.0, FLOOR_HALF);
        let cube = add_box(w, KIND_DYNAMIC, 0.0, 1.0, 0.0, BOX_HALF);
        for _ in 0..SETTLE_STEPS {
            rn_world_step(w);
        }
        let floor_c = rn_body_collider(w, floor, 0.0);
        let cube_c = rn_body_collider(w, cube, 0.0);

        assert_eq!(rn_world_contact_pairs_with(w, floor_c, 0.0), 1.0);
        assert_eq!((&*w).scratch[0], cube_c);
        assert_eq!(rn_world_contact_pairs_with(w, floor_c, 1.0), 0.0, "page past the end");

        let points = rn_world_contact_pair(w, cube_c, floor_c, 0.0);
        assert!(points >= 1.0, "points = {points}");
        let flipped = (&*w).scratch[0];
        assert!((&*w).scratch[1] <= TOUCH_DIST, "dist = {}", (&*w).scratch[1]);
        rn_world_contact_pair(w, floor_c, cube_c, 0.0);
        assert_eq!((&*w).scratch[0], 1.0 - flipped, "the other order flips");
        assert_eq!(rn_world_contact_pair(w, cube_c, floor_c, 99.0), -1.0, "no such manifold");
        rn_world_free(w);
    }
}
/// The BreakableProps pool flow (SPEC-0394): a fixed capsule is reshaped,
/// given density/damping/CCD, then turned dynamic and falls.
#[test]
fn pooled_prop_is_reshaped_and_turned_dynamic() {
    const SHAPE_CAPSULE: f64 = 2.0;
    const START_Y: f64 = 5.0;
    const RADIUS: f64 = 0.3;
    const HALF_HEIGHT: f64 = 1.0;
    const DENSITY: f64 = 100.0;
    const DAMPING: f64 = 0.15;
    const ANGULAR_DAMPING: f64 = 2.5;
    const SET_BODY_TYPE: f64 = 12.0;
    const SET_CCD: f64 = 13.0;
    const SET_LINEAR_DAMPING: f64 = 14.0;
    const SET_ANGULAR_DAMPING: f64 = 15.0;
    const NO_VALUE: f64 = -1.0;
    const MASS_TOLERANCE: f64 = 1e-2;
    /// The pool's initial capsule (BreakableProps.initPhysics).
    const POOL_HALF_HEIGHT: f64 = 1.25;
    const POOL_RADIUS: f64 = 0.18;
    const FRICTION: f64 = 0.7;
    const RESTITUTION: f64 = 0.05;
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        let body = rn_body_create(w, KIND_FIXED, 0.0, START_Y, 0.0, CAN_SLEEP);
        let collider = rn_collider_shape(
            w, body, SHAPE_CAPSULE, POOL_HALF_HEIGHT, POOL_RADIUS, 0.0, NO_VALUE, NO_VALUE, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
        );
        rn_collider_set(w, collider, COLLIDER_SET_RADIUS as f64, RADIUS);
        rn_collider_set(w, collider, COLLIDER_SET_HALF_HEIGHT as f64, HALF_HEIGHT);
        rn_collider_set(w, collider, COLLIDER_SET_DENSITY as f64, DENSITY);
        rn_collider_set(w, collider, COLLIDER_SET_FRICTION as f64, FRICTION);
        rn_collider_set(w, collider, COLLIDER_SET_RESTITUTION as f64, RESTITUTION);
        rn_body_set(w, body, SET_CCD, 1.0, 0.0, 0.0, 0.0, 1.0);
        rn_body_set(w, body, SET_LINEAR_DAMPING, DAMPING, 0.0, 0.0, 0.0, 1.0);
        rn_body_set(w, body, SET_ANGULAR_DAMPING, ANGULAR_DAMPING, 0.0, 0.0, 0.0, 1.0);
        rn_world_step(w);
        {
            let world = &*w;
            let c = &world.colliders[unpack_collider(collider)];
            let capsule = c.shape().as_capsule().expect("capsule");
            assert!((capsule.radius as f64 - RADIUS).abs() < F32_TOLERANCE);
            assert!((capsule.half_height() as f64 - HALF_HEIGHT).abs() < F32_TOLERANCE);
            assert!((c.friction() as f64 - FRICTION).abs() < F32_TOLERANCE);
            let rb = &world.bodies[unpack_handle(body)];
            assert!(rb.is_ccd_enabled());
            assert!((rb.linear_damping() as f64 - DAMPING).abs() < F32_TOLERANCE);
            assert!((rb.angular_damping() as f64 - ANGULAR_DAMPING).abs() < F32_TOLERANCE);
            assert_eq!(rb.translation().y as f64, START_Y, "fixed does not fall");
        }

        rn_body_set(w, body, SET_BODY_TYPE, KIND_DYNAMIC, 0.0, 0.0, 0.0, 1.0);
        rn_world_step(w);
        rn_world_step(w);
        let world = &*w;
        let rb = &world.bodies[unpack_handle(body)];
        assert!(rb.is_dynamic());
        assert!((rb.translation().y as f64) < START_Y, "dynamic falls");
        let r = RADIUS;
        let volume = std::f64::consts::PI * r * r * (2.0 * HALF_HEIGHT) + 4.0 / 3.0 * std::f64::consts::PI * r * r * r;
        assert!((rb.mass() as f64 - DENSITY * volume).abs() / (DENSITY * volume) < MASS_TOLERANCE, "mass = {}", rb.mass());
        rn_world_free(w);
    }
}

/// Altura do chão em (x, z) por um raio de cima pra baixo (o início do `ray_down`).
unsafe fn ground_height(w: *mut World, x: f64, z: f64) -> Option<f64> {
    const RAY_START_Y: f64 = 50.0;
    let hit = rn_world_cast_ray(w, x, RAY_START_Y, z, 0.0, -1.0, 0.0, RAY_LEN, 1.0, 0.0, NO_EXCLUDE);
    (hit == 1.0).then(|| RAY_START_Y - (&*w).scratch[0])
}

/// A grade do `rn_collider_heightfield` (SPEC-0759) segue a convenção do
/// `terrainHeightfield` do jogo: `heights[j + i·(res+1)]` é a altura do vértice
/// da coluna `i` (anda em X) e da linha `j` (anda em Z), com a grade centrada
/// na translação do corpo. As alturas sobem 1 por coluna e 10 por linha, então
/// trocar X por Z (ou tirar a grade do centro) muda cada altura conferida. Os
/// pontos ficam nas arestas internas, onde a altura é a média dos dois vértices
/// para qualquer diagonal.
#[test]
fn heightfield_follows_the_terrain_column_major_layout() {
    const RES: usize = 2;
    const PER_COLUMN: f32 = 1.0;
    const PER_ROW: f32 = 10.0;
    const BASE: f32 = 1.0;
    const SCALE: (f64, f64, f64) = (4.0, 1.0, 8.0);
    const ORIGIN: (f64, f64) = (10.0, 20.0);
    let side = RES + 1;
    let mut heights = vec![0.0_f32; side * side];
    for i in 0..side {
        for j in 0..side {
            heights[j + i * side] = BASE + PER_COLUMN * i as f32 + PER_ROW * j as f32;
        }
    }
    unsafe {
        let w = rn_world_new(0.0, GRAVITY, 0.0);
        let body = rn_body_create(w, KIND_FIXED, ORIGIN.0, 0.0, ORIGIN.1, CAN_SLEEP);
        let collider =
            rn_collider_heightfield(w, body, heights.as_ptr(), RES, RES, SCALE.0, SCALE.1, SCALE.2);
        assert!(collider >= 0.0, "a grade vira collider");
        rn_world_step(w);
        // (x, z) no mundo e a altura esperada: o vértice do meio e o meio de
        // arestas internas em X e em Z (célula de 2 m em X e 4 m em Z)
        let cases = [
            (ORIGIN.0, ORIGIN.1, 12.0),       // i=1, j=1
            (ORIGIN.0 - 1.0, ORIGIN.1, 11.5), // entre i=0 e i=1, j=1
            (ORIGIN.0 + 1.0, ORIGIN.1, 12.5), // entre i=1 e i=2, j=1
            (ORIGIN.0, ORIGIN.1 - 2.0, 7.0),  // i=1, entre j=0 e j=1
            (ORIGIN.0, ORIGIN.1 + 2.0, 17.0), // i=1, entre j=1 e j=2
        ];
        for (x, z, expected) in cases {
            let y = ground_height(w, x, z).expect("o raio acerta a grade");
            assert!((y - expected).abs() < F32_TOLERANCE * 10.0, "({x}, {z}): {y} em vez de {expected}");
        }
        // fora da grade (a borda está a 2 m em X do centro) o raio não acerta
        assert!(ground_height(w, ORIGIN.0 + SCALE.0, ORIGIN.1).is_none(), "nada fora da grade");
        rn_world_free(w);
    }
}
