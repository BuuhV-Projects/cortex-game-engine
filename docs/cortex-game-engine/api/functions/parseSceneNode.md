[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / parseSceneNode

# Function: parseSceneNode()

> **parseSceneNode**(`raw`): \{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `dynamic?`: `boolean`; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `scripts?`: `object`[]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"model"`; `url`: `string`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \} \| \{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `dynamic?`: `boolean`; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `metalness?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `shape`: `"box"` \| `"cylinder"` \| `"plane"` \| `"sphere"`; `size?`: `number` \| \[`number`, `number`, `number`\]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"primitive"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \} \| \{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `dynamic?`: `boolean`; `faces?`: `number`[][]; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `metalness?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `positions?`: \[`number`, `number`, `number`\][]; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `shape?`: \{ `kind`: `"cylinder"` \| `"plane"` \| `"sphere"` \| `"cube"` \| `"cone"` \| `"stairs"` \| `"ramp"` \| `"arch"` \| `"wallOpening"`; `params?`: `Record`\<`string`, `number`\>; \}; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"mesh"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \} \| \{ `castShadow?`: `boolean`; `color?`: `string` \| `number`; `groundColor?`: `string` \| `number`; `id`: `string`; `intensity?`: `number`; `light`: `"directional"` \| `"hemisphere"` \| `"ambient"`; `position?`: \[`number`, `number`, `number`\]; `type`: `"light"`; \} \| \{ `blending?`: `"normal"` \| `"additive"`; `burst?`: `number`; `color?`: `string` \| `number`; `direction?`: \[`number`, `number`, `number`\]; `drag?`: `number`; `gravity?`: `number`; `id`: `string`; `life?`: `number` \| \[`number`, `number`\]; `loop?`: `boolean`; `max?`: `number`; `opacity?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `rate?`: `number`; `size?`: `number` \| \[`number`, `number`\]; `speed?`: `number` \| \[`number`, `number`\]; `spin?`: `number` \| \[`number`, `number`\]; `spread?`: `number`; `texture?`: `string`; `type`: `"particles"`; \} \| \{ `causticsIntensity?`: `number`; `causticsUrl?`: `string`; `color?`: `string` \| `number`; `flowSpeed?`: \[`number`, `number`\]; `foamStrength?`: `number`; `foamWidth?`: `number`; `follow?`: `boolean`; `id`: `string`; `repeat?`: `number`; `segments?`: `number`; `size?`: `number`; `style?`: `"simple"` \| `"cartoon"`; `type`: `"water"`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `y?`: `number`; \} \| \{ `distance?`: `number`; `height?`: `number`; `id`: `string`; `image`: `string`; `parallax?`: `number`; `type`: `"background"`; `widthFactor?`: `number`; \} \| \{ `alphaTest?`: `number`; `animations?`: `Record`\<`string`, \{ `fps?`: `number`; `frames`: `number`[]; `loop?`: `boolean`; \}\>; `columns?`: `number`; `frameHeight?`: `number`; `frameWidth?`: `number`; `height?`: `number`; `id`: `string`; `initial?`: `string`; `pixelated?`: `boolean`; `pixelsPerUnit?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `rows?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"sprite"`; `url`: `string`; `width?`: `number`; \} \| \{ `color?`: `string` \| `number`; `heights?`: `number`[] \| `Float32Array`\<`ArrayBufferLike`\> \| `Float64Array`\<`ArrayBufferLike`\>; `id`: `string`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `resolution?`: `number`; `size?`: `number` \| \[`number`, `number`\]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"terrain"`; \} \| \{ `capacity?`: `number`; `castShadow?`: `boolean`; `collide?`: `boolean`; `cull?`: \{ `distance`: `number`; `fade?`: `number`; `near?`: `number`; \}; `id`: `string`; `instances?`: `number`[]; `kind?`: `"tree"` \| `"grass"`; `model?`: `string`; `receiveShadow?`: `boolean`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"vegetation"`; \} \| \{ `height?`: `number`; `id`: `string`; `image?`: `string`; `opacity?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `size?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"underlay"`; \} \| \{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `armTexture?`: `string`; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `bridge?`: \[`number`, `number`\][]; `bridgeParts?`: \{ `deck?`: `string`; `pillar?`: `string`; `pillarEvery?`: `number`; `rail?`: `string`; `scale?`: `number`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `clearance?`: `number`; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `drivable?`: `boolean`; `dynamic?`: `boolean`; `fog?`: `boolean`; `grade?`: `"points"` \| `"terrain"`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `maxSlope?`: `number`; `normalScale?`: `number`; `normalTexture?`: `string`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `points`: \[`number`, `number`, `number`\][]; `profile?`: \{ `ditch?`: \{ `depth`: `number`; `offset`: `number`; `width`: `number`; \}; `shoulder?`: \{ `slope`: `number`; `width`: `number`; \}; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `smooth?`: `number`; `steps?`: `number`; `talude?`: `number`; `texture?`: `string`; `tile?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"road"`; `uvAcross?`: `"width"` \| `"meters"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; `width?`: `number`; \} \| `null`

Defined in: [src/scene/SceneDefinition.ts:392](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/SceneDefinition.ts#L392)

Valida um único [SceneNode](../type-aliases/SceneNode.md) (ex.: nó adicionado pelo editor na overlay).

## Parameters

### raw

`unknown`

## Returns

### Type Literal

\{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `dynamic?`: `boolean`; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `scripts?`: `object`[]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"model"`; `url`: `string`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \}

#### animation?

> `optional` **animation?**: `object` = `animationSchema`

Animação do modelo `.glb` (clipe a tocar, loop, velocidade). Ver [SceneAnimator](../classes/SceneAnimator.md).

##### animation.autoplay?

> `optional` **autoplay?**: `boolean`

##### animation.clip?

> `optional` **clip?**: `string`

##### animation.loop?

> `optional` **loop?**: `boolean`

##### animation.speed?

> `optional` **speed?**: `number`

#### animations?

> `optional` **animations?**: `Record`\<`string`, `string`\>

**Mapa ação→clipe do player** (`{ idle, walk, run, jump, fall, ... }`) — quando o
nó é `player`, o [PlatformerAnimationSystem](../classes/PlatformerAnimationSystem.md) toca a animação certa por
estado. Ausentes são auto-mapeados pelos nomes dos clipes. Ver
[PlayerAnimatorComponent](../classes/PlayerAnimatorComponent.md).

#### attach?

> `optional` **attach?**: `object` = `attachSchema`

Encaixe por socket no lugar de coordenadas (ver attachSchema; ADR-0053).

##### attach.socket

> **socket**: `string`

Socket PRÓPRIO (nome de âncora no `kit.json` deste asset).

##### attach.to

> **to**: `string`

`id` do nó alvo na cena.

##### attach.toSocket

> **toSocket**: `string`

Socket do ALVO (nome de âncora no `kit.json` do asset do alvo).

#### castShadow?

> `optional` **castShadow?**: `boolean`

#### character?

> `optional` **character?**: `object` = `characterSchema`

Marca como **Character** (cápsula + gravidade + pulo + step, estilo UPBGE). Ver [CharacterConfig](../type-aliases/CharacterConfig.md).

##### character.fallSpeedMax?

> `optional` **fallSpeedMax?**: `number`

##### character.gravity?

> `optional` **gravity?**: `number`

##### character.groundY?

> `optional` **groundY?**: `number`

Piso plano de fallback (se não houver geometria embaixo). Default `0`. O chão principal é colisão real.

##### character.height?

> `optional` **height?**: `number`

##### character.jumpForce?

> `optional` **jumpForce?**: `number`

##### character.maxJumps?

> `optional` **maxJumps?**: `number`

##### character.radius?

> `optional` **radius?**: `number`

##### character.stepHeight?

> `optional` **stepHeight?**: `number`

#### collider?

> `optional` **collider?**: `object` = `colliderSchema`

Collider 2D (plataformer): vira sólido/plataforma.

##### collider.height?

> `optional` **height?**: `number`

##### collider.offsetX?

> `optional` **offsetX?**: `number`

##### collider.offsetY?

> `optional` **offsetY?**: `number`

##### collider.oneWay?

> `optional` **oneWay?**: `boolean`

##### collider.points?

> `optional` **points?**: \[`number`, `number`\][]

Perfil do chão (LOCAL, ordenado por X) quando `shape` é `heightfield`.

##### collider.shape?

> `optional` **shape?**: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`

##### collider.solid?

> `optional` **solid?**: `boolean`

##### collider.width?

> `optional` **width?**: `number`

#### dynamic?

> `optional` **dynamic?**: `boolean`

`true` = o nó (e a subárvore) fica FORA da fusão estática do host nativo (SPEC-0799) e continua na cena com o
nome do id: para o que o jogo procura pelo nome, mexe ou usa como parede de raycast depois do build. Omitido = o
nó estático entra na fusão (o normal).

#### fog?

> `optional` **fog?**: `boolean`

`false` = a névoa da cena (`fog`) NÃO tinge este objeto.

A névoa é global e some com tudo que está longe — inclusive com o que está
longe **de propósito**: um planeta, uma montanha ou um marco de horizonte
cuja função é justamente ser lido à distância. Isentá-los devolve a cor
própria da peça sem abrir mão da profundidade no resto da cena.

Omitido = o objeto recebe a névoa (o comportamento normal).

#### id

> **id**: `string`

Identificador único — chave pra overlay/editor e `Object3D.name`.

#### material?

> `optional` **material?**: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \} = `materialSchema`

Material/shader por objeto (standard/unlit/toon). Ver [applyMaterial](applyMaterial.md).

#### matte?

> `optional` **matte?**: `boolean`

Materiais foscos (mata o brilho PBR → look cartoon). Ver [setMatte](setMatte.md).

#### place?

> `optional` **place?**: `object` = `placeSchema`

##### place.rotY?

> `optional` **rotY?**: `number`

##### place.scale?

> `optional` **scale?**: `number`

##### place.x?

> `optional` **x?**: `number`

##### place.y?

> `optional` **y?**: `number`

##### place.z?

> `optional` **z?**: `number`

#### player?

> `optional` **player?**: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \} = `playerSchema`

Marca como player (controller + corpo + alvo da câmera).

#### rapierBody?

> `optional` **rapierBody?**: `object` = `rapierBodySchema`

Marca como **corpo rígido do Rapier** (física dinâmica 3D — cai/empilha/empurra). Ver [RapierBodyConfig](../type-aliases/RapierBodyConfig.md).

##### rapierBody.bodyType?

> `optional` **bodyType?**: `"dynamic"` \| `"fixed"` \| `"kinematic"`

##### rapierBody.friction?

> `optional` **friction?**: `number`

##### rapierBody.isSensor?

> `optional` **isSensor?**: `boolean`

##### rapierBody.restitution?

> `optional` **restitution?**: `number`

##### rapierBody.shape?

> `optional` **shape?**: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}

#### receiveShadow?

> `optional` **receiveShadow?**: `boolean`

#### scripts?

> `optional` **scripts?**: `object`[]

**Scripts anexados** (estilo MonoBehaviour — ADR-0085): comportamentos por nome
registrado + valores dos campos. O [ScriptHostSystem](../classes/ScriptHostSystem.md) roda no Play; o Inspector
adiciona/edita ("Adicionar Componente → Script"). Overlay `data.scripts[id]` vence.

#### transform?

> `optional` **transform?**: `object` = `transformSchema`

##### transform.position?

> `optional` **position?**: \[`number`, `number`, `number`\]

##### transform.rotation?

> `optional` **rotation?**: \[`number`, `number`, `number`\]

##### transform.scale?

> `optional` **scale?**: `number` \| \[`number`, `number`, `number`\]

#### type

> **type**: `"model"`

#### url

> **url**: `string`

#### vehicle?

> `optional` **vehicle?**: `object` = `vehicleSchema`

Config do **veículo** (motor/freio/suspensão/centro de massa) — editável no Inspector. Ver ADR-0081.

##### vehicle.centerOfMass?

> `optional` **centerOfMass?**: `object`

Centro de massa: y = altura (BAIXO = estável, não capota), z = frente/trás.

##### vehicle.centerOfMass.x?

> `optional` **x?**: `number`

##### vehicle.centerOfMass.y?

> `optional` **y?**: `number`

##### vehicle.centerOfMass.z?

> `optional` **z?**: `number`

##### vehicle.chassisHalfExtents?

> `optional` **chassisHalfExtents?**: `object`

##### vehicle.chassisHalfExtents.x?

> `optional` **x?**: `number`

##### vehicle.chassisHalfExtents.y?

> `optional` **y?**: `number`

##### vehicle.chassisHalfExtents.z?

> `optional` **z?**: `number`

##### vehicle.chassisOffset?

> `optional` **chassisOffset?**: `object`

Posição da caixa do chassi (collider) relativa à origem.

##### vehicle.chassisOffset.x?

> `optional` **x?**: `number`

##### vehicle.chassisOffset.y?

> `optional` **y?**: `number`

##### vehicle.chassisOffset.z?

> `optional` **z?**: `number`

##### vehicle.engineForce?

> `optional` **engineForce?**: `number`

##### vehicle.engineLayers?

> `optional` **engineLayers?**: `object`

Áudio do motor em CAMADAS (crossfade on/off × faixas de RPM) — som realista.
Cada slot é um caminho de áudio (loop). Tem prioridade sobre `engineSound`.

##### vehicle.engineLayers.offHigh?

> `optional` **offHigh?**: `string`

##### vehicle.engineLayers.offLow?

> `optional` **offLow?**: `string`

##### vehicle.engineLayers.offMid?

> `optional` **offMid?**: `string`

##### vehicle.engineLayers.offVeryHigh?

> `optional` **offVeryHigh?**: `string`

##### vehicle.engineLayers.onHigh?

> `optional` **onHigh?**: `string`

##### vehicle.engineLayers.onLow?

> `optional` **onLow?**: `string`

##### vehicle.engineLayers.onMid?

> `optional` **onMid?**: `string`

##### vehicle.engineSound?

> `optional` **engineSound?**: `string`

Caminho do áudio do MOTOR (loop único — fallback simples). Ver [EngineSound](../classes/EngineSound.md).

##### vehicle.frictionSlip?

> `optional` **frictionSlip?**: `number`

##### vehicle.handbrakeForce?

> `optional` **handbrakeForce?**: `number`

##### vehicle.mass?

> `optional` **mass?**: `number`

##### vehicle.maxBrake?

> `optional` **maxBrake?**: `number`

##### vehicle.maxReverseSpeed?

> `optional` **maxReverseSpeed?**: `number`

##### vehicle.maxSpeed?

> `optional` **maxSpeed?**: `number`

Velocidade no fim do velocímetro (km/h).

##### vehicle.maxSteer?

> `optional` **maxSteer?**: `number`

##### vehicle.maxSuspensionTravel?

> `optional` **maxSuspensionTravel?**: `number`

##### vehicle.reverseForce?

> `optional` **reverseForce?**: `number`

##### vehicle.rollingResistance?

> `optional` **rollingResistance?**: `number`

##### vehicle.steerSmooth?

> `optional` **steerSmooth?**: `number`

##### vehicle.suspensionCompression?

> `optional` **suspensionCompression?**: `number`

##### vehicle.suspensionRelaxation?

> `optional` **suspensionRelaxation?**: `number`

##### vehicle.suspensionRestLength?

> `optional` **suspensionRestLength?**: `number`

Altura/curso de repouso da suspensão.

##### vehicle.suspensionStiffness?

> `optional` **suspensionStiffness?**: `number`

Sensibilidade da suspensão (rigidez).

##### vehicle.throttleSmooth?

> `optional` **throttleSmooth?**: `number`

##### vehicle.wheelSpinRate?

> `optional` **wheelSpinRate?**: `number`

##### vehicle.yawInertiaScale?

> `optional` **yawInertiaScale?**: `number`

Escala da inércia de curva (yaw): <1 = vira mais fácil/ágil; 1 = físico.

#### visible?

> `optional` **visible?**: `boolean`

`false` = mesh não renderizado (invisível), mas ainda presente na física/raycast.

***

### Type Literal

\{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `dynamic?`: `boolean`; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `metalness?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `shape`: `"box"` \| `"cylinder"` \| `"plane"` \| `"sphere"`; `size?`: `number` \| \[`number`, `number`, `number`\]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"primitive"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \}

#### animation?

> `optional` **animation?**: `object` = `animationSchema`

Animação do modelo `.glb` (clipe a tocar, loop, velocidade). Ver [SceneAnimator](../classes/SceneAnimator.md).

##### animation.autoplay?

> `optional` **autoplay?**: `boolean`

##### animation.clip?

> `optional` **clip?**: `string`

##### animation.loop?

> `optional` **loop?**: `boolean`

##### animation.speed?

> `optional` **speed?**: `number`

#### animations?

> `optional` **animations?**: `Record`\<`string`, `string`\>

**Mapa ação→clipe do player** (`{ idle, walk, run, jump, fall, ... }`) — quando o
nó é `player`, o [PlatformerAnimationSystem](../classes/PlatformerAnimationSystem.md) toca a animação certa por
estado. Ausentes são auto-mapeados pelos nomes dos clipes. Ver
[PlayerAnimatorComponent](../classes/PlayerAnimatorComponent.md).

#### attach?

> `optional` **attach?**: `object` = `attachSchema`

Encaixe por socket no lugar de coordenadas (ver attachSchema; ADR-0053).

##### attach.socket

> **socket**: `string`

Socket PRÓPRIO (nome de âncora no `kit.json` deste asset).

##### attach.to

> **to**: `string`

`id` do nó alvo na cena.

##### attach.toSocket

> **toSocket**: `string`

Socket do ALVO (nome de âncora no `kit.json` do asset do alvo).

#### castShadow?

> `optional` **castShadow?**: `boolean`

#### character?

> `optional` **character?**: `object` = `characterSchema`

Marca como **Character** (cápsula + gravidade + pulo + step, estilo UPBGE). Ver [CharacterConfig](../type-aliases/CharacterConfig.md).

##### character.fallSpeedMax?

> `optional` **fallSpeedMax?**: `number`

##### character.gravity?

> `optional` **gravity?**: `number`

##### character.groundY?

> `optional` **groundY?**: `number`

Piso plano de fallback (se não houver geometria embaixo). Default `0`. O chão principal é colisão real.

##### character.height?

> `optional` **height?**: `number`

##### character.jumpForce?

> `optional` **jumpForce?**: `number`

##### character.maxJumps?

> `optional` **maxJumps?**: `number`

##### character.radius?

> `optional` **radius?**: `number`

##### character.stepHeight?

> `optional` **stepHeight?**: `number`

#### collider?

> `optional` **collider?**: `object` = `colliderSchema`

Collider 2D (plataformer): vira sólido/plataforma.

##### collider.height?

> `optional` **height?**: `number`

##### collider.offsetX?

> `optional` **offsetX?**: `number`

##### collider.offsetY?

> `optional` **offsetY?**: `number`

##### collider.oneWay?

> `optional` **oneWay?**: `boolean`

##### collider.points?

> `optional` **points?**: \[`number`, `number`\][]

Perfil do chão (LOCAL, ordenado por X) quando `shape` é `heightfield`.

##### collider.shape?

> `optional` **shape?**: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`

##### collider.solid?

> `optional` **solid?**: `boolean`

##### collider.width?

> `optional` **width?**: `number`

#### color?

> `optional` **color?**: `string` \| `number`

#### dynamic?

> `optional` **dynamic?**: `boolean`

`true` = o nó (e a subárvore) fica FORA da fusão estática do host nativo (SPEC-0799) e continua na cena com o
nome do id: para o que o jogo procura pelo nome, mexe ou usa como parede de raycast depois do build. Omitido = o
nó estático entra na fusão (o normal).

#### fog?

> `optional` **fog?**: `boolean`

`false` = a névoa da cena (`fog`) NÃO tinge este objeto.

A névoa é global e some com tudo que está longe — inclusive com o que está
longe **de propósito**: um planeta, uma montanha ou um marco de horizonte
cuja função é justamente ser lido à distância. Isentá-los devolve a cor
própria da peça sem abrir mão da profundidade no resto da cena.

Omitido = o objeto recebe a névoa (o comportamento normal).

#### id

> **id**: `string`

Identificador único — chave pra overlay/editor e `Object3D.name`.

#### material?

> `optional` **material?**: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \} = `materialSchema`

Material/shader por objeto (standard/unlit/toon). Ver [applyMaterial](applyMaterial.md).

#### matte?

> `optional` **matte?**: `boolean`

Materiais foscos (mata o brilho PBR → look cartoon). Ver [setMatte](setMatte.md).

#### metalness?

> `optional` **metalness?**: `number`

#### place?

> `optional` **place?**: `object` = `placeSchema`

##### place.rotY?

> `optional` **rotY?**: `number`

##### place.scale?

> `optional` **scale?**: `number`

##### place.x?

> `optional` **x?**: `number`

##### place.y?

> `optional` **y?**: `number`

##### place.z?

> `optional` **z?**: `number`

#### player?

> `optional` **player?**: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \} = `playerSchema`

Marca como player (controller + corpo + alvo da câmera).

#### rapierBody?

> `optional` **rapierBody?**: `object` = `rapierBodySchema`

Marca como **corpo rígido do Rapier** (física dinâmica 3D — cai/empilha/empurra). Ver [RapierBodyConfig](../type-aliases/RapierBodyConfig.md).

##### rapierBody.bodyType?

> `optional` **bodyType?**: `"dynamic"` \| `"fixed"` \| `"kinematic"`

##### rapierBody.friction?

> `optional` **friction?**: `number`

##### rapierBody.isSensor?

> `optional` **isSensor?**: `boolean`

##### rapierBody.restitution?

> `optional` **restitution?**: `number`

##### rapierBody.shape?

> `optional` **shape?**: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}

#### receiveShadow?

> `optional` **receiveShadow?**: `boolean`

#### roughness?

> `optional` **roughness?**: `number`

#### scripts?

> `optional` **scripts?**: `object`[]

**Scripts anexados** (estilo MonoBehaviour — ADR-0085): comportamentos por nome
registrado + valores dos campos. O [ScriptHostSystem](../classes/ScriptHostSystem.md) roda no Play; o Inspector
adiciona/edita ("Adicionar Componente → Script"). Overlay `data.scripts[id]` vence.

#### shape

> **shape**: `"box"` \| `"cylinder"` \| `"plane"` \| `"sphere"`

#### size?

> `optional` **size?**: `number` \| \[`number`, `number`, `number`\]

#### transform?

> `optional` **transform?**: `object` = `transformSchema`

##### transform.position?

> `optional` **position?**: \[`number`, `number`, `number`\]

##### transform.rotation?

> `optional` **rotation?**: \[`number`, `number`, `number`\]

##### transform.scale?

> `optional` **scale?**: `number` \| \[`number`, `number`, `number`\]

#### type

> **type**: `"primitive"`

#### vehicle?

> `optional` **vehicle?**: `object` = `vehicleSchema`

Config do **veículo** (motor/freio/suspensão/centro de massa) — editável no Inspector. Ver ADR-0081.

##### vehicle.centerOfMass?

> `optional` **centerOfMass?**: `object`

Centro de massa: y = altura (BAIXO = estável, não capota), z = frente/trás.

##### vehicle.centerOfMass.x?

> `optional` **x?**: `number`

##### vehicle.centerOfMass.y?

> `optional` **y?**: `number`

##### vehicle.centerOfMass.z?

> `optional` **z?**: `number`

##### vehicle.chassisHalfExtents?

> `optional` **chassisHalfExtents?**: `object`

##### vehicle.chassisHalfExtents.x?

> `optional` **x?**: `number`

##### vehicle.chassisHalfExtents.y?

> `optional` **y?**: `number`

##### vehicle.chassisHalfExtents.z?

> `optional` **z?**: `number`

##### vehicle.chassisOffset?

> `optional` **chassisOffset?**: `object`

Posição da caixa do chassi (collider) relativa à origem.

##### vehicle.chassisOffset.x?

> `optional` **x?**: `number`

##### vehicle.chassisOffset.y?

> `optional` **y?**: `number`

##### vehicle.chassisOffset.z?

> `optional` **z?**: `number`

##### vehicle.engineForce?

> `optional` **engineForce?**: `number`

##### vehicle.engineLayers?

> `optional` **engineLayers?**: `object`

Áudio do motor em CAMADAS (crossfade on/off × faixas de RPM) — som realista.
Cada slot é um caminho de áudio (loop). Tem prioridade sobre `engineSound`.

##### vehicle.engineLayers.offHigh?

> `optional` **offHigh?**: `string`

##### vehicle.engineLayers.offLow?

> `optional` **offLow?**: `string`

##### vehicle.engineLayers.offMid?

> `optional` **offMid?**: `string`

##### vehicle.engineLayers.offVeryHigh?

> `optional` **offVeryHigh?**: `string`

##### vehicle.engineLayers.onHigh?

> `optional` **onHigh?**: `string`

##### vehicle.engineLayers.onLow?

> `optional` **onLow?**: `string`

##### vehicle.engineLayers.onMid?

> `optional` **onMid?**: `string`

##### vehicle.engineSound?

> `optional` **engineSound?**: `string`

Caminho do áudio do MOTOR (loop único — fallback simples). Ver [EngineSound](../classes/EngineSound.md).

##### vehicle.frictionSlip?

> `optional` **frictionSlip?**: `number`

##### vehicle.handbrakeForce?

> `optional` **handbrakeForce?**: `number`

##### vehicle.mass?

> `optional` **mass?**: `number`

##### vehicle.maxBrake?

> `optional` **maxBrake?**: `number`

##### vehicle.maxReverseSpeed?

> `optional` **maxReverseSpeed?**: `number`

##### vehicle.maxSpeed?

> `optional` **maxSpeed?**: `number`

Velocidade no fim do velocímetro (km/h).

##### vehicle.maxSteer?

> `optional` **maxSteer?**: `number`

##### vehicle.maxSuspensionTravel?

> `optional` **maxSuspensionTravel?**: `number`

##### vehicle.reverseForce?

> `optional` **reverseForce?**: `number`

##### vehicle.rollingResistance?

> `optional` **rollingResistance?**: `number`

##### vehicle.steerSmooth?

> `optional` **steerSmooth?**: `number`

##### vehicle.suspensionCompression?

> `optional` **suspensionCompression?**: `number`

##### vehicle.suspensionRelaxation?

> `optional` **suspensionRelaxation?**: `number`

##### vehicle.suspensionRestLength?

> `optional` **suspensionRestLength?**: `number`

Altura/curso de repouso da suspensão.

##### vehicle.suspensionStiffness?

> `optional` **suspensionStiffness?**: `number`

Sensibilidade da suspensão (rigidez).

##### vehicle.throttleSmooth?

> `optional` **throttleSmooth?**: `number`

##### vehicle.wheelSpinRate?

> `optional` **wheelSpinRate?**: `number`

##### vehicle.yawInertiaScale?

> `optional` **yawInertiaScale?**: `number`

Escala da inércia de curva (yaw): <1 = vira mais fácil/ágil; 1 = físico.

#### visible?

> `optional` **visible?**: `boolean`

`false` = mesh não renderizado (invisível), mas ainda presente na física/raycast.

***

### Type Literal

\{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `dynamic?`: `boolean`; `faces?`: `number`[][]; `fog?`: `boolean`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `metalness?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `positions?`: \[`number`, `number`, `number`\][]; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `shape?`: \{ `kind`: `"cylinder"` \| `"plane"` \| `"sphere"` \| `"cube"` \| `"cone"` \| `"stairs"` \| `"ramp"` \| `"arch"` \| `"wallOpening"`; `params?`: `Record`\<`string`, `number`\>; \}; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"mesh"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; \}

#### animation?

> `optional` **animation?**: `object` = `animationSchema`

Animação do modelo `.glb` (clipe a tocar, loop, velocidade). Ver [SceneAnimator](../classes/SceneAnimator.md).

##### animation.autoplay?

> `optional` **autoplay?**: `boolean`

##### animation.clip?

> `optional` **clip?**: `string`

##### animation.loop?

> `optional` **loop?**: `boolean`

##### animation.speed?

> `optional` **speed?**: `number`

#### animations?

> `optional` **animations?**: `Record`\<`string`, `string`\>

**Mapa ação→clipe do player** (`{ idle, walk, run, jump, fall, ... }`) — quando o
nó é `player`, o [PlatformerAnimationSystem](../classes/PlatformerAnimationSystem.md) toca a animação certa por
estado. Ausentes são auto-mapeados pelos nomes dos clipes. Ver
[PlayerAnimatorComponent](../classes/PlayerAnimatorComponent.md).

#### attach?

> `optional` **attach?**: `object` = `attachSchema`

Encaixe por socket no lugar de coordenadas (ver attachSchema; ADR-0053).

##### attach.socket

> **socket**: `string`

Socket PRÓPRIO (nome de âncora no `kit.json` deste asset).

##### attach.to

> **to**: `string`

`id` do nó alvo na cena.

##### attach.toSocket

> **toSocket**: `string`

Socket do ALVO (nome de âncora no `kit.json` do asset do alvo).

#### castShadow?

> `optional` **castShadow?**: `boolean`

#### character?

> `optional` **character?**: `object` = `characterSchema`

Marca como **Character** (cápsula + gravidade + pulo + step, estilo UPBGE). Ver [CharacterConfig](../type-aliases/CharacterConfig.md).

##### character.fallSpeedMax?

> `optional` **fallSpeedMax?**: `number`

##### character.gravity?

> `optional` **gravity?**: `number`

##### character.groundY?

> `optional` **groundY?**: `number`

Piso plano de fallback (se não houver geometria embaixo). Default `0`. O chão principal é colisão real.

##### character.height?

> `optional` **height?**: `number`

##### character.jumpForce?

> `optional` **jumpForce?**: `number`

##### character.maxJumps?

> `optional` **maxJumps?**: `number`

##### character.radius?

> `optional` **radius?**: `number`

##### character.stepHeight?

> `optional` **stepHeight?**: `number`

#### collider?

> `optional` **collider?**: `object` = `colliderSchema`

Collider 2D (plataformer): vira sólido/plataforma.

##### collider.height?

> `optional` **height?**: `number`

##### collider.offsetX?

> `optional` **offsetX?**: `number`

##### collider.offsetY?

> `optional` **offsetY?**: `number`

##### collider.oneWay?

> `optional` **oneWay?**: `boolean`

##### collider.points?

> `optional` **points?**: \[`number`, `number`\][]

Perfil do chão (LOCAL, ordenado por X) quando `shape` é `heightfield`.

##### collider.shape?

> `optional` **shape?**: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`

##### collider.solid?

> `optional` **solid?**: `boolean`

##### collider.width?

> `optional` **width?**: `number`

#### color?

> `optional` **color?**: `string` \| `number`

#### dynamic?

> `optional` **dynamic?**: `boolean`

`true` = o nó (e a subárvore) fica FORA da fusão estática do host nativo (SPEC-0799) e continua na cena com o
nome do id: para o que o jogo procura pelo nome, mexe ou usa como parede de raycast depois do build. Omitido = o
nó estático entra na fusão (o normal).

#### faces?

> `optional` **faces?**: `number`[][]

Faces poligonais (índices em `positions`), em ordem CCW.

#### fog?

> `optional` **fog?**: `boolean`

`false` = a névoa da cena (`fog`) NÃO tinge este objeto.

A névoa é global e some com tudo que está longe — inclusive com o que está
longe **de propósito**: um planeta, uma montanha ou um marco de horizonte
cuja função é justamente ser lido à distância. Isentá-los devolve a cor
própria da peça sem abrir mão da profundidade no resto da cena.

Omitido = o objeto recebe a névoa (o comportamento normal).

#### id

> **id**: `string`

Identificador único — chave pra overlay/editor e `Object3D.name`.

#### material?

> `optional` **material?**: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \} = `materialSchema`

Material/shader por objeto (standard/unlit/toon). Ver [applyMaterial](applyMaterial.md).

#### matte?

> `optional` **matte?**: `boolean`

Materiais foscos (mata o brilho PBR → look cartoon). Ver [setMatte](setMatte.md).

#### metalness?

> `optional` **metalness?**: `number`

#### place?

> `optional` **place?**: `object` = `placeSchema`

##### place.rotY?

> `optional` **rotY?**: `number`

##### place.scale?

> `optional` **scale?**: `number`

##### place.x?

> `optional` **x?**: `number`

##### place.y?

> `optional` **y?**: `number`

##### place.z?

> `optional` **z?**: `number`

#### player?

> `optional` **player?**: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \} = `playerSchema`

Marca como player (controller + corpo + alvo da câmera).

#### positions?

> `optional` **positions?**: \[`number`, `number`, `number`\][]

Vértices lógicos (malha freeform). Usado quando não há `shape`.

#### rapierBody?

> `optional` **rapierBody?**: `object` = `rapierBodySchema`

Marca como **corpo rígido do Rapier** (física dinâmica 3D — cai/empilha/empurra). Ver [RapierBodyConfig](../type-aliases/RapierBodyConfig.md).

##### rapierBody.bodyType?

> `optional` **bodyType?**: `"dynamic"` \| `"fixed"` \| `"kinematic"`

##### rapierBody.friction?

> `optional` **friction?**: `number`

##### rapierBody.isSensor?

> `optional` **isSensor?**: `boolean`

##### rapierBody.restitution?

> `optional` **restitution?**: `number`

##### rapierBody.shape?

> `optional` **shape?**: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}

#### receiveShadow?

> `optional` **receiveShadow?**: `boolean`

#### roughness?

> `optional` **roughness?**: `number`

#### scripts?

> `optional` **scripts?**: `object`[]

**Scripts anexados** (estilo MonoBehaviour — ADR-0085): comportamentos por nome
registrado + valores dos campos. O [ScriptHostSystem](../classes/ScriptHostSystem.md) roda no Play; o Inspector
adiciona/edita ("Adicionar Componente → Script"). Overlay `data.scripts[id]` vence.

#### shape?

> `optional` **shape?**: `object`

##### shape.kind

> **kind**: `"cylinder"` \| `"plane"` \| `"sphere"` \| `"cube"` \| `"cone"` \| `"stairs"` \| `"ramp"` \| `"arch"` \| `"wallOpening"`

##### shape.params?

> `optional` **params?**: `Record`\<`string`, `number`\>

#### transform?

> `optional` **transform?**: `object` = `transformSchema`

##### transform.position?

> `optional` **position?**: \[`number`, `number`, `number`\]

##### transform.rotation?

> `optional` **rotation?**: \[`number`, `number`, `number`\]

##### transform.scale?

> `optional` **scale?**: `number` \| \[`number`, `number`, `number`\]

#### type

> **type**: `"mesh"`

#### vehicle?

> `optional` **vehicle?**: `object` = `vehicleSchema`

Config do **veículo** (motor/freio/suspensão/centro de massa) — editável no Inspector. Ver ADR-0081.

##### vehicle.centerOfMass?

> `optional` **centerOfMass?**: `object`

Centro de massa: y = altura (BAIXO = estável, não capota), z = frente/trás.

##### vehicle.centerOfMass.x?

> `optional` **x?**: `number`

##### vehicle.centerOfMass.y?

> `optional` **y?**: `number`

##### vehicle.centerOfMass.z?

> `optional` **z?**: `number`

##### vehicle.chassisHalfExtents?

> `optional` **chassisHalfExtents?**: `object`

##### vehicle.chassisHalfExtents.x?

> `optional` **x?**: `number`

##### vehicle.chassisHalfExtents.y?

> `optional` **y?**: `number`

##### vehicle.chassisHalfExtents.z?

> `optional` **z?**: `number`

##### vehicle.chassisOffset?

> `optional` **chassisOffset?**: `object`

Posição da caixa do chassi (collider) relativa à origem.

##### vehicle.chassisOffset.x?

> `optional` **x?**: `number`

##### vehicle.chassisOffset.y?

> `optional` **y?**: `number`

##### vehicle.chassisOffset.z?

> `optional` **z?**: `number`

##### vehicle.engineForce?

> `optional` **engineForce?**: `number`

##### vehicle.engineLayers?

> `optional` **engineLayers?**: `object`

Áudio do motor em CAMADAS (crossfade on/off × faixas de RPM) — som realista.
Cada slot é um caminho de áudio (loop). Tem prioridade sobre `engineSound`.

##### vehicle.engineLayers.offHigh?

> `optional` **offHigh?**: `string`

##### vehicle.engineLayers.offLow?

> `optional` **offLow?**: `string`

##### vehicle.engineLayers.offMid?

> `optional` **offMid?**: `string`

##### vehicle.engineLayers.offVeryHigh?

> `optional` **offVeryHigh?**: `string`

##### vehicle.engineLayers.onHigh?

> `optional` **onHigh?**: `string`

##### vehicle.engineLayers.onLow?

> `optional` **onLow?**: `string`

##### vehicle.engineLayers.onMid?

> `optional` **onMid?**: `string`

##### vehicle.engineSound?

> `optional` **engineSound?**: `string`

Caminho do áudio do MOTOR (loop único — fallback simples). Ver [EngineSound](../classes/EngineSound.md).

##### vehicle.frictionSlip?

> `optional` **frictionSlip?**: `number`

##### vehicle.handbrakeForce?

> `optional` **handbrakeForce?**: `number`

##### vehicle.mass?

> `optional` **mass?**: `number`

##### vehicle.maxBrake?

> `optional` **maxBrake?**: `number`

##### vehicle.maxReverseSpeed?

> `optional` **maxReverseSpeed?**: `number`

##### vehicle.maxSpeed?

> `optional` **maxSpeed?**: `number`

Velocidade no fim do velocímetro (km/h).

##### vehicle.maxSteer?

> `optional` **maxSteer?**: `number`

##### vehicle.maxSuspensionTravel?

> `optional` **maxSuspensionTravel?**: `number`

##### vehicle.reverseForce?

> `optional` **reverseForce?**: `number`

##### vehicle.rollingResistance?

> `optional` **rollingResistance?**: `number`

##### vehicle.steerSmooth?

> `optional` **steerSmooth?**: `number`

##### vehicle.suspensionCompression?

> `optional` **suspensionCompression?**: `number`

##### vehicle.suspensionRelaxation?

> `optional` **suspensionRelaxation?**: `number`

##### vehicle.suspensionRestLength?

> `optional` **suspensionRestLength?**: `number`

Altura/curso de repouso da suspensão.

##### vehicle.suspensionStiffness?

> `optional` **suspensionStiffness?**: `number`

Sensibilidade da suspensão (rigidez).

##### vehicle.throttleSmooth?

> `optional` **throttleSmooth?**: `number`

##### vehicle.wheelSpinRate?

> `optional` **wheelSpinRate?**: `number`

##### vehicle.yawInertiaScale?

> `optional` **yawInertiaScale?**: `number`

Escala da inércia de curva (yaw): <1 = vira mais fácil/ágil; 1 = físico.

#### visible?

> `optional` **visible?**: `boolean`

`false` = mesh não renderizado (invisível), mas ainda presente na física/raycast.

***

### Type Literal

\{ `castShadow?`: `boolean`; `color?`: `string` \| `number`; `groundColor?`: `string` \| `number`; `id`: `string`; `intensity?`: `number`; `light`: `"directional"` \| `"hemisphere"` \| `"ambient"`; `position?`: \[`number`, `number`, `number`\]; `type`: `"light"`; \}

#### castShadow?

> `optional` **castShadow?**: `boolean`

#### color?

> `optional` **color?**: `string` \| `number`

#### groundColor?

> `optional` **groundColor?**: `string` \| `number`

Cor do chão (só `hemisphere`).

#### id

> **id**: `string`

#### intensity?

> `optional` **intensity?**: `number`

#### light

> **light**: `"directional"` \| `"hemisphere"` \| `"ambient"`

#### position?

> `optional` **position?**: \[`number`, `number`, `number`\]

#### type

> **type**: `"light"`

***

### Type Literal

\{ `blending?`: `"normal"` \| `"additive"`; `burst?`: `number`; `color?`: `string` \| `number`; `direction?`: \[`number`, `number`, `number`\]; `drag?`: `number`; `gravity?`: `number`; `id`: `string`; `life?`: `number` \| \[`number`, `number`\]; `loop?`: `boolean`; `max?`: `number`; `opacity?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `rate?`: `number`; `size?`: `number` \| \[`number`, `number`\]; `speed?`: `number` \| \[`number`, `number`\]; `spin?`: `number` \| \[`number`, `number`\]; `spread?`: `number`; `texture?`: `string`; `type`: `"particles"`; \}

#### blending?

> `optional` **blending?**: `"normal"` \| `"additive"`

#### burst?

> `optional` **burst?**: `number`

Emissão instantânea ao nascer. Default 0.

#### color?

> `optional` **color?**: `string` \| `number`

#### direction?

> `optional` **direction?**: \[`number`, `number`, `number`\]

#### drag?

> `optional` **drag?**: `number`

Fração da velocidade perdida por segundo. Default 0.

#### gravity?

> `optional` **gravity?**: `number`

Aceleração em Y (u/s²). Default 0.

#### id

> **id**: `string`

#### life?

> `optional` **life?**: `number` \| \[`number`, `number`\]

#### loop?

> `optional` **loop?**: `boolean`

`false` = solta uma leva e para (efeito de evento). Default true.

#### max?

> `optional` **max?**: `number`

Capacidade do pool (teto de partículas vivas). Default 128.

#### opacity?

> `optional` **opacity?**: `number`

#### place?

> `optional` **place?**: `object`

##### place.rotY?

> `optional` **rotY?**: `number`

##### place.scale?

> `optional` **scale?**: `number`

##### place.x?

> `optional` **x?**: `number`

##### place.y?

> `optional` **y?**: `number`

##### place.z?

> `optional` **z?**: `number`

#### rate?

> `optional` **rate?**: `number`

Emissão contínua (partículas/s). `0` = só `burst`. Default 0.

#### size?

> `optional` **size?**: `number` \| \[`number`, `number`\]

#### speed?

> `optional` **speed?**: `number` \| \[`number`, `number`\]

#### spin?

> `optional` **spin?**: `number` \| \[`number`, `number`\]

#### spread?

> `optional` **spread?**: `number`

Abertura do cone em torno de `direction` (rad). Default 0.4.

#### texture?

> `optional` **texture?**: `string`

Textura do sprite. Ausente = disco suave gerado por código.

#### type

> **type**: `"particles"`

***

### Type Literal

\{ `causticsIntensity?`: `number`; `causticsUrl?`: `string`; `color?`: `string` \| `number`; `flowSpeed?`: \[`number`, `number`\]; `foamStrength?`: `number`; `foamWidth?`: `number`; `follow?`: `boolean`; `id`: `string`; `repeat?`: `number`; `segments?`: `number`; `size?`: `number`; `style?`: `"simple"` \| `"cartoon"`; `type`: `"water"`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `y?`: `number`; \}

#### causticsIntensity?

> `optional` **causticsIntensity?**: `number`

#### causticsUrl?

> `optional` **causticsUrl?**: `string`

#### color?

> `optional` **color?**: `string` \| `number`

#### flowSpeed?

> `optional` **flowSpeed?**: \[`number`, `number`\]

#### foamStrength?

> `optional` **foamStrength?**: `number`

#### foamWidth?

> `optional` **foamWidth?**: `number`

#### follow?

> `optional` **follow?**: `boolean`

Seguir a câmera (mar "infinito"): o plano re-centra no XZ da câmera e a borda
some no fog. Default `true`. Desligue (`false`) pra um lago/poça fixo.

#### id

> **id**: `string`

#### repeat?

> `optional` **repeat?**: `number`

#### segments?

> `optional` **segments?**: `number`

#### size?

> `optional` **size?**: `number`

Lado do plano (quadrado), em unidades. Default `400`.

#### style?

> `optional` **style?**: `"simple"` \| `"cartoon"`

#### type

> **type**: `"water"`

#### waveHeight?

> `optional` **waveHeight?**: `number`

#### waveLength?

> `optional` **waveLength?**: `number`

#### waveSpeed?

> `optional` **waveSpeed?**: `number`

#### y?

> `optional` **y?**: `number`

***

### Type Literal

\{ `distance?`: `number`; `height?`: `number`; `id`: `string`; `image`: `string`; `parallax?`: `number`; `type`: `"background"`; `widthFactor?`: `number`; \}

#### distance?

> `optional` **distance?**: `number`

Distância no Z atrás da câmera. Default 40.

#### height?

> `optional` **height?**: `number`

Altura em unidades de mundo. Default 30.

#### id

> **id**: `string`

#### image

> **image**: `string`

URL da imagem (jpg/png) do backdrop — tileável na horizontal.

#### parallax?

> `optional` **parallax?**: `number`

Parallax 0–1 (0 = travado na tela, 1 = anda com o mundo). Default 0.3.

#### type

> **type**: `"background"`

#### widthFactor?

> `optional` **widthFactor?**: `number`

Largura em múltiplos da altura. Default 2.6.

***

### Type Literal

\{ `alphaTest?`: `number`; `animations?`: `Record`\<`string`, \{ `fps?`: `number`; `frames`: `number`[]; `loop?`: `boolean`; \}\>; `columns?`: `number`; `frameHeight?`: `number`; `frameWidth?`: `number`; `height?`: `number`; `id`: `string`; `initial?`: `string`; `pixelated?`: `boolean`; `pixelsPerUnit?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `rows?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"sprite"`; `url`: `string`; `width?`: `number`; \}

#### alphaTest?

> `optional` **alphaTest?**: `number`

Recorte por alpha (0 = sem corte; 0.5 bom pra borda dura). Default 0.5.

#### animations?

> `optional` **animations?**: `Record`\<`string`, \{ `fps?`: `number`; `frames`: `number`[]; `loop?`: `boolean`; \}\>

Animações nomeadas (`{ idle: { frames: [0], fps: 4 }, run: {...} }`).

#### columns?

> `optional` **columns?**: `number`

Alternativa a frameWidth: nº de colunas (frame = larguraTex / columns).

#### frameHeight?

> `optional` **frameHeight?**: `number`

Altura de um frame em px (spritesheet).

#### frameWidth?

> `optional` **frameWidth?**: `number`

Largura de um frame em px (spritesheet). Omitir = imagem inteira é 1 frame.

#### height?

> `optional` **height?**: `number`

Altura em unidades de mundo.

#### id

> **id**: `string`

#### initial?

> `optional` **initial?**: `string`

Animação inicial a tocar.

#### pixelated?

> `optional` **pixelated?**: `boolean`

Nearest filter (pixel art). Default true.

#### pixelsPerUnit?

> `optional` **pixelsPerUnit?**: `number`

Px por unidade de mundo pra dimensionar o sprite. Default 100.

#### place?

> `optional` **place?**: `object` = `placeSchema`

##### place.rotY?

> `optional` **rotY?**: `number`

##### place.scale?

> `optional` **scale?**: `number`

##### place.x?

> `optional` **x?**: `number`

##### place.y?

> `optional` **y?**: `number`

##### place.z?

> `optional` **z?**: `number`

#### rows?

> `optional` **rows?**: `number`

Alternativa a frameHeight: nº de linhas.

#### transform?

> `optional` **transform?**: `object` = `transformSchema`

##### transform.position?

> `optional` **position?**: \[`number`, `number`, `number`\]

##### transform.rotation?

> `optional` **rotation?**: \[`number`, `number`, `number`\]

##### transform.scale?

> `optional` **scale?**: `number` \| \[`number`, `number`, `number`\]

#### type

> **type**: `"sprite"`

#### url

> **url**: `string`

URL da imagem (png/jpg/webp) — o sprite ou a spritesheet.

#### width?

> `optional` **width?**: `number`

Largura em unidades de mundo (sobrescreve o cálculo por pixelsPerUnit).

***

### Type Literal

\{ `color?`: `string` \| `number`; `heights?`: `number`[] \| `Float32Array`\<`ArrayBufferLike`\> \| `Float64Array`\<`ArrayBufferLike`\>; `id`: `string`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `resolution?`: `number`; `size?`: `number` \| \[`number`, `number`\]; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"terrain"`; \}

#### color?

> `optional` **color?**: `string` \| `number`

Cor base do material. Default verde-grama.

#### heights?

> `optional` **heights?**: `number`[] \| `Float32Array`\<`ArrayBufferLike`\> \| `Float64Array`\<`ArrayBufferLike`\>

Heightmap (row-major, `(res+1)²` alturas) — autoria do editor. Cena montada em código pode passar um
`Float32Array`/`Float64Array` (dado assado, SPEC-0728); o arquivo JSON fica com `number[]`.

#### id

> **id**: `string`

#### place?

> `optional` **place?**: `object` = `placeSchema`

##### place.rotY?

> `optional` **rotY?**: `number`

##### place.scale?

> `optional` **scale?**: `number`

##### place.x?

> `optional` **x?**: `number`

##### place.y?

> `optional` **y?**: `number`

##### place.z?

> `optional` **z?**: `number`

#### resolution?

> `optional` **resolution?**: `number`

Segmentos por lado (resolução da grade). Default 64.

#### size?

> `optional` **size?**: `number` \| \[`number`, `number`\]

Largura × profundidade (XZ) em unidades. Número = quadrado. Default 50.

#### transform?

> `optional` **transform?**: `object` = `transformSchema`

##### transform.position?

> `optional` **position?**: \[`number`, `number`, `number`\]

##### transform.rotation?

> `optional` **rotation?**: \[`number`, `number`, `number`\]

##### transform.scale?

> `optional` **scale?**: `number` \| \[`number`, `number`, `number`\]

#### type

> **type**: `"terrain"`

***

### Type Literal

\{ `capacity?`: `number`; `castShadow?`: `boolean`; `collide?`: `boolean`; `cull?`: \{ `distance`: `number`; `fade?`: `number`; `near?`: `number`; \}; `id`: `string`; `instances?`: `number`[]; `kind?`: `"tree"` \| `"grass"`; `model?`: `string`; `receiveShadow?`: `boolean`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"vegetation"`; \}

#### capacity?

> `optional` **capacity?**: `number`

Capacidade máxima de instâncias (buffer pré-alocado). Default 8192.

#### castShadow?

> `optional` **castShadow?**: `boolean`

`false` = não projeta sombra (SPEC-0830): a mata do fundo que só escureceria a cena. Omitido = projeta.

#### collide?

> `optional` **collide?**: `boolean`

Colide com o player (vira `cortexSolid` — o personagem é empurrado pra fora dos
troncos). Default: liga pra árvores/modelos, desliga pra `kind: 'grass'`.

#### cull?

> `optional` **cull?**: `object`

Corte por distância por instância (SPEC-0806): só desenha as instâncias a menos de `distance` m (XZ) da câmera,
encolhendo na faixa `fade` antes da borda; `near` (raio interno) só desenha a partir dele, para um nó low-poly de
longe trocar com o completo sem encolher. Ligado pelo `VegetationCullSystem(câmera, cena)` (ou por
`applyVegetationCulls(cena)`). Omitido = desenha todas.

##### cull.distance

> **distance**: `number`

##### cull.fade?

> `optional` **fade?**: `number`

##### cull.near?

> `optional` **near?**: `number`

#### id

> **id**: `string`

#### instances?

> `optional` **instances?**: `number`[]

Instâncias espalhadas: plano `[x,y,z,rotY,scale]` por instância.

#### kind?

> `optional` **kind?**: `"tree"` \| `"grass"`

Placeholder quando sem `model`: `tree` (default) ou `grass`.

#### model?

> `optional` **model?**: `string`

URL do `.glb` do modelo. Omitido = placeholder procedural (ver `kind`).

#### receiveShadow?

> `optional` **receiveShadow?**: `boolean`

`false` = não recebe sombra. Omitido = recebe.

#### transform?

> `optional` **transform?**: `object` = `transformSchema`

##### transform.position?

> `optional` **position?**: \[`number`, `number`, `number`\]

##### transform.rotation?

> `optional` **rotation?**: \[`number`, `number`, `number`\]

##### transform.scale?

> `optional` **scale?**: `number` \| \[`number`, `number`, `number`\]

#### type

> **type**: `"vegetation"`

***

### Type Literal

\{ `height?`: `number`; `id`: `string`; `image?`: `string`; `opacity?`: `number`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `size?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"underlay"`; \}

#### height?

> `optional` **height?**: `number`

Altura acima do chão (m) — evita z-fighting com o terreno. Default 0.05.

#### id

> **id**: `string`

#### image?

> `optional` **image?**: `string`

Caminho da imagem de referência.

#### opacity?

> `optional` **opacity?**: `number`

Opacidade (0..1). Default 0.6.

#### place?

> `optional` **place?**: `object` = `placeSchema`

##### place.rotY?

> `optional` **rotY?**: `number`

##### place.scale?

> `optional` **scale?**: `number`

##### place.x?

> `optional` **x?**: `number`

##### place.y?

> `optional` **y?**: `number`

##### place.z?

> `optional` **z?**: `number`

#### size?

> `optional` **size?**: `number`

Lado do plano (m). Default 128.

#### transform?

> `optional` **transform?**: `object` = `transformSchema`

##### transform.position?

> `optional` **position?**: \[`number`, `number`, `number`\]

##### transform.rotation?

> `optional` **rotation?**: \[`number`, `number`, `number`\]

##### transform.scale?

> `optional` **scale?**: `number` \| \[`number`, `number`, `number`\]

#### type

> **type**: `"underlay"`

***

### Type Literal

\{ `animation?`: \{ `autoplay?`: `boolean`; `clip?`: `string`; `loop?`: `boolean`; `speed?`: `number`; \}; `animations?`: `Record`\<`string`, `string`\>; `armTexture?`: `string`; `attach?`: \{ `socket`: `string`; `to`: `string`; `toSocket`: `string`; \}; `bridge?`: \[`number`, `number`\][]; `bridgeParts?`: \{ `deck?`: `string`; `pillar?`: `string`; `pillarEvery?`: `number`; `rail?`: `string`; `scale?`: `number`; \}; `castShadow?`: `boolean`; `character?`: \{ `fallSpeedMax?`: `number`; `gravity?`: `number`; `groundY?`: `number`; `height?`: `number`; `jumpForce?`: `number`; `maxJumps?`: `number`; `radius?`: `number`; `stepHeight?`: `number`; \}; `clearance?`: `number`; `collider?`: \{ `height?`: `number`; `offsetX?`: `number`; `offsetY?`: `number`; `oneWay?`: `boolean`; `points?`: \[`number`, `number`\][]; `shape?`: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`; `solid?`: `boolean`; `width?`: `number`; \}; `color?`: `string` \| `number`; `drivable?`: `boolean`; `dynamic?`: `boolean`; `fog?`: `boolean`; `grade?`: `"points"` \| `"terrain"`; `id`: `string`; `material?`: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}; `matte?`: `boolean`; `maxSlope?`: `number`; `normalScale?`: `number`; `normalTexture?`: `string`; `place?`: \{ `rotY?`: `number`; `scale?`: `number`; `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `player?`: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \}; `points`: \[`number`, `number`, `number`\][]; `profile?`: \{ `ditch?`: \{ `depth`: `number`; `offset`: `number`; `width`: `number`; \}; `shoulder?`: \{ `slope`: `number`; `width`: `number`; \}; \}; `rapierBody?`: \{ `bodyType?`: `"dynamic"` \| `"fixed"` \| `"kinematic"`; `friction?`: `number`; `isSensor?`: `boolean`; `restitution?`: `number`; `shape?`: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}; \}; `receiveShadow?`: `boolean`; `roughness?`: `number`; `scripts?`: `object`[]; `smooth?`: `number`; `steps?`: `number`; `talude?`: `number`; `texture?`: `string`; `tile?`: `number`; `transform?`: \{ `position?`: \[`number`, `number`, `number`\]; `rotation?`: \[`number`, `number`, `number`\]; `scale?`: `number` \| \[`number`, `number`, `number`\]; \}; `type`: `"road"`; `uvAcross?`: `"width"` \| `"meters"`; `vehicle?`: \{ `centerOfMass?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisHalfExtents?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `chassisOffset?`: \{ `x?`: `number`; `y?`: `number`; `z?`: `number`; \}; `engineForce?`: `number`; `engineLayers?`: \{ `offHigh?`: `string`; `offLow?`: `string`; `offMid?`: `string`; `offVeryHigh?`: `string`; `onHigh?`: `string`; `onLow?`: `string`; `onMid?`: `string`; \}; `engineSound?`: `string`; `frictionSlip?`: `number`; `handbrakeForce?`: `number`; `mass?`: `number`; `maxBrake?`: `number`; `maxReverseSpeed?`: `number`; `maxSpeed?`: `number`; `maxSteer?`: `number`; `maxSuspensionTravel?`: `number`; `reverseForce?`: `number`; `rollingResistance?`: `number`; `steerSmooth?`: `number`; `suspensionCompression?`: `number`; `suspensionRelaxation?`: `number`; `suspensionRestLength?`: `number`; `suspensionStiffness?`: `number`; `throttleSmooth?`: `number`; `wheelSpinRate?`: `number`; `yawInertiaScale?`: `number`; \}; `visible?`: `boolean`; `width?`: `number`; \}

#### animation?

> `optional` **animation?**: `object` = `animationSchema`

Animação do modelo `.glb` (clipe a tocar, loop, velocidade). Ver [SceneAnimator](../classes/SceneAnimator.md).

##### animation.autoplay?

> `optional` **autoplay?**: `boolean`

##### animation.clip?

> `optional` **clip?**: `string`

##### animation.loop?

> `optional` **loop?**: `boolean`

##### animation.speed?

> `optional` **speed?**: `number`

#### animations?

> `optional` **animations?**: `Record`\<`string`, `string`\>

**Mapa ação→clipe do player** (`{ idle, walk, run, jump, fall, ... }`) — quando o
nó é `player`, o [PlatformerAnimationSystem](../classes/PlatformerAnimationSystem.md) toca a animação certa por
estado. Ausentes são auto-mapeados pelos nomes dos clipes. Ver
[PlayerAnimatorComponent](../classes/PlayerAnimatorComponent.md).

#### armTexture?

> `optional` **armTexture?**: `string`

Textura ARM linear: G = rugosidade, B = metalicidade (R ignorado, sem `aoMap`). Ausente = sem ARM.

#### attach?

> `optional` **attach?**: `object` = `attachSchema`

Encaixe por socket no lugar de coordenadas (ver attachSchema; ADR-0053).

##### attach.socket

> **socket**: `string`

Socket PRÓPRIO (nome de âncora no `kit.json` deste asset).

##### attach.to

> **to**: `string`

`id` do nó alvo na cena.

##### attach.toSocket

> **toSocket**: `string`

Socket do ALVO (nome de âncora no `kit.json` do asset do alvo).

#### bridge?

> `optional` **bridge?**: \[`number`, `number`\][]

Trechos de ponte `[i0, i1]` por índice de `points`: sem corte/aterro, greide reto (SPEC-0631 §3c).

#### bridgeParts?

> `optional` **bridgeParts?**: `object`

Peças da ponte nos vãos `bridge` (SPEC-0631 §3d, ADR-0649). Sem isto, o vão é só a fita.

##### bridgeParts.deck?

> `optional` **deck?**: `string`

Peça de pista (topo em y = 0, comprimento em Z), repetida e esticada para fechar o vão.

##### bridgeParts.pillar?

> `optional` **pillar?**: `string`

Pilar (topo em y = 0, cresce para baixo), esticado até o chão nas juntas.

##### bridgeParts.pillarEvery?

> `optional` **pillarEvery?**: `number`

Pilar a cada N peças de pista. Default 2.

##### bridgeParts.rail?

> `optional` **rail?**: `string`

Guarda-corpo (base em y = 0), repetido nas duas bordas.

##### bridgeParts.scale?

> `optional` **scale?**: `number`

Escala de pista e pilar. Default 1.

#### castShadow?

> `optional` **castShadow?**: `boolean`

#### character?

> `optional` **character?**: `object` = `characterSchema`

Marca como **Character** (cápsula + gravidade + pulo + step, estilo UPBGE). Ver [CharacterConfig](../type-aliases/CharacterConfig.md).

##### character.fallSpeedMax?

> `optional` **fallSpeedMax?**: `number`

##### character.gravity?

> `optional` **gravity?**: `number`

##### character.groundY?

> `optional` **groundY?**: `number`

Piso plano de fallback (se não houver geometria embaixo). Default `0`. O chão principal é colisão real.

##### character.height?

> `optional` **height?**: `number`

##### character.jumpForce?

> `optional` **jumpForce?**: `number`

##### character.maxJumps?

> `optional` **maxJumps?**: `number`

##### character.radius?

> `optional` **radius?**: `number`

##### character.stepHeight?

> `optional` **stepHeight?**: `number`

#### clearance?

> `optional` **clearance?**: `number`

Faixa (m) além da borda da pista sem vegetação (SPEC-0631 §3b). Default [ROAD\_DEFAULT\_CLEARANCE](../variables/ROAD_DEFAULT_CLEARANCE.md).

#### collider?

> `optional` **collider?**: `object` = `colliderSchema`

Collider 2D (plataformer): vira sólido/plataforma.

##### collider.height?

> `optional` **height?**: `number`

##### collider.offsetX?

> `optional` **offsetX?**: `number`

##### collider.offsetY?

> `optional` **offsetY?**: `number`

##### collider.oneWay?

> `optional` **oneWay?**: `boolean`

##### collider.points?

> `optional` **points?**: \[`number`, `number`\][]

Perfil do chão (LOCAL, ordenado por X) quando `shape` é `heightfield`.

##### collider.shape?

> `optional` **shape?**: `"box"` \| `"circle"` \| `"capsule"` \| `"heightfield"`

##### collider.solid?

> `optional` **solid?**: `boolean`

##### collider.width?

> `optional` **width?**: `number`

#### color?

> `optional` **color?**: `string` \| `number`

Cor da pista (sem textura). Com textura, o default é branco.

#### drivable?

> `optional` **drivable?**: `boolean`

Chão do carro (`userData.cortexRoad`). Default true.

#### dynamic?

> `optional` **dynamic?**: `boolean`

`true` = o nó (e a subárvore) fica FORA da fusão estática do host nativo (SPEC-0799) e continua na cena com o
nome do id: para o que o jogo procura pelo nome, mexe ou usa como parede de raycast depois do build. Omitido = o
nó estático entra na fusão (o normal).

#### fog?

> `optional` **fog?**: `boolean`

`false` = a névoa da cena (`fog`) NÃO tinge este objeto.

A névoa é global e some com tudo que está longe — inclusive com o que está
longe **de propósito**: um planeta, uma montanha ou um marco de horizonte
cuja função é justamente ser lido à distância. Isentá-los devolve a cor
própria da peça sem abrir mão da profundidade no resto da cena.

Omitido = o objeto recebe a névoa (o comportamento normal).

#### grade?

> `optional` **grade?**: `"points"` \| `"terrain"`

De onde vem o greide: base do terreno (default) ou o Y dos pontos.

#### id

> **id**: `string`

Identificador único — chave pra overlay/editor e `Object3D.name`.

#### material?

> `optional` **material?**: \{ `anisotropy?`: `number`; `aoMapIntensity?`: `number`; `envMapIntensity?`: `number`; `metalness?`: `number`; `normalScale?`: `number`; `roughness?`: `number`; `type`: `"standard"`; \} \| \{ `alphaTest?`: `number`; `color?`: `string` \| `number`; `cull?`: `"none"` \| `"back"` \| `"front"`; `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `choppy?`: `number`; `clarity?`: `number`; `color?`: `string` \| `number`; `deepColor?`: `string` \| `number`; `depth?`: `number`; `detailScale?`: `number`; `detailStrength?`: `number`; `flow?`: \[`number`, `number`\][]; `flowFoam?`: `number`; `flowSpeed?`: `number`; `foam?`: `number`; `foamColor?`: `string` \| `number`; `reflection?`: `number`; `refraction?`: `number`; `roughness?`: `number`; `shoreFade?`: `number`; `slopeFoam?`: `number`; `touches?`: `boolean`; `type`: `"realisticWater"`; `waveCount?`: `number`; `waveHeight?`: `number`; `waveLength?`: `number`; `waveSpeed?`: `number`; `windDirection?`: \[`number`, `number`\]; \} \| \{ `color?`: `string` \| `number`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `string` \| `number`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \} = `materialSchema`

Material/shader por objeto (standard/unlit/toon). Ver [applyMaterial](applyMaterial.md).

#### matte?

> `optional` **matte?**: `boolean`

Materiais foscos (mata o brilho PBR → look cartoon). Ver [setMatte](setMatte.md).

#### maxSlope?

> `optional` **maxSlope?**: `number`

Inclinação máxima do greide (Δy/Δhorizontal; 0.25 = 25%). Default 0.25.

#### normalScale?

> `optional` **normalScale?**: `number`

Força do normal map. Default 1.

#### normalTexture?

> `optional` **normalTexture?**: `string`

Normal map da pista (OpenGL, linear; mesmo UV da cor). Ausente = sem normal (SPEC-0780).

#### place?

> `optional` **place?**: `object` = `placeSchema`

##### place.rotY?

> `optional` **rotY?**: `number`

##### place.scale?

> `optional` **scale?**: `number`

##### place.x?

> `optional` **x?**: `number`

##### place.y?

> `optional` **y?**: `number`

##### place.z?

> `optional` **z?**: `number`

#### player?

> `optional` **player?**: `boolean` \| \{ `gravity?`: `number`; `jumpSpeed?`: `number`; `maxFall?`: `number`; `moveSpeed?`: `number`; \} = `playerSchema`

Marca como player (controller + corpo + alvo da câmera).

#### points

> **points**: \[`number`, `number`, `number`\][]

Pontos da curva (≥2), `[x, y, z]` em metros, coordenadas de mundo.

#### profile?

> `optional` **profile?**: `object`

Perfil transversal da moldagem (acostamento/valeta). Ausente = platô mínimo + talude (SPEC-0780).

##### profile.ditch?

> `optional` **ditch?**: `object`

Valeta de seção cosseno centrada a `offset` m da borda, com `width` m de boca e `depth` m de fundo.

##### profile.ditch.depth

> **depth**: `number`

##### profile.ditch.offset

> **offset**: `number`

##### profile.ditch.width

> **width**: `number`

##### profile.shoulder?

> `optional` **shoulder?**: `object`

Acostamento: faixa de `width` m que cai `slope` por metro (substitui o platô mínimo da moldagem).

##### profile.shoulder.slope

> **slope**: `number`

##### profile.shoulder.width

> **width**: `number`

#### rapierBody?

> `optional` **rapierBody?**: `object` = `rapierBodySchema`

Marca como **corpo rígido do Rapier** (física dinâmica 3D — cai/empilha/empurra). Ver [RapierBodyConfig](../type-aliases/RapierBodyConfig.md).

##### rapierBody.bodyType?

> `optional` **bodyType?**: `"dynamic"` \| `"fixed"` \| `"kinematic"`

##### rapierBody.friction?

> `optional` **friction?**: `number`

##### rapierBody.isSensor?

> `optional` **isSensor?**: `boolean`

##### rapierBody.restitution?

> `optional` **restitution?**: `number`

##### rapierBody.shape?

> `optional` **shape?**: \{ `kind`: `"auto"`; \} \| \{ `halfExtents`: \{ `x`: `number`; `y`: `number`; `z`: `number`; \}; `kind`: `"box"`; \} \| \{ `kind`: `"ball"`; `radius`: `number`; \} \| \{ `halfHeight`: `number`; `kind`: `"capsule"`; `radius`: `number`; \}

#### receiveShadow?

> `optional` **receiveShadow?**: `boolean`

#### roughness?

> `optional` **roughness?**: `number`

Rugosidade da pista (multiplica o G do ARM quando houver). Default 0.95.

#### scripts?

> `optional` **scripts?**: `object`[]

**Scripts anexados** (estilo MonoBehaviour — ADR-0085): comportamentos por nome
registrado + valores dos campos. O [ScriptHostSystem](../classes/ScriptHostSystem.md) roda no Play; o Inspector
adiciona/edita ("Adicionar Componente → Script"). Overlay `data.scripts[id]` vence.

#### smooth?

> `optional` **smooth?**: `number`

Janela da média móvel do greide (m). Default 12.

#### steps?

> `optional` **steps?**: `number`

Amostras por 90° de curva. Default 16.

#### talude?

> `optional` **talude?**: `number`

Talude por lado (m): rampa do platô até o terreno original. Default [ROAD\_DEFAULT\_TALUDE](../variables/ROAD_DEFAULT_TALUDE.md).

#### texture?

> `optional` **texture?**: `string`

Textura tileável da pista (caminho do projeto). Ausente = só cor.

#### tile?

> `optional` **tile?**: `number`

Metros de pista por repetição da textura. Default 8.

#### transform?

> `optional` **transform?**: `object` = `transformSchema`

##### transform.position?

> `optional` **position?**: \[`number`, `number`, `number`\]

##### transform.rotation?

> `optional` **rotation?**: \[`number`, `number`, `number`\]

##### transform.scale?

> `optional` **scale?**: `number` \| \[`number`, `number`, `number`\]

#### type

> **type**: `"road"`

#### uvAcross?

> `optional` **uvAcross?**: `"width"` \| `"meters"`

U na largura: `'width'` (default, 0..1) ou `'meters'` (deslocamento lateral em m / `tile`).

#### vehicle?

> `optional` **vehicle?**: `object` = `vehicleSchema`

Config do **veículo** (motor/freio/suspensão/centro de massa) — editável no Inspector. Ver ADR-0081.

##### vehicle.centerOfMass?

> `optional` **centerOfMass?**: `object`

Centro de massa: y = altura (BAIXO = estável, não capota), z = frente/trás.

##### vehicle.centerOfMass.x?

> `optional` **x?**: `number`

##### vehicle.centerOfMass.y?

> `optional` **y?**: `number`

##### vehicle.centerOfMass.z?

> `optional` **z?**: `number`

##### vehicle.chassisHalfExtents?

> `optional` **chassisHalfExtents?**: `object`

##### vehicle.chassisHalfExtents.x?

> `optional` **x?**: `number`

##### vehicle.chassisHalfExtents.y?

> `optional` **y?**: `number`

##### vehicle.chassisHalfExtents.z?

> `optional` **z?**: `number`

##### vehicle.chassisOffset?

> `optional` **chassisOffset?**: `object`

Posição da caixa do chassi (collider) relativa à origem.

##### vehicle.chassisOffset.x?

> `optional` **x?**: `number`

##### vehicle.chassisOffset.y?

> `optional` **y?**: `number`

##### vehicle.chassisOffset.z?

> `optional` **z?**: `number`

##### vehicle.engineForce?

> `optional` **engineForce?**: `number`

##### vehicle.engineLayers?

> `optional` **engineLayers?**: `object`

Áudio do motor em CAMADAS (crossfade on/off × faixas de RPM) — som realista.
Cada slot é um caminho de áudio (loop). Tem prioridade sobre `engineSound`.

##### vehicle.engineLayers.offHigh?

> `optional` **offHigh?**: `string`

##### vehicle.engineLayers.offLow?

> `optional` **offLow?**: `string`

##### vehicle.engineLayers.offMid?

> `optional` **offMid?**: `string`

##### vehicle.engineLayers.offVeryHigh?

> `optional` **offVeryHigh?**: `string`

##### vehicle.engineLayers.onHigh?

> `optional` **onHigh?**: `string`

##### vehicle.engineLayers.onLow?

> `optional` **onLow?**: `string`

##### vehicle.engineLayers.onMid?

> `optional` **onMid?**: `string`

##### vehicle.engineSound?

> `optional` **engineSound?**: `string`

Caminho do áudio do MOTOR (loop único — fallback simples). Ver [EngineSound](../classes/EngineSound.md).

##### vehicle.frictionSlip?

> `optional` **frictionSlip?**: `number`

##### vehicle.handbrakeForce?

> `optional` **handbrakeForce?**: `number`

##### vehicle.mass?

> `optional` **mass?**: `number`

##### vehicle.maxBrake?

> `optional` **maxBrake?**: `number`

##### vehicle.maxReverseSpeed?

> `optional` **maxReverseSpeed?**: `number`

##### vehicle.maxSpeed?

> `optional` **maxSpeed?**: `number`

Velocidade no fim do velocímetro (km/h).

##### vehicle.maxSteer?

> `optional` **maxSteer?**: `number`

##### vehicle.maxSuspensionTravel?

> `optional` **maxSuspensionTravel?**: `number`

##### vehicle.reverseForce?

> `optional` **reverseForce?**: `number`

##### vehicle.rollingResistance?

> `optional` **rollingResistance?**: `number`

##### vehicle.steerSmooth?

> `optional` **steerSmooth?**: `number`

##### vehicle.suspensionCompression?

> `optional` **suspensionCompression?**: `number`

##### vehicle.suspensionRelaxation?

> `optional` **suspensionRelaxation?**: `number`

##### vehicle.suspensionRestLength?

> `optional` **suspensionRestLength?**: `number`

Altura/curso de repouso da suspensão.

##### vehicle.suspensionStiffness?

> `optional` **suspensionStiffness?**: `number`

Sensibilidade da suspensão (rigidez).

##### vehicle.throttleSmooth?

> `optional` **throttleSmooth?**: `number`

##### vehicle.wheelSpinRate?

> `optional` **wheelSpinRate?**: `number`

##### vehicle.yawInertiaScale?

> `optional` **yawInertiaScale?**: `number`

Escala da inércia de curva (yaw): <1 = vira mais fácil/ágil; 1 = físico.

#### visible?

> `optional` **visible?**: `boolean`

`false` = mesh não renderizado (invisível), mas ainda presente na física/raycast.

#### width?

> `optional` **width?**: `number`

Largura total da pista (m). Default [ROAD\_DEFAULT\_WIDTH](../variables/ROAD_DEFAULT_WIDTH.md).

***

`null`
