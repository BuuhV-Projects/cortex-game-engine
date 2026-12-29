[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / addSceneNode

# Function: addSceneNode()

> **addSceneNode**(`scene`, `node`): `Promise`\<`Object3D`\<`Object3DEventMap`\> \| `null`\>

Defined in: [src/scene/sceneNodes.ts:45](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/sceneNodes.ts#L45)

Instancia UM nó de cena e o adiciona à `scene` (modelo `.glb`, primitiva, luz
ou água), já nomeado por `id` e com `place`/`transform` aplicado. Usado pelo
[buildScene](buildScene.md) e pelo editor pra **adicionar um objeto ao vivo** (F2).

Nota: água adicionada por aqui não é animada (sem o tick do `buildScene`) até
recarregar — adicionar água ao vivo é caso raro.

## Parameters

### scene

[`Scene`](../classes/Scene.md)

### node

\{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `dynamic?`: `boolean`; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `scripts?`: `object`[]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"model"`; `url`: `string`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \} \| \{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `dynamic?`: `boolean`; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `metalness?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `shape`: `"box"` \| `"cylinder"` \| `"plane"` \| `"sphere"`; `size?`: `number` \| \[`number`, `number`, `number`\]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"primitive"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \} \| \{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `dynamic?`: `boolean`; `faces?`: `number`[][]; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `metalness?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `positions?`: \[`number`, `number`, `number`\][]; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `shape?`: \{ `kind`: `"cylinder"` \| `"plane"` \| `"sphere"` \| `"cube"` \| `"cone"` \| `"stairs"` \| `"ramp"` \| `"arch"` \| `"wallOpening"`; `params?`: `Record`\<`string`, `number`\>; \}; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"mesh"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \} \| \{ `castShadow?`: `boolean`; `color?`: `string` \| `number`; `groundColor?`: `string` \| `number`; `id`: `string`; `intensity?`: `number`; `light`: `"directional"` \| `"hemisphere"` \| `"ambient"`; `position?`: \[`number`, `number`, `number`\]; `type`: `"light"`; \} \| \{ `blending?`: `"normal"` \| `"additive"`; `burst?`: `number`; `color?`: `string` \| `number`; `direction?`: \[`number`, `number`, `number`\]; `drag?`: `number`; `gravity?`: `number`; `id`: `string`; `life?`: `number` \| \[`number`, `number`\]; `loop?`: `boolean`; `max?`: `number`; `opacity?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `rate?`: `number`; `size?`: `number` \| \[`number`, `number`\]; `speed?`: `number` \| \[`number`, `number`\]; `spin?`: `number` \| \[`number`, `number`\]; `spread?`: `number`; `texture?`: `string`; `type`: `"particles"`; \} \| \{ `causticsIntensity?`: `number`; `causticsUrl?`: `string`; `color?`: `string` \| `number`; `flowSpeed?`: \[`number`, `number`\]; `foamStrength?`: `number`; `foamWidth?`: `number`; `follow?`: `boolean`; `id`: `string`; `repeat?`: `number`; `segments?`: `number`; `size?`: `number`; `style?`: `"simple"` \| `"cartoon"`; `type`: `"water"`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `y?`: `number`; \} \| \{ `distance?`: `number`; `height?`: `number`; `id`: `string`; `image`: `string`; `parallax?`: `number`; `type`: `"background"`; `widthFactor?`: `number`; \} \| \{ `alphaTest?`: `number`; `animations?`: `Record`\<`string`, \{ `fps?`: `number`; `frames`: `number`[]; `loop?`: `boolean`; \}\>; `columns?`: `number`; `frameHeight?`: `number`; `frameWidth?`: `number`; `height?`: `number`; `id`: `string`; `initial?`: `string`; `pixelated?`: `boolean`; `pixelsPerUnit?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `rows?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"sprite"`; `url`: `string`; `width?`: `number`; \} \| \{ `color?`: `string` \| `number`; `heights?`: `number`[] \| `Float32Array`\<`ArrayBufferLike`\> \| `Float64Array`\<`ArrayBufferLike`\>; `id`: `string`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `resolution?`: `number`; `size?`: `number` \| \[`number`, `number`\]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"terrain"`; \} \| \{ `capacity?`: `number`; `castShadow?`: `boolean`; `collide?`: `boolean`; `cull?`: \{ `distance`: `number`; `fade?`: `number`; `near?`: `number`; \}; `id`: `string`; `instances?`: `number`[]; `kind?`: `"tree"` \| `"grass"`; `model?`: `string`; `receiveShadow?`: `boolean`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"vegetation"`; \} \| \{ `height?`: `number`; `id`: `string`; `image?`: `string`; `opacity?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `size?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"underlay"`; \} \| \{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `armTexture?`: `string`; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `bridge?`: \[`number`, `number`\][]; `bridgeParts?`: \{ `deck?`: `string`; `pillar?`: `string`; `pillarEvery?`: `number`; `rail?`: `string`; `scale?`: `number`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `clearance?`: `number`; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `drivable?`: `boolean`; `dynamic?`: `boolean`; `fog?`: `boolean`; `grade?`: `"points"` \| `"terrain"`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `maxSlope?`: `number`; `normalScale?`: `number`; `normalTexture?`: `string`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `points`: \[`number`, `number`, `number`\][]; `profile?`: \{ `ditch?`: \{ `depth`: `number`; `offset`: `number`; `width`: `number`; \}; `shoulder?`: \{ `slope`: `number`; `width`: `number`; \}; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `smooth?`: `number`; `steps?`: `number`; `talude?`: `number`; `texture?`: `string`; `tile?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"road"`; `uvAcross?`: `"width"` \| `"meters"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; `width?`: `number`; \}

#### Type Literal

\{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `dynamic?`: `boolean`; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `scripts?`: `object`[]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"model"`; `url`: `string`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \}

##### animation?

\{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \} = `animationSchema`

Animação do modelo `.glb` (clipe a tocar, loop, velocidade). Ver [SceneAnimator](../classes/SceneAnimator.md).

##### animation.autoplay?

`boolean` = `...`

##### animation.clip?

`string` = `...`

##### animation.loop?

`boolean` = `...`

##### animation.speed?

`number` = `...`

##### animations?

`Record`\<`string`, `string`\> = `...`

**Mapa ação→clipe do player** (`{ idle, walk, run, jump, fall, ... }`) — quando o
nó é `player`, o [PlatformerAnimationSystem](../classes/PlatformerAnimationSystem.md) toca a animação certa por
estado. Ausentes são auto-mapeados pelos nomes dos clipes. Ver
[PlayerAnimatorComponent](../classes/PlayerAnimatorComponent.md).

##### attach?

\{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \} = `attachSchema`

Encaixe por socket no lugar de coordenadas (ver attachSchema; ADR-0053).

##### attach.socket

`string` = `...`

Socket PRÓPRIO (nome de âncora no `kit.json` deste asset).

##### attach.to

`string` = `...`

`id` do nó alvo na cena.

##### attach.toSocket

`string` = `...`

Socket do ALVO (nome de âncora no `kit.json` do asset do alvo).

##### castShadow?

`boolean` = `...`

##### character?

\{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \} = `characterSchema`

Marca como **Character** (cápsula + gravidade + pulo + step, estilo UPBGE). Ver [CharacterConfig](../type-aliases/CharacterConfig.md).

##### character.fallSpeedMax?

`number` = `...`

##### character.gravity?

`number` = `...`

##### character.groundY?

`number` = `...`

Piso plano de fallback (se não houver geometria embaixo). Default `0`. O chão principal é colisão real.

##### character.height?

`number` = `...`

##### character.jumpForce?

`number` = `...`

##### character.maxJumps?

`number` = `...`

##### character.radius?

`number` = `...`

##### character.stepHeight?

`number` = `...`

##### collider?

\{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \} = `colliderSchema`

Collider 2D (plataformer): vira sólido/plataforma.

##### collider.height?

`number` = `...`

##### collider.offsetX?

`number` = `...`

##### collider.offsetY?

`number` = `...`

##### collider.oneWay?

`boolean` = `...`

##### collider.points?

\[`number`, `number`\][] = `...`

Perfil do chão (LOCAL, ordenado por X) quando `shape` é `heightfield`.

##### collider.shape?

`"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"` = `...`

##### collider.solid?

`boolean` = `...`

##### collider.width?

`number` = `...`

##### dynamic?

`boolean` = `...`

`true` = o nó (e a subárvore) fica FORA da fusão estática do host nativo (SPEC-0799) e continua na cena com o
nome do id: para o que o jogo procura pelo nome, mexe ou usa como parede de raycast depois do build. Omitido = o
nó estático entra na fusão (o normal).

##### fog?

`boolean` = `...`

`false` = a névoa da cena (`fog`) NÃO tinge este objeto.

A névoa é global e some com tudo que está longe — inclusive com o que está
longe **de propósito**: um planeta, uma montanha ou um marco de horizonte
cuja função é justamente ser lido à distância. Isentá-los devolve a cor
própria da peça sem abrir mão da profundidade no resto da cena.

Omitido = o objeto recebe a névoa (o comportamento normal).

##### id

`string` = `...`

Identificador único — chave pra overlay/editor e `Object3D.name`.

##### material?

\{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \} = `materialSchema`

Material/shader por objeto (standard/unlit/toon). Ver [applyMaterial](applyMaterial.md).

##### matte?

`boolean` = `...`

Materiais foscos (mata o brilho PBR → look cartoon). Ver [setMatte](setMatte.md).

##### place?

\{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `placeSchema`

##### place.rotY?

`number` = `...`

##### place.scale?

`number` = `...`

##### place.x?

`number` = `...`

##### place.y?

`number` = `...`

##### place.z?

`number` = `...`

##### player?

`boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \} = `playerSchema`

Marca como player (controller + corpo + alvo da câmera).

##### rapierBody?

\{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \} = `rapierBodySchema`

Marca como **corpo rígido do Rapier** (física dinâmica 3D — cai/empilha/empurra). Ver [RapierBodyConfig](../type-aliases/RapierBodyConfig.md).

##### rapierBody.bodyType?

`"dynamic"` \| `"fixed"` \| `"kinematic"` = `...`

##### rapierBody.friction?

`number` = `...`

##### rapierBody.isSensor?

`boolean` = `...`

##### rapierBody.restitution?

`number` = `...`

##### rapierBody.shape?

\{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \} = `...`

##### receiveShadow?

`boolean` = `...`

##### scripts?

`object`[] = `...`

**Scripts anexados** (estilo MonoBehaviour — ADR-0085): comportamentos por nome
registrado + valores dos campos. O [ScriptHostSystem](../classes/ScriptHostSystem.md) roda no Play; o Inspector
adiciona/edita ("Adicionar Componente → Script"). Overlay `data.scripts[id]` vence.

##### transform?

\{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \} = `transformSchema`

##### transform.position?

\[`number`, `number`, `number`\] = `...`

##### transform.rotation?

\[`number`, `number`, `number`\] = `...`

##### transform.scale?

`number` \| \[`number`, `number`, `number`\] = `...`

##### type

`"model"` = `...`

##### url

`string` = `...`

##### vehicle?

\{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \} = `vehicleSchema`

Config do **veículo** (motor/freio/suspensão/centro de massa) — editável no Inspector. Ver ADR-0081.

##### vehicle.centerOfMass?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

Centro de massa: y = altura (BAIXO = estável, não capota), z = frente/trás.

##### vehicle.centerOfMass.x?

`number` = `...`

##### vehicle.centerOfMass.y?

`number` = `...`

##### vehicle.centerOfMass.z?

`number` = `...`

##### vehicle.chassisHalfExtents?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

##### vehicle.chassisHalfExtents.x?

`number` = `...`

##### vehicle.chassisHalfExtents.y?

`number` = `...`

##### vehicle.chassisHalfExtents.z?

`number` = `...`

##### vehicle.chassisOffset?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

Posição da caixa do chassi (collider) relativa à origem.

##### vehicle.chassisOffset.x?

`number` = `...`

##### vehicle.chassisOffset.y?

`number` = `...`

##### vehicle.chassisOffset.z?

`number` = `...`

##### vehicle.engineForce?

`number` = `...`

##### vehicle.engineLayers?

\{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \} = `...`

Áudio do motor em CAMADAS (crossfade on/off × faixas de RPM) — som realista.
Cada slot é um caminho de áudio (loop). Tem prioridade sobre `engineSound`.

##### vehicle.engineLayers.offHigh?

`string` = `...`

##### vehicle.engineLayers.offLow?

`string` = `...`

##### vehicle.engineLayers.offMid?

`string` = `...`

##### vehicle.engineLayers.offVeryHigh?

`string` = `...`

##### vehicle.engineLayers.onHigh?

`string` = `...`

##### vehicle.engineLayers.onLow?

`string` = `...`

##### vehicle.engineLayers.onMid?

`string` = `...`

##### vehicle.engineSound?

`string` = `...`

Caminho do áudio do MOTOR (loop único — fallback simples). Ver [EngineSound](../classes/EngineSound.md).

##### vehicle.frictionSlip?

`number` = `...`

##### vehicle.handbrakeForce?

`number` = `...`

##### vehicle.mass?

`number` = `...`

##### vehicle.maxBrake?

`number` = `...`

##### vehicle.maxReverseSpeed?

`number` = `...`

##### vehicle.maxSpeed?

`number` = `...`

Velocidade no fim do velocímetro (km/h).

##### vehicle.maxSteer?

`number` = `...`

##### vehicle.maxSuspensionTravel?

`number` = `...`

##### vehicle.reverseForce?

`number` = `...`

##### vehicle.rollingResistance?

`number` = `...`

##### vehicle.steerSmooth?

`number` = `...`

##### vehicle.suspensionCompression?

`number` = `...`

##### vehicle.suspensionRelaxation?

`number` = `...`

##### vehicle.suspensionRestLength?

`number` = `...`

Altura/curso de repouso da suspensão.

##### vehicle.suspensionStiffness?

`number` = `...`

Sensibilidade da suspensão (rigidez).

##### vehicle.throttleSmooth?

`number` = `...`

##### vehicle.wheelSpinRate?

`number` = `...`

##### vehicle.yawInertiaScale?

`number` = `...`

Escala da inércia de curva (yaw): <1 = vira mais fácil/ágil; 1 = físico.

##### visible?

`boolean` = `...`

`false` = mesh não renderizado (invisível), mas ainda presente na física/raycast.

***

#### Type Literal

\{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `dynamic?`: `boolean`; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `metalness?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `shape`: `"box"` \| `"cylinder"` \| `"plane"` \| `"sphere"`; `size?`: `number` \| \[`number`, `number`, `number`\]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"primitive"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \}

##### animation?

\{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \} = `animationSchema`

Animação do modelo `.glb` (clipe a tocar, loop, velocidade). Ver [SceneAnimator](../classes/SceneAnimator.md).

##### animation.autoplay?

`boolean` = `...`

##### animation.clip?

`string` = `...`

##### animation.loop?

`boolean` = `...`

##### animation.speed?

`number` = `...`

##### animations?

`Record`\<`string`, `string`\> = `...`

**Mapa ação→clipe do player** (`{ idle, walk, run, jump, fall, ... }`) — quando o
nó é `player`, o [PlatformerAnimationSystem](../classes/PlatformerAnimationSystem.md) toca a animação certa por
estado. Ausentes são auto-mapeados pelos nomes dos clipes. Ver
[PlayerAnimatorComponent](../classes/PlayerAnimatorComponent.md).

##### attach?

\{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \} = `attachSchema`

Encaixe por socket no lugar de coordenadas (ver attachSchema; ADR-0053).

##### attach.socket

`string` = `...`

Socket PRÓPRIO (nome de âncora no `kit.json` deste asset).

##### attach.to

`string` = `...`

`id` do nó alvo na cena.

##### attach.toSocket

`string` = `...`

Socket do ALVO (nome de âncora no `kit.json` do asset do alvo).

##### castShadow?

`boolean` = `...`

##### character?

\{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \} = `characterSchema`

Marca como **Character** (cápsula + gravidade + pulo + step, estilo UPBGE). Ver [CharacterConfig](../type-aliases/CharacterConfig.md).

##### character.fallSpeedMax?

`number` = `...`

##### character.gravity?

`number` = `...`

##### character.groundY?

`number` = `...`

Piso plano de fallback (se não houver geometria embaixo). Default `0`. O chão principal é colisão real.

##### character.height?

`number` = `...`

##### character.jumpForce?

`number` = `...`

##### character.maxJumps?

`number` = `...`

##### character.radius?

`number` = `...`

##### character.stepHeight?

`number` = `...`

##### collider?

\{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \} = `colliderSchema`

Collider 2D (plataformer): vira sólido/plataforma.

##### collider.height?

`number` = `...`

##### collider.offsetX?

`number` = `...`

##### collider.offsetY?

`number` = `...`

##### collider.oneWay?

`boolean` = `...`

##### collider.points?

\[`number`, `number`\][] = `...`

Perfil do chão (LOCAL, ordenado por X) quando `shape` é `heightfield`.

##### collider.shape?

`"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"` = `...`

##### collider.solid?

`boolean` = `...`

##### collider.width?

`number` = `...`

##### color?

`string` \| `number` = `...`

##### dynamic?

`boolean` = `...`

`true` = o nó (e a subárvore) fica FORA da fusão estática do host nativo (SPEC-0799) e continua na cena com o
nome do id: para o que o jogo procura pelo nome, mexe ou usa como parede de raycast depois do build. Omitido = o
nó estático entra na fusão (o normal).

##### fog?

`boolean` = `...`

`false` = a névoa da cena (`fog`) NÃO tinge este objeto.

A névoa é global e some com tudo que está longe — inclusive com o que está
longe **de propósito**: um planeta, uma montanha ou um marco de horizonte
cuja função é justamente ser lido à distância. Isentá-los devolve a cor
própria da peça sem abrir mão da profundidade no resto da cena.

Omitido = o objeto recebe a névoa (o comportamento normal).

##### id

`string` = `...`

Identificador único — chave pra overlay/editor e `Object3D.name`.

##### material?

\{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \} = `materialSchema`

Material/shader por objeto (standard/unlit/toon). Ver [applyMaterial](applyMaterial.md).

##### matte?

`boolean` = `...`

Materiais foscos (mata o brilho PBR → look cartoon). Ver [setMatte](setMatte.md).

##### metalness?

`number` = `...`

##### place?

\{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `placeSchema`

##### place.rotY?

`number` = `...`

##### place.scale?

`number` = `...`

##### place.x?

`number` = `...`

##### place.y?

`number` = `...`

##### place.z?

`number` = `...`

##### player?

`boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \} = `playerSchema`

Marca como player (controller + corpo + alvo da câmera).

##### rapierBody?

\{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \} = `rapierBodySchema`

Marca como **corpo rígido do Rapier** (física dinâmica 3D — cai/empilha/empurra). Ver [RapierBodyConfig](../type-aliases/RapierBodyConfig.md).

##### rapierBody.bodyType?

`"dynamic"` \| `"fixed"` \| `"kinematic"` = `...`

##### rapierBody.friction?

`number` = `...`

##### rapierBody.isSensor?

`boolean` = `...`

##### rapierBody.restitution?

`number` = `...`

##### rapierBody.shape?

\{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \} = `...`

##### receiveShadow?

`boolean` = `...`

##### roughness?

`number` = `...`

##### scripts?

`object`[] = `...`

**Scripts anexados** (estilo MonoBehaviour — ADR-0085): comportamentos por nome
registrado + valores dos campos. O [ScriptHostSystem](../classes/ScriptHostSystem.md) roda no Play; o Inspector
adiciona/edita ("Adicionar Componente → Script"). Overlay `data.scripts[id]` vence.

##### shape

`"box"` \| `"cylinder"` \| `"plane"` \| `"sphere"` = `...`

##### size?

`number` \| \[`number`, `number`, `number`\] = `...`

##### transform?

\{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \} = `transformSchema`

##### transform.position?

\[`number`, `number`, `number`\] = `...`

##### transform.rotation?

\[`number`, `number`, `number`\] = `...`

##### transform.scale?

`number` \| \[`number`, `number`, `number`\] = `...`

##### type

`"primitive"` = `...`

##### vehicle?

\{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \} = `vehicleSchema`

Config do **veículo** (motor/freio/suspensão/centro de massa) — editável no Inspector. Ver ADR-0081.

##### vehicle.centerOfMass?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

Centro de massa: y = altura (BAIXO = estável, não capota), z = frente/trás.

##### vehicle.centerOfMass.x?

`number` = `...`

##### vehicle.centerOfMass.y?

`number` = `...`

##### vehicle.centerOfMass.z?

`number` = `...`

##### vehicle.chassisHalfExtents?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

##### vehicle.chassisHalfExtents.x?

`number` = `...`

##### vehicle.chassisHalfExtents.y?

`number` = `...`

##### vehicle.chassisHalfExtents.z?

`number` = `...`

##### vehicle.chassisOffset?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

Posição da caixa do chassi (collider) relativa à origem.

##### vehicle.chassisOffset.x?

`number` = `...`

##### vehicle.chassisOffset.y?

`number` = `...`

##### vehicle.chassisOffset.z?

`number` = `...`

##### vehicle.engineForce?

`number` = `...`

##### vehicle.engineLayers?

\{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \} = `...`

Áudio do motor em CAMADAS (crossfade on/off × faixas de RPM) — som realista.
Cada slot é um caminho de áudio (loop). Tem prioridade sobre `engineSound`.

##### vehicle.engineLayers.offHigh?

`string` = `...`

##### vehicle.engineLayers.offLow?

`string` = `...`

##### vehicle.engineLayers.offMid?

`string` = `...`

##### vehicle.engineLayers.offVeryHigh?

`string` = `...`

##### vehicle.engineLayers.onHigh?

`string` = `...`

##### vehicle.engineLayers.onLow?

`string` = `...`

##### vehicle.engineLayers.onMid?

`string` = `...`

##### vehicle.engineSound?

`string` = `...`

Caminho do áudio do MOTOR (loop único — fallback simples). Ver [EngineSound](../classes/EngineSound.md).

##### vehicle.frictionSlip?

`number` = `...`

##### vehicle.handbrakeForce?

`number` = `...`

##### vehicle.mass?

`number` = `...`

##### vehicle.maxBrake?

`number` = `...`

##### vehicle.maxReverseSpeed?

`number` = `...`

##### vehicle.maxSpeed?

`number` = `...`

Velocidade no fim do velocímetro (km/h).

##### vehicle.maxSteer?

`number` = `...`

##### vehicle.maxSuspensionTravel?

`number` = `...`

##### vehicle.reverseForce?

`number` = `...`

##### vehicle.rollingResistance?

`number` = `...`

##### vehicle.steerSmooth?

`number` = `...`

##### vehicle.suspensionCompression?

`number` = `...`

##### vehicle.suspensionRelaxation?

`number` = `...`

##### vehicle.suspensionRestLength?

`number` = `...`

Altura/curso de repouso da suspensão.

##### vehicle.suspensionStiffness?

`number` = `...`

Sensibilidade da suspensão (rigidez).

##### vehicle.throttleSmooth?

`number` = `...`

##### vehicle.wheelSpinRate?

`number` = `...`

##### vehicle.yawInertiaScale?

`number` = `...`

Escala da inércia de curva (yaw): <1 = vira mais fácil/ágil; 1 = físico.

##### visible?

`boolean` = `...`

`false` = mesh não renderizado (invisível), mas ainda presente na física/raycast.

***

#### Type Literal

\{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `dynamic?`: `boolean`; `faces?`: `number`[][]; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `metalness?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `positions?`: \[`number`, `number`, `number`\][]; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `shape?`: \{ `kind`: `"cylinder"` \| `"plane"` \| `"sphere"` \| `"cube"` \| `"cone"` \| `"stairs"` \| `"ramp"` \| `"arch"` \| `"wallOpening"`; `params?`: `Record`\<`string`, `number`\>; \}; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"mesh"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \}

##### animation?

\{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \} = `animationSchema`

Animação do modelo `.glb` (clipe a tocar, loop, velocidade). Ver [SceneAnimator](../classes/SceneAnimator.md).

##### animation.autoplay?

`boolean` = `...`

##### animation.clip?

`string` = `...`

##### animation.loop?

`boolean` = `...`

##### animation.speed?

`number` = `...`

##### animations?

`Record`\<`string`, `string`\> = `...`

**Mapa ação→clipe do player** (`{ idle, walk, run, jump, fall, ... }`) — quando o
nó é `player`, o [PlatformerAnimationSystem](../classes/PlatformerAnimationSystem.md) toca a animação certa por
estado. Ausentes são auto-mapeados pelos nomes dos clipes. Ver
[PlayerAnimatorComponent](../classes/PlayerAnimatorComponent.md).

##### attach?

\{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \} = `attachSchema`

Encaixe por socket no lugar de coordenadas (ver attachSchema; ADR-0053).

##### attach.socket

`string` = `...`

Socket PRÓPRIO (nome de âncora no `kit.json` deste asset).

##### attach.to

`string` = `...`

`id` do nó alvo na cena.

##### attach.toSocket

`string` = `...`

Socket do ALVO (nome de âncora no `kit.json` do asset do alvo).

##### castShadow?

`boolean` = `...`

##### character?

\{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \} = `characterSchema`

Marca como **Character** (cápsula + gravidade + pulo + step, estilo UPBGE). Ver [CharacterConfig](../type-aliases/CharacterConfig.md).

##### character.fallSpeedMax?

`number` = `...`

##### character.gravity?

`number` = `...`

##### character.groundY?

`number` = `...`

Piso plano de fallback (se não houver geometria embaixo). Default `0`. O chão principal é colisão real.

##### character.height?

`number` = `...`

##### character.jumpForce?

`number` = `...`

##### character.maxJumps?

`number` = `...`

##### character.radius?

`number` = `...`

##### character.stepHeight?

`number` = `...`

##### collider?

\{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \} = `colliderSchema`

Collider 2D (plataformer): vira sólido/plataforma.

##### collider.height?

`number` = `...`

##### collider.offsetX?

`number` = `...`

##### collider.offsetY?

`number` = `...`

##### collider.oneWay?

`boolean` = `...`

##### collider.points?

\[`number`, `number`\][] = `...`

Perfil do chão (LOCAL, ordenado por X) quando `shape` é `heightfield`.

##### collider.shape?

`"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"` = `...`

##### collider.solid?

`boolean` = `...`

##### collider.width?

`number` = `...`

##### color?

`string` \| `number` = `...`

##### dynamic?

`boolean` = `...`

`true` = o nó (e a subárvore) fica FORA da fusão estática do host nativo (SPEC-0799) e continua na cena com o
nome do id: para o que o jogo procura pelo nome, mexe ou usa como parede de raycast depois do build. Omitido = o
nó estático entra na fusão (o normal).

##### faces?

`number`[][] = `...`

Faces poligonais (índices em `positions`), em ordem CCW.

##### fog?

`boolean` = `...`

`false` = a névoa da cena (`fog`) NÃO tinge este objeto.

A névoa é global e some com tudo que está longe — inclusive com o que está
longe **de propósito**: um planeta, uma montanha ou um marco de horizonte
cuja função é justamente ser lido à distância. Isentá-los devolve a cor
própria da peça sem abrir mão da profundidade no resto da cena.

Omitido = o objeto recebe a névoa (o comportamento normal).

##### id

`string` = `...`

Identificador único — chave pra overlay/editor e `Object3D.name`.

##### material?

\{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \} = `materialSchema`

Material/shader por objeto (standard/unlit/toon). Ver [applyMaterial](applyMaterial.md).

##### matte?

`boolean` = `...`

Materiais foscos (mata o brilho PBR → look cartoon). Ver [setMatte](setMatte.md).

##### metalness?

`number` = `...`

##### place?

\{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `placeSchema`

##### place.rotY?

`number` = `...`

##### place.scale?

`number` = `...`

##### place.x?

`number` = `...`

##### place.y?

`number` = `...`

##### place.z?

`number` = `...`

##### player?

`boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \} = `playerSchema`

Marca como player (controller + corpo + alvo da câmera).

##### positions?

\[`number`, `number`, `number`\][] = `...`

Vértices lógicos (malha freeform). Usado quando não há `shape`.

##### rapierBody?

\{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \} = `rapierBodySchema`

Marca como **corpo rígido do Rapier** (física dinâmica 3D — cai/empilha/empurra). Ver [RapierBodyConfig](../type-aliases/RapierBodyConfig.md).

##### rapierBody.bodyType?

`"dynamic"` \| `"fixed"` \| `"kinematic"` = `...`

##### rapierBody.friction?

`number` = `...`

##### rapierBody.isSensor?

`boolean` = `...`

##### rapierBody.restitution?

`number` = `...`

##### rapierBody.shape?

\{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \} = `...`

##### receiveShadow?

`boolean` = `...`

##### roughness?

`number` = `...`

##### scripts?

`object`[] = `...`

**Scripts anexados** (estilo MonoBehaviour — ADR-0085): comportamentos por nome
registrado + valores dos campos. O [ScriptHostSystem](../classes/ScriptHostSystem.md) roda no Play; o Inspector
adiciona/edita ("Adicionar Componente → Script"). Overlay `data.scripts[id]` vence.

##### shape?

\{ `kind`: `"cylinder"` \| `"plane"` \| `"sphere"` \| `"cube"` \| `"cone"` \| `"stairs"` \| `"ramp"` \| `"arch"` \| `"wallOpening"`; `params?`: `Record`\<`string`, `number`\>; \} = `...`

##### shape.kind

`"cylinder"` \| `"plane"` \| `"sphere"` \| `"cube"` \| `"cone"` \| `"stairs"` \| `"ramp"` \| `"arch"` \| `"wallOpening"` = `...`

##### shape.params?

`Record`\<`string`, `number`\> = `...`

##### transform?

\{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \} = `transformSchema`

##### transform.position?

\[`number`, `number`, `number`\] = `...`

##### transform.rotation?

\[`number`, `number`, `number`\] = `...`

##### transform.scale?

`number` \| \[`number`, `number`, `number`\] = `...`

##### type

`"mesh"` = `...`

##### vehicle?

\{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \} = `vehicleSchema`

Config do **veículo** (motor/freio/suspensão/centro de massa) — editável no Inspector. Ver ADR-0081.

##### vehicle.centerOfMass?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

Centro de massa: y = altura (BAIXO = estável, não capota), z = frente/trás.

##### vehicle.centerOfMass.x?

`number` = `...`

##### vehicle.centerOfMass.y?

`number` = `...`

##### vehicle.centerOfMass.z?

`number` = `...`

##### vehicle.chassisHalfExtents?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

##### vehicle.chassisHalfExtents.x?

`number` = `...`

##### vehicle.chassisHalfExtents.y?

`number` = `...`

##### vehicle.chassisHalfExtents.z?

`number` = `...`

##### vehicle.chassisOffset?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

Posição da caixa do chassi (collider) relativa à origem.

##### vehicle.chassisOffset.x?

`number` = `...`

##### vehicle.chassisOffset.y?

`number` = `...`

##### vehicle.chassisOffset.z?

`number` = `...`

##### vehicle.engineForce?

`number` = `...`

##### vehicle.engineLayers?

\{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \} = `...`

Áudio do motor em CAMADAS (crossfade on/off × faixas de RPM) — som realista.
Cada slot é um caminho de áudio (loop). Tem prioridade sobre `engineSound`.

##### vehicle.engineLayers.offHigh?

`string` = `...`

##### vehicle.engineLayers.offLow?

`string` = `...`

##### vehicle.engineLayers.offMid?

`string` = `...`

##### vehicle.engineLayers.offVeryHigh?

`string` = `...`

##### vehicle.engineLayers.onHigh?

`string` = `...`

##### vehicle.engineLayers.onLow?

`string` = `...`

##### vehicle.engineLayers.onMid?

`string` = `...`

##### vehicle.engineSound?

`string` = `...`

Caminho do áudio do MOTOR (loop único — fallback simples). Ver [EngineSound](../classes/EngineSound.md).

##### vehicle.frictionSlip?

`number` = `...`

##### vehicle.handbrakeForce?

`number` = `...`

##### vehicle.mass?

`number` = `...`

##### vehicle.maxBrake?

`number` = `...`

##### vehicle.maxReverseSpeed?

`number` = `...`

##### vehicle.maxSpeed?

`number` = `...`

Velocidade no fim do velocímetro (km/h).

##### vehicle.maxSteer?

`number` = `...`

##### vehicle.maxSuspensionTravel?

`number` = `...`

##### vehicle.reverseForce?

`number` = `...`

##### vehicle.rollingResistance?

`number` = `...`

##### vehicle.steerSmooth?

`number` = `...`

##### vehicle.suspensionCompression?

`number` = `...`

##### vehicle.suspensionRelaxation?

`number` = `...`

##### vehicle.suspensionRestLength?

`number` = `...`

Altura/curso de repouso da suspensão.

##### vehicle.suspensionStiffness?

`number` = `...`

Sensibilidade da suspensão (rigidez).

##### vehicle.throttleSmooth?

`number` = `...`

##### vehicle.wheelSpinRate?

`number` = `...`

##### vehicle.yawInertiaScale?

`number` = `...`

Escala da inércia de curva (yaw): <1 = vira mais fácil/ágil; 1 = físico.

##### visible?

`boolean` = `...`

`false` = mesh não renderizado (invisível), mas ainda presente na física/raycast.

***

#### Type Literal

\{ `castShadow?`: `boolean`; `color?`: `string` \| `number`; `groundColor?`: `string` \| `number`; `id`: `string`; `intensity?`: `number`; `light`: `"directional"` \| `"hemisphere"` \| `"ambient"`; `position?`: \[`number`, `number`, `number`\]; `type`: `"light"`; \}

##### castShadow?

`boolean` = `...`

##### color?

`string` \| `number` = `...`

##### groundColor?

`string` \| `number` = `...`

Cor do chão (só `hemisphere`).

##### id

`string` = `...`

##### intensity?

`number` = `...`

##### light

`"directional"` \| `"hemisphere"` \| `"ambient"` = `...`

##### position?

\[`number`, `number`, `number`\] = `...`

##### type

`"light"` = `...`

***

#### Type Literal

\{ `blending?`: `"normal"` \| `"additive"`; `burst?`: `number`; `color?`: `string` \| `number`; `direction?`: \[`number`, `number`, `number`\]; `drag?`: `number`; `gravity?`: `number`; `id`: `string`; `life?`: `number` \| \[`number`, `number`\]; `loop?`: `boolean`; `max?`: `number`; `opacity?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `rate?`: `number`; `size?`: `number` \| \[`number`, `number`\]; `speed?`: `number` \| \[`number`, `number`\]; `spin?`: `number` \| \[`number`, `number`\]; `spread?`: `number`; `texture?`: `string`; `type`: `"particles"`; \}

##### blending?

`"normal"` \| `"additive"` = `...`

##### burst?

`number` = `...`

Emissão instantânea ao nascer. Default 0.

##### color?

`string` \| `number` = `...`

##### direction?

\[`number`, `number`, `number`\] = `...`

##### drag?

`number` = `...`

Fração da velocidade perdida por segundo. Default 0.

##### gravity?

`number` = `...`

Aceleração em Y (u/s²). Default 0.

##### id

`string` = `...`

##### life?

`number` \| \[`number`, `number`\] = `...`

##### loop?

`boolean` = `...`

`false` = solta uma leva e para (efeito de evento). Default true.

##### max?

`number` = `...`

Capacidade do pool (teto de partículas vivas). Default 128.

##### opacity?

`number` = `...`

##### place?

\{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

##### place.rotY?

`number` = `...`

##### place.scale?

`number` = `...`

##### place.x?

`number` = `...`

##### place.y?

`number` = `...`

##### place.z?

`number` = `...`

##### rate?

`number` = `...`

Emissão contínua (partículas/s). `0` = só `burst`. Default 0.

##### size?

`number` \| \[`number`, `number`\] = `...`

##### speed?

`number` \| \[`number`, `number`\] = `...`

##### spin?

`number` \| \[`number`, `number`\] = `...`

##### spread?

`number` = `...`

Abertura do cone em torno de `direction` (rad). Default 0.4.

##### texture?

`string` = `...`

Textura do sprite. Ausente = disco suave gerado por código.

##### type

`"particles"` = `...`

***

#### Type Literal

\{ `causticsIntensity?`: `number`; `causticsUrl?`: `string`; `color?`: `string` \| `number`; `flowSpeed?`: \[`number`, `number`\]; `foamStrength?`: `number`; `foamWidth?`: `number`; `follow?`: `boolean`; `id`: `string`; `repeat?`: `number`; `segments?`: `number`; `size?`: `number`; `style?`: `"simple"` \| `"cartoon"`; `type`: `"water"`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `y?`: `number`; \}

##### causticsIntensity?

`number` = `...`

##### causticsUrl?

`string` = `...`

##### color?

`string` \| `number` = `...`

##### flowSpeed?

\[`number`, `number`\] = `...`

##### foamStrength?

`number` = `...`

##### foamWidth?

`number` = `...`

##### follow?

`boolean` = `...`

Seguir a câmera (mar "infinito"): o plano re-centra no XZ da câmera e a borda
some no fog. Default `true`. Desligue (`false`) pra um lago/poça fixo.

##### id

`string` = `...`

##### repeat?

`number` = `...`

##### segments?

`number` = `...`

##### size?

`number` = `...`

Lado do plano (quadrado), em unidades. Default `400`.

##### style?

`"simple"` \| `"cartoon"` = `...`

##### type

`"water"` = `...`

##### waveHeight?

`number` = `...`

##### waveLength?

`number` = `...`

##### waveSpeed?

`number` = `...`

##### y?

`number` = `...`

***

#### Type Literal

\{ `distance?`: `number`; `height?`: `number`; `id`: `string`; `image`: `string`; `parallax?`: `number`; `type`: `"background"`; `widthFactor?`: `number`; \}

##### distance?

`number` = `...`

Distância no Z atrás da câmera. Default 40.

##### height?

`number` = `...`

Altura em unidades de mundo. Default 30.

##### id

`string` = `...`

##### image

`string` = `...`

URL da imagem (jpg/png) do backdrop — tileável na horizontal.

##### parallax?

`number` = `...`

Parallax 0–1 (0 = travado na tela, 1 = anda com o mundo). Default 0.3.

##### type

`"background"` = `...`

##### widthFactor?

`number` = `...`

Largura em múltiplos da altura. Default 2.6.

***

#### Type Literal

\{ `alphaTest?`: `number`; `animations?`: `Record`\<`string`, \{ `fps?`: `number`; `frames`: `number`[]; `loop?`: `boolean`; \}\>; `columns?`: `number`; `frameHeight?`: `number`; `frameWidth?`: `number`; `height?`: `number`; `id`: `string`; `initial?`: `string`; `pixelated?`: `boolean`; `pixelsPerUnit?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `rows?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"sprite"`; `url`: `string`; `width?`: `number`; \}

##### alphaTest?

`number` = `...`

Recorte por alpha (0 = sem corte; 0.5 bom pra borda dura). Default 0.5.

##### animations?

`Record`\<`string`, \{ `fps?`: `number`; `frames`: `number`[]; `loop?`: `boolean`; \}\> = `...`

Animações nomeadas (`{ idle: { frames: [0], fps: 4 }, run: {...} }`).

##### columns?

`number` = `...`

Alternativa a frameWidth: nº de colunas (frame = larguraTex / columns).

##### frameHeight?

`number` = `...`

Altura de um frame em px (spritesheet).

##### frameWidth?

`number` = `...`

Largura de um frame em px (spritesheet). Omitir = imagem inteira é 1 frame.

##### height?

`number` = `...`

Altura em unidades de mundo.

##### id

`string` = `...`

##### initial?

`string` = `...`

Animação inicial a tocar.

##### pixelated?

`boolean` = `...`

Nearest filter (pixel art). Default true.

##### pixelsPerUnit?

`number` = `...`

Px por unidade de mundo pra dimensionar o sprite. Default 100.

##### place?

\{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `placeSchema`

##### place.rotY?

`number` = `...`

##### place.scale?

`number` = `...`

##### place.x?

`number` = `...`

##### place.y?

`number` = `...`

##### place.z?

`number` = `...`

##### rows?

`number` = `...`

Alternativa a frameHeight: nº de linhas.

##### transform?

\{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \} = `transformSchema`

##### transform.position?

\[`number`, `number`, `number`\] = `...`

##### transform.rotation?

\[`number`, `number`, `number`\] = `...`

##### transform.scale?

`number` \| \[`number`, `number`, `number`\] = `...`

##### type

`"sprite"` = `...`

##### url

`string` = `...`

URL da imagem (png/jpg/webp) — o sprite ou a spritesheet.

##### width?

`number` = `...`

Largura em unidades de mundo (sobrescreve o cálculo por pixelsPerUnit).

***

#### Type Literal

\{ `color?`: `string` \| `number`; `heights?`: `number`[] \| `Float32Array`\<`ArrayBufferLike`\> \| `Float64Array`\<`ArrayBufferLike`\>; `id`: `string`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `resolution?`: `number`; `size?`: `number` \| \[`number`, `number`\]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"terrain"`; \}

##### color?

`string` \| `number` = `...`

Cor base do material. Default verde-grama.

##### heights?

`number`[] \| `Float32Array`\<`ArrayBufferLike`\> \| `Float64Array`\<`ArrayBufferLike`\> = `...`

Heightmap (row-major, `(res+1)²` alturas) — autoria do editor. Cena montada em código pode passar um
`Float32Array`/`Float64Array` (dado assado, SPEC-0728); o arquivo JSON fica com `number[]`.

##### id

`string` = `...`

##### place?

\{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `placeSchema`

##### place.rotY?

`number` = `...`

##### place.scale?

`number` = `...`

##### place.x?

`number` = `...`

##### place.y?

`number` = `...`

##### place.z?

`number` = `...`

##### resolution?

`number` = `...`

Segmentos por lado (resolução da grade). Default 64.

##### size?

`number` \| \[`number`, `number`\] = `...`

Largura × profundidade (XZ) em unidades. Número = quadrado. Default 50.

##### transform?

\{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \} = `transformSchema`

##### transform.position?

\[`number`, `number`, `number`\] = `...`

##### transform.rotation?

\[`number`, `number`, `number`\] = `...`

##### transform.scale?

`number` \| \[`number`, `number`, `number`\] = `...`

##### type

`"terrain"` = `...`

***

#### Type Literal

\{ `capacity?`: `number`; `castShadow?`: `boolean`; `collide?`: `boolean`; `cull?`: \{ `distance`: `number`; `fade?`: `number`; `near?`: `number`; \}; `id`: `string`; `instances?`: `number`[]; `kind?`: `"tree"` \| `"grass"`; `model?`: `string`; `receiveShadow?`: `boolean`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"vegetation"`; \}

##### capacity?

`number` = `...`

Capacidade máxima de instâncias (buffer pré-alocado). Default 8192.

##### castShadow?

`boolean` = `...`

`false` = não projeta sombra (SPEC-0830): a mata do fundo que só escureceria a cena. Omitido = projeta.

##### collide?

`boolean` = `...`

Colide com o player (vira `cortexSolid` — o personagem é empurrado pra fora dos
troncos). Default: liga pra árvores/modelos, desliga pra `kind: 'grass'`.

##### cull?

\{ `distance`: `number`; `fade?`: `number`; `near?`: `number`; \} = `...`

Corte por distância por instância (SPEC-0806): só desenha as instâncias a menos de `distance` m (XZ) da câmera,
encolhendo na faixa `fade` antes da borda; `near` (raio interno) só desenha a partir dele, para um nó low-poly de
longe trocar com o completo sem encolher. Ligado pelo `VegetationCullSystem(câmera, cena)` (ou por
`applyVegetationCulls(cena)`). Omitido = desenha todas.

##### cull.distance

`number` = `...`

##### cull.fade?

`number` = `...`

##### cull.near?

`number` = `...`

##### id

`string` = `...`

##### instances?

`number`[] = `...`

Instâncias espalhadas: plano `[x,y,z,rotY,scale]` por instância.

##### kind?

`"tree"` \| `"grass"` = `...`

Placeholder quando sem `model`: `tree` (default) ou `grass`.

##### model?

`string` = `...`

URL do `.glb` do modelo. Omitido = placeholder procedural (ver `kind`).

##### receiveShadow?

`boolean` = `...`

`false` = não recebe sombra. Omitido = recebe.

##### transform?

\{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \} = `transformSchema`

##### transform.position?

\[`number`, `number`, `number`\] = `...`

##### transform.rotation?

\[`number`, `number`, `number`\] = `...`

##### transform.scale?

`number` \| \[`number`, `number`, `number`\] = `...`

##### type

`"vegetation"` = `...`

***

#### Type Literal

\{ `height?`: `number`; `id`: `string`; `image?`: `string`; `opacity?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `size?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"underlay"`; \}

##### height?

`number` = `...`

Altura acima do chão (m) — evita z-fighting com o terreno. Default 0.05.

##### id

`string` = `...`

##### image?

`string` = `...`

Caminho da imagem de referência.

##### opacity?

`number` = `...`

Opacidade (0..1). Default 0.6.

##### place?

\{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `placeSchema`

##### place.rotY?

`number` = `...`

##### place.scale?

`number` = `...`

##### place.x?

`number` = `...`

##### place.y?

`number` = `...`

##### place.z?

`number` = `...`

##### size?

`number` = `...`

Lado do plano (m). Default 128.

##### transform?

\{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \} = `transformSchema`

##### transform.position?

\[`number`, `number`, `number`\] = `...`

##### transform.rotation?

\[`number`, `number`, `number`\] = `...`

##### transform.scale?

`number` \| \[`number`, `number`, `number`\] = `...`

##### type

`"underlay"` = `...`

***

#### Type Literal

\{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `armTexture?`: `string`; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `bridge?`: \[`number`, `number`\][]; `bridgeParts?`: \{ `deck?`: `string`; `pillar?`: `string`; `pillarEvery?`: `number`; `rail?`: `string`; `scale?`: `number`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `clearance?`: `number`; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `drivable?`: `boolean`; `dynamic?`: `boolean`; `fog?`: `boolean`; `grade?`: `"points"` \| `"terrain"`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `maxSlope?`: `number`; `normalScale?`: `number`; `normalTexture?`: `string`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `points`: \[`number`, `number`, `number`\][]; `profile?`: \{ `ditch?`: \{ `depth`: `number`; `offset`: `number`; `width`: `number`; \}; `shoulder?`: \{ `slope`: `number`; `width`: `number`; \}; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `smooth?`: `number`; `steps?`: `number`; `talude?`: `number`; `texture?`: `string`; `tile?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"road"`; `uvAcross?`: `"width"` \| `"meters"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; `width?`: `number`; \}

##### animation?

\{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \} = `animationSchema`

Animação do modelo `.glb` (clipe a tocar, loop, velocidade). Ver [SceneAnimator](../classes/SceneAnimator.md).

##### animation.autoplay?

`boolean` = `...`

##### animation.clip?

`string` = `...`

##### animation.loop?

`boolean` = `...`

##### animation.speed?

`number` = `...`

##### animations?

`Record`\<`string`, `string`\> = `...`

**Mapa ação→clipe do player** (`{ idle, walk, run, jump, fall, ... }`) — quando o
nó é `player`, o [PlatformerAnimationSystem](../classes/PlatformerAnimationSystem.md) toca a animação certa por
estado. Ausentes são auto-mapeados pelos nomes dos clipes. Ver
[PlayerAnimatorComponent](../classes/PlayerAnimatorComponent.md).

##### armTexture?

`string` = `...`

Textura ARM linear: G = rugosidade, B = metalicidade (R ignorado, sem `aoMap`). Ausente = sem ARM.

##### attach?

\{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \} = `attachSchema`

Encaixe por socket no lugar de coordenadas (ver attachSchema; ADR-0053).

##### attach.socket

`string` = `...`

Socket PRÓPRIO (nome de âncora no `kit.json` deste asset).

##### attach.to

`string` = `...`

`id` do nó alvo na cena.

##### attach.toSocket

`string` = `...`

Socket do ALVO (nome de âncora no `kit.json` do asset do alvo).

##### bridge?

\[`number`, `number`\][] = `...`

Trechos de ponte `[i0, i1]` por índice de `points`: sem corte/aterro, greide reto (SPEC-0631 §3c).

##### bridgeParts?

\{ `deck?`: `string`; `pillar?`: `string`; `pillarEvery?`: `number`; `rail?`: `string`; `scale?`: `number`; \} = `...`

Peças da ponte nos vãos `bridge` (SPEC-0631 §3d, ADR-0649). Sem isto, o vão é só a fita.

##### bridgeParts.deck?

`string` = `...`

Peça de pista (topo em y = 0, comprimento em Z), repetida e esticada para fechar o vão.

##### bridgeParts.pillar?

`string` = `...`

Pilar (topo em y = 0, cresce para baixo), esticado até o chão nas juntas.

##### bridgeParts.pillarEvery?

`number` = `...`

Pilar a cada N peças de pista. Default 2.

##### bridgeParts.rail?

`string` = `...`

Guarda-corpo (base em y = 0), repetido nas duas bordas.

##### bridgeParts.scale?

`number` = `...`

Escala de pista e pilar. Default 1.

##### castShadow?

`boolean` = `...`

##### character?

\{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \} = `characterSchema`

Marca como **Character** (cápsula + gravidade + pulo + step, estilo UPBGE). Ver [CharacterConfig](../type-aliases/CharacterConfig.md).

##### character.fallSpeedMax?

`number` = `...`

##### character.gravity?

`number` = `...`

##### character.groundY?

`number` = `...`

Piso plano de fallback (se não houver geometria embaixo). Default `0`. O chão principal é colisão real.

##### character.height?

`number` = `...`

##### character.jumpForce?

`number` = `...`

##### character.maxJumps?

`number` = `...`

##### character.radius?

`number` = `...`

##### character.stepHeight?

`number` = `...`

##### clearance?

`number` = `...`

Faixa (m) além da borda da pista sem vegetação (SPEC-0631 §3b). Default [ROAD\_DEFAULT\_CLEARANCE](../variables/ROAD_DEFAULT_CLEARANCE.md).

##### collider?

\{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \} = `colliderSchema`

Collider 2D (plataformer): vira sólido/plataforma.

##### collider.height?

`number` = `...`

##### collider.offsetX?

`number` = `...`

##### collider.offsetY?

`number` = `...`

##### collider.oneWay?

`boolean` = `...`

##### collider.points?

\[`number`, `number`\][] = `...`

Perfil do chão (LOCAL, ordenado por X) quando `shape` é `heightfield`.

##### collider.shape?

`"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"` = `...`

##### collider.solid?

`boolean` = `...`

##### collider.width?

`number` = `...`

##### color?

`string` \| `number` = `...`

Cor da pista (sem textura). Com textura, o default é branco.

##### drivable?

`boolean` = `...`

Chão do carro (`userData.cortexRoad`). Default true.

##### dynamic?

`boolean` = `...`

`true` = o nó (e a subárvore) fica FORA da fusão estática do host nativo (SPEC-0799) e continua na cena com o
nome do id: para o que o jogo procura pelo nome, mexe ou usa como parede de raycast depois do build. Omitido = o
nó estático entra na fusão (o normal).

##### fog?

`boolean` = `...`

`false` = a névoa da cena (`fog`) NÃO tinge este objeto.

A névoa é global e some com tudo que está longe — inclusive com o que está
longe **de propósito**: um planeta, uma montanha ou um marco de horizonte
cuja função é justamente ser lido à distância. Isentá-los devolve a cor
própria da peça sem abrir mão da profundidade no resto da cena.

Omitido = o objeto recebe a névoa (o comportamento normal).

##### grade?

`"points"` \| `"terrain"` = `...`

De onde vem o greide: base do terreno (default) ou o Y dos pontos.

##### id

`string` = `...`

Identificador único — chave pra overlay/editor e `Object3D.name`.

##### material?

\{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \} = `materialSchema`

Material/shader por objeto (standard/unlit/toon). Ver [applyMaterial](applyMaterial.md).

##### matte?

`boolean` = `...`

Materiais foscos (mata o brilho PBR → look cartoon). Ver [setMatte](setMatte.md).

##### maxSlope?

`number` = `...`

Inclinação máxima do greide (Δy/Δhorizontal; 0.25 = 25%). Default 0.25.

##### normalScale?

`number` = `...`

Força do normal map. Default 1.

##### normalTexture?

`string` = `...`

Normal map da pista (OpenGL, linear; mesmo UV da cor). Ausente = sem normal (SPEC-0780).

##### place?

\{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `placeSchema`

##### place.rotY?

`number` = `...`

##### place.scale?

`number` = `...`

##### place.x?

`number` = `...`

##### place.y?

`number` = `...`

##### place.z?

`number` = `...`

##### player?

`boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \} = `playerSchema`

Marca como player (controller + corpo + alvo da câmera).

##### points

\[`number`, `number`, `number`\][] = `...`

Pontos da curva (≥2), `[x, y, z]` em metros, coordenadas de mundo.

##### profile?

\{ `ditch?`: \{ `depth`: `number`; `offset`: `number`; `width`: `number`; \}; `shoulder?`: \{ `slope`: `number`; `width`: `number`; \}; \} = `...`

Perfil transversal da moldagem (acostamento/valeta). Ausente = platô mínimo + talude (SPEC-0780).

##### profile.ditch?

\{ `depth`: `number`; `offset`: `number`; `width`: `number`; \} = `...`

Valeta de seção cosseno centrada a `offset` m da borda, com `width` m de boca e `depth` m de fundo.

##### profile.ditch.depth

`number` = `...`

##### profile.ditch.offset

`number` = `...`

##### profile.ditch.width

`number` = `...`

##### profile.shoulder?

\{ `slope`: `number`; `width`: `number`; \} = `...`

Acostamento: faixa de `width` m que cai `slope` por metro (substitui o platô mínimo da moldagem).

##### profile.shoulder.slope

`number` = `...`

##### profile.shoulder.width

`number` = `...`

##### rapierBody?

\{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \} = `rapierBodySchema`

Marca como **corpo rígido do Rapier** (física dinâmica 3D — cai/empilha/empurra). Ver [RapierBodyConfig](../type-aliases/RapierBodyConfig.md).

##### rapierBody.bodyType?

`"dynamic"` \| `"fixed"` \| `"kinematic"` = `...`

##### rapierBody.friction?

`number` = `...`

##### rapierBody.isSensor?

`boolean` = `...`

##### rapierBody.restitution?

`number` = `...`

##### rapierBody.shape?

\{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \} = `...`

##### receiveShadow?

`boolean` = `...`

##### roughness?

`number` = `...`

Rugosidade da pista (multiplica o G do ARM quando houver). Default 0.95.

##### scripts?

`object`[] = `...`

**Scripts anexados** (estilo MonoBehaviour — ADR-0085): comportamentos por nome
registrado + valores dos campos. O [ScriptHostSystem](../classes/ScriptHostSystem.md) roda no Play; o Inspector
adiciona/edita ("Adicionar Componente → Script"). Overlay `data.scripts[id]` vence.

##### smooth?

`number` = `...`

Janela da média móvel do greide (m). Default 12.

##### steps?

`number` = `...`

Amostras por 90° de curva. Default 16.

##### talude?

`number` = `...`

Talude por lado (m): rampa do platô até o terreno original. Default [ROAD\_DEFAULT\_TALUDE](../variables/ROAD_DEFAULT_TALUDE.md).

##### texture?

`string` = `...`

Textura tileável da pista (caminho do projeto). Ausente = só cor.

##### tile?

`number` = `...`

Metros de pista por repetição da textura. Default 8.

##### transform?

\{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \} = `transformSchema`

##### transform.position?

\[`number`, `number`, `number`\] = `...`

##### transform.rotation?

\[`number`, `number`, `number`\] = `...`

##### transform.scale?

`number` \| \[`number`, `number`, `number`\] = `...`

##### type

`"road"` = `...`

##### uvAcross?

`"width"` \| `"meters"` = `...`

U na largura: `'width'` (default, 0..1) ou `'meters'` (deslocamento lateral em m / `tile`).

##### vehicle?

\{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \} = `vehicleSchema`

Config do **veículo** (motor/freio/suspensão/centro de massa) — editável no Inspector. Ver ADR-0081.

##### vehicle.centerOfMass?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

Centro de massa: y = altura (BAIXO = estável, não capota), z = frente/trás.

##### vehicle.centerOfMass.x?

`number` = `...`

##### vehicle.centerOfMass.y?

`number` = `...`

##### vehicle.centerOfMass.z?

`number` = `...`

##### vehicle.chassisHalfExtents?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

##### vehicle.chassisHalfExtents.x?

`number` = `...`

##### vehicle.chassisHalfExtents.y?

`number` = `...`

##### vehicle.chassisHalfExtents.z?

`number` = `...`

##### vehicle.chassisOffset?

\{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \} = `...`

Posição da caixa do chassi (collider) relativa à origem.

##### vehicle.chassisOffset.x?

`number` = `...`

##### vehicle.chassisOffset.y?

`number` = `...`

##### vehicle.chassisOffset.z?

`number` = `...`

##### vehicle.engineForce?

`number` = `...`

##### vehicle.engineLayers?

\{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \} = `...`

Áudio do motor em CAMADAS (crossfade on/off × faixas de RPM) — som realista.
Cada slot é um caminho de áudio (loop). Tem prioridade sobre `engineSound`.

##### vehicle.engineLayers.offHigh?

`string` = `...`

##### vehicle.engineLayers.offLow?

`string` = `...`

##### vehicle.engineLayers.offMid?

`string` = `...`

##### vehicle.engineLayers.offVeryHigh?

`string` = `...`

##### vehicle.engineLayers.onHigh?

`string` = `...`

##### vehicle.engineLayers.onLow?

`string` = `...`

##### vehicle.engineLayers.onMid?

`string` = `...`

##### vehicle.engineSound?

`string` = `...`

Caminho do áudio do MOTOR (loop único — fallback simples). Ver [EngineSound](../classes/EngineSound.md).

##### vehicle.frictionSlip?

`number` = `...`

##### vehicle.handbrakeForce?

`number` = `...`

##### vehicle.mass?

`number` = `...`

##### vehicle.maxBrake?

`number` = `...`

##### vehicle.maxReverseSpeed?

`number` = `...`

##### vehicle.maxSpeed?

`number` = `...`

Velocidade no fim do velocímetro (km/h).

##### vehicle.maxSteer?

`number` = `...`

##### vehicle.maxSuspensionTravel?

`number` = `...`

##### vehicle.reverseForce?

`number` = `...`

##### vehicle.rollingResistance?

`number` = `...`

##### vehicle.steerSmooth?

`number` = `...`

##### vehicle.suspensionCompression?

`number` = `...`

##### vehicle.suspensionRelaxation?

`number` = `...`

##### vehicle.suspensionRestLength?

`number` = `...`

Altura/curso de repouso da suspensão.

##### vehicle.suspensionStiffness?

`number` = `...`

Sensibilidade da suspensão (rigidez).

##### vehicle.throttleSmooth?

`number` = `...`

##### vehicle.wheelSpinRate?

`number` = `...`

##### vehicle.yawInertiaScale?

`number` = `...`

Escala da inércia de curva (yaw): <1 = vira mais fácil/ágil; 1 = físico.

##### visible?

`boolean` = `...`

`false` = mesh não renderizado (invisível), mas ainda presente na física/raycast.

##### width?

`number` = `...`

Largura total da pista (m). Default [ROAD\_DEFAULT\_WIDTH](../variables/ROAD_DEFAULT_WIDTH.md).

## Returns

`Promise`\<`Object3D`\<`Object3DEventMap`\> \| `null`\>

O `Object3D` criado, ou `null` se o tipo for desconhecido.
