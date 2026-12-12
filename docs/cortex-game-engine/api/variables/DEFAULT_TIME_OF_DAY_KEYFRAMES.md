[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / DEFAULT\_TIME\_OF\_DAY\_KEYFRAMES

# Variable: DEFAULT\_TIME\_OF\_DAY\_KEYFRAMES

> `const` **DEFAULT\_TIME\_OF\_DAY\_KEYFRAMES**: readonly [`TimeOfDayKeyframe`](../interfaces/TimeOfDayKeyframe.md)[]

Defined in: [src/scene/timeOfDayCurve.ts:147](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L147)

Keyframes padrão — madrugada, nascer, dia, pôr e noite. O dia reproduz o preset "verão" do
`setupOutdoorLighting` (sol `0xfff2cc` 3,2, céu `0x9fd6ee`, chão `0xb6e2a8`, exposição 0,95).
O jogo parte deles (`[...DEFAULT_TIME_OF_DAY_KEYFRAMES]`) e ajusta o que quiser.
