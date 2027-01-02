# [1.35.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.34.0...v1.35.0) (2027-01-02)


### Features

* **postfx:** chuva em fios finos no composite final e gota na lente com cauda (ADR-0843, SPEC-0844, SPEC-0842) ([af72c48](https://github.com/BuuhV-Projects/cortex-game-engine/commit/af72c4877f4d50635e3594b83818c71e43e9419b))

# [1.34.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.33.2...v1.34.0) (2027-01-02)


### Features

* **postfx:** gotas de água na lente, por opção, entortando a imagem no composite final (ADR-0841, SPEC-0842) ([c16ac0d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c16ac0d31b408afa9230ef03752c4945237bd576))

## [1.33.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.33.1...v1.33.2) (2026-12-31)


### Bug Fixes

* **nativo:** o registro de casters manda o provedor esquecer as cópias só da sombra na troca de fase (SPEC-0840) ([27bff67](https://github.com/BuuhV-Projects/cortex-game-engine/commit/27bff67c1554bf4b92a2dc2d7d20f938d8721045))

## [1.33.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.33.0...v1.33.1) (2026-12-30)


### Bug Fixes

* **nativo:** falha ao posicionar no pacote responde que o arquivo não está lá (SPEC-0839) ([e08fd5a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e08fd5ab40d74404044da09ed28fac6919db27f8))
* **nativo:** o pacote do export passa de 2 GB (SPEC-0839) ([e29c4ef](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e29c4ef681228168462d1ccd1057af7f18665ae6))
* **nativo:** o pacote é gravado em pedaços e só vale quando está completo (SPEC-0839) ([437b7de](https://github.com/BuuhV-Projects/cortex-game-engine/commit/437b7dee056b28f00d7b051ee42285289e081be4))

# [1.33.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.32.1...v1.33.0) (2026-12-29)


### Features

* **render:** água realista reage a toques com ondas e espuma, por opção (ADR-0837, SPEC-0838) ([7bb4823](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7bb4823e0b72f0f0cf971ccc8bc4ac8bfacae9be))

## [1.32.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.32.0...v1.32.1) (2026-12-29)


### Bug Fixes

* **native:** letra que passa da borda da máscara do texto é recortada em vez de sumir (SPEC-0836) ([6395dec](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6395dec30abd441c28eae0ddafe2f3586f257841))

# [1.32.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.31.1...v1.32.0) (2026-12-29)


### Features

* **native:** teto de altura do alvo de render declarado no cortex.json, para o custo não crescer com o monitor (ADR-0834, SPEC-0835) ([e4b1ab4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e4b1ab489b41ff2a2178abb47f20526091c4bf17))

## [1.31.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.31.0...v1.31.1) (2026-12-28)


### Bug Fixes

* **ecs:** passo máximo da simulação no World, por opção do jogo, para o quadro longo não mudar a física (ADR-0832, SPEC-0833) ([3051ee5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3051ee5301a458111486a526477b3928c657d087))

# [1.31.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.30.3...v1.31.0) (2026-12-27)


### Bug Fixes

* **export:** aspas não abrem comentário e só a pasta tests/ da raiz é teste na procura de modelos (SPEC-0831) ([5796318](https://github.com/BuuhV-Projects/cortex-game-engine/commit/57963182c49742819697bdd09cc9c5eef4ed5fab))
* **export:** modelo citado só em comentário ou teste não para o export, e a falta sai em mensagem limpa (SPEC-0831) ([e404442](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e404442fb98f868ff949ad37d23338a64a3ff706))
* **export:** resumo dos pacotes citava variável que não existe; nomes dos scripts viram teste (SPEC-0831) ([7b0dd5b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7b0dd5bb1fc38e27eaeb54ad2d3330e261abad3b))


### Features

* **packages:** pacote de modelos no manifesto e no export (SPEC-0831) ([4a87047](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4a8704741d2cda05b57b3b117369652e313c1cb5))

## [1.30.3](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.30.2...v1.30.3) (2026-12-26)


### Bug Fixes

* **scene:** vegetação respeita castShadow e receiveShadow (SPEC-0830) ([#165](https://github.com/BuuhV-Projects/cortex-game-engine/issues/165)) ([2846d47](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2846d47bcdc208d9dc38e5c3d1ae7773e7c504a8))

## [1.30.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.30.1...v1.30.2) (2026-12-26)


### Bug Fixes

* **scene:** nó particles incompleto emite e respeita o place (SPEC-0829) ([959b831](https://github.com/BuuhV-Projects/cortex-game-engine/commit/959b83136761a5635d7abc225eec52805e51aa7a))

## [1.30.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.30.0...v1.30.1) (2026-12-26)


### Bug Fixes

* **postfx:** AO do navegador funciona com antialias e sem ruído (SPEC-0828) ([7caa516](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7caa516428e5b4709894a1afec8a5ea5d9a24d69))

# [1.30.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.29.0...v1.30.0) (2026-12-26)


### Features

* **postfx:** desfoque de profundidade e correção da cena vazia no renderer nativo (SPEC-0826, SPEC-0827) ([#162](https://github.com/BuuhV-Projects/cortex-game-engine/issues/162)) ([c1b8f19](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c1b8f199fb807ae341bfbde017ed9e7847df5c5f))

# [1.29.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.28.2...v1.29.0) (2026-12-26)


### Features

* **input:** vibração do controle no navegador e no host nativo (SPEC-0824) ([9abae78](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9abae78ea6ed3bd38585fa6524cd1fa8243f1f23))

## [1.28.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.28.1...v1.28.2) (2026-12-26)


### Bug Fixes

* **fisica:** encostar na parede não leva o ator ao topo dela (SPEC-0823) ([#160](https://github.com/BuuhV-Projects/cortex-game-engine/issues/160)) ([7485112](https://github.com/BuuhV-Projects/cortex-game-engine/commit/748511200477a97e1afce96c17e33814581d1c47))

## [1.28.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.28.0...v1.28.1) (2026-12-12)


### Bug Fixes

* **cook:** o preflight exige só o encoder WASM; o basisu faltando para o export no cook (SPEC-0821) ([b6dce3f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b6dce3f6f9a43eeed58fa3bbafa2954d67d1b53f))
* **cook:** sem o encoder basis o export falha e o GLB não vai para o cache (SPEC-0821) ([8b963b9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8b963b9ea5a6d1d5f1f734b020886db5343ca750))
* **cook:** sem os encoders basis o export para, sem flag de escape (SPEC-0821) ([5d387ce](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5d387ce6502ac6ea8b736be9d8c7fea55936a00e))
* **export:** limpa o cozido parcial quando o cook para sem encoder (SPEC-0821) ([0283682](https://github.com/BuuhV-Projects/cortex-game-engine/commit/02836828a202ecdedea1267ea217252696aade47))

# [1.28.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.27.0...v1.28.0) (2026-12-11)


### Features

* **ui:** transform do conteúdo do UiCanvas na GPU (ADR-0819, SPEC-0820) ([18d0402](https://github.com/BuuhV-Projects/cortex-game-engine/commit/18d040224b69b7b51692b34e01898ecea42d3a0c))

# [1.27.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.26.0...v1.27.0) (2026-12-05)


### Bug Fixes

* **agua:** chave de posição da normal suavizada sem o -0 do toFixed (SPEC-0818) ([3139382](https://github.com/BuuhV-Projects/cortex-game-engine/commit/313938284d6d9e706265956dd619473c49824ca6))
* **agua:** espuma da água que cai some na borda da lâmina, como a própria água (SPEC-0818) ([352a99e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/352a99ee70dcdbba928b7e98edcbb01f93c1e10d))
* **agua:** espuma da queda é a mesma da água, sem diagonal nem faixas (slopeFoam) ([0d9a642](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0d9a64292e797173c0b068af37e9edef3ab08f85))
* **agua:** espuma da queda nunca encosta onde a água acaba; normal original volta e normal no mundo pela matriz de normal ([1f5dab3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1f5dab34f458f3e113d965282759e11e4a4644ba))
* **agua:** geometria sem normal volta sem normal ao desligar o slopeFoam (SPEC-0818) ([3a3b46a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3a3b46a037f5a4f05f3f651535ca7deac7f657f1))
* **agua:** malha que deixa de ser água volta à normal original (SPEC-0818) ([f857d42](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f857d42f2d1da134f72be8584c873e14d243c89a))
* **agua:** normal suavizada deitada quando as faces se anulam, sem NaN no shader (SPEC-0818) ([96f114e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/96f114e2cc84ce3c594c8cb2a438e392ea075cec))


### Features

* **agua:** espuma da água que cai em fios que descem pela face (slopeFoam) ([8f3c4aa](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8f3c4aa744ac973985f2f199df4309492513511e))
* **agua:** espuma pela inclinação da malha (slopeFoam, opt-in) ([4bfaad8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4bfaad8cb75e5a06bcd0f1d72bd12c86868dd4ff))

# [1.26.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.25.0...v1.26.0) (2026-12-05)


### Features

* **debug:** câmera do quadro para as ferramentas de debug ([d2a56e3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d2a56e3ed554eccb77c54bf26c062f37f1a185be))
* **debug:** HUD de métricas mostra as coordenadas da câmera ([07d50f2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/07d50f257d025ab0e80d6fdd6603195565f5379d))
* **debug:** painel de coordenadas com F3 no canto superior direito ([3a12daa](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3a12daa4275ef0cc879792780456a92a76e16a11))
* **debug:** trace registra a câmera do quadro ([2270577](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2270577f3eaef8b90864949d8171f25c77675eb3))

# [1.25.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.24.2...v1.25.0) (2026-12-04)


### Features

* **pos:** névoa no pé do céu (horizonFog, SPEC-0815) ([#154](https://github.com/BuuhV-Projects/cortex-game-engine/issues/154)) ([44e6c5e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/44e6c5e0d421057b8fc94fa8a0bbc2b3a47d07a7))

## [1.24.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.24.1...v1.24.2) (2026-12-04)


### Bug Fixes

* **vento:** fase pela posição, não pelo índice da instância (ADR-0813) ([#153](https://github.com/BuuhV-Projects/cortex-game-engine/issues/153)) ([ccc6f77](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ccc6f7775223fcb0b1308668563376e7e741e32a))

## [1.24.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.24.0...v1.24.1) (2026-12-02)


### Bug Fixes

* **agua:** cópia da cena nasce no formato da RT no export (não no do canvas) ([f9ecbeb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f9ecbeb46eefdf709eb9538586df8b3b477b4a1c))

# [1.24.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.23.0...v1.24.0) (2026-12-02)


### Bug Fixes

* **agua:** profundidade do pass() nasce copiável quando a água vem antes do PostFX ([54703fc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/54703fc7981f303e78c37a0c610cc16b4a86a2fc))


### Features

* **agua:** reflexo da cena e refração em espaço de tela sobre uma cópia da cena (opt-in) ([25d655f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/25d655f5e358bcc2f2a76c789d9fd6ae2f414414))
* **agua:** transição da margem (shoreFade) para a borda da água não virar uma linha ([1e7b9b6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1e7b9b63af4da9609d74cd26f5e5b864a6b92a43))

# [1.23.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.22.1...v1.23.0) (2026-12-01)


### Features

* **sombra:** passe nativo desenha a água Gerstner e exclui o caster com deslocamento sem suporte ([e657994](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e657994080071d407b4a5053be7a76b0d0500cc8))

## [1.22.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.22.0...v1.22.1) (2026-12-01)


### Bug Fixes

* **agua:** a água não projeta sombra (passe de sombra nativo devolvido ao three) ([a8dc090](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a8dc0901357691abbc6e95ebd2dff5e64f5efa4f))

# [1.22.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.21.0...v1.22.0) (2026-12-01)


### Bug Fixes

* **agua:** direção da correnteza levada ao mundo pela matriz do objeto ([a0ff7bb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a0ff7bbc0a6354f200a16b971b779f3e4e615bdc))
* **agua:** sair da água remove o atributo waterFlow; custo do traçado documentado ([6c18a1e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6c18a1e4a45ff6b5dfed39266f6cac855710ec15))
* **agua:** traçado do rio numa cópia própria da geometria ([7003f3d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7003f3dc44223ec2cbfc8a9052f42273154deb92))
* **agua:** trocar realisticWater por outro preset tira a marca cortexWater ([bcdaa69](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bcdaa697a93d29726658242da2486b91a8293008))


### Features

* **agua:** água Gerstner opt-in para oceano e rio (SPEC-0808) ([e2b32ca](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e2b32ca728c61deee63d4bdc597afb9c00f5abda))

# [1.21.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.20.0...v1.21.0) (2026-12-01)


### Bug Fixes

* **core:** aquecimento da carga desenha a vegetação com corte por distância inteira ([60c2e4b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/60c2e4b755c75a4b13f99e9622e54fc27ed58a14))
* **scene:** clique do editor e escrita por faixa com o corte da vegetação ligado ([19216cb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/19216cbda942f6eb44e6c5100a5a06f6cb940023))
* **systems:** corte reaplicado a vegetação nova aninhada em grupo ([f7e7431](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f7e7431481279bae236e2b49c6a6ca675ef262e4))


### Features

* **api:** exporta applyVegetationCulls (SPEC-0806) ([80012b3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/80012b312fe8654061fb3fd0c656a65abea60af2))
* **api:** exporta o corte por distância da vegetação (SPEC-0806) ([5ccf74b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5ccf74b797f0e006cc49afb6b081a340d9e2fb98))
* **scene:** applyVegetationCulls liga o cull dos nós montados (SPEC-0806) ([c2262f8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c2262f843c1d5c17331c35c5158ec4a119a698a9))
* **scene:** buildScene liga o corte por distância do nó vegetation (SPEC-0806) ([15984ab](https://github.com/BuuhV-Projects/cortex-game-engine/commit/15984ab6efc8bd0535b514a3f5f7c5f85e6a827c))
* **scene:** campo cull no nó vegetation (SPEC-0806) ([366ef0d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/366ef0de7f079f3a79310fb6c0b37ed32d291b56))
* **scene:** campo near no cull do nó vegetation ([c8e837c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c8e837c73f13489bfe93d1caddeffaea1069eb02))
* **scene:** compactação e registro do corte por distância da vegetação (SPEC-0806) ([5825acf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5825acfc4bc53c110eec5c0e01a06f9d68109331))
* **scene:** compactVisible devolve o índice original de cada instância desenhada ([a2aa04c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a2aa04cb6020afae3693beea562285d91f134d18))
* **scene:** corte da vegetação ganha raio interno (near) e revelação para o aquecimento ([cba5f59](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cba5f59c17add22ffa81bf361ac2e5f6acb7e0f6))
* **scene:** geração das vegetações para reaplicar o corte dos nós ([4946f16](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4946f16bc63b3cbc288c2a27ce12f1d63d5d7aaf))
* **scene:** Vegetation.setDistanceCull e updateDistanceCull (SPEC-0806) ([fb1d7d6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fb1d7d653c0f323d6f3c971df59d6b573d1077fa))
* **systems:** VegetationCullSystem com profileLabel e raiz da cena (SPEC-0806) ([b697c4f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b697c4f06ac467e1122a742a962693fa94da37cb))
* **systems:** VegetationCullSystem passa a câmera ao corte da vegetação (SPEC-0806) ([40ed64d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/40ed64d9103ed0f74b0d927dd4986a3226b66350))


### Performance Improvements

* **scene:** reaproveita o mapa de índices do corte e avisa nascimento e descarte ([484237f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/484237f701ce4996006f0abbe32ea9be97ed9fff))


### Reverts

* **scene:** o corte da vegetação não passa pelo SceneBuilder (1.573 linhas) ([cb4af93](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cb4af932a7517b3e38049f8ef9619f66e0121d77))

# [1.20.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.19.4...v1.20.0) (2026-11-30)


### Bug Fixes

* **scene:** hora travada aplica a neblina quando a Fog aparece (SPEC-0804) ([edf7a98](https://github.com/BuuhV-Projects/cortex-game-engine/commit/edf7a98b3fa1fd6a2795c32e3674dea459dc433d))


### Features

* **native:** shaftMask aceita o teto de luminância (SPEC-0803) ([98d0bcd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/98d0bcd4b7c1d9b75c313c4ba28aafab22240101))
* **native:** termo da luminância dos raios para no teto (SPEC-0803) ([fb0151d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fb0151d5ddcfcb1848534fd426f6d828868c581f))
* **native:** WGSL dos raios lê o teto em pfx.shaftsColor.w (SPEC-0803) ([88a71b6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/88a71b655234e59ec5b88c7b49e8187cc4f496cf))
* **postfx:** máscara dos raios do navegador com o teto de luminância (SPEC-0803) ([9a11fa9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9a11fa9056b55490ebc7f1127f908351cc668a28))
* **postfx:** sunShafts.maxLuminance, teto da luminância do céu nos raios (SPEC-0803) ([30d8258](https://github.com/BuuhV-Projects/cortex-game-engine/commit/30d8258ffa8360af227281d15a97aa660d2618d3))
* **postfx:** teto dos raios no quarto float do bloco da cor (SPEC-0803) ([ecd60b5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ecd60b5d6cb132c5c233b4ebb27c4fb922a1a37d))

## [1.19.4](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.19.3...v1.19.4) (2026-11-30)


### Bug Fixes

* **native:** AO ignora a amostra que projeta fora da tela (SPEC-0802) ([994028e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/994028e90f6e973f31529bb22b52bd8f43868545))
* **native:** AO sem limiar fixo na normal e profundidade lida por texel inteiro (SPEC-0802) ([1bec284](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1bec2841ff70dd007bc78a2ae7e0f8d7e703a4d4))

## [1.19.3](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.19.2...v1.19.3) (2026-11-30)


### Bug Fixes

* **engine:** máscara dos raios no navegador com o halo do astro (SPEC-0801) ([b332866](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b3328668e12d93e07024a8aa6b2183f9db6275c8))
* **native:** máscara dos raios conta o céu claro só no halo do astro (SPEC-0801) ([932b8ce](https://github.com/BuuhV-Projects/cortex-game-engine/commit/932b8cec6084db6e4edb611f341e7b23d96bb137))
* **native:** shaftMask aplica o halo do astro (SPEC-0801) ([6023a2e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6023a2ebc5e259b04581c4dd555051818e4a3df6))
* **native:** WGSL da máscara dos raios com o halo do astro (SPEC-0801) ([b48ce3e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b48ce3ecd48df74e2c397033a9c9e48f43648279))

## [1.19.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.19.1...v1.19.2) (2026-11-30)


### Bug Fixes

* **mcp:** retarget alinha as falanges dos dedos como braço e perna (SPEC-0800) ([7c26769](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7c26769ab24d646ea1fff111ec30cb7957eb407f))

## [1.19.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.19.0...v1.19.1) (2026-11-30)


### Bug Fixes

* **nativo:** AO com normal pelo vizinho de menor diferença e viés que cresce com a distância (SPEC-0791) ([ca4ed92](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ca4ed923228116b44b2e9956ec0055981798dabe))

# [1.19.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.18.0...v1.19.0) (2026-11-30)


### Features

* **engine:** campo dynamic no nó da cena (SPEC-0799) ([41a187d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/41a187dbaf8ffcf07044ef090d938ce9029e5881))
* **engine:** fusão estática deixa de fora o nó com dynamic: true e a subárvore (SPEC-0799) ([449629f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/449629fefd7ae53f893499aad03ce65a6e29ff56))

# [1.18.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.17.1...v1.18.0) (2026-11-30)


### Bug Fixes

* **mcp:** vista eye ignora sobrancelha, pálpebra e alvo de olhar na média dos olhos (SPEC-0798) ([62cd299](https://github.com/BuuhV-Projects/cortex-game-engine/commit/62cd29966230ef90bd585f2f004c0e022580e3a1))


### Features

* **mcp:** anim_preview aceita hide, a vista eye e eyeOffset (SPEC-0798) ([243ffdd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/243ffddb9eb64368780652373c17cfde9005f0a0))
* **mcp:** hide do anim_preview tira a malha de nós e descendentes (SPEC-0798) ([bf0708e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bf0708e99511f27cd5b7b8e2e7347ada623eb14e))
* **mcp:** vista eye na folha, câmera de primeira pessoa no olho com deslocamento (SPEC-0798) ([987a883](https://github.com/BuuhV-Projects/cortex-game-engine/commit/987a883e1ea67bfa8b062365092a7a8ef8b8443e))

## [1.17.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.17.0...v1.17.1) (2026-11-30)


### Bug Fixes

* **engine:** PostFX sem bloom manda força 0 ao host nativo, igual ao navegador (SPEC-0797) ([8b4e480](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8b4e480f69705d51ca4fc14ca3429daafb192508))

# [1.17.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.16.0...v1.17.0) (2026-11-30)


### Bug Fixes

* **engine:** bloom pulado só com a cadeia ligada e alvos do pós liberados (SPEC-0790) ([c6084fe](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c6084fe6a0f63966a79f94867e2b918b7f36e959))
* **engine:** horário escurece o ambiente, exposição pelo PostFX e não liga ACES sozinho (SPEC-0796) ([f981a53](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f981a538497d0d912809b39a5eeee3d249e036c3))
* **engine:** vento desligado depois do build não derruba a sombra nativa (SPEC-0795) ([447e202](https://github.com/BuuhV-Projects/cortex-game-engine/commit/447e202716c031c413a31f34095026a7660e70ce))


### Features

* **engine:** canal de profundidade e cadeia de pós no host, bloom sob demanda (SPEC-0790) ([812b578](https://github.com/BuuhV-Projects/cortex-game-engine/commit/812b578e8e9a1c1a6a98433adf0755ee5fb664c5))
* **engine:** neblina de altura com dispersão do sol e da lua (SPEC-0792) ([33d775c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/33d775cb85551407e7d60ee2d33d503d1a33db44))
* **engine:** oclusão de ambiente pela profundidade no host e no navegador (SPEC-0791) ([62494d1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/62494d1d05bf40e0607f6744c88c8e98a537e138))
* **engine:** raios de sol e lua em tela no host e no navegador (SPEC-0793) ([d475411](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d47541114bed21a58212cc8f7e77d827e9d68b70))
* **engine:** sistema de horário opcional (hora travada ou ciclo) com sol e lua na mesma luz (SPEC-0796) ([f89a55b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f89a55bcac9c78ebd82b768fa8b273018a6fa812))
* **engine:** vento na vegetação no navegador e no passe principal nativo, opt-in (SPEC-0795) ([6aa1f31](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6aa1f31c808acb2b6c8a846815256e991f28e829))
* **native:** vento da vegetação na sombra nativa, opt-in (SPEC-0795) ([c207074](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c207074c0545085b4399fe86b9352b1a7ed75a10))


### Performance Improvements

* **engine:** reaproveita o Vector2 do tamanho do backing store na RT HDR ([2eabd1b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2eabd1be658392d4c7fec3f1720fa744af81a05e))

# [1.16.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.15.0...v1.16.0) (2026-11-30)


### Bug Fixes

* **engine:** pausado não corre (zera a corrida na pausa) e teste do toque sem movimento (SPEC-0788) ([6955856](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6955856ec4dee9d3dec8ec482ea81c5392730f36))


### Features

* **engine:** corrida na câmera de 1ª pessoa, opt-in por sprintSpeed (SPEC-0788) ([c9f17d3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c9f17d338875e678bddfabf95302bdf0d4b310d0))

# [1.15.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.14.0...v1.15.0) (2026-11-30)


### Bug Fixes

* **engine:** bind do SkinnedMesh segue o matrixWorld do espelho no export (SPEC-0782) ([996f416](https://github.com/BuuhV-Projects/cortex-game-engine/commit/996f416a2d26801a92db08ec3cbbfec7b3a5e1d2))


### Features

* **engine:** ajuste PBR por objeto e por cena, opt-in (SPEC-0781) ([92533b3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/92533b3bacd196a6d32506053b199687db196356))
* **engine:** host sem pânico por limite de binding, PointLight, aoMap e environment aproximado no renderer próprio (SPEC-0783/0784/0786/0787) ([a51d98c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a51d98c466a4926500ad40e7f756271f84c29cea))

# [1.14.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.13.0...v1.14.0) (2026-11-29)


### Features

* **engine:** terreno e estrada com PBR, anti-ladrilho e perfil de acostamento, tudo opt-in (SPEC-0780) ([6584752](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6584752e1aa6914da3b6c679296dd1553a56ec21))

# [1.13.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.12.0...v1.13.0) (2026-11-29)


### Features

* **engine:** analógico direito gira a câmera de 1ª pessoa e setLook público (SPEC-0779) ([5088818](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5088818a662f4d8cf1496a1ad5ff8e7bf6e08140))

# [1.12.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.11.0...v1.12.0) (2026-11-29)


### Features

* **mcp:** mocap primeiro, pose nova se faltar (anim_library, baseSearch) (SPEC-0776) ([#129](https://github.com/BuuhV-Projects/cortex-game-engine/issues/129)) ([f3f95ca](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f3f95caf35a1a68305728b06590349d4ed7f1760))
* **studio:** projeto novo nasce com o pacote de animações no cortex.json (SPEC-0777) ([#130](https://github.com/BuuhV-Projects/cortex-game-engine/issues/130)) ([7e4cd24](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7e4cd2412a05b7bce0cd5a3b18a7bbcd252da244))

# [1.11.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.10.1...v1.11.0) (2026-11-29)


### Features

* **mcp:** biblioteca de mocap como pacote do cortex.json (kind animations, package:<id>) (SPEC-0775) ([#128](https://github.com/BuuhV-Projects/cortex-game-engine/issues/128)) ([5e84e58](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5e84e58e4bd1275b88e6ab30439dc8583b904b96))

## [1.10.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.10.0...v1.10.1) (2026-11-29)


### Bug Fixes

* **mcp:** anim_preview acompanha o clipe que anda (SPEC-0773) ([#127](https://github.com/BuuhV-Projects/cortex-game-engine/issues/127)) ([231a8a4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/231a8a4211735db4380cf994d1715b4b6df2de94))

# [1.10.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.9.0...v1.10.0) (2026-11-29)


### Features

* **mcp:** biblioteca de clipes (anim_import_fbx) e retarget de clipe de outro GLB (SPEC-0772) ([#126](https://github.com/BuuhV-Projects/cortex-game-engine/issues/126)) ([4deb355](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4deb3552391964fa4eb0d80300e57f648bd7b128))

# [1.9.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.8.0...v1.9.0) (2026-11-29)


### Features

* **mcp:** anim_write_clip parte de um clipe pronto do GLB (SPEC-0770) ([#125](https://github.com/BuuhV-Projects/cortex-game-engine/issues/125)) ([7b7abb6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7b7abb6e26e45dbdd5c4b7d393c6d9367795afdf))

# [1.8.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.7.0...v1.8.0) (2026-11-29)


### Features

* **mcp:** anim_rig cria esqueleto e skin para malha que deforma (SPEC-0768) ([#124](https://github.com/BuuhV-Projects/cortex-game-engine/issues/124)) ([db9ddc1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/db9ddc1d1e9fabf754a4578fa2e6b48f80a8ebf3))

# [1.7.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.6.3...v1.7.0) (2026-11-29)


### Features

* **mcp:** animação por IA por poses-chave (anim_skeleton, anim_write_clip, anim_preview) ([#123](https://github.com/BuuhV-Projects/cortex-game-engine/issues/123)) ([7ac01f6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7ac01f6d8056febc2712217d46b89f55cca35b0b))

## [1.6.3](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.6.2...v1.6.3) (2026-11-29)


### Performance Improvements

* **cook:** o basisu nativo encoda toda textura, com várias ao mesmo tempo (SPEC-0763) ([#122](https://github.com/BuuhV-Projects/cortex-game-engine/issues/122)) ([cd9f5ef](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cd9f5eff57b9184ac33672c37381da026abda087))

## [1.6.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.6.1...v1.6.2) (2026-11-28)


### Performance Improvements

* **native:** subidas grandes em lotes de 64 MiB e poll por quadro (SPEC-0761) ([#121](https://github.com/BuuhV-Projects/cortex-game-engine/issues/121)) ([031cfbd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/031cfbd93ba7d674d9fd7d93f1dc95d21e69897b))

## [1.6.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.6.0...v1.6.1) (2026-11-28)


### Performance Improvements

* **physics:** terreno como grade de alturas no Rapier e no raycast nativo (SPEC-0759) ([#120](https://github.com/BuuhV-Projects/cortex-game-engine/issues/120)) ([5ef5af6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5ef5af656861d01b48591c6fc49589b8bb66ed76))

# [1.6.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.5.0...v1.6.0) (2026-11-28)


### Features

* **scene:** camada do terreno e textura de estrada pelo KTX2 cozido, sem clone (SPEC-0757) ([#119](https://github.com/BuuhV-Projects/cortex-game-engine/issues/119)) ([126f108](https://github.com/BuuhV-Projects/cortex-game-engine/commit/126f108fd5495e7e94a6bce1ec4da8431b632170))

# [1.5.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.4.0...v1.5.0) (2026-11-28)


### Features

* **cook:** imagens soltas cozidas para KTX2 por uma lista do jogo (SPEC-0755) ([#118](https://github.com/BuuhV-Projects/cortex-game-engine/issues/118)) ([0eecc9c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0eecc9cb4695ad7d9ffc780a78f8cb5b30e31270))

# [1.4.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.3.1...v1.4.0) (2026-11-28)


### Bug Fixes

* **assets:** o request protege a URL pedida e conta o uso no pedido (SPEC-0753) ([2e7d568](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2e7d568a29b05f0175e1e321098635f45338b520))


### Features

* **assets:** AssetResidency, GLBs sob demanda com contador, dono e LRU por orçamento (SPEC-0753, ADR-0754) ([9f8ca1b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9f8ca1be8833f9d4e05b029444fc60711c95190a))
* **assets:** o AssetLoader divide a carga em andamento e solta uma URL (SPEC-0753) ([8965eed](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8965eed492d07b0d427e6f80674b97b790468882))

## [1.3.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.3.0...v1.3.1) (2026-11-27)


### Bug Fixes

* **template:** o hook de contrato do export só checa pasta de jogo, com cortex.json (SPEC-0752) ([#115](https://github.com/BuuhV-Projects/cortex-game-engine/issues/115)) ([410ecda](https://github.com/BuuhV-Projects/cortex-game-engine/commit/410ecdafb04f888abd5f6ced12cccc657b6a330a))

# [1.3.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.2.0...v1.3.0) (2026-11-27)


### Features

* **native:** soltar o RGBA da imagem PNG/JPG depois do upload (SPEC-0748) ([#113](https://github.com/BuuhV-Projects/cortex-game-engine/issues/113)) ([f3d2da5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f3d2da540d2f2de53375fb4677177bd15783d10f))

# [1.2.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.1.1...v1.2.0) (2026-11-26)


### Bug Fixes

* **studio:** comando que passou do prazo na fila do painel não executa, um save repetido não roda duas vezes (SPEC-0746) ([43ca90d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/43ca90d3b98594b7bc8584eece181324248b0f11))
* **studio:** comandos da ponte um por vez, arquivo do token só do dono e conexões fechadas ao sair (SPEC-0746) ([cf4bcf4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cf4bcf4428e286ec57b628f0e5e0d608fda5acc7))
* **studio:** listener da resposta da ponte só com o servidor no ar e a sobrescrita do save glb na SPEC-0746 ([69a0c98](https://github.com/BuuhV-Projects/cortex-game-engine/commit/69a0c98f070ac8de1738b0027be9257d3071d729))


### Features

* **studio:** auto-rig controlável sem mouse — ponte local, ferramentas rig_* no MCP cortex e atalhos da pegada (SPEC-0746, ADR-0747) ([ef6c85c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ef6c85c9633700397dc6e2b7ecbe8aad1d8ee714))

## [1.1.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.1.0...v1.1.1) (2026-11-26)


### Bug Fixes

* **studio:** gravar no GLB aceita o skin depois das animações (layout do Blender) e o backup do par sai do projeto (SPEC-0745) ([3e468c9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3e468c9c04b951ee8612a152b3311c126a863395))
* **studio:** poda do backup é melhor esforço, falhar nela não desfaz o gravar (SPEC-0745) ([aa28da5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/aa28da57913c013226e413c4b345450d9bf0f5a1))
* **studio:** poda os backups do gravar no GLB, ficam os 3 mais novos de cada arquivo (SPEC-0745) ([b0be4f0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b0be4f0fbedd5ffae0e1aabaf5d8ade5390f0758))

# [1.1.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.0.1...v1.1.0) (2026-11-18)


### Bug Fixes

* **steam:** nome plano recusado, copia velha da nuvem apagada e tipos no Studio (SPEC-0743) ([1a1cbda](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1a1cbda94f1a988f99f668790e811fbde7f4837a))


### Features

* **steam:** GameConfig grava no Steam Cloud pelo Remote Storage (SPEC-0743) ([80e0563](https://github.com/BuuhV-Projects/cortex-game-engine/commit/80e05631d3a68300a562110f65425d4bbd4e9d82))

## [1.0.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v1.0.0...v1.0.1) (2026-11-15)


### Bug Fixes

* **export:** crash do Node no encerramento depois do export pronto não reprova o export (SPEC-0741) ([e0e1c53](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e0e1c537a63f9fe466610e3fbb85699af3d4c487))

# [1.0.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.128.0...v1.0.0) (2026-11-15)


* refactor(studio)!: remove o Chat IA, o CLI cortex-ai e os SDKs da Anthropic (ADR-0736) ([b780d35](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b780d3589a8c3768de6a92225bf57aa48aa33c8f))


### Bug Fixes

* **instalador:** versiona o build/installer.nsh, ignorado pela regra build/ ([92f127d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/92f127db0afb1245582a04ead0a98df727fe5d27))
* **mcp:** falha do claude mcp add mostra o stderr no relatório (SPEC-0738) ([0551dd5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0551dd5cafd3e6d820ecaecd394660067989c5be))
* **mcp:** import_kit recusa only sem casamento e testes de caminho rodam no Linux (SPEC-0737) ([199432d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/199432da9f9ac6678027e11b04cb8612f106d59c))
* **mcp:** isInside compara caminhos reais, link para fora do projeto conta como fora (SPEC-0737) ([dc62cfc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dc62cfc2f93aea04aa0e4c5e7659ad932122a58a))
* **mcp:** validate_scene lê cena e overlay absolutos dentro do projeto com resolve (SPEC-0737) ([be10aa9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/be10aa94f3c22217e7a85b5563ad34c8de4e9596))
* **mcp:** validate_scene recusa overlay ausente ou ilegível em vez de validar sem ele (SPEC-0737) ([356712d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/356712d9a4353422a5f80bd2b84a8ca91f86cc53))


### Features

* **instalador:** checa requisitos e registra o MCP cortex no Claude Code (SPEC-0738) ([47f3ecb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/47f3ecb37e0a44ab5e92c34d2b374097b6e5c0c3))
* **mcp:** servidor MCP cortex com kits, assets, validacao de cena e API do engine (SPEC-0737) ([420d349](https://github.com/BuuhV-Projects/cortex-game-engine/commit/420d34946753070151f72592aec30f8ce2768d7a))


### BREAKING CHANGES

* o Studio nao tem mais painel de IA; use o Claude Code com o MCP cortex.

# [0.128.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.127.0...v0.128.0) (2026-11-14)


### Features

* **vehicle:** raio por roda, inclinação visual (VehicleLean) e estado do piloto (SPEC-0735) ([ca6945f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ca6945f1d5c2ca78492a83f768cf60ca4a9166d1))

# [0.127.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.126.3...v0.127.0) (2026-11-14)


### Features

* **native:** export copia as pastas soltas declaradas em cortex.json.looseDirs (SPEC-0733) ([aae5f7a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/aae5f7a8b33f1c075c89a48e77c8273baf2c81bd))

## [0.126.3](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.126.2...v0.126.3) (2026-11-14)


### Bug Fixes

* **native:** DXC carregado com o caminho em UTF-16 (pasta com acento) (SPEC-0731) ([326c10c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/326c10c74e1f625ea7d92c9e3c85032c9821ce2f))


### Performance Improvements

* **native:** shaders D3D12 compilados com o DXC pinado em vez do FXC (SPEC-0731) ([41cc93c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/41cc93c41cfab49d37d1a4a1da0f98612a5d45c8))

## [0.126.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.126.1...v0.126.2) (2026-11-14)


### Bug Fixes

* **native:** áudio num dispositivo lógico só e flush da voz sem laço (SPEC-0730) ([eb13c10](https://github.com/BuuhV-Projects/cortex-game-engine/commit/eb13c10c50d53a519e3f230fde8f2d6d8362c7ab))

## [0.126.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.126.0...v0.126.1) (2026-11-13)


### Bug Fixes

* **physics:** roteável sem conferir a matriz enquanto o espelho do host não se instala (SPEC-0729) ([0a5dd93](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0a5dd93d401b6fa3b252cb9ba0637d2bfb875dbe))


### Performance Improvements

* **physics:** BVH em JS só para malha que o raycast nativo não reproduz (SPEC-0729) ([b0e43b9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b0e43b921a784582ccab37982bc1d8ce4e92867a))
* **terrain:** índice, normais e esfera da grade em arrays planos (SPEC-0729) ([82cf093](https://github.com/BuuhV-Projects/cortex-game-engine/commit/82cf093760e0bff5e0ce5dc1d911f7c6c5bb4286))

# [0.126.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.125.0...v0.126.0) (2026-11-13)


### Bug Fixes

* **scene:** alturas tipadas do nó terrain aceitam qualquer buffer (SPEC-0728) ([bd32461](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bd32461fc4834ac74e3dd7f6ed8c07808634228f))


### Features

* **terrain:** setPaint com bytes e alturas como array tipado (SPEC-0728) ([3000e89](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3000e89a86a8be24e5bddbdca666639162783fbc))

# [0.125.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.124.0...v0.125.0) (2026-11-12)


### Bug Fixes

* **render:** efeito embaixo d'água desliga no PostFX e no host (SPEC-0726) ([dc27fbc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dc27fbc4b9ad0961983c402f0ace7875e2674b23))
* **render:** tinta da água depois da vinheta no PostFX, como no host (SPEC-0726) ([84d1ea4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/84d1ea4d92195028d9106d59884e7b0dadece9ff))
* **render:** uniforms do efeito nascem zerados no host nativo (SPEC-0726) ([bb31389](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bb31389acedcdd36e23f47c71044134cdf8d689b))


### Features

* **render:** efeito de tela embaixo d'água nos dois alvos (SPEC-0726) ([70a49dd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/70a49dd3440f8183aa550eb435a587112721699a))


### Performance Improvements

* **render:** PostFX só usa o grafo com água enquanto o efeito está ligado (SPEC-0726) ([e301016](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e30101611ef4b6652176edf823bc2d3909c3bb5e))
* **render:** sem grafo com água no PostFX quando o host nativo aplica o efeito (SPEC-0726) ([9fd635d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9fd635d86eaa8561485a6310cd286fefd178ab6f))

# [0.124.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.123.1...v0.124.0) (2026-11-12)


### Features

* **native:** efeito de tela embaixo d'água no blit do host (SPEC-0726) ([6921c46](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6921c46da6643fd6b04bb5d66a33d68e9962f300))

## [0.123.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.123.0...v0.123.1) (2026-11-11)


### Bug Fixes

* **auto-rig:** profundidade da junta também pelas arestas que cruzam a altura (SPEC-0725) ([7aa939f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7aa939f2b313a52956739a1f237b22eea24fdd8b))

# [0.123.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.122.0...v0.123.0) (2026-11-10)


### Bug Fixes

* **studio:** roda a cópia confirmada dos ganchos e nega sem confirmação (SPEC-0724, adendo 1) ([b4ad46c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b4ad46c9f95e84d11c2e687c16b7daf5202cfeb3))


### Features

* **studio:** confirma os ganchos do projeto antes de rodar no Blender (SPEC-0724, adendo 1) ([c644326](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c6443262e6d8f3960297017dd7f5975a16af0381))

# [0.122.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.121.3...v0.122.0) (2026-11-10)


### Bug Fixes

* **studio:** Aprovar grava o manifest antes de publicar e registro ilegível vira aviso (SPEC-0724) ([e3dd999](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e3dd9997afbbc89b5caf2722d4274418374bb93a))
* **studio:** criar a pasta do backup também devolve 2 se falhar (SPEC-0724) ([b4178fb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b4178fb3b616d323fd305d566e007fe7444becb7))
* **studio:** Desfazer volta o published à publicação anterior (SPEC-0724) ([84988d3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/84988d34e66e706ed8a234fb257db6c2ca73c3dc))
* **studio:** o close atrasado do Blender morto não esquece o Blender novo (SPEC-0724) ([4f67c30](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4f67c30803d7f939b83c03fa909defbd2d951190))
* **studio:** Parar e execução nova cancelam o pipeline entre as etapas (SPEC-0724) ([c4ca0b0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c4ca0b035a15334e3f392dacdb46ca0dd5d6c236))
* **studio:** timeout da etapa mata o Blender com os filhos (SPEC-0724) ([43f41c9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/43f41c95f7241d1e8d916aa88ceae532435cce96))
* **studio:** work e hooks da config do auto-rig só dentro do projeto (SPEC-0724) ([693561d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/693561d3518b18766aacb57eebd6144b7b1df9a6))


### Features

* **studio:** auto-rig por marcadores sem prepare-character.sh (SPEC-0724) ([f33f4cc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f33f4cc471b4750b9f2e5389ef01e2fd564d57a2))

## [0.121.3](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.121.2...v0.121.3) (2026-11-10)


### Bug Fixes

* **studio:** prévia do player mostra e edita a variante #player dele (SPEC-0722) ([9d973e4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9d973e4782ae1bcea3d1ab73df45bc693cda88a3))

## [0.121.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.121.1...v0.121.2) (2026-11-09)


### Bug Fixes

* **studio:** arrasto da pegada relativo ao começo e prévia do NPC com a pegada do player (SPEC-0721) ([e4fab14](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e4fab1443aab0a4479366e424d810e340ed7a806))

## [0.121.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.121.0...v0.121.1) (2026-11-09)


### Bug Fixes

* **physics:** CharacterBodyComponent.teleported() pula a varredura do passo no próximo tick (SPEC-0718) ([4d6dfd4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4d6dfd4ec6c5b1f9c5f5574b24a776a8f5f9d940))

# [0.121.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.120.0...v0.121.0) (2026-11-09)


### Bug Fixes

* **studio:** salvar pose não cria a pegada ARMA#player e mantém a indentação da config (SPEC-0719) ([84a4790](https://github.com/BuuhV-Projects/cortex-game-engine/commit/84a47900779eb7ca077b3f1a0467b3930b0d6e73))


### Features

* **studio:** lista pesquisável no "Aplicar a: Selecionados" do ajuste de pose (SPEC-0718) ([140fb14](https://github.com/BuuhV-Projects/cortex-game-engine/commit/140fb14c9823af353667e03d44b1ffa5b69445e0))

# [0.120.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.119.0...v0.120.0) (2026-11-09)


### Features

* **native:** location.reload() reinicia o jogo no host (SPEC-0717) ([#84](https://github.com/BuuhV-Projects/cortex-game-engine/issues/84)) ([bcfa2f4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bcfa2f4aaaa24ffe509126a433743c35295d7b3f))

# [0.119.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.118.0...v0.119.0) (2026-11-08)


### Features

* **ui:** fonte de arquivo por widget nos backends DOM e nativo (fontFamily, loadUiFont, [@font-face](https://github.com/font-face)) ([1187e36](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1187e36b12f7ecbeb2cdbe143ba6aa0b4100c951))

# [0.118.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.117.0...v0.118.0) (2026-11-08)


### Bug Fixes

* **achievements:** storeStats que falha deixa a conquista pendente e o envio e refeito no proximo unlock/has ([567ed90](https://github.com/BuuhV-Projects/cortex-game-engine/commit/567ed90fe122b874ee2350861ee8f29fcdf63588))


### Features

* **achievements:** conquistas multiplataforma com factory por gamePlatform e envio unico (SPEC-0713, ADR-0714) ([27ef7ab](https://github.com/BuuhV-Projects/cortex-game-engine/commit/27ef7ab3e8c02a8fc0b4b3c8bff79e419cd6af37))
* **achievements:** NullAchievements e o padrao da factory (valor desconhecido, ponte que lanca e falha ao ler a plataforma) ([49801df](https://github.com/BuuhV-Projects/cortex-game-engine/commit/49801dfd0f98a2827259a68d8f142eedc4ad8de8))

# [0.117.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.116.0...v0.117.0) (2026-11-07)


### Bug Fixes

* **studio:** reaproveita TARGET_SEP, jobGrips sem asserção e teste do NPC que herda a pegada do grupo (review do PR 80) ([c6fe2bf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c6fe2bfc1f9dd7a5d5b43574c444a10fa0d92eb0))


### Features

* **studio:** pegada da arma por personagem — a do NPC não sobrescreve a do player (SPEC-0711, ADR-0710) ([d5dd414](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d5dd4145942744a1e58a3f2fc7adc2f9ada3d95e))

# [0.116.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.115.1...v0.116.0) (2026-11-07)


### Features

* **studio:** vistas do teclado numérico na prévia do Auto-rig (SPEC-0710) ([60218d6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/60218d6623bd3acc93aa1e2590cc676472bde9eb))

## [0.115.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.115.0...v0.115.1) (2026-11-07)


### Bug Fixes

* **studio:** Gravar no GLB leva a pegada da arma mesmo sem clipe a assar (SPEC-0709) ([b01c412](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b01c412bec9dc46506315132ef058a7662e308a2))
* **studio:** texto próprio para só pegada, hint com a pegada, comparação sem ordem de chaves e teste do runBake (review do PR 79) ([15a2234](https://github.com/BuuhV-Projects/cortex-game-engine/commit/15a223465d969c8b8d75a2dd8ab7a7ed7e8aa567))

# [0.115.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.114.0...v0.115.0) (2026-11-07)


### Bug Fixes

* **studio:** o ajuste dos braços some na prévia do NPC (o display vencia o hidden); teste do assado num NPC com os dados reais (SPEC-0708) ([bd9620a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bd9620a973d263a5d4c475be4f5a79c96e249b89))
* **studio:** reeditar num NPC uma chave gravada do player tira o space player (review do PR 78) ([9daca3f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9daca3fabcd20e86c938d89d942f0fbf753b465d))


### Features

* **studio:** chave de ajuste por personagem (clipe@ARMA#ALVO), herança por espaço e o aplicar a (SPEC-0708) ([4f34fcf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4f34fcf71ad4f16d04e312195f63b3524367f965))
* **studio:** prévia do NPC, aplicar a todos/só este/selecionados e o assado no GLB dos NPCs (SPEC-0708) ([e024b55](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e024b550e296ac6785688cea812908b52f0d552a))

# [0.114.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.113.1...v0.114.0) (2026-11-07)


### Bug Fixes

* **studio:** correções da revisão adversarial do assado no GLB (SPEC-0704) ([a1f0332](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a1f033294ddacb546cdc6d0b307e6c7b3b4167d3))
* **studio:** insideProject aceita nome de arquivo que começa com '..' (review do PR 72) ([9b462e5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9b462e5877367674c915ebe70b0bb9f566e2f31b))
* **studio:** recusa gravar no GLB com o JSON do skin ilegível (review do PR 72) ([c4c86e1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c4c86e1dc60384802209241c0ac109ff2651f21a))


### Features

* **studio:** gravar o ajuste de pose e as variantes clipe@ARMA no GLB do jogo (SPEC-0704) ([e0a4c3f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e0a4c3f3bc0dedf16a2602d07631c2eee13855f6))

## [0.113.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.113.0...v0.113.1) (2026-11-07)


### Bug Fixes

* **studio:** desconecta o ResizeObserver da vista dos marcadores e testa hasRigPipeline (review do PR 73) ([646e30f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/646e30fee3f25aff5b42be2535b0599b837024c5))
* **studio:** registra no debug a falha ao listar tools/ do projeto (review do PR 73) ([f49d829](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f49d829bd70629c11b3ac1ed05e682aa587d34ab))
* **studio:** sem o pipeline Desfazer/Aprovar/Recusar ficam escondidos (o CSS da barra vencia o hidden; review do PR 73) ([8bb3c8e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8bb3c8ec9f11fa63a1b397ed6f663321d036d409))
* **studio:** sem o pipeline o painel não cria a aba Marcadores nem o WebGL dela (review do PR 73) ([5991cea](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5991ceadf4f4e06d44468db4921b23bc9b430110))

# [0.113.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.112.0...v0.113.0) (2026-11-07)


### Bug Fixes

* **studio:** readAnimations devolve o nome do nó como o replaceAnimations casa (review do PR 74) ([ca4f7c2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ca4f7c26e1f68f2d18c5cfd3acf2dc538d79c33e))
* **studio:** replaceAnimations recusa canal sem path/interpolação suportados e animação repetida no GLB (review do PR 74) ([0755025](https://github.com/BuuhV-Projects/cortex-game-engine/commit/07550253d59ff921ef0032ac60df3924fff2376f))


### Features

* **studio:** troca só o bloco de animação de um GLB, sem tocar na malha (ADR-0705) ([7e25f99](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7e25f9937ea221e1aa6a17a451cfb2f6bda31ffa))

# [0.112.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.111.0...v0.112.0) (2026-11-07)


### Features

* **studio:** limite de junta e auxiliares de cotovelo/joelho na prévia do ajuste de pose (SPEC-0704) ([935dceb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/935dcebbf49dab4033eff10b5bd69715f8ac6070))

# [0.111.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.110.2...v0.111.0) (2026-11-07)


### Bug Fixes

* **studio:** carga das armas compartilhada entre chamadas e refeita após falha (review do PR 71) ([62c69c2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/62c69c2b78e6027116429b9e541f46ae19d0b054))
* **studio:** Ctrl+Z restaura a edição crua da chave, sem fixar o herdado (review do PR 71) ([910b35f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/910b35f9292962b0e99d5fbced115725151d413f))
* **studio:** variante clipe@ARMA herda campo a campo do clipe base (review do PR 71) ([2febd3d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2febd3d45bd69c71d871249f9109091a241774de))


### Features

* **studio:** arma na mão no ajuste de pose do auto-rig (SPEC-0703) ([5f67848](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5f67848b8763185656e9971266fa6e3d44dbf047))

## [0.110.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.110.1...v0.110.2) (2026-11-06)


### Bug Fixes

* **native:** comentário do cabeçalho do webaudio-lite em duas linhas (review do PR 70) ([f48bfed](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f48bfed55e31aa7a144fc0bde7b9335a02c82488))
* **native:** suspend/resume do AudioContext calam e devolvem as vozes vivas (SPEC-0701) ([4e89c6c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4e89c6cdda72859144156fc775d5b249ab1ecb02))
* **native:** voz nova poda as one-shots vencidas do __voiced (review do PR 70) ([b0a3bdd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b0a3bdd4f5860dcea12e01949ab0d55989885d90))

## [0.110.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.110.0...v0.110.1) (2026-11-06)


### Bug Fixes

* **native:** áudio do host decodifica OGG, atenua por distância, muda o tom ao vivo e retoma da pausa (SPEC-0700) ([a1cb475](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a1cb4753c99f6af485e49d43238160cda4f662e0))

# [0.110.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.109.0...v0.110.0) (2026-11-06)


### Features

* **studio:** barra de progresso do export com o arquivo e a textura em curso (SPEC-0699) ([8fcce5c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8fcce5c9be871d598f933ebdc67469b0bdf21ee6))

# [0.109.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.108.1...v0.109.0) (2026-11-05)


### Features

* **engine:** hot reload de script e GLB sem recarregar a cena (ADR-0698, SPEC-0697) ([#67](https://github.com/BuuhV-Projects/cortex-game-engine/issues/67)) ([6832705](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6832705beae27274d25e066c162d2ba2b439ca28))

## [0.108.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.108.0...v0.108.1) (2026-11-05)


### Bug Fixes

* **vite:** cada raiz varre só a si mesma, e o Play retenta sozinho (SPEC-0696) ([#66](https://github.com/BuuhV-Projects/cortex-game-engine/issues/66)) ([8e77e89](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8e77e893a40e1b79a88374220605abe318d436c0))

# [0.108.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.107.0...v0.108.0) (2026-11-05)


### Features

* **studio:** aviso 'Montando a cena' durante a carga do jogo (SPEC-0695) ([#65](https://github.com/BuuhV-Projects/cortex-game-engine/issues/65)) ([380058d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/380058d1a58dcd4649f99eaf00ae30ed17e1474b))

# [0.107.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.106.0...v0.107.0) (2026-11-05)


### Features

* **studio:** barra de progresso no carregamento do Play (SPEC-0694) ([#64](https://github.com/BuuhV-Projects/cortex-game-engine/issues/64)) ([82dacbd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/82dacbd0e35d6bd168df9221f8e046e6b9138a0e))

# [0.106.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.105.2...v0.106.0) (2026-11-05)


### Bug Fixes

* **studio:** Reiniciar do aviso de pré-bundle faz Stop + Play (review do PR 63) ([9773335](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9773335da9d9ea99171728497b8e1ed419dbf251))


### Features

* **studio:** Preview avisa durante o pré-bundle do vite e oferece reiniciar (SPEC-0694) ([bb57e47](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bb57e4750a01242181a56516297803d18a619193))

## [0.105.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.105.1...v0.105.2) (2026-11-05)


### Bug Fixes

* **studio:** Play ignora o fechamento de um vite anterior (SPEC-0693) ([#62](https://github.com/BuuhV-Projects/cortex-game-engine/issues/62)) ([c97a8dd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c97a8dd5df7e4811404c20b02a102de06cee8d61))

## [0.105.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.105.0...v0.105.1) (2026-11-05)


### Bug Fixes

* **studio:** extra libs do projeto são descartadas na troca de projeto (review do PR 61) ([bc3048e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bc3048e1038c1191cae3eb3bad43a0b8a9b49c19))
* **studio:** monaco sem models pré-criados — cura do listener LEAK na abertura (SPEC-0692) ([082d436](https://github.com/BuuhV-Projects/cortex-game-engine/commit/082d436287091de6317acd3384f5072acc6a1bbf))
* **studio:** token de geração elimina a corrida entre project-open concorrentes (review do PR 61) ([747db24](https://github.com/BuuhV-Projects/cortex-game-engine/commit/747db24a39fd6ab5bf29d5da8e14e2225fcb376f))

# [0.105.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.104.2...v0.105.0) (2026-11-05)


### Bug Fixes

* **sombra:** achados da revisão complementar e recorte alfa sem reler recusa fixa ([9e1618d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9e1618d57ab7e4776d29687300b82ef49713017d))
* **sombra:** o relato do passe muda só com o estado da CSM, não com a contagem ([2a7982f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2a7982f42371b8d36a70dddb50ca7130a3c8375e))
* **sombra:** seções do perfil da CSM fecham em finally ([bcd0494](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bcd04949260bbd8bd62e28dcb93118c48439d4ad))


### Features

* **sombra:** CSM nativa com receptores (SPEC-0690) ([f19b568](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f19b56894dabbf15dd12a4d6ec8d91aab2a0c0c4))
* **sombra:** geometria e UV do passe de sombra vindos do renderer nativo (ADR-0692) ([96a4faa](https://github.com/BuuhV-Projects/cortex-game-engine/commit/96a4faa6ea0cc1c3af9b5d5b9e3d59197ddd579c))


### Performance Improvements

* **sombra:** cronômetro separa o fechamento do encoder do submit ([8fca9ed](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8fca9ed60b8405a5c5a121e483cbebfa3759973f))
* **sombra:** recorte alfa em rodízio e cronômetro de diagnóstico do passe nativo ([2cfc16d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2cfc16d62ead52c574a3a47935705ca00b8c6c94))
* **sombra:** recorte alfa sai sem consultar o provedor quando nada mudou; seções do perfil na CSM nativa ([ec22703](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ec22703ec0f5b48b7fbd767fe28a12649c018924))
* **sombra:** uniformes da cascata numa escrita só ([ac6b5f9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ac6b5f963855310f9684075b44a8f41945a40ec0))

## [0.104.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.104.1...v0.104.2) (2026-11-05)


### Bug Fixes

* **studio:** tipa os imports ?worker e registra a divisao do Editor ([92abe8f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/92abe8f420d7a678b2c015718d1f9393e9283de4))

## [0.104.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.104.0...v0.104.1) (2026-11-05)


### Performance Improvements

* **host:** ocupação-alvo do coletor do Hermes em 0,7 (ADR-0689) ([ec65bd3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ec65bd384ef47e4e559d142a2e6a509bea58afd6))

# [0.104.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.103.1...v0.104.0) (2026-11-04)


### Bug Fixes

* **trace:** PerfTrace.d.ts autocontido para o vendor (SPEC-0688) ([6d41a97](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6d41a975ae6dba48c600b386465409f710b09af1))


### Features

* **trace:** contadores de diagnóstico no perf-trace (SPEC-0688) ([74323a3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/74323a3c0437a2705c650b41209c0d4e86a9c8b6))

## [0.103.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.103.0...v0.103.1) (2026-11-04)


### Bug Fixes

* **frota:** malha trocada no Object3DComponent recebe a pose do carro (SPEC-0687) ([febe613](https://github.com/BuuhV-Projects/cortex-game-engine/commit/febe61338126f008f13ab3108ab65360a46eddce)), closes [#53](https://github.com/BuuhV-Projects/cortex-game-engine/issues/53)


### Performance Improvements

* **frota:** carro com pose externa fora do passo do VehicleArcadeSystem (SPEC-0687) ([c6d7e0c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c6d7e0ce62af9ddc200553d4cb3ce2f64f4fb66f))

# [0.103.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.102.1...v0.103.0) (2026-11-04)


### Features

* **native:** camadas e esfera do objeto no culler do passe principal (SPEC-0686) ([dae59e2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dae59e27cf7abf84244b02ee61bf23ac31fe5d2a))


### Performance Improvements

* **render:** projeção nativa sem layers.test e sem teste de esfera do objeto em JS (SPEC-0686) ([d3c37e3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d3c37e32b88bf6a48e466526f846376952186cb5))

## [0.102.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.102.0...v0.102.1) (2026-11-04)


### Performance Improvements

* **render:** alvo da receita nativa lido uma vez por lista (SPEC-0685) ([d1ca119](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d1ca1194867feccc0c8cb456f8ada562e60f7010))

# [0.102.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.101.1...v0.102.0) (2026-11-04)


### Bug Fixes

* **sync:** congela também o colisor estático invisível (SPEC-0684) ([79b4c3c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/79b4c3c01425feed26543c066c414d2c1b29af26))


### Features

* **native:** versão da matriz de mundo por candidato da projeção principal (SPEC-0682) ([41cb51c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/41cb51ccab89340189432b361d60b163d7ffa66e))
* **render:** projeção repassa a versão do mundo e RS1/renderer nativo pulam a matriz parada (SPEC-0682) ([86a2098](https://github.com/BuuhV-Projects/cortex-game-engine/commit/86a2098b2837f919b59824e8fbff815d39d8415f))


### Performance Improvements

* **render:** uma travessia de matriz por render de cena no caminho three (SPEC-0680) ([60a7b68](https://github.com/BuuhV-Projects/cortex-game-engine/commit/60a7b686722cba8efb46d383e941932a848cb30f))
* **sync:** congela no Object3DSync as entidades estáticas fundidas pelo merge (SPEC-0684) ([770d32b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/770d32b49d99c5c7058fbc6d0d66ff27a0e60b0c))

## [0.101.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.101.0...v0.101.1) (2026-11-04)


### Bug Fixes

* **ecs:** cache da consulta do tick em WeakMap e descrição fiel da esfera da Vegetation (SPEC-0675, ADR-0676) ([deef88a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/deef88a9fe2b8dc5e4fbc5c89ef71a780cced923))
* **mirror:** linha igual refaz o mundo escrito pelo JS e nó oculto confere a geometria ao reaparecer (SPEC-0678) ([402486e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/402486e76c85110225df6a93afaeee9f2e41b576))
* **perf:** escrita inteira da Vegetation com faixa explícita, updateWorldMatrix suja o slot e escala 0 não é tronco (SPEC-0675/0678) ([44595c1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/44595c1af288bd4dcc13dad27b9cfe6ca3979536)), closes [#46](https://github.com/BuuhV-Projects/cortex-game-engine/issues/46)
* **scene:** 1º quadro do CSM escalonado redesenha todas; esfera da vegetação ignora escala 0 (SPEC-0675) ([8ac41ac](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8ac41aceedebc07215b5cb885e2d4fb858a8bf4e))


### Performance Improvements

* **ecs:** consulta do tick em cache por versão de estrutura, sem iterador nem array por quadro (SPEC-0675, ADR-0676) ([bc380e3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bc380e39b9a182e96a99e685ee6276b1ec02c932))
* **ecs:** perfil por sistema usa o profileLabel, legível no bundle minificado (SPEC-0671) ([be9759d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/be9759d29ea7a271d82675a0392adecfa81720ac))
* **ecs:** TerrainCollisionSystem só reclassifica quando a estrutura do ECS muda (SPEC-0674) ([dce5eb2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dce5eb21f897453b4ae479c0aa71890c18d81965))
* **ecs:** World.tick reusa a query de cada sistema enquanto a estrutura não muda (SPEC-0673) ([7990fec](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7990fec752bb6940c6e5d97916e9c972552ef5a2))
* **editor:** throttle da ponte segura a descrição do estado, não só o envio (SPEC-0671) ([49d28d6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/49d28d6aa4a63b851162836723d1c523c724e1f6))
* **mirror:** rotação reescrita com o mesmo valor não suja o slot e a varredura pula nó oculto e sem material (SPEC-0678) ([50c4ff7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/50c4ff746bede6f082b79994ee2dc82e0560bcd6))
* **native:** estado da roda lido uma vez por roda por quadro no shim do Rapier (SPEC-0671) ([971b349](https://github.com/BuuhV-Projects/cortex-game-engine/commit/971b3498b1cc0e0c621dfaa6fc04e20a1d1f2738))
* **native:** linha de sync igual não recompõe nem propaga a subárvore no espelho (SPEC-0678) ([af5b217](https://github.com/BuuhV-Projects/cortex-game-engine/commit/af5b217cec4a0d467cd4abf5cbd59c83365d988f))
* **physics:** advance calcula os subpassos num scratch, sem alocar por quadro (SPEC-0671) ([f3f0894](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f3f0894355944d40f8cf5f30740edb426d898cbd))
* **physics:** coleta do personagem em pilha explícita, troncos por versão e em grade (SPEC-0674) ([ee49f1b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ee49f1b185f38be8be6b92b9ad4af5c92ed7ff17))
* **physics:** rebuild do NearMeshIndex só recalcula e reposiciona o slot sujo (SPEC-0674) ([e2d76f1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e2d76f16718dd0431d4041e01e64ff3ce82523f4))
* **physics:** teto de 3 subpassos por quadro no advance, com o excedente descartado (SPEC-0671, ADR-0672) ([73bce40](https://github.com/BuuhV-Projects/cortex-game-engine/commit/73bce40d24798bf0dd9b643d24c3fb226299b088))
* **scene:** CSM escalonado no caminho three e queries de medição lidas só quando mudam (SPEC-0675) ([f840df7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f840df7333121f868d258022e849b6a124b0f380))
* **scene:** Vegetation escreve a matriz e a esfera direto, com escrita sem cópia e por faixa (SPEC-0675) ([f1e67ff](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f1e67ff82309cca5ee30216a1221b8747fdaad00))
* **systems:** Object3DSyncSystem só escreve no Object3D o que difere do transform (SPEC-0673) ([a929edb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a929edb05843c36fe016515842abb04cde5210b6))
* **ui:** camada de UI do host limpa no passe do render, sem submit avulso, e mede na seção uiLayer (SPEC-0679) ([1afe276](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1afe276b01fbdfee8d6acafbf3b8d1bda77520a7))

# [0.101.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.100.1...v0.101.0) (2026-11-03)


### Features

* **tools:** refine-asset --simplify com meshoptimizer, UV e costura preservadas (SPEC-0670) ([#40](https://github.com/BuuhV-Projects/cortex-game-engine/issues/40)) ([604547e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/604547e49b6b921c3473e28d1e9f083fd663c9ca)), closes [#42](https://github.com/BuuhV-Projects/cortex-game-engine/issues/42)

## [0.100.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.100.0...v0.100.1) (2026-11-03)


### Bug Fixes

* **ci:** Claude review comenta com o GITHUB_TOKEN; a troca pelo token do App dava 401 (TDR-0012) ([7691947](https://github.com/BuuhV-Projects/cortex-game-engine/commit/76919479794bc5983bc04d84a261fd34141944db))

# [0.100.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.99.1...v0.100.0) (2026-11-03)


### Features

* **regras:** sem pendência de refatoração e no máximo 20 testes por arquivo (SPEC-0668) ([f93bf55](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f93bf55baca19bb7e690ecfa16f241eff7eba8c6))

## [0.99.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.99.0...v0.99.1) (2026-11-02)


### Performance Improvements

* **native:** teto do heap do Hermes em 3,75 GB e heap no perf-trace (ADR-0663, SPEC-0664) ([c55ef97](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c55ef979f765a012480912bb55c79fa94054e429))

# [0.99.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.98.2...v0.99.0) (2026-11-02)


### Features

* **native:** escala de render declarada no cortex.json do jogo (SPEC-0667) ([#39](https://github.com/BuuhV-Projects/cortex-game-engine/issues/39)) ([af63f5d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/af63f5d23f0b6a07b4127f8768d9b976e07570f1))

## [0.98.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.98.1...v0.98.2) (2026-11-02)


### Bug Fixes

* **scene:** malha do mergeSubtree fica fora da fusão estática global (SPEC-0666) ([#37](https://github.com/BuuhV-Projects/cortex-game-engine/issues/37)) ([a1146b9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a1146b97a3826e746aed50325066ed5e6d1fd161))

## [0.98.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.98.0...v0.98.1) (2026-11-02)


### Bug Fixes

* **native:** tempo de GPU do pass-timing converte ticks pelo período do timestamp (SPEC-0665) ([1dccc43](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1dccc43bae4cbf160fc6c9f6d9db260bd825ad71))

# [0.98.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.97.0...v0.98.0) (2026-11-02)


### Bug Fixes

* **native:** do Rapier com patch só os fontes que o cargo compila (SPEC-0660) ([5d8cb86](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5d8cb86362452b125fe0f68526c79f9005ccf823))
* **native:** export recusa host/DLL do Rapier mais velhos que os fontes (SPEC-0660) ([ec9d12d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ec9d12d458613b5a41b56b365054a566c32b0856))
* **native:** selo de build, fontes do bloom e do Rapier com patch, comando por alvo (SPEC-0660) ([e7cd72a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e7cd72a8fcd5590fef8f16f0f35e8e3f351ba49d))
* **render:** camada nova do terreno marca o material para o renderer nativo reler (SPEC-0662) ([b166879](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b16687914daa6d22cffabe7205c73a65a1f30bd8))


### Features

* **render:** terreno pintado no renderer nativo (SPEC-0662) ([31e960e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/31e960e4abeba8b663e51c7a133eac03aff9aa4d))

# [0.97.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.96.3...v0.97.0) (2026-11-02)


### Bug Fixes

* **render:** standard recusa mapa em uv1 e galeria testa metalness (SPEC-0659) ([ad8303f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ad8303f228e223f1080a9dda80f45fb325e13f7b))


### Features

* **render:** standard nativo com normalMap, metal/rough, specular/ior e cor de vértice (SPEC-0659) ([3ae6758](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3ae67581bb1b3793a7a2ba5af04d9e66ba84ec55))

## [0.96.3](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.96.2...v0.96.3) (2026-11-02)


### Bug Fixes

* **physics:** índices do trimesh sem array JS intermediário (SPEC-0661) ([fa4c5d0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fa4c5d06d64f19799545c1c9a989b1ef110097cb))

## [0.96.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.96.1...v0.96.2) (2026-11-02)


### Bug Fixes

* **espelho:** manda ao host o TRS da matrix de nó com matrixAutoUpdate desligado ([b482e0a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b482e0a2452f5133fafbb236c251c738d631977a))

## [0.96.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.96.0...v0.96.1) (2026-11-02)


### Performance Improvements

* **editor:** precompile não aquece com o editor ativo (SPEC-0657) ([cbf27a4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cbf27a43aef6e5f25181bd741085d5276c92318a))

# [0.96.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.95.0...v0.96.0) (2026-11-02)


### Bug Fixes

* **ci:** gate do Greptile exige editor do tipo Bot; login no GraphQL vem sem [bot] (SPEC-0654) ([6cc0e5b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6cc0e5be2d2764faf3835fd416b759d61c6f6f21))
* **ci:** nota do Greptile só vale com a última edição do corpo feita por ele; diff lido com -z e cabeçalho só antes do @@ (SPEC-0654) ([6bc4cc8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6bc4cc86428131473a3eb066863ea8e6859dd502))
* **physics:** chassi pode dormir e trânsito cinemático sai do laço do VehicleArcadeSystem ([2185d8a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2185d8a23c4e0c41063f7c39e6200d0db07c9cb2))
* **template:** barra depois de string é divisão, não regex que esconda console.log ([bf72bfa](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bf72bfa8d8cc3dcf779decda0b05d027f98c73ef))
* **template:** chamada antiga não reprova por comentário inserido entre seus pedaços ([adbb9ed](https://github.com/BuuhV-Projects/cortex-game-engine/commit/adbb9ed6b47a566b434e230d37f04c1beb9b18a5))
* **template:** comentário de bloco aberto no diff não esconde console.log das linhas seguintes ([9687001](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9687001c4769b02c19f6b4938544f16abe79813e))
* **template:** console.log achado no arquivo inteiro do head e reprovado só em linha adicionada ([fed2ec3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fed2ec3ca1836f8913eb2fb6ba8b5a62436138a2))
* **template:** interpolação de crase é código e aspas em regex não abrem string na busca de console.log ([a58ae4d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a58ae4d4a9cac1fd5154cd9587daba288dc588a5))
* **template:** regras do repo com pendência por caminho exato e console.log sem strings nem comentários ([b39b696](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b39b696325ee8e85d7194c5367936310dd43e882))
* **template:** regras do repo conferem a revisão do head, não o merge do pull_request ([6eadce6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6eadce6cf2947a2f5901a5ebce19a884726a0280))
* **veiculo:** malha recebe a pose final do carro que dorme no meio do quadro ([10c18f9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/10c18f92109552c1a9c993d92f121a93d9725b0d))


### Features

* **template:** job Regras do repo no PR do projeto novo ([91cce15](https://github.com/BuuhV-Projects/cortex-game-engine/commit/91cce153814912037bc3489655b1c35ddb018756))


### Performance Improvements

* **physics:** carro parado dorme e sai da simulação do VehicleArcadeSystem ([d141abf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d141abf80fcfd6d882b07655c29936f2c3de178a))

# [0.95.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.94.0...v0.95.0) (2026-11-01)


### Bug Fixes

* **core:** aquecimento instala o espelho na carga e cria o mapa de sombra antes do quadro revelado ([9f0ee04](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9f0ee0461165af4e6e77c654d4d6261ecd7a9d2d))
* **scene:** terrenos compartilham a textura de camada por URL (OOM do export do Port Hollow) ([548c6c2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/548c6c214f82e38d3cf34f596dfc61b8b6f7e620))
* **template:** loader com cache por URL marcado com native-contract: cached-loader não é acusado pelo hook ([423b43d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/423b43dd4d0bd6d2d29986d90f25f6f05fd245ef))


### Features

* **template:** hook do nativo acusa loader do three fora do cache por URL ([29aae7e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/29aae7e3b42c34e247504e913b674ae3d8de2519))

# [0.94.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.93.0...v0.94.0) (2026-11-01)


### Bug Fixes

* **native:** inflate lê o tamanho de saída do stb depois da chamada ([711bf52](https://github.com/BuuhV-Projects/cortex-game-engine/commit/711bf5281fdfee89fc9f1497f01b126b1c1e9b79))


### Features

* **native:** __cortexInflate no host (deflate, deflate-raw e gzip via stb_image) ([538075b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/538075b7cc48734d35f9201f01e5a2d37d3c50ab))
* **native:** DecompressionStream, ReadableStream, Blob.stream e Response(stream) no prelude do host ([96ff352](https://github.com/BuuhV-Projects/cortex-game-engine/commit/96ff352263a1397c87278c22830dbdc1bff48ec5))

# [0.93.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.92.0...v0.93.0) (2026-11-01)


### Bug Fixes

* **física:** passo horizontal de quadro longo não entra em sólido (SPEC-0648) ([30d701e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/30d701e40f8a73cbfb7712b5092c5631bdb6b9b5))
* **física:** raio de chão cobre a queda do quadro inteiro (SPEC-0648) ([27f16a1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/27f16a1f83bd0ef1f0ba210e751d81ab59bd6920))
* **road:** greide sem degrau na emenda — média por integral em janela simétrica que encolhe nas pontas (SPEC-0631 §2) ([088e137](https://github.com/BuuhV-Projects/cortex-game-engine/commit/088e1372c1c3f3ba4a563dfc8064b5088268f4dd))
* **road:** ponte não fica enterrada — sob o vão o terreno acima da pista é cortado, sem aterro (SPEC-0631 §3c) ([18ca430](https://github.com/BuuhV-Projects/cortex-game-engine/commit/18ca430a7738191a269dfd4a8489c2a1bb6adfd6))


### Features

* **road:** ponte montada por peças do jogo (bridgeParts) e acesso que não invade o vão (SPEC-0631 §3c-§3d, ADR-0648) ([f82285a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f82285aa09492e7f4328a91abf5a1932ed51aca5))
* **road:** ponte no nó road — vão sem corte/aterro e greide reto entre as cabeceiras (SPEC-0631 §3c) ([9144f55](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9144f55c59f34494ee15a711f8d64368a241f3b2))

# [0.92.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.91.0...v0.92.0) (2026-10-31)


### Bug Fixes

* **camera:** câmera de 3ª pessoa não atravessa objeto (raio da câmera, encolher imediato, desvio de yaw) ([7b32f59](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7b32f59aa932e42784aaf03a9ab92c7e67d14e81))
* **camera:** copa da vegetação não é alvo do braço da 3ª pessoa (SPEC-0647) ([3a2d6f6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3a2d6f643ec858952dbac5ed7cb5ab67b64f0524))
* **engine:** aquecimento paralelo não pula os renders internos do three (céu preto) ([2571099](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2571099bdff64ed17acc3ffe1ac4e4d560235659))


### Features

* **native:** passe de sombra nativo desenha casters com recorte alfa (SPEC-0642) ([1d067be](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1d067be68a27a24c4279b8ea58806a4159333a0e))
* **render:** fill do ambiente exposto em userData.cortexAmbientFill do hemisfério (SPEC-0645) ([cafaea2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cafaea231d1a937043c98192eb9f4d6e053ea2b1))
* **render:** outdoorLighting no host nativo sem recusa do renderer próprio (SPEC-0645) ([2b806fa](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2b806fa190258a89bcdb4e7f1ff4951e9417a326))
* **road:** árvore não fica na pista — estrada esconde a vegetação do corredor sem apagar o dado (SPEC-0631 §3b) ([5bcab77](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5bcab77460ad6255bfcbb6ebdfa03c0b1c661298))
* **road:** estrada por spline enxuta — fita, corte/aterro não destrutivo, chão do carro e edição no F2 (SPEC-0631) ([b633739](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b63373957b44ff03b364409a2bb1d9880ada9afd))
* **sombra:** sincroniza textura e UV dos casters com alphaTest para o host (SPEC-0642) ([573c586](https://github.com/BuuhV-Projects/cortex-game-engine/commit/573c5866cb8e36c2604b9908ecb4979ed47eed69))
* **template:** hook do contrato do export nativo e template com nativeRenderer + CSM (SPEC-0643) ([49f6dfe](https://github.com/BuuhV-Projects/cortex-game-engine/commit/49f6dfe633e9d28b21b253648370435f737cd361))


### Performance Improvements

* **camera:** braço consulta o índice de chão da física e um feixe só pela linha média (SPEC-0646) ([c5c66e6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c5c66e67f276019ad47e3fdc1f135b248eaf6e63))
* **camera:** braço da 3ª pessoa roteia as candidatas uma vez por quadro (SPEC-0646) ([0a80609](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0a806093342b60256ca60b316138f7d12480da9e))


### Reverts

* **camera:** braço da 3ª pessoa volta à SPEC-0302/0311 (remove SPEC-0625) ([8b6650b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8b6650b4f699b176753271e9676f74642d1d7dc5))

# [0.91.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.90.0...v0.91.0) (2026-10-31)


### Bug Fixes

* **packages:** resolve a pasta de cache dos pacotes só no uso (CI sem LOCALAPPDATA) ([e41f4b0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e41f4b0886bc9a47abf0be0a4b45c796e6539679))


### Features

* pacotes de textura importáveis no Studio (SPEC-0641) ([de78cb4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/de78cb493e3658f92886c748663afb217015398f))

# [0.90.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.89.0...v0.90.0) (2026-10-26)


### Bug Fixes

* **render:** draws da UI nativa entram no contador do trace (SPEC-0616) ([bcba8fc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bcba8fc095ab6bf607b1ae4b0b153185ae8ad269))


### Features

* **perf:** evento firstPlayable no trace e linha ui no A/B do kit (SPEC-0616) ([47b335c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/47b335ccda4dc26a374c8ee364d7c89c917e2262))
* **render:** R2.1 — UI de runtime desenhada pelo renderer próprio atrás de ?nativeUi=1 (SPEC-0616) ([d10ee5b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d10ee5b003881a31ce292368fdd8ae77457fc3a5))

# [0.89.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.88.0...v0.89.0) (2026-10-26)


### Bug Fixes

* **render:** censo do renderer conta recusa do modelo iluminado como recusado, não coberto (SPEC-0535) ([3bfac7e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3bfac7e77a74d41d5d0adc5e3a7b85677311c874))


### Features

* **render:** instanceColor nos modelos lambert e standard (SPEC-0535) ([a3beafd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a3beafdd855c5da45ad85b196a5a861af4696cd1))

# [0.88.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.87.0...v0.88.0) (2026-10-26)


### Bug Fixes

* **audio:** ganho de cada voz pela cadeia inteira no host nativo (SPEC-0607) ([80bf5ae](https://github.com/BuuhV-Projects/cortex-game-engine/commit/80bf5ae0c3d3cafa72c219b3da91f11e74ad40ae))


### Features

* **perf:** medidores do jogo no trace, câmera do carro ao vivo e regras de cidade/câmera do drive (SPEC-0595) ([7c76eef](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7c76eef375b0e0b5c5cf900b01e64cc47fbd8b72))
* **render:** GameOptions.nativeRenderer liga o renderer próprio por padrão no export (ADR-0605, SPEC-0606) ([eacaed8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/eacaed8facdec9f0425a9dde7680712a5e07a3c1))

# [0.87.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.86.0...v0.87.0) (2026-10-26)


### Features

* **input:** passo driver do autopiloto e regra do drive no kit (SPEC-0595) ([3c5c22c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3c5c22c3604fe2e1c654545f345ad1f95437bfbb))
* **perf:** ab.sh com terceiro braço opcional e tabela de N braços (SPEC-0382, aceite do R1) ([44db029](https://github.com/BuuhV-Projects/cortex-game-engine/commit/44db0295350cba12d0a7970b4ae30de9767a017a))
* **perf:** censo de writeBuffer por rótulo e de faixas pendentes por malha (SPEC-0597) ([a4935a8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a4935a82d71d18f2875d884ed97994c9c40a5de9))

# [0.86.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.85.0...v0.86.0) (2026-10-25)


### Bug Fixes

* **native:** setup-worktree cria a junção de third_party sem aspas aninhadas no cmd (SPEC-0525) ([ef1440b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ef1440b1221a2a0d1221fd58390aa18bb9e89589))
* **render:** aceita skinIndex uint32 (o three alarga o array na hora do upload) e lista 8 motivos de recusa (SPEC-0565) ([cf62a99](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cf62a990218a40f48760595955a28ae9806affa7))
* **render:** instanciado que muda e para não fica com matrizes velhas no three (SPEC-0555, SPEC-0325) ([9e51d3c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9e51d3c840b63fb4252f9de86d6cde61198fde13))
* **render:** lambert com emissivo não preto fica no three (SPEC-0535) ([4bf6409](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4bf640944c55d7d3bd1a1625e093c4b1cb1c71f5))
* **render:** lambert com receiveShadow fica no three até a paridade da sombra (SPEC-0535) ([f1fb411](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f1fb4111aa340985ce572c4ed6c0b5cde07259fc))
* **render:** lambert instanciado fica no three até a correção de instâncias (SPEC-0535) ([f2f149b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f2f149b47f8eca92bc4ccf8c348efd0d6635194d))
* **render:** mantém a cópia do three coerente ao reescrever buffer dinâmico (SPEC-0555) ([04d0719](https://github.com/BuuhV-Projects/cortex-game-engine/commit/04d07194ca75de9e9363960316d16a17b4af331d))
* **render:** mapa do sol no passe C++ na ordem float do three e receiveShadow religado no lambert (SPEC-0545) ([30a21e6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/30a21e64575f90ed92e68222a524aefaafd3d0f7))
* **render:** núcleo nativo conta instâncias de InstancedBufferGeometry como o three (SPEC-0555) ([ace2d73](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ace2d73a4a64300d1e58f7c35a60a32a03b1908e))
* **render:** objeto que volta ao three depois de pular quadros não fica com UBO velho (SPEC-0555, SPEC-0325) ([ecaf612](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ecaf612f54334044d7d318957bc82533782dfc40))
* **render:** paridade do mapa único compara mapa C++ × three no ?parityFreeze (SPEC-0545) ([0df1805](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0df1805f2ba4a23f6fdd937a4389d9de594d415b))
* **render:** paridade do mapa único só força redesenho com o sol aceso (SPEC-0545) ([e3f7b72](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e3f7b721e9530fa73f2b1a38965f7013a38c7165))
* **render:** posição [@invariant](https://github.com/invariant) nos modelos iluminados (SPEC-0535) ([dce009a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dce009ad6134f9bb9d12df9bea647af480e18f12))
* **render:** recusas da varredura do precompile contadas à parte e sem cache (SPEC-0585 P1) ([ac2b352](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ac2b352acfdd0cbc0f77558df3bb4838c973ad07))
* **render:** recusas do quadro de aquecimento também ficam à parte e sem cache (SPEC-0585 P1) ([a563f40](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a563f40d5be9771e13d0a8996defd4cb23c6208d))
* **render:** standard fora dos modelos nativos até a paridade da fachada (SPEC-0535) ([18b43d7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/18b43d7ae62cf84d1ee9b1cec9355a627cfa60b6))


### Features

* **render:** aquecimento passa pelo renderer próprio; 0 pipelines nascidos em jogo (SPEC-0585 P1) ([e3c7c99](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e3c7c99bd23ebb7d926a2d092f3e3b6603c1703c))
* **render:** censo nomeia as recusas dos modelos iluminados (SPEC-0535) ([0cec302](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0cec302ee22b0654b8d1a10f2dd4202b895d4c67))
* **render:** fase 0 do dono da pass — seções do render validadas (SPEC-0585) ([e123f26](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e123f26dd64f553938f6ea48f0983384ade1a43d))
* **render:** lambert e standard aceitam alpha (transparente) (SPEC-0535) ([f0831b6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f0831b6f6821d0c1c8759969b5832cc49df40a3f))
* **render:** oclusor só de profundidade (colorWrite=false) no renderer próprio (SPEC-0585) ([6596e33](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6596e337cf03664a736111be9f3d0148d417ac19))
* **render:** R1.1 do renderer nativo — servidor, modelo unlit e costuras das frentes (SPEC-0495) ([f013676](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f0136763ec04ba2937271dc9a12aa691d108488f))
* **render:** R1.2 do renderer nativo — lambert, standard e bloco de luzes (SPEC-0535) ([1253488](https://github.com/BuuhV-Projects/cortex-game-engine/commit/12534883a64734d5b1e33b18e733d0a7af3fdd4f))
* **render:** R1.4 do renderer nativo — instâncias, transparência e estado de pipeline (SPEC-0555) ([d91fce5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d91fce5e68e3d19ad677d9fa6d7abc38be2eb38d))
* **render:** R1.5 do renderer nativo — skinning no núcleo e API de WGSL do jogo (SPEC-0565, ADR-0566) ([fda92de](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fda92deb091c7d387a5b39d52e53e79b8fea09dd))
* **render:** religa o emissivo animado no lambert; standard segue fora por outra causa (SPEC-0555) ([7e83a02](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7e83a021832b829c1b3b59ee8bb7bc482975f6c8))
* **render:** religa o standard no renderer nativo (SPEC-0535) ([d7dde84](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d7dde8460b1a0f99a60c7540f39316249697670c))
* **render:** sombra do sol no renderer nativo — PCFSoft no grupo 1 e mapa único no passe C++ (SPEC-0545) ([de0d3b3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/de0d3b3ddff075cdcb5d3bfe49c584b9e6b493b7))
* **render:** stub WGSL nativeShadow no bloco de sombra do renderer nativo (SPEC-0495) ([f693670](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f69367054de957e097ed9a4a484a50d3ba9a2c19))


### Performance Improvements

* **render:** textura do material só é atualizada quando a versão muda (SPEC-0585 1a) ([3236aea](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3236aea90c822aefb94f1140368f3f1980774f5d))

# [0.85.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.84.0...v0.85.0) (2026-10-24)


### Features

* **native:** scripts das frentes paralelas do renderer (setup-worktree, check-stage) (SPEC-0525) ([5b14b20](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5b14b20c245664b4909fa1db60207c4e2e71a992))
* **render:** R0 do renderer nativo — classificador, censo, dump de WGSL e galeria (SPEC-0505) ([a5f79e8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a5f79e82055d85124390b9173bb986482fa2b414))

# [0.84.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.83.1...v0.84.0) (2026-10-24)


### Features

* **native:** resolução padrão do jogo passa a 1920x1080 e 720p sai das medições (SPEC-0515) ([5c947f4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5c947f4f4b254211263c99cd46fb10bcdf3e69f2))

## [0.83.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.83.0...v0.83.1) (2026-10-24)


### Bug Fixes

* **native:** Babel do export lê super.x com o receptor certo (plugin antes do transform-classes loose); contorno do DynamicLightsNode removido (ADR-0465); SPEC-0475 registra o dado global de luz/cena para o renderer nativo ([4b19014](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4b1901492984e230ca10c3812f0403b27b55b8ac))

# [0.83.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.82.0...v0.83.0) (2026-10-24)


### Bug Fixes

* **engine:** DynamicLighting no host sem getter via super (o Babel do export quebra super getters; objetos sumiam) (SPEC-0435 (d′)) ([76f36c4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/76f36c484a3a67dd96becff2e2d58ac36f2160d4))
* **engine:** fila opaca guarda a chave de ambiente por lightsNode (ADR-0363) ([7895000](https://github.com/BuuhV-Projects/cortex-game-engine/commit/78950009834018a0afca486ad73e2d5dec49f28e))
* **engine:** fila opaca não calcula a chave de ambiente na projeção; ambiente mudado no quadro desenha a fila pelo three (ADR-0363) ([12824ad](https://github.com/BuuhV-Projects/cortex-game-engine/commit/12824adfc6a11f6c185670ee938f0090e2fbd166))
* **engine:** fila opaca nativa com dono — oferta sem efeito colateral, emissão só no render que a montou (ADR-0363) ([ace8d7f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ace8d7f2f7cbda37f39997d3b0a878aa968b1c90))
* **engine:** fila opaca percorre a lista com o tamanho da entrada e só emite no contexto dono (ADR-0363) ([fd975b5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fd975b5d087c8ff00188d37e4c782d109e5cea4d))
* **engine:** filtro compartilhado cobre também o PCF soft (o tipo que a engine impõe) (SPEC-0445) ([3c11fd8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3c11fd81695bf25573a321f26e9734a535b42949))
* **engine:** filtro PCF compartilhado indexa o cache pelo mapSize (o Fn do TSL entrega outro objeto a cada build) (SPEC-0445) ([0adcdcb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0adcdcbaad3b75657f21a4c0a04e97a51ce0d147))
* **engine:** oferta da fila opaca usa a gravação do contexto do render (ADR-0363) ([23aa30a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/23aa30a0c744c9237a0f719d0e195f138edaa631))
* **engine:** paridade de luz troca também o RenderLists (o three captura o lighting no init) e relata as trocas (SPEC-0435) ([1944efd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1944efd73aca8f73fdd120454cda07869d654904))
* **engine:** RS1b emite na ordem do sort do three, intercalado por trechos (empate de profundidade de peças coplanares) (SPEC-0425) ([a46a1a9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a46a1a96b0fa74b2e6d9899de178da5f67067721))
* **engine:** RS1b regrava a receita quando o three recria um grupo compartilhado, em vez de devolver o objeto (SPEC-0425) ([df7679b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/df7679ba59ea633900312ce3d036e5c2790120de))
* **input:** giro de câmera do autopiloto só horizontal; kit reprova câmera no céu ([9cae42c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9cae42c818d52fcef41ca44c8ef0de2a8d8f40af))
* **input:** perfil walk anda mais e devolve a câmera ao nível ([de4887b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/de4887b604d5d3af0808a1120fefde69108762f6))
* **native:** contactPairsWith/contactPair no Rapier do host (SPEC-0393) ([353ac6d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/353ac6d0626070eee7e673f3e51ff321e08ec399))
* **native:** round.sh acompanha o jogo pelo PID, sem PowerShell durante a rodada (SPEC-0382) ([515ebba](https://github.com/BuuhV-Projects/cortex-game-engine/commit/515ebba54d137049ee3887a943ad455120c4d583))
* **native:** round.sh lança o jogo sem pipe herdável (SPEC-0382) ([60c869e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/60c869e82dc427e6ddaddd83918f180553171a82))
* **native:** round.sh liga o profiler do jogo com perf=1 (SPEC-0382) ([5c970b0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5c970b0cd79a9e39d92f4368dce90060c20f7b66))
* **native:** setters de corpo e collider no Rapier do host (SPEC-0394) ([4990a24](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4990a2497fde06a80558b2826bee1e245c471ceb))
* **perf:** limite de deslocamento do autopiloto em 2 m; achados no PRD-0009 ([687db9e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/687db9ed3879737a053bcac078e460a35987703e))


### Features

* **engine:** paridade de luz na mesma execução (?parityFreeze + ?parityTarget=lighting alterna DynamicLighting × padrão por quadro) (SPEC-0435) ([cea208c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cea208cb27661cf738ee3bb1cbec27879590c5b8))
* **engine:** RenderServer (RS1) ligado por padrão no host por decisão do usuário, abaixo do critério; ?renderServer=0 desliga (SPEC-0425, ADR-0404) ([d8acb1e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d8acb1eb3a7dc78e71b0f325484940cf172a7eaa))
* **engine:** RS1b — instâncias opacas limpas fora da RenderList do three (SPEC-0425) ([99dec33](https://github.com/BuuhV-Projects/cortex-game-engine/commit/99dec3366f66a05e57d4ba2691a60c3c178f3dc3))
* **input:** autopiloto de entrada para medição (controle virtual do Xbox) ([72297d3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/72297d343214c2b9437d231aad15686e7bccc673))
* **native:** alocação acumulada do JS no __cortexGcStats (SPEC-0357) ([97bcb05](https://github.com/BuuhV-Projects/cortex-game-engine/commit/97bcb0534710a78d64cf9346d0f449d13c936f10))
* **native:** Audio/HTMLAudioElement no host sobre o __cortexAudio (SPEC-0382) ([7baa6b7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7baa6b71261f57f11e7286ad038c467158a85495))
* **native:** colunas de GC no resumo do kit de medição (SPEC-0357, SPEC-0382) ([a7665a3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a7665a333367a4e8bd618b597fa4bddc19b001c5))
* **native:** CORTEX_WINDOW_SIZE e --window no kit para medir em Full HD (SPEC-0455) ([e93dd9a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e93dd9ae1aedd10755cd5991184bcd0e2d95e14c))
* **native:** fila justa e prazo no lock de medição (SPEC-0382) ([574c913](https://github.com/BuuhV-Projects/cortex-game-engine/commit/574c91306743213f1be25c64d0fee1413ec9a656))
* **native:** kit de medição do export nativo em native/scripts/perf (SPEC-0382) ([7e4d7fd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7e4d7fd10fb5ddc7bf707b3b2ee3da2ad4412c51))
* **native:** ponte __cortexRaycast com BVH própria no host (SPEC-0347) ([6e1e4bd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6e1e4bdb7a5f5728370fdb789642471989ce1e5c))
* **perf:** kit com --autopilot e reprovação de autopiloto parado ([49c542d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/49c542d6681ef28e70e1eaed85a8c010edc6b13c))
* **physics:** conferência do raycast nativo relata acertos e rotas (SPEC-0347) ([42f701f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/42f701f4c1b560e68dcb160def152066d3bff8c9))
* **physics:** firstHit e raios de parede pelo raycast nativo (SPEC-0347) ([d384564](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d384564432c7ac0af6e9fbd3b91716bdeffd4b8d))


### Performance Improvements

* **core:** sem alocação por quadro no controle, na UI e no espelho de cena (SPEC-0357) ([b4ce3a3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b4ce3a32486576d2d882b57ea99e7a157a2ae15f))
* **engine:** desenho direto com plano de uniformes para névoa e material com nó; instrumento de paridade ?parityFreeze (SPEC-0362) ([4bd8638](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4bd863883fc08ca2f9120d8ac8b116517c82d5b2))
* **engine:** DynamicLighting do three no host atrás de ?dynamicLighting=1 — luzes sem sombra num nó de dados por tipo, estilo Godot (SPEC-0435 (d′)) ([cb916c0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cb916c068bd7a29e0f799f2ca298d1920ab6931b))
* **engine:** DynamicLighting ligado por padrão no host (?dynamicLighting=0 desliga) — render −1,4/−1,7 ms andando (SPEC-0435 (d′)) ([04c7250](https://github.com/BuuhV-Projects/cortex-game-engine/commit/04c7250072fa3cb0c956b67b57da864a36ec1f73))
* **engine:** fila opaca compara a chave em JS e só cruza a ponte por sequência a emitir (ADR-0363) ([77009fb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/77009fb8254b234d253c32cb15f90d1497bf45b9))
* **engine:** fila opaca nativa intercalada na RenderList — limpos e parados saem do laço do three (ADR-0363, SPEC-0333 b.3) ([4b60da2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4b60da25d71eee1d2417b8fd4ae6e6607ad29db1))
* **engine:** filtro de sombra compartilhado ligado por padrão no host — render −1,6/−1,9 ms andando, −3,0 ms dirigindo (SPEC-0445) ([ef530c5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ef530c55d8ad631ab4717d0e38c1567e079ead06))
* **engine:** filtro PCF com uniformes compartilhados por sombra — receptores voltam a dividir o grupo render (SPEC-0445, ?sharedShadowFilter=1) ([3edb4eb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3edb4eb6b33a7389771559f348768a3d8736204f))
* **engine:** lote da b.2 regrava a receita quando o three recria um grupo compartilhado (SPEC-0435 (a), ?batchRecapture=0 desliga) ([e370bf6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e370bf66ec5f9ed7b96ebb7574821ba3bb5a365f))
* **engine:** material com nó parado só confere os UBOs; applyPlan sem iterador (SPEC-0362) ([f61cc78](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f61cc78b0e1d103ffd8409f5c07371f44cc3e258))
* **engine:** regravação no lote da b.1 desligada por padrão até ganho medido (?batchRecapture=1 liga) (SPEC-0435 (a)) ([8e0291c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8e0291c55bce9470c212748b26174d11d7cefb4f))
* **engine:** RS1a — névoa atualizada por render, não vigiada por objeto (SPEC-0425) ([b72b744](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b72b7441b45bde225787d7d99fe73fb82b5078ea))
* **scene:** cullOutlines e varredura do espelho pulam subárvore escondida (SPEC-0372) ([abbc8b9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/abbc8b9d5c469e6c5a51db936d941ea1909f4667))


### Reverts

* **engine:** arquiva a fila opaca nativa (b.3) — código removido, registros e instrumento ?parityFreeze mantidos (ADR-0363, SPEC-0362) ([6169b9f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6169b9f74b70e0fbf497157af7c2c0bba9e16fd8))
* **engine:** plano de uniformes no desenho direto rejeitado por medição; fica o instrumento ?parityFreeze (SPEC-0362) ([8965dfc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8965dfc98f3790c9d513ab1140b11975f500bdfb))

# [0.82.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.81.0...v0.82.0) (2026-10-20)


### Bug Fixes

* **systems:** ThirdPersonControlSystem antes do Object3DSync (SPEC-0352) ([fc53bf8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fc53bf86802306b7bb84c3c743a604398ef090a4))


### Features

* **core:** game.onLateUpdate depois do world.tick (SPEC-0351) ([3a52fad](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3a52fad876c06d05929da195cd878ae3d3956779))

# [0.81.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.80.0...v0.81.0) (2026-10-20)


### Bug Fixes

* **studio:** clique na junta já selecionada não tira a seleção (SPEC-0349 adendo 8) ([960fb4a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/960fb4ab484f33438da20b834efe82483a385322))
* **studio:** prévia do auto-rig não acumula o giro do braço a cada quadro (SPEC-0349 adendo 7) ([91a65ff](https://github.com/BuuhV-Projects/cortex-game-engine/commit/91a65ff9a8993e803f6419d150dd28a15af20e9b))


### Features

* **studio:** conta da ligação seguir entre juntas, captura e config (SPEC-0349 adendo 9) ([a2c6f8f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a2c6f8fef6a1a44fa146e638f0bc2dd24c1f4ddd))
* **studio:** conta da pose por clipe junta a junta, IK e config (SPEC-0349 adendo 8) ([c5b835f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c5b835f96f5db750be18b54b5c28ab9060c22feb))
* **studio:** ligação seguir entre juntas no painel de pose (SPEC-0349 adendo 9) ([0240d83](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0240d837f5d5ec99c1ae55e8634ea3c3431cf52e))
* **studio:** pose por clipe junta a junta na aba Animações (SPEC-0349 adendo 8) ([0ebd694](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0ebd6942440b62e9da4511ad26cbfbd53b8d438e))

# [0.80.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.79.0...v0.80.0) (2026-10-20)


### Features

* **studio:** aba Pasta do auto-rig lista todos os pacotes de animação (SPEC-0349) ([77af8a2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/77af8a22ce11e8a9e2744f1935426670f2e9da97))
* **studio:** giro do braço e do antebraço no ajuste por clipe do auto-rig (SPEC-0349 adendo 7) ([2a88471](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2a884711371309ad5b7706ad7a28151784b7ad06))

# [0.79.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.78.0...v0.79.0) (2026-10-19)


### Bug Fixes

* **studio:** auto-rig não lê .markers.json ausente (SPEC-0349) ([c1f3098](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c1f3098dd4f32ee1a75d6d17e4086ac5cd72ac90))
* **studio:** um controle por linha no ajuste dos braços do auto-rig (SPEC-0349) ([040890d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/040890d3c7dbfc4b7cec310d395708df5bcc6a53))


### Features

* **studio:** abertura dos antebraços (elbowSpace) no ajuste dos braços (SPEC-0349) ([9c1966b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9c1966b4cc3dbc6d3ee0a7ae976ffaaca0ec7bbc))
* **studio:** ajuste dos braços por animação no auto-rig (SPEC-0349) ([b6f628c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b6f628c75b88064ce8f51bbfefa4f2961d1da04e))
* **studio:** aprovar, recusar e desfazer a publicação do rig no auto-rig (SPEC-0349) ([0b91c9a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0b91c9ab5ba49b779221e80d882054db0bef130a))
* **studio:** caminhos da config relativos ao projeto no auto-rig (SPEC-0349) ([04f6910](https://github.com/BuuhV-Projects/cortex-game-engine/commit/04f691043faf065f7988e86f446992c911670114))
* **studio:** marcador de ombros no auto-rig (SPEC-0349) ([fd86617](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fd8661782d8db151c15058d5ed4701ad58e638a8))
* **studio:** ombros pra trás e aplicar a todos os clipes no ajuste dos braços (SPEC-0349) ([0cf70ee](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0cf70ee6007780036c2a1225e0cceea04a35769c))
* **studio:** painel character-auto-rig (SPEC-0349) ([1115f59](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1115f59c1807348c70423c5e989eb04c56b46184))
* **studio:** prévia das animações do rig e seleção dos FBX no auto-rig (SPEC-0349) ([e9ef48b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e9ef48b102eac1a95dd15ab17d4cd673c18cb800))

# [0.78.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.77.0...v0.78.0) (2026-10-10)


### Features

* **engine:** exporta o namespace TSL e os node materials pro jogo (SPEC-0342) ([76f6747](https://github.com/BuuhV-Projects/cortex-game-engine/commit/76f6747f990e52727315c5525fcfb8878de40f96))

# [0.77.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.76.0...v0.77.0) (2026-10-09)


### Bug Fixes

* **engine:** lote de desenhos esquece o pipeline ativo do pass do three após despachar (SPEC-0333 b.2) ([c2ffd42](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c2ffd428be8918f97c5142232dd24b856204dd2f))
* **native:** pose de mundo fresca no espelho e volume do THREE.Audio no webaudio-lite (SPEC-0340, SPEC-0341) ([94be6ce](https://github.com/BuuhV-Projects/cortex-game-engine/commit/94be6ceab1bb71ffd72fce10d4509fb437346808))
* **native:** trace de perf aberto com leitura compartilhada (SPEC-0334 adendo) ([3fbf485](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3fbf485c5fa8cb1d028395a66687a96e566d5ed3))


### Features

* **engine:** sonda de elegibilidade do desenho nativo, ?drawRecipeProbe=1 (SPEC-0333 passo 0) ([ee46099](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ee46099f28353f3593c52a93b47fba7fd4c462dc))


### Performance Improvements

* **engine:** caixa em mundo só é recalculada pra malha que se mexeu (SPEC-0323) ([f7d6b1d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f7d6b1ddd78a323a17af8d2b3a97ca8e32f0ef00))
* **engine:** câmera da 3ª pessoa reaproveita a varredura da cena do CharacterPhysics (SPEC-0328) ([24c92e3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/24c92e3e0f62578f7362b4a8e3df97b2fd63d94e))
* **engine:** colisão do personagem com folga só pra quem se mexe e caixa antes dos raios de parede (SPEC-0323) ([b997b1d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b997b1de07de8c3dabd86bbbb739d57f7c2085e4))
* **engine:** corta alocação por quadro no World.query e no renderUiLayer; docs do instrumento (SPEC-0334) ([be41ed9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/be41ed9fab7a0180f29f9030f804288b4342362c))
* **engine:** desenho direto — conferência literal, dedupe por estado de shader e objetos que só se moveram (SPEC-0333 b.1) ([ef7f852](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ef7f852bb25b3fbca0507e098285b07e976651fa))
* **engine:** desenho direto dos render objects limpos, verificação especializada (SPEC-0333 b.1) ([4358f73](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4358f7391c4906c92df497e4d3f85e6088e772a1))
* **engine:** índice de colisão testa também a caixa em mundo da malha (SPEC-0323) ([6c6f597](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6c6f5976f64f6ef07aec02f228698a779ac4d312))
* **engine:** instrumento honesto — trace em rodízio, pass-timing correto e gpu-work (SPEC-0334) ([f355ce4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f355ce409d667f664d76da05222663721a36cad2))
* **engine:** lote de desenhos diretos em C++ — receita gravada, uma travessia por sequência (SPEC-0333 b.2) ([925e11b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/925e11bbc3085b93d9ab96fe5a3b83ac93e6dd8f))
* **engine:** poda da projeção mais barata — sem descer em escondido, eventos só nas candidatas, rodízio menor (SPEC-0326) ([ec421f6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ec421f66607464d5eb6d58a483cbef58d2e6fae4))
* **engine:** poda da projeção só de subárvores sem desenhável na câmera — esfera por frustum retirada (SPEC-0326) ([29057bc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/29057bc94c54b7eafdedb5a2d3401b104edfa42b))
* **engine:** projeção do passe principal em C++ a partir do SceneMirror (SPEC-0332, ADR-0330 etapa a) ([5a83820](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5a8382059c85b8948c4a8bffe4f149cdea0fab91))
* **engine:** raio só contra o que ele cruza — grade XZ, mais perto primeiro e firstHitOnly na câmera e no personagem (SPEC-0328) ([6064ba1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6064ba1a89678ebfd2379fedf3bb49fcfca00176))
* **engine:** rebuild reaproveita malha parada e malha cruzada por raio ganha BVH a partir de 64 tris (SPEC-0328) ([4d7445c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4d7445c30c1bd524d2a6da6cc193c772bbbdc120))
* **engine:** refresh por renderId aceita InstancedMesh parado (SPEC-0325) ([4198121](https://github.com/BuuhV-Projects/cortex-game-engine/commit/419812147b21dd1cd5b419b4b52c562cea4e737d))
* **engine:** refresh por renderId só do que é por render (SPEC-0325) ([33a8fdd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/33a8fdd55112a6b704d4d5dbd1f4d1f85a9547e4))
* **engine:** touchingBox descarta InstancedMesh pelas esferas das instâncias (SPEC-0328) ([ee20845](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ee2084526ecc410c6af093560a5eedd67ce9da9e))
* **engine:** varredura do espelho lê visible do gancho e o tipo do nó da adoção (SPEC-0332) ([f88e586](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f88e5860a13cfad0ef9f6f8df20bab269b0bf561))
* **native:** ponte do perf-trace com arquivo aberto e fflush por linha; trace* com 3 casas (SPEC-0334) ([53a2f1b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/53a2f1b76dfd643b5d1e39c22f23d5a627773b9f))
* **native:** Rapier do host sem custo de corpo parado + isSleeping no shim (ADR-0336, SPEC-0337) ([7661496](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7661496a53dcbb3bade84801d0cf97ea0245a562))

# [0.76.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.75.3...v0.76.0) (2026-10-08)


### Bug Fixes

* **engine:** malha fundida herda cortexRoad — carro não cai pelo chão no export (SPEC-0316) ([513af5b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/513af5b677c4ffc701412d364a5bd6739850bb43))
* **engine:** marcador userData.cortexDynamic e InstancedMesh fora da fusão estática (SPEC-0316) ([95c6a11](https://github.com/BuuhV-Projects/cortex-game-engine/commit/95c6a1170e6bb694495d382f19016340b7e99f50))
* **native:** cache de máscaras de texto do canvas 2D vira LRU por bytes (SPEC-0320) ([0a1621b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0a1621b1b6c908b15a304d16c9abe8b3696ce9c7))
* **native:** img com style e world.bodies no host — lacunas do boot do DDD 61 (SPEC-0313) ([7559e64](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7559e6412e3bfe1c813710c1552c281f8d0ee821))


### Features

* **engine:** widget <canvas> na UI de runtime — mostra o canvas 2D do host no nativo (ADR-0316, SPEC-0317) ([19d4005](https://github.com/BuuhV-Projects/cortex-game-engine/commit/19d400583cdce9a35e4b7aa808c26b4c26127108))
* **native:** canvas 2D em software no host nativo (SPEC-0313, ADR-0312) ([70297af](https://github.com/BuuhV-Projects/cortex-game-engine/commit/70297af27f448f660df177b8f5d5b05b538a9944))
* **native:** RigidBody.setEnabled/isEnabled no Rapier do host (SPEC-0314) ([f222e67](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f222e679712d85880997695d873e8b2ce86b20e1))
* **native:** telemetria de texto vivo por origem no perf-log (SPEC-0320) ([8aec9b9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8aec9b95ff4147127bc7ed967f1c0643da91a2ce))


### Performance Improvements

* **engine:** colisão do personagem barata em mapa grande — BVH em malha espalhada e varredura sem as escondidas (SPEC-0320) ([9ef79a2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9ef79a2df0049660a58a51515eb5bb25a3030447))
* **engine:** espelho de cena sincroniza só os nós que mudaram (SPEC-0322) ([3e43e4d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3e43e4d312d095bbe9c417d5bbcd4996c8886a50))
* **engine:** gancho do espelho ignora escrita do mesmo valor (SPEC-0322) ([2b2b30b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2b2b30babbc56e3cdcb7a5905e16db556e020088))
* **native:** laço do drawImage do canvas 2D em C++ portátil via N-API, pixel idêntico ao JS (ADR-0318, SPEC-0319) ([97035e8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/97035e8c86e3fb49fefe770b8a89e5222aa70f7a))
* **native:** laço quente do drawImage sem tinta lê/escreve uint32 e pula pixel fora do clip (SPEC-0317) ([5e2f274](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5e2f274a4afcfa542433aee4988e0ac435ee8fbb))
* **native:** máscara de clip repetida reaproveitada e pixel transparente pulado no drawImage; medição do radar/mapa no export (SPEC-0317) ([a56ea63](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a56ea63b8189f51a61746a9bba6e66f06abac3e7))
* **native:** rasterização adiada do canvas 2D até ler os pixels (ADR-0312, SPEC-0313) ([19ab437](https://github.com/BuuhV-Projects/cortex-game-engine/commit/19ab43707e66f5f5538f8f5cd3efd1f7e10524b8))

## [0.75.3](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.75.2...v0.75.3) (2026-10-07)


### Bug Fixes

* **engine:** braço da câmera de 3ª pessoa encolhe rápido, segura e volta devagar — sem pulo com viga/pilar cruzando o raio (SPEC-0311) ([01ec8a6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/01ec8a6683c506ee28b1628adfc94cc2df202a7c))
* **engine:** BVH só some no raycast sem parâmetros — embrulho (ray, out) colide e mantém a árvore (SPEC-0308) ([5c162ff](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5c162ffd87b532abc2976e9cd698b0ee486258b4))


### Performance Improvements

* **engine:** BVH só em malha que pode colidir — pula raycast sobrescrito e userData.cortexNoCollide (SPEC-0308) ([36d93d6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/36d93d6e0697e4e57eeeed1337ce9d760de1d915))
* **engine:** colisão do personagem e da câmera sem gizmo do editor e sem o que está escondido (SPEC-0307) ([df77d93](https://github.com/BuuhV-Projects/cortex-game-engine/commit/df77d932c401e1d3bb9ee6ea5bfc8cb9a281eebb))
* **engine:** quadro de aquecimento cria os pipelines em paralelo (SPEC-0309, ADR-0310) ([071f3c2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/071f3c2a7b8b16d6be4c1df75c6f0171775da2ef))

## [0.75.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.75.1...v0.75.2) (2026-10-06)


### Bug Fixes

* **engine:** pausa do veículo lida ao vivo de options.pauseWhen (SPEC-0306) ([677b54d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/677b54d109d4e980d286eb00a7100264b4cd470e))

## [0.75.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.75.0...v0.75.1) (2026-10-05)


### Performance Improvements

* **engine:** raycast de InstancedMesh com esferas em cache por instância (SPEC-0305) ([0012bc5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0012bc55514c66a6b4a29523fd4825ce62b25175))

# [0.75.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.74.0...v0.75.0) (2026-10-05)


### Bug Fixes

* **engine:** BVH de raycast em modo indirect — não altera a geometria já na GPU (SPEC-0304) ([a90133f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a90133fc50999f7ba0b080932f6cdeb14f3b450f))
* **engine:** vegetação instanciada com culling por esfera (SPEC-0299) ([d4a48f7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d4a48f7a7066bf811384d4c6b1ce045017a9e779))


### Features

* **engine:** game.renderCamera — a câmera que está desenhando (editor ou jogo) (SPEC-0303) ([edaa87c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/edaa87c6b1aaa960d6e31364829b64645c010593))
* **engine:** setupVehicle devolve o mundo físico do carro (SPEC-0300) ([99ee0c5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/99ee0c5ae6af174bb199cda006245d10041edcb5))


### Performance Improvements

* **engine:** colisão do personagem e da câmera só contra o que está perto (SPEC-0302) ([b7515cf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b7515cf4db0e6f99eff78379d0d0444b5daf4908))

# [0.74.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.73.0...v0.74.0) (2026-10-03)


### Bug Fixes

* **engine:** câmera de 3ª pessoa olha com o mouse quando o pointer lock é recusado (SPEC-0297) ([e8a5b2b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e8a5b2bafd62ece539943f54e63cc841eae0d6da))


### Features

* **engine:** câmera de ombro e modo mira na 3ª pessoa (SPEC-0297) ([684e018](https://github.com/BuuhV-Projects/cortex-game-engine/commit/684e01855fc3d5482b96445442571a30c3216d7a))

# [0.73.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.72.0...v0.73.0) (2026-10-03)


### Features

* **scene:** skybox panoramico declarado na cena e no template de projeto novo (ADR-0295, SPEC-0296) ([43b7f51](https://github.com/BuuhV-Projects/cortex-game-engine/commit/43b7f51e415c688242815837f1661c613746a1f5))

# [0.72.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.71.1...v0.72.0) (2026-10-03)


### Bug Fixes

* **ktx2:** slot do glTF decide o espaco de cor das texturas KTX2 no browser (SPEC-0294) ([7c01465](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7c014651ec9a15bbcbf1f557d8a49f7d52301863))


### Features

* **vehicle:** camPitch define a inclinacao inicial da chase cam (SPEC-0293) ([2393563](https://github.com/BuuhV-Projects/cortex-game-engine/commit/23935638043545aa7e891022a1458ca26986486e))

## [0.71.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.71.0...v0.71.1) (2026-10-03)


### Bug Fixes

* **ktx2:** barra final no caminho do transcoder no Studio (SPEC-0292) ([682a15e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/682a15e286c3083b0bfb673b4d3919ce31656361))


### Performance Improvements

* **engine:** refresh so de transformacao para objetos que so se movem (ADR-0290, SPEC-0291) ([0419e3e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0419e3ef1ae4b038c734dd2d142ab51a9a5ae6e5))

# [0.71.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.70.0...v0.71.0) (2026-10-03)


### Bug Fixes

* **engine:** liberar copia em CPU do GLB depois do upload (SPEC-0286) ([39745bd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/39745bd9f5ce21f71d812c49e0ad87378880b2bb))
* support KTX2 textures in Studio and vendored bundles ([f536137](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f53613780887e9b3c671b448a83faa18a074b670))


### Features

* **native:** passe de sombra nativo com streaming de LOD e InstancedMesh (SPEC-0289) ([1799691](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1799691884f33e343c31620d553da8efa96da6be))
* **native:** pointer lock no host nativo (SPEC-0285) ([3b00c18](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3b00c18bf0cdb5dde674f5f9a25c752f3d2fb6ad))
* **native:** transcode KTX2 assincrono fora da thread JS (SPEC-0287) ([3ee7bc9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3ee7bc9df05223bc3a124f667ade522e0392b53a))


### Performance Improvements

* **engine:** esfera de culling uma vez por geometria no instance() (SPEC-0288) ([95ee16e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/95ee16e166d22ff17a90cef7a4ccba60dfeefac3))

# [0.70.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.69.1...v0.70.0) (2026-09-28)


### Bug Fixes

* **native:** subir o teto do heap do Hermes para 2 GB ([b567615](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b567615b987894638a782871115856460d4c4e6c))


### Features

* add animated cartoon water with shoreline foam ([0e976df](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0e976dfc54c8cff846dbbdc862ddbf580c344d01))

## [0.69.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.69.0...v0.69.1) (2026-09-27)


### Bug Fixes

* atalhos duplicados ([801504a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/801504a0c23ccd36bc04d8f8a6bda866bc616cb5))
* bug de camera fazendo rasterização no modo editor e travando o preview ([93d7086](https://github.com/BuuhV-Projects/cortex-game-engine/commit/93d7086ceb3ac383db75a189499e117b6c997d5f))
* **editor:** exibir contornos de colisão apenas na seleção ([6f75559](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6f755597f16759f58baf199ff9617522ee03fec6))

# [0.69.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.68.0...v0.69.0) (2026-09-25)


### Bug Fixes

* **native:** subir o teto do heap do Hermes para 1 GB ([94702c6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/94702c67984f7cc347bc51b8c39b59cca59fae56))


### Features

* **chat-ia:** playtest pelo editor com Play e sondas numéricas ([8db3191](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8db3191eadedd86479d4c5bf74ee03d7e423f4db))
* **chat-ia:** rodar o Codificar no Opus 5.5 com esforço médio ([31daeed](https://github.com/BuuhV-Projects/cortex-game-engine/commit/31daeed8850cbd9151afdb0a9a06272c51879b17))

# [0.68.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.67.1...v0.68.0) (2026-09-25)


### Features

* **veiculo:** adicionar cena de validação do piloto no veículo ([a2bb405](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a2bb405908ab14f626bfc4f35b3a1fcab2b86195))
* **veiculo:** adicionar piloto no veículo com animação por estado e pose procedural ([049983f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/049983f1e03f767358c87aa9be6047fb04efed51))

## [0.67.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.67.0...v0.67.1) (2026-09-25)


### Bug Fixes

* **chat-ia:** retomada da sessão do Astra e plano fino no portão ([829d1e8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/829d1e8907a6837d7d7cd5990c8abfeec08ac2cc))

# [0.67.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.66.0...v0.67.0) (2026-09-24)


### Features

* **chat-ia:** validação de modelos visível e saúde do turno ([9924f4d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9924f4d2b241f75385a5956cf79f05281ace0926))

# [0.66.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.65.0...v0.66.0) (2026-09-24)


### Features

* **chat-ia:** modo Orquestrador como padrão, delegando entre Modelagem e Codificar ([7a79d4b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7a79d4b064f601fc56188276b8e06277263ceeb3))

# [0.65.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.64.0...v0.65.0) (2026-09-24)


### Features

* **template:** projeto novo já nasce com carregamento e regras de performance (SPEC-0268) ([6137a31](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6137a3191d47eabb2ebcd3f810986c815a20c4ca))

# [0.64.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.63.2...v0.64.0) (2026-09-24)


### Features

* **chat-ia:** modos Modelagem e Codificar, portão do modelo 3D e regras de performance ([649f309](https://github.com/BuuhV-Projects/cortex-game-engine/commit/649f309799f6ffe8c272faa8d41c51fa30d0fa14))

## [0.63.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.63.1...v0.63.2) (2026-09-24)


### Performance Improvements

* coletor de lixo no trace e coleta no fim do aquecimento (SPEC-0264) ([c745b9f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c745b9f17888a933e5f0a393761c147f92efe59e))

## [0.63.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.63.0...v0.63.1) (2026-09-24)


### Performance Improvements

* **core:** game.precompile desenha um quadro real (ADR-0262) ([e759a62](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e759a627f1b864c92521f899f3e6e3edabcf03f4))
* **trace:** chave de cache, consultas e registro do precompile (SPEC-0261) ([4db1695](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4db169573d5be7bcebbf4b354a452e4108b25dc4))
* **trace:** registra quais pipelines nascem no meio do jogo ([d1d74e2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d1d74e23d16bdf995a48f743222cb90fd8c0d502))

# [0.63.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.62.0...v0.63.0) (2026-09-24)


### Bug Fixes

* **native:** world.timestep no Rapier do host ([d06ea3d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d06ea3d646109e9f3f5544761ca17e6dc8ac6836))


### Features

* **core:** teto de fps escolhido pelo jogo e passo do veículo independente do fps ([40f85da](https://github.com/BuuhV-Projects/cortex-game-engine/commit/40f85da5c31e7bd80a057aa91b2bef95f269ee36))
* **physics:** veículo arcade e frota de carros no mesmo mundo ([f257672](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f2576728f23371fb0dbdc648ef2361a2d30ad337))
* **scene:** progresso em rota fechada (Route) ([0ae82fc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0ae82fcb901b5537eb72b90af64fa243f9a54bd4))

# [0.62.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.61.0...v0.62.0) (2026-09-24)


### Features

* **perf:** protocolo de medição A/B do export nativo (TDR-0007) ([c6e02bf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c6e02bfa7ced75011a473430d7c9818386fd488a))

# [0.61.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.60.0...v0.61.0) (2026-09-24)


### Features

* **perf:** timestamp de GPU por pass e present mode configurável ([63e805c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/63e805cbce3fda6f14a1637c8645b60529474ce3))

# [0.60.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.59.0...v0.60.0) (2026-09-24)


### Features

* **perf:** mede a latência de conclusão da GPU (SPEC-0253) ([89c3647](https://github.com/BuuhV-Projects/cortex-game-engine/commit/89c3647de800d49c3573f5a2ef97fe83df0ab6ca))

# [0.59.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.58.1...v0.59.0) (2026-09-23)


### Features

* **perf:** conta os recursos que NASCEM no frame (SPEC-0252) ([944a55d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/944a55d10e4fa3e4bd9c812762531e11f61b851d))

## [0.58.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.58.0...v0.58.1) (2026-09-23)


### Performance Improvements

* **scene:** corta a casca de contorno por tamanho na tela (ADR-0251) ([f9324a2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f9324a25ab3a690bd205d79ab8680277baa8bdac))
* **scene:** mede a varredura do culling numa seção própria ([10d1548](https://github.com/BuuhV-Projects/cortex-game-engine/commit/10d15482fc6d68ab9d4314a18d6acb79a703fa08))

# [0.58.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.57.1...v0.58.0) (2026-09-23)


### Features

* **native:** cronômetro das fases do frame do host (SPEC-0249) ([607e455](https://github.com/BuuhV-Projects/cortex-game-engine/commit/607e4551717bdb045602eceb3ed1451f7b7d1be0))
* **perf:** grava média e p99 por seção no perf-trace (SPEC-0250) ([0e78692](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0e78692524f2e1bc27671a0a52dd22e151d69557))

## [0.57.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.57.0...v0.57.1) (2026-09-23)


### Performance Improvements

* **ui:** reusa a textura do texto quando a forma não muda (SPEC-0248) ([edd58b8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/edd58b87efdbd170c6d454f4d2089bfe6db5e99f))

# [0.57.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.56.0...v0.57.0) (2026-09-23)


### Bug Fixes

* **adr:** revoga a decisao 2 do ADR-0244 -- o M6 nativo e o caminho certo ([1fd90ac](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1fd90ac27987746cb4fc27d927872166c596ba4e))
* **render:** describeMaterial recusa alphaTest em vez de ignorar (SPEC-0241) ([92ffbd1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/92ffbd1573981c529567ec07bb55f478868091aa))
* **render:** invalida a sonda de profundidade e corrige a spec (SPEC-0241) ([2591df9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2591df9af550068d88a2938c5214eb5cd207bfe4))
* **render:** le o rotulo das texturas e corrige a identificacao das passes ([5a0b96c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5a0b96c878ec790e7469593242878caf60d25fb8))
* **render:** passe volta a desenhar (regressao do commit anterior) ([81eb573](https://github.com/BuuhV-Projects/cortex-game-engine/commit/81eb5735db9d776e3c7c814b74f22c76e6414b2e))
* **spec:** suspende o M6 -- o criterio de 3,0 ms pode nao ser atingivel ([95e6016](https://github.com/BuuhV-Projects/cortex-game-engine/commit/95e601623d11b21194a148c18c4b25dfc79f6daf))


### Features

* **perf:** M0 medido — nao ha ganho de cache em bindings/pipelines (ADR-0237) ([9359e58](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9359e58620343d4f0dbf09bef12bd5bb3d1479a0))
* **render:** E1-E3 do passo 2 -- material.visible por frame, registro de casters e gate de recusa (SPEC-0245) ([67ab4db](https://github.com/BuuhV-Projects/cortex-game-engine/commit/67ab4db2049e7093b9d649da3a2c72f3dd0bc610))
* **render:** E4/E5 do M6 -- passe de sombra nativo, medido em 2,8 ms (SPEC-0245) ([4500e45](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4500e45968750b7ca8fc8e633e9b416454b29323))
* **render:** E6 -- auditoria em vez de contagem, e a medicao do evento ([d7d9522](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d7d95222a925325593eb6d7639c5b38340093785))
* **render:** E6 -- espelho que cresce por evento e capacidade reservada ([3ac3382](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3ac33820d1ae85f36f765a0c61f99444289ec85b))
* **render:** E9 — o `side` do material no passe de sombra nativo (SPEC-0245) ([a4acd74](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a4acd74fb0ed91803768d6641d5b6565af4be4e1))
* **render:** M1 — descricao de material, 89% da cena descrita (ADR-0237) ([0cb2d0a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0cb2d0a753a5a706e13399480645cd844c8cc1d3))
* **render:** M2 — override validado no naga, chave e cache de pipeline ([867f331](https://github.com/BuuhV-Projects/cortex-game-engine/commit/867f331d8bee824b87a48e06bbb29f03ce462ef8))
* **render:** M3 — uniformes por objeto com slot fixo (SPEC-0239) ([1b2ad76](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1b2ad768ad799e56ab75e8a3cd3ee8653329793f))
* **render:** M4 — RenderList nativa com ordem que preserva a imagem ([e975cb4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e975cb4116ff3c31fcf667ab985ae48fdd45d63f))
* **render:** passe nativo desenha malhas reais da cena (SPEC-0241, passo 3) ([72df165](https://github.com/BuuhV-Projects/cortex-game-engine/commit/72df165714e36c6b58d065046fae6f6813f653d8))
* **render:** registro de geometria reusando os buffers do three (SPEC-0241, passo 2) ([375a995](https://github.com/BuuhV-Projects/cortex-game-engine/commit/375a99578588e31f9c03000823779ffeeadabe7f))
* **render:** valida e calibra o harness de paridade visual (SPEC-0240) ([6ea45f7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6ea45f7284bced0d3dca4c4a15629708946a3af3))
* **sombra:** M6 passo 1 -- enumerar os casters de sombra em C++ (SPEC-0245) ([64f8534](https://github.com/BuuhV-Projects/cortex-game-engine/commit/64f8534a4ddc0f3ad355853cac7c7e64172cdb24))
* **spec:** reativa o M6 com teto medido de 5,60 ms (SPEC-0245) ([7f5552d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7f5552dec63236ca78e7b6a670ee9ab5abc27313))


### Performance Improvements

* **render:** passe nativo economiza 34 us por draw (SPEC-0241, passo 3) ([293fc50](https://github.com/BuuhV-Projects/cortex-game-engine/commit/293fc507bed4dda56cfebddb08e739f7f04c6629))
* **render:** remede e derruba o ganho de 34 us/draw do passe nativo ([3424bb6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3424bb6aff7926e709130f4b2f3be128a8149ec1))

# [0.56.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.55.0...v0.56.0) (2026-09-21)


### Bug Fixes

* **native:** espelho de cena em dupla precisao — sombras em bandas na pista ([0349725](https://github.com/BuuhV-Projects/cortex-game-engine/commit/03497252b9f0ea68f7684a6e793e2e35d8555125))


### Features

* **asset:** refino por atlas de paleta + validacao Blender no Chat IA ([27df1ab](https://github.com/BuuhV-Projects/cortex-game-engine/commit/27df1aba81efa4ed50efebbd3b4f64d9ebd92ec2))
* **ecs:** perfil por sistema — CarSystem e 87% do world (SPEC-0236, ADR-0235) ([eb7b66c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/eb7b66ceced8b3a01bbad27ac1f9246b23f0b2aa))
* **native:** espelho de cena em C++ — 0,023 ms contra 8,5 (SPEC-0233) ([08f1dd9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/08f1dd9ee1eb58b5d85f1b52faf848425cf9d056))
* **native:** ponte do espelho de cena — matriz sai do JS (SPEC-0234) ([27c62f6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/27c62f6f18c8dc968116f1de68d2f7f6f558c1ee))
* **native:** spike do laco de render em C++ — 2,2 us/draw contra 33,5 (ADR-0232) ([4b1bb9c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4b1bb9c73363fdc0efccdbc4da92089cf6a912fd))

# [0.55.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.54.0...v0.55.0) (2026-09-21)


### Features

* **host:** relogio de alta resolucao no performance.now (SPEC-0226) ([9197975](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9197975335a8dd4c4e849bc01ce912a000ee7b23))
* **perf:** sonda de fases do render; o renderObject e 57% (SPEC-0227) ([dc87830](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dc87830384f5bf12d2c0a6ef90fcc895231e2037))

# [0.54.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.53.0...v0.54.0) (2026-09-20)


### Bug Fixes

* **scene:** gatilho não-sólido fora do merge e sem cortexSolid (ADR-0220/SPEC-0221) ([c75752a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c75752ad50dc26e38a892cf77b628deff27144db))
* **vehicle:** camera segue o carro em autopilot (SPEC-0223) ([46dc5f0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/46dc5f0d0cf6362b8ed1ffb06dbc0da84246b3b7))


### Features

* **chat-ia:** orienta performance ao encomendar modelo 3D (SPEC-0224) ([01e525e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/01e525edb3fdb2a523287ad868910427847dfec4))
* **perf:** contadores da ponte no trace; os writeBuffer sao da camera (SPEC-0225) ([98d3d44](https://github.com/BuuhV-Projects/cortex-game-engine/commit/98d3d44f3c27b971535c0a5a1faee4960bc70a5c))
* **perf:** cronometro da ponte NAPI -- a ponte e 17% do render (SPEC-0225) ([ac525e3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ac525e36f01fa5530fdc084701dbfb75fb861e35))
* **runtime:** exporta uniform do TSL (SPEC-0222) ([05ecedf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/05ecedfc473cd15103fafecf8150e24d819915fe))
* **vehicle:** piloto externo no VehicleControlSystem (SPEC-0223) ([43c8d06](https://github.com/BuuhV-Projects/cortex-game-engine/commit/43c8d069c3afdba7263625e8cfb7c57fe7f4f61e))

# [0.53.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.52.0...v0.53.0) (2026-09-20)


### Features

* **core:** boot cooperativo — logo em 1,1s no lugar de 10s de tela preta (ADR-0218/SPEC-0219) ([5500f8a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5500f8a099536f9a51386315e1edf7d53f522d86))
* **native:** splash corta em vez de desvanecer + cortina preta na carga (ADR-0218) ([c037fe8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c037fe83c10960258def1d72d53cc1eda5072a37))

# [0.52.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.51.1...v0.52.0) (2026-09-20)


### Features

* **native:** raycast de mundo no Rapier do host (SPEC-0216) ([dc70453](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dc70453bf97d4f5d8ad38d3f6a407856c47d311a))


### Performance Improvements

* **core:** decodificador de HDR próprio — 1,74s → 0,32s (SPEC-0217) ([7b98dfc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7b98dfc8ad2642e1296169fc0b034fb8ee92aa4f))
* **scene:** funde malhas numa passada só — boot 18,5s → 11,2s (SPEC-0217) ([68d1c2b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/68d1c2b4c47352481d73ab317cb545a443e677b9))

## [0.51.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.51.0...v0.51.1) (2026-09-19)


### Bug Fixes

* **scene:** merge de malha espelhada virava as faces (SPEC-0214) ([596375b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/596375ba98f0d07dca33e80095d7a2cfc1f6a715))
* **scene:** render bundles desligados — desenhavam com a camera congelada (ADR-0215) ([983bb7f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/983bb7f6487fc344e4a1252eaebe954e9a116d57))

# [0.51.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.50.0...v0.51.0) (2026-09-19)


### Bug Fixes

* **tests:** tipar o material do helper do mergeSubtree ([3fb224e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3fb224ec0b2a343963d36e8c94a380d90140214a))


### Features

* **scene:** fundir malhas dentro de um modelo que se move (SPEC-0213) ([2942688](https://github.com/BuuhV-Projects/cortex-game-engine/commit/294268812dc95fd46ff7e82fa2afcf65620ed91a))

# [0.50.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.49.0...v0.50.0) (2026-09-19)


### Bug Fixes

* **native:** setInterval no host — fecha o M3 do PRD-0007 (SPEC-0204) ([600788e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/600788ef105abccd410011a8afecad87f8dd41d5))
* **native:** World.forEachRigidBody no rapier do host (SPEC-0208) ([8e89327](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8e893274de36b17ae125af1eadd2dc9ea7030de9))
* **studio:** preview nativo nao pode travar o Studio — janela owned (SPEC-0210) ([3b483b2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3b483b27447ad635f85619f3890b754b3a2d016c))
* **studio:** preview nativo recebe teclado e cede o airspace (SPEC-0211) ([a4ab8db](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a4ab8db799d131d965ce8589ed69035f1e531531))


### Features

* **editor:** transporte plugavel da ponte — M3b do PRD-0007 (SPEC-0203) ([655605f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/655605f2ade5a457bd60c8fe3cc91d73d21807a0))
* **native:** canal de mensagens com a IDE por stdin/stdout — M1 do PRD-0007 (SPEC-0200) ([09e236f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/09e236fb987723abafe3ed6e33fa5fa8ec763bb4))
* **native:** editor no runtime nativo — M3a do PRD-0007 (SPEC-0202) ([cc68655](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cc68655b270659d9c840b5953d7c615beb67549e))
* **native:** resize da surface sem crash — M0 do PRD-0007 (SPEC-0199) ([e3337f2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e3337f2a4369a495f8666c72f831fbdbf0a603a6))
* **native:** veiculo raycast do Rapier no host (SPEC-0209) ([9411e24](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9411e247a2228ca61defd709b6806354d7f5c974))
* **studio:** drag-and-drop no preview nativo — M4b do PRD-0007 (SPEC-0206) ([c166fc6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c166fc6225fde8656a0e4130de7851e6e1acc2a6))
* **studio:** overlays do viewport no preview nativo — M4c do PRD-0007 (SPEC-0207) ([b137b6f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b137b6f2368b9aa252842863dbdaef3b88bf3564))
* **studio:** preview nativo em um comando + troca de fase — M4a (SPEC-0205) ([778cd8f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/778cd8fcd4333a20900ef594e15bf7d534b6219b))
* **studio:** preview nativo embutido — M2 do PRD-0007 (SPEC-0201) ([ff88eff](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ff88effb5765b0c293268b720144c8bd215f4bed))

# [0.49.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.48.0...v0.49.0) (2026-09-19)


### Features

* **perf:** perf trace de gameplay no host nativo (SPEC-0198) ([899fda6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/899fda60e729a6d1ff3dab3d959dd9ee473578a3))


### Performance Improvements

* **scene:** cache de preset de material + pre-aquecimento de pipeline (SPEC-0196) ([614b227](https://github.com/BuuhV-Projects/cortex-game-engine/commit/614b227e09b4b0a75f6e077ecc1adc3f29ea736d))
* **scene:** shadow caster culling por tamanho angular (SPEC-0197) ([d854f1a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d854f1a0ec54fa2e6af7b1bd6b330376fad45c3e))

# [0.48.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.47.1...v0.48.0) (2026-09-19)


### Features

* Melhorias de shaders ([7f391ea](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7f391ea8c5885522f6aa23118f3f5fa94a3a187c))

## [0.47.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.47.0...v0.47.1) (2026-08-20)


### Bug Fixes

* **host:** corrige vazamento de heap JS por decode de imagem sem cache (SPEC-0188) ([7c3aa94](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7c3aa94aa7c042cee80338558d5ed6a8dfe7652f))

# [0.47.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.46.0...v0.47.0) (2026-08-04)


### Bug Fixes

* **studio:** o seletor de fase captura o clique (ADR-0186) ([d98152f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d98152fcc4c042955c96978acbfeb315fb91f140))


### Features

* **input:** uiPrev/uiNext ganham teclado (Q/E) -- SPEC-0185 ([51d1ff2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/51d1ff2552633560ffa44417be6e4136ed769028))
* **studio:** seletor de fase no viewport -- o JOGO declara, o Studio navega (ADR-0186) ([b5e1100](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b5e110049c0e975895b2630b03ba35ccaf05478b))

# [0.46.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.45.0...v0.46.0) (2026-08-03)


### Features

* **scripts:** gates nomeados no ScriptHostSystem -- pausar nao e' editar (ADR-0184) ([074260a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/074260aa1e01e4d819db8e6ac5e3df171c604266))

# [0.45.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.44.0...v0.45.0) (2026-08-02)


### Features

* **kits:** fantasy_gate no portals-warp (portal de chegada/saida de fase) ([f1eb0c0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f1eb0c0370ab0d82f52ed34ec78cf3ebd1222c9a))

# [0.44.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.43.0...v0.44.0) (2026-08-02)


### Bug Fixes

* **kits:** re-externaliza texturas do portals-warp apos a normalizacao ([50ae3d3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/50ae3d3540209de3747d5f8f8c159590d529ebe6))


### Features

* **chat-ia:** entregar skills e subagente como plugin local ([7085094](https://github.com/BuuhV-Projects/cortex-game-engine/commit/70850942d579be0405e7a4e450cd54ee1c13b1db))
* **kits:** kit portals-warp (portais e warp room) — SPEC-0182 ([f78bb64](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f78bb64c63fad23aabd1f45c8710d8a3200ed3a4))
* **skills:** travar as skills que dependem de Blender ([2165d08](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2165d084e1c36cbe4d9b164fcf65fe3436c2fb25))

# [0.43.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.42.2...v0.43.0) (2026-08-01)


### Features

* **studio:** renomear o app para TS Cortex Studio ([c228b7c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c228b7cefe4185f1666919360c2e4052e1f4d9af))

## [0.42.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.42.1...v0.42.2) (2026-08-01)


### Bug Fixes

* **export:** pinar plugin de block-scoping e rodar o export real em teste ([5da5412](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5da5412be53d0eca7fa795327dbce536e9474697))

## [0.42.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.42.0...v0.42.1) (2026-08-01)


### Bug Fixes

* **export:** pinar gltf-transform e embarcar o encoder KTX2 no Studio ([42de9d8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/42de9d8bcb46c76c0756056573f7b9db99833874))
* **studio:** controles de janela e remover recente na tela inicial ([b726fd6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b726fd6413bfc4006f5f504912c250ea5fb09f6d))

# [0.42.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.41.2...v0.42.0) (2026-08-01)


### Bug Fixes

* **build:** instalador leva o host Steam e o hermesc que faltava ([58f2310](https://github.com/BuuhV-Projects/cortex-game-engine/commit/58f23103a80f42006a7cd043cb04c2d03de66531))
* **studio:** cortex.json com BOM nao perde a config; IPC le/grava steamAppId ([2c37aad](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2c37aade1ca66a097fd579769cd67df95b0f9163))


### Features

* **ci:** compila o host Steam a partir do SDK no repo privado ([7b66fa9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7b66fa9352fd7f60125df7ffd1a1ed10fc78199f))
* **ci:** watcher avisa quando a Valve lanca um Steamworks SDK novo ([32b4ddb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/32b4ddb78b9349134ef93874ffd9ba0945bd23b8))
* **engine:** conquistas, stats, overlay e jogador da Steam expostos ao jogo ([ddd2b24](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ddd2b24706575091211a3fab965ead8e8e004ee7))
* **native:** app id da Steam vem do cortex.json, nao do CMake ([5c8607f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5c8607f0e11557eda752fc83ac82d4800188073d))
* **native:** export --steam recusa build sem app id declarado ([ceae43a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ceae43ac0ee7013e7797aeec11e6a1132f3c28b3))
* **native:** script de upload SteamPipe parametrizado ([c698307](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c698307fa0440f521a7adec5c25483c5b25d96a2))
* **studio:** campo Steam App ID nas Configuracoes do jogo ([784c5a5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/784c5a5b67747b5aec449f89c6b2e8205f60a087))

## [0.41.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.41.1...v0.41.2) (2026-07-31)


### Bug Fixes

* **native:** exceção C++ na fronteira nativa não mata mais o jogo em silêncio ([4775459](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4775459bcb44dd164e4b2a94c449fd1d7cbb35d4))

## [0.41.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.41.0...v0.41.1) (2026-07-30)


### Bug Fixes

* **ui:** trava o vocabulário de glifos da UI na fonte do export (ADR-0170) ([4a2a3b4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4a2a3b479211459965e4a874a5840248a4aeeab1))

# [0.41.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.40.0...v0.41.0) (2026-07-30)


### Bug Fixes

* **kit:** corrige a semântica de 4 obstáculos do underworld (SPEC-0167) ([7f098b8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7f098b893e5d014d10d78cb2e82fd6c97c3065bd))


### Features

* **engine:** reexporta blending/geometria/DataTexture do three (ADR-0168) ([de1c2cf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/de1c2cf08109b7243bdc34b11bb055105ef87c29))
* **engine:** sistema de partículas instanciadas (ADR-0168 / SPEC-0169) ([ec9913b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ec9913bdf5b9d1e767034c2c1b01209bcce66a4c))
* **kit:** kit platformer-underworld (ruínas/submundo, 99 peças) — SPEC-0167 ([447f89b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/447f89b429a0f4f42ac9795ba19b15fef2c4eab6))

# [0.40.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.39.0...v0.40.0) (2026-07-28)


### Bug Fixes

* **input:** controle volta a funcionar nos menus e na captura de binding ([e6663d9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e6663d9ad2adc74cbad310202aeb51dd51a4e268))
* **studio:** parar de vazar model do Monaco e sair de cima do limite de 200 ([4aa97f7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4aa97f73908d0501bb83e60e429419235757d95f))


### Features

* **input:** camada de ações remapeáveis e tela de Controles (ADR-0164) ([4d11436](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4d11436c95e4bc248cf29864090027db183e250e))
* **systems:** ler input por AÇÃO, mantendo as teclas fixas como fallback ([2b41b77](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2b41b7710b4258b1026338e346a5ed6feae60f19))

# [0.39.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.38.0...v0.39.0) (2026-07-28)


### Bug Fixes

* **core:** anisotropia 8 nas texturas de modelos GLTF/FBX (moiré em pente nos decks — SPEC-0160) ([bc0a6fa](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bc0a6fa03745f6e20dfdf9fa28ba7685f1ce74ef))
* **kits:** banda de contato estreita no Borracha (bounce fantasma sob plataforma) ([6206236](https://github.com/BuuhV-Projects/cortex-game-engine/commit/620623671e6a64a1de6ddcb9640c28b280b4598a))
* **kits:** dither de 1 LSB no atlas do platformer-obstacles (banding nos decks) + parser do export-game aceita posicional sem --out (SPEC-0160) ([a1fad44](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a1fad44c83c2bb528d86b364bacab8cd267840d0))
* **physics:** água fora do raycast de chão do Character (SPEC-0163) ([c93aa7a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c93aa7affade074f913923f0d95a82dab90f4c63))
* **scene:** collider derivado do bbox segue o centro real (pivô excêntrico — SPEC-0161) ([346bab9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/346bab98d54ab260b4171e265560864574a50475))


### Features

* **kits:** esteira anima por onda de luz — setas em nós _arrow_N individuais ([919a2cb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/919a2cbe753ecb1e7ccf4b5fb969ced419db703d))
* **kits:** modo overlay no Esteira — correia anima em peça de ATLAS (obstacle_9 do aquapark) ([4c3db11](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4c3db111c798532708e529e1632ea404d926a0c0))
* **kits:** pivô central nas platform_001..027 do platformer-obstacles (SPEC-0162) ([2a3a806](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2a3a8061696ef5c31b52ff408c8a6b5b158ef6a0))
* **kits:** PlataformaGiratoria ganha campo 'solido' (cortexSolid sem entidade) — sync do teste4 ([2d45567](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2d45567faed92d97aeb53a4cd334f934ee58f403))
* **kits:** script Borracha + semântica rubber/inflatable/rescue no platformer-obstacles (SPEC-0158) ([f64ec13](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f64ec1351a03b10849b903758f76efa14119364d))
* **kits:** setas da esteira (obstacle_9) em nó filho animável + Esteira move com wrap (fim do overlay) ([702daf4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/702daf4eec2583b5c97633c0dd9a6b8533767508))


### Reverts

* **kits:** atlas do platformer-obstacles de volta ao original (dither não resolvia — SPEC-0160) ([d42c88e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d42c88ec2f0e38db75cb1e4190c5dcafcf23b812))

# [0.38.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.37.0...v0.38.0) (2026-07-27)


### Features

* **kits:** pistas modulares por forma + script Ventilador no platformer-obstacles (SPEC-0157) ([6e291b0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6e291b043a0e25aa3acbf3daeed1d4f0710b1ec1))

# [0.37.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.36.1...v0.37.0) (2026-07-27)


### Bug Fixes

* **kits:** semântica do platformer-obstacles revisada pelo usuário ([6220339](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6220339b08825bbd28dfcf884525ac556d898809))


### Features

* **kits:** adicionar o kit curado platformer-obstacles ([d83d204](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d83d20442d4d4b88bb601e157faac201d8566804))

## [0.36.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.36.0...v0.36.1) (2026-07-25)


### Bug Fixes

* **native:** download do fetch-deps com retry + validacao de zip ([434da85](https://github.com/BuuhV-Projects/cortex-game-engine/commit/434da856fb6085e32428a9ba9cfeb38ec11fd128))

# [0.36.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.35.0...v0.36.0) (2026-07-25)


### Bug Fixes

* **bench:** paredes cinza no streaming — dedup sem mesclar materiais ([014b55f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/014b55f2efa2e60a8e3568701dc1454e8d06d47a))
* **chat:** exibir cache read/write nas stats do turno ([15dc305](https://github.com/BuuhV-Projects/cortex-game-engine/commit/15dc305f9a8c2d6c77a157e70e700d5e68fd1996))
* **ci:** gate de testes roda num clone limpo (TDR-0004) ([9adc6ed](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9adc6ed1bdaeadedb697fd6039422b75cfc7b5d3))
* **engine:** HUD de métricas sobrevive à troca de fase (game.reset) ([82a8021](https://github.com/BuuhV-Projects/cortex-game-engine/commit/82a8021485c55573b44f4cddcdbe4df15c4b627f))
* **engine:** raycast ignora SkinnedMesh + clamp de deltaTime no GameLoop (ADR-0118) ([7472fef](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7472fefb39f594f5039194168c22240905fd6bdd))
* **engine:** teardown de fase sem vazamento de memória/GPU (SPEC-0152) ([f8a4631](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f8a463104e9125ec0053bc7fa41c60b08c698cd1))
* **export:** evita EPERM ao limpar dist-native (delete-pending do Windows) ([9665ada](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9665adacbb2b854ba8ff261e40bb5ee60a3b9a16))
* **export:** pasta 'builded-<id>' + 'abrir pasta' vai pro destino real ([ff276b3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ff276b329b39f133cb928882e280ff93ffeb0add))
* **export:** perf-log.txt só com métricas ativas (TDR-0004) ([7ebb0a3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7ebb0a347e7056218cab1a210047c62fda024d9e))
* **export:** texturas de cor em UASTC+RDO+Zstd — ETC1S bandava os gradientes (ADR-0119) ([ef90133](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ef901334b2c1cb3d12868b596b61b1a27ab746cc))
* **ide:** registra scene/Streaming no VENDOR_TYPE_MODULES ([6632dab](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6632dabfa18ad22b4f4db52f7128370190afd44f))
* **ide:** substituir window.confirm/alert por diálogos nativos via IPC ([bf583e7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bf583e7403b6fad5e10a91e0ed391818bb965cbc))
* **input+native:** gate de foco no gamepad (eco entre instâncias) + erros webgpu/JS no error_log.txt ([d252cec](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d252cec45c320fa8c6816c1fec930a41a0e2a30e))
* **input:** controle nasce com o pulo 'já pressionado' (SPEC-0156, 2ª rodada) ([a3f0614](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a3f0614da5e8510e911c490f7443d57a7a2dbbfc))
* **input:** despausar não vaza a borda do botão de pulo (SPEC-0156) ([dac7c03](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dac7c034d12a3cf9abb4716e6a575e9c596e8ff1))
* **native+bench:** splash sinaliza fim ao JS + barra de loading enche durante a carga ([a225a18](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a225a1831fe3abd69407440990b2f8fabd351629))
* **native:** bright pass e ganho do bloom iguais ao three (paridade de brilho) ([0ea0b5e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0ea0b5ec613a7fde9aecc7a983d9d67303bca98b))
* **native:** crash fatal em fullscreen — destroy() de buffer/textura vira release-only ([c229295](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c2292955b7464a48f7b4880873280962a68d76c3))
* **native:** liberação determinística de GPU/RAM no host (ADR-0153) ([1a8a0ee](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1a8a0ee7969d51786b5b546df3772540fa7d4b88))
* **native:** transpilar block-scoping no bundle (Hermes quebra let em closure) ([8638a4a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8638a4a055db96792e486082c94d774362330d67))
* **native:** window.close() encerra o app no export (ADR-0120) ([52c3655](https://github.com/BuuhV-Projects/cortex-game-engine/commit/52c3655fe84d918ffe00a3291edc6db6f581c59d))
* **scene:** buildScene fecha com updateMatrixWorld — raycast correto no 1º tick ([78842b3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/78842b34f7fbe0d60fc3b6abbf72513d6fc03af6))
* **scripts:** restaurar raycast e destruir instancias no Stop (ADR-0143) ([7938093](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7938093a64c774cce89b99a22d57fb269e577fe2))
* **sombra:** far plane do CSM tem que cobrir lightMargin + shadowDistance ([9eb5b5a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9eb5b5a2b5e43366a8dd345130a4822f4f8c82ca))
* visible ([7b712c2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7b712c2f680305b98158b33d81ab7e4637bd12ee))


### Features

* **bench:** bake offline da cidade + fixes de render nativo (SPEC-0140) ([14253f1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/14253f195834fd0288ae1c6a0b53a4fd6459a667))
* **bench:** boot splash→menu→loading→jogo + LOD renderiza mais longe ([35a9106](https://github.com/BuuhV-Projects/cortex-game-engine/commit/35a91067527213046fbe4ba110f1078ae3489e47))
* **bench:** cidade sintética com modelos .glb reais (City Bench Test) ([949847e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/949847e379e482fd83ff45c6b7b589519a8ac302))
* **bench:** streaming de BYTES por célula — boot <1s (SPEC-0140) ([b8e6956](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b8e6956c937af0ce6ca1b2a95666c011715a3d53))
* **bloom:** brilho por objeto (material.intensity HDR) + ganho nomeado ([eac658f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/eac658f784d627b18d77ebdc3519e4c2eb7212b0))
* **chat-ia:** câmera de inspeção livre no playtest (ADR-0131) ([9a8c3d7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9a8c3d73809ffde56792cf0980ac8f04ca79fb6f))
* **chat-ia:** seletor de modelo (Sonnet/Opus/Haiku) no Studio ([5a3c24b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5a3c24bb7e871100c4d5aac339198720f3e06ba7))
* **editor:** alternar eixos globais/locais do gizmo com X (SPEC-0144) ([9cd45e7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9cd45e734cd5c42e77c49074d20338cbf47f035e))
* **editor:** desativar (acinzentar) campos por-objeto na multi-seleção ([0463fe9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0463fe91ba1f1304f8a5fbc9feb2e725774f9362))
* **editor:** eixos locais por padrao no gizmo e atalho X na legenda ([08ac533](https://github.com/BuuhV-Projects/cortex-game-engine/commit/08ac5339e9c561567284495f4070fb02d789de05))
* **editor:** multi-seleção com Ctrl+click e aplicação em lote no Inspector (ADR-0117) ([edecda4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/edecda40fbae5f27a9318d2fa092b4c334f1a057))
* **engine:** expor constantes de espaco de cor de textura ([6025430](https://github.com/BuuhV-Projects/cortex-game-engine/commit/60254308ef256d59f22a23efa0fd1c618fcded42))
* **engine:** export em modo debug — HUD de FPS/CPU/memória/GPU na tela ([ad0bed5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ad0bed5599b9ba72d80b94ac07e70ebce290d76a))
* **export:** dev escolhe a pasta de saida (--out) + retry em outra pasta no lock ([9f14522](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9f14522b794e08e8b4c3c488cc42357bbd7b5044))
* **export:** ícone + identidade embutidos no launcher.exe ([9e3d82a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9e3d82a1dc1c2bd515cd14a58efedd3277791fb4))
* **export:** identidade do jogo (id/name) no cortex.json + launcher.exe fixo ([5bcad7d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5bcad7d77a0bc9d5b27c1fe0a87433676e9bfaad))
* **export:** reporta processo+PID que trava dist-native (Restart Manager) ([f149edb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f149edb3cea09c968430a64739936a3a9ff75b7d))
* **export:** Studio pergunta a pasta de saida por padrao (SPEC-0150) ([6f2e1fd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6f2e1fd984606094de18d7b53bd01e21744b8106))
* **i18n:** multi-idioma do jogo + config.ini (ADR-0124) ([1534b8b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1534b8b0bcfb1b3047f719ca2327af5461f31864))
* **ia:** tool measure_glb (Node puro) + playtest determinístico (ADR-0116) ([965794d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/965794dc8ac25dd0be01e4f4f8074a33be5eb56d))
* **ide:** instância única + higiene do disk cache ([c904047](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c904047ef2626c6167ed04950d194b8c0e04a6c6))
* **ide:** tool generate_blueprint no Chat IA (ADR-0142) ([2738fea](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2738fea42b78c29e77773f1c79fb1829a0940fe2))
* **kit:** anotação semântica durável no kit (mechanic/note/altUse) ([3b13188](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3b13188aec368a49bb8aff52271c0a435a3dc57b))
* **kit:** mecanicas de obstaculo no platformer-space ([55a899c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/55a899c2f59f8ad597973906d9029379b915da84))
* **kit:** pendulo de espetos e esteira animada no platformer-space ([b796045](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b796045023e28274fd8487cd805e7c4c3996ade0))
* **kits:** adicionar o kit curado platformer-deathrun ([77f0325](https://github.com/BuuhV-Projects/cortex-game-engine/commit/77f0325620dde6befca279b84557a7e220316264))
* **kits:** kit platformer-space na engine (ADR-0053) ([4ceb7a5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4ceb7a56c951338081e3cb342fa959295ad1ba2b))
* **native:** __cortexPlatform injetado pré-boot (pc/xbox) ([78a2c93](https://github.com/BuuhV-Projects/cortex-game-engine/commit/78a2c9372205afae50c09fb1db9eed8e955e85b0))
* **native:** bloom em HDR — paridade de brilho com o Studio (ADR-0149) ([62769a6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/62769a6d5582a87e8d5fb8f780be8fecc7fdeb51))
* **native:** diagnóstico completo no error_log.txt — log fatal do wgpu + stderr sem console ([c525f4c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c525f4cf0df57114d94c1cccc771931e15c62266))
* **native:** escrita de config.ini, locale do SO e languages/ no export (ADR-0124) ([8d34efe](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8d34efe758757ac01f41073ee7b28e2c363558ed))
* **native:** M-perf-3 — IO assíncrono (thread pool) (SPEC-0137) ([2517c1c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2517c1c13bdbf44e02524ca7fc705fa7c368a2fd))
* **native:** medidor de FPS opt-in no host (cortexPerf=1) ([114d7f4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/114d7f4560a3c1d5895ee3db4b63284930a0cebf))
* **native:** runtime Hermes upstream estático no host — 2-3× no JS (ADR-0122) ([1f3f1a9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1f3f1a9c15b5f12971a4e9692a96a76bf2a1ac0b))
* **perf:** M-perf-0 — profiler de frame + contadores NAPI (SPEC-0134) ([70513c7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/70513c710b1ff7a4de4ed548f147ec66f87b6ca5))
* **perf:** M-perf-1 — benchmark de cidade sintética + harness (ADR-0135) ([7850f0e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7850f0e09c616cc726d0d474735cfae13421fae0))
* **perf:** M-perf-2b — render bundles do estático (~2x fps) (SPEC-0136) ([79ca917](https://github.com/BuuhV-Projects/cortex-game-engine/commit/79ca917faa7f71e73621fdfa58db48136a2eda01))
* **scene:** água segue a câmera (mar infinito) (ADR-0132) ([f3778b6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f3778b682ff3f7425bfc4929c86d427b3aab2107))
* **scene:** isentar objeto da nevoa com `fog` no no (SPEC-0145) ([e308cbb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e308cbb1a3bebc9614499cd3f0444ca3c117c73e))
* **scene:** M-perf-4 — streaming de células + LOD (mundo-aberto) (ADR-0138/0139) ([0126e56](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0126e56bb6401c4ae6013df7b702879c5e8b6a25))
* **scene:** merge estático da cena no host nativo (ADR-0121) + plano de perf ajustado ([0812255](https://github.com/BuuhV-Projects/cortex-game-engine/commit/08122559c136fcf9562cb0d31e97187f1bee5648))
* **scene:** streaming — API de progresso de loading + splash cobre o pré-build ([69ed429](https://github.com/BuuhV-Projects/cortex-game-engine/commit/69ed4293863f9a2ac415c717bef7fefadb13bace))
* **skill-kit:** flag --theme no gen-kit e destino oficial dos kits ([0a6f56c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0a6f56cf49485c0dc150194383893d8d2c8fc56c))
* **skill:** blueprint-fase orientado a gameplay ([44befda](https://github.com/BuuhV-Projects/cortex-game-engine/commit/44befda411823b394b397797fca98ec86c13867b))
* **skill:** pipeline montar-fase + agente level-builder ([a30e229](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a30e2291ddb05188b31ffd77b198894c18218e2b))
* **skill:** render 3D de level — maquete iso + 4 vistas de validação ([0ddc9f3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0ddc9f3691039215cb43dbe0067073dd3a906062))
* **skills:** skill blueprint-fase (kit → imagem de blueprint pra dev) ([1b37b9f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1b37b9f17ae59579ae753eae2f26a4bc79465015))
* **studio+native:** HUD de métricas no Studio e export com/sem métricas; error_log.txt e fix do present scale=1 ([f75fd84](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f75fd849c8eb1ff4746605499adcb726e09a2730))
* **studio:** UI "Configurações do jogo" (nome + ícone) no menu Projeto ([a1ee158](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a1ee1582e08b2f7eeee3e77748f00a8ce9aa4c77))
* **ui:** DOM-lite com nomes do HTML5 — alpha, gradientes, box-shadow duro e clip de imagem (ADR-0123) ([29ea58d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/29ea58d12f442a6b35fe46db630145041173ff46))
* **ui:** escala responsiva da UI de runtime por resolução (ADR-0129) ([cab1ae3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cab1ae37f20fb790086c9060d1426a8a326a32dc))
* **ui:** loading pré-pintado e barra por etapa antes da carga (SPEC-0154) ([ab0f949](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ab0f9493560272b221a071fa85a18cbb58594919))
* **ui:** mouse/toque nos menus — hit-test único no UiLayer (ADR-0133) ([a717fe6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a717fe6efc6226b9f20de534f637f36a28b8de73))


### Performance Improvements

* **bench:** assa city.glb NÃO-interleaved (VertexLayout.SEPARATE) ([c6e572f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c6e572f111917cd24ed273db64c83c6d28d8f621))
* **merge:** cache de de-interleave por fonte + opção de decimação no bench ([96e6975](https://github.com/BuuhV-Projects/cortex-game-engine/commit/96e6975a5b0ec12440ea55592e654122281b9f72))
* **merge:** merge de-interleava .glb reais → ~59 fps no bench (bate 60) ([cae1e1d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cae1e1db29d1ea3f7a3373ced8f26ae5e35c5552))
* **native:** build oficial do host com clang-cl — 60 fps cravado (70-73 na fase 1) ([0713e9c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0713e9c9731871adccbc7aec481e035f8f2194c9))
* **native:** KTX2→BC7 + teto de heap + skybox/PMREM residentes (SPEC-0155) ([553eca5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/553eca50946a537ded8ffddf60739e6e00af5300))
* **native:** mover bloom e vinheta pro host em C++ (ADR-0147/SPEC-0148) ([38e5d8b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/38e5d8b94a4abb697e123d9d3ca20262fe7044f0))

# [0.35.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.34.0...v0.35.0) (2026-07-16)


### Bug Fixes

* **editor:** trocar de shader não pode apagar o material autorado na cena (SPEC-0110) ([dc24f9c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dc24f9c62c1e37fe714e3d0de2f99562085f2159)), closes [#ffd83](https://github.com/BuuhV-Projects/cortex-game-engine/issues/ffd83)
* **export:** cozinha assets em %TEMP%, fora do dist-native (evita EPERM de lock) ([41005b2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/41005b2ac40e618f60377ea4f3d6650a2404d627))
* **native:** splash é a única a apresentar — some o piscar com o jogo por trás ([20347de](https://github.com/BuuhV-Projects/cortex-game-engine/commit/20347de5fdd6c9323216fe947f346f7df2c5573b)), closes [#0d0e14](https://github.com/BuuhV-Projects/cortex-game-engine/issues/0d0e14)
* **studio:** submenu Exportar empilha vertical + sem seta; export não crasha na limpeza ([7215fbd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7215fbde8656db8a95e04ede82b2381ac9097372))


### Features

* **brand:** logo TS Cortex Studio (monograma TS em hexágono) + gerador SVG→PNG ([98d485a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/98d485aaaaf4720f7cf781f1c6991b57c0e8d68f)), closes [#968](https://github.com/BuuhV-Projects/cortex-game-engine/issues/968)
* **brand:** marca em azul TypeScript ([#3178](https://github.com/BuuhV-Projects/cortex-game-engine/issues/3178)c6) e sem a assinatura ([b1b4031](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b1b4031b7b36bf6fc3acab4ffa89f48fe217e71a)), closes [#3178c6](https://github.com/BuuhV-Projects/cortex-game-engine/issues/3178c6)
* **engine:** caminho browser do KTX2 (basis WASM vendorizado) — M2, ADR-0108 ([2226c3e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2226c3e38dcbf9dcce8fbc203f9580df0b4079ea))
* **engine:** KTX2 em GLB (KHR_texture_basisu) + pipeline de conversão — M2 Fase 3 ([077f312](https://github.com/BuuhV-Projects/cortex-game-engine/commit/077f312c2fce30d8947e1cf2b2f303cf89885a3b))
* **engine:** loader de textura KTX2 (nativo + browser) — M2 Fase 1, ADR-0108 ([7086bd7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7086bd7062e729299295d44d17fc4745d198c41e))
* **export:** instalador PC (NSIS) do dist-native — M2 ([f00a55c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f00a55c5093d8dba8bd438d9f732faa9cc101acb))
* **export:** modo Steam (--steam) — host CORTEX_STEAM + steam_api64.dll ([7d0d747](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7d0d7470e309827d420fa7d6b397589e6a133889))
* **export:** progresso da conversão KTX2 no modal (por arquivo) ([29ed78e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/29ed78e77f44126b5ce2b60e2a4a7bdaf6db6c9c))
* **ia:** aprendizado por correcoes do dev (baselines + diff semantico) ([16a88f3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/16a88f39dfb0afe36a20d262a3791c3e44962f59))
* **kits:** adicionar kit characters-cute (personagem modular, SPEC-0068) ([87afdd4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/87afdd4542778993fd4d26a8fdc430c4b43dfccd))
* **native:** app GDK registra + roda com package identity (M3, passo 2 fechado) ([900be0e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/900be0e5e1d357b34b963d9c9b2513032aa18aac))
* **native:** app model do GDK — XGameRuntime inicializando (M3, início) ([5595d29](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5595d295e57db92728fffd16db977a847b315d04))
* **native:** encoder PNG→KTX2 (basis WASM) — pipeline M2 Fase 3, ADR-0108 ([94bc79b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/94bc79b398da3965396f615ec69ddc172dc23033))
* **native:** integração Steamworks (release PC/Steam) — opt-in, validada ([d9d6984](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d9d6984ce5e9becd41a8eeb5ccd767c2ef1651e2))
* **native:** KTX2/Basis — transcoder nativo → RGBA (M2 Fase 1, ADR-0108) ([f3aad6e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f3aad6ef90ace17839557958da6e15cad772ff92))
* **native:** MicrosoftGame.config + logos p/ app GDK (M3, passo 2) ([018c6dd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/018c6dd4347193dac0661eb89df22d41a9038132))
* **native:** splash obrigatória da engine no host (ADR-0109) ([b6c106f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b6c106f66bbf1b271229d39f53b13504b373ec63))
* **native:** XGameSave no backend de save (GDK) com fallback pra arquivo (M3) ([44ea889](https://github.com/BuuhV-Projects/cortex-game-engine/commit/44ea8890240a2958e0ab4cd6a4feba6c91c05921))
* **scene:** encaixe por socket (attach) e parseKit no runtime (ADR-0053 §2) ([c83890a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c83890a6e84e86389574da4192b147bc34438ffa))
* **scene:** validacao geometrica estatica (validateScene + tool validate_scene) ([f7077eb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f7077ebff559ff0f9f7d64a501fd5b2f841a5f50))
* **studio:** submenu Exportar › (PC only / PC Steam / Xbox) ([ccf1cdc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ccf1cdcbe0a489a41ddeace1ea2bb9bf8eecd30b))

# [0.34.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.33.0...v0.34.0) (2026-07-08)


### Features

* **build:** export nativo embarcado no Studio Windows (TDR-0003) ([2920830](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2920830d089467d52bf7f716e8b6cb853b165ebf))

# [0.33.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.32.0...v0.33.0) (2026-07-08)


### Bug Fixes

* **editor:** editor sobrevive à troca de fase (keepOnClear no World.clear) ([0ddee1e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0ddee1e855aa6d05d96b0ca601139db52882d614))
* **editor:** gizmo de seleção (eixos) sobrevive à troca de fase ([ff0ec46](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ff0ec466d2cca86abd1139af9e69d8929aae59d8))
* **export:** rmSync com maxRetries — ENOTEMPTY do Windows ao limpar dist-native ([de56f34](https://github.com/BuuhV-Projects/cortex-game-engine/commit/de56f34043c8ca812e2c217b89b66f8617f35152))
* **native:** color space (sRGB) + MSAA resolveTarget — export identico ao Studio ([5fd6d65](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5fd6d65afe7ca2dd23eb42949779b6525fb14f7b))
* **native:** Image/HTMLImageElement fake — TextureLoader funciona no host ([3dfa335](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3dfa3355c0ac27cec4f5104ba8a4123df4911c2e))
* **native:** janela de tamanho fixo — resolve o crash "ao entrar na fase fecha" ([bd60ffd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bd60ffdbedbf402c5898f690e594bd8cc8d24b44))
* **native:** janela high-DPI + resolucao real — outline nitido (era upscale borrado) ([4e4588e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4e4588e6090333e816a815e7323a159b5c7b82c3))
* **native:** SSAA usa modelo de dpr (UI nao encolhe no export) — ADR-0103 ([72fa19a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/72fa19abd66fbfbfff1938ff2ba215fbbc2c3114))
* **native:** URL/objectURL (texturas embutidas) + blend states — teste4 100% texturizado ([14fc855](https://github.com/BuuhV-Projects/cortex-game-engine/commit/14fc8557bdab8aa04509d4c515b5a19ecd34f127))
* **scene,dialogue:** runtime do engine usa zod/v3 — validacao REAL no CortexNative ([545e672](https://github.com/BuuhV-Projects/cortex-game-engine/commit/545e672f4810823accc4aca67124d6f380b04914))
* **studio:** centraliza o modal de export (reset global anulava o margin:auto) ([d56d4d5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d56d4d50bbd5ad820230773eb91a5640c897aa74))
* **studio:** export com arquivo travado dá mensagem clara (feche o jogo) ([38a786f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/38a786fa3cb1612ef8eaab81c5d74459aa247542))
* **studio:** export nativo nao exige parar o Play (e mensagem correta) ([0032c47](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0032c471c84f8364a7713d614d43678f17b9f850))
* **studio:** export nativo usava setActiveTab inexistente -> activateTab ([b40c8bb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b40c8bbe8243f4e7d022aa9c8ec4459728a72122))
* **ui:** backgroundImage carrega no export nativo (fetch + createImageBitmap) ([a12f4c0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a12f4c0b8badf65a06139d38b9ac6d31f848347e))
* **ui:** cores da UI no export nativo batem com o Studio (tone mapping + opacidade) ([867d47a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/867d47addfc1a242656b227dd87cf65b7f8e8bd7)), closes [#ffb03](https://github.com/BuuhV-Projects/cortex-game-engine/issues/ffb03) [#fff3](https://github.com/BuuhV-Projects/cortex-game-engine/issues/fff3) [#a0416](https://github.com/BuuhV-Projects/cortex-game-engine/issues/a0416)
* **ui:** export = Studio no texto (tamanho por em + botao centralizado) ([5e9e23f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5e9e23fc86cbf7f402658fbda1ac6cf31ece9b15))
* **ui:** imagem de fundo aparece no export nativo (mesh reposicionado apos load) ([680fc27](https://github.com/BuuhV-Projects/cortex-game-engine/commit/680fc27eba78ccb2e2b2adaadd777ed52bdf35c6))
* **ui:** painel `fill` acompanha o viewport (fundo cobre o fullscreen) ([4a1cc31](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4a1cc312f9e25cb16772f737f63e75e2aa4d4ffd))
* **ui:** UI do export nativo fora do tone mapping (cores batem com o Studio) ([c62c927](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c62c927bffbd4101d11d03e616918ad1b5fb6f59))
* **ui:** UiTemplate ignora lixo de dev server (script do vite, doctype, meta/link) ([08ebf05](https://github.com/BuuhV-Projects/cortex-game-engine/commit/08ebf05a93ce5cde903fd9b1c0b67c29f077c14a))


### Features

* **engine:** runWithLoadingScreen — tela de loading que dirige o render loop ([7ce1a6f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7ce1a6f8e10a3522cfb28630d4fc2f64baaf4d6c))
* **engine:** voltar ao menu / trocar de fase sem reload (game.reset + teardown) ([2236c19](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2236c1955029598119ea17168a7aa06b6c79c5bf))
* **io:** save assinado + ofuscado (anti-adulteração) — ADR-0107 ([190ec1d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/190ec1d769c949eec81b3d6cd7358a7c7b4376ad))
* **loading:** opção `enabled` — sem tela de loading no editor ([eef86a2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/eef86a2451e304f2615e36d912e807c18654bfb2))
* **materials:** unlit ganha `textured:false` (cor CHAPADA, ignora o map) ([35eb264](https://github.com/BuuhV-Projects/cortex-game-engine/commit/35eb264840b870c8c4b03d85302d4e5152085cd2)), closes [#ffd83](https://github.com/BuuhV-Projects/cortex-game-engine/issues/ffd83)
* **native,engine:** superficie WebGPU completa + environment default — teste4 identico ao Studio ([7d89452](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7d89452b3f8fce2c2c0254c1a2933514d177d963))
* **native:** assets viram um container .pak no export (ADR-0104) ([418c6fc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/418c6fc8ace51e9d53f2c957ac59aa11870fd690))
* **native:** CortexNative M0 — host SDL3 + WebGPU (D3D12) + Hermes (PRD-0004) ([382d6f4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/382d6f47708687fcbfc15097986de4316ef09a74))
* **native:** fullscreen por padrao na resolucao nativa (sharp, sem crash) ([da0d925](https://github.com/BuuhV-Projects/cortex-game-engine/commit/da0d925706c6500dca50c661f968d6293cede4dd))
* **native:** M1 frente 1 — event bus (CustomEvent) + DOM-lite; spec do M1 ([444fd79](https://github.com/BuuhV-Projects/cortex-game-engine/commit/444fd794a72052b2793b2d6692155fe025daa64b))
* **native:** M1 frente 2 — input SDL->JS + Gamepad API; SPEC-0095 (export PC = CortexNative) ([daa507b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/daa507b2c750a475e29061cb4620ee7247c1f644))
* **native:** M1 frente 3 — fetch/assets: GLB real do teste4 renderizado com textura ([87d3b86](https://github.com/BuuhV-Projects/cortex-game-engine/commit/87d3b86793b6952281acc0c28a86c3ade722d6f7))
* **native:** M1 frente 4 — Rapier NATIVO (Rust) com a forma da API compat ([d0e56b9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d0e56b91d778a9694644c1ddda1e233765999464))
* **native:** M1 frente 5 — audio nativo (miniaudio decode + streams SDL3) ([1ceebdc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1ceebdc4c113a4416a297cc5f37daac5aa9b4551))
* **native:** Marco C — triangulo WGSL 100% comandado pelo JS via navigator.gpu ([d38ad40](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d38ad40d3874e99a16902872c3f8185052c3d2a0))
* **native:** Marco D — vertex buffer + uniform + bind group (triangulo girando) ([ae8f3b4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ae8f3b41b169f7f58625f7ecfaa32fa6cdcacc5b))
* **native:** Marco E — CUBO DO THREE.JS GIRANDO no host nativo (M0 CONCLUIDO) ([4a6a985](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4a6a985f80a75b6291d1b8331b7238c368f14b0d))
* **native:** save persistente no host — localStorage sobre user_storage (SPEC-0106) ([071139e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/071139e72eb411152eb718fe0f6622ec85319999))
* **native:** SSAA (supersampling) mata o serrilhado do contorno das moedas (ADR-0103) ([ea21f8a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ea21f8a502dc6e8ab0080918bfee3dd5a74d1ee7))
* **native:** TESTE PRATICO — teste4 real bootando e rodando no host ([301c6f6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/301c6f693c0a3d4b0b46088dc9aade2152a645b4))
* **studio:** modal de progresso + overlay bloqueante no export nativo ([8d7217f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8d7217f23e3232fe684d1841196c4a851d9fc10d))
* **ui,native:** M1 CONCLUIDO — UIs do engine migradas + export empacotado + re-vendor ([a30d12c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a30d12c2cc6b909ad480bbc3ae6f088d01527deb))
* **ui/native:** composição da UI de runtime em gama (ADR-0105) ([c909e76](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c909e763c9ab48d21b77115847d4da43c0480419))
* **ui:** estilo rico (gradiente/canto/borda via SDF-TSL) + CSS que compila pro nativo + export no Studio ([12cb606](https://github.com/BuuhV-Projects/cortex-game-engine/commit/12cb6063ab7bd6d60a0a545c1c03dabe7b124e63))
* **ui:** fonte unificada Roboto Medium (Studio == export == Xbox) ([66dc028](https://github.com/BuuhV-Projects/cortex-game-engine/commit/66dc0287eaa92d6c6b8b8bad55f3bd695a73f0f2))
* **ui:** imagem de fundo no UiPanel (backgroundImage) — ADR-0102 ([f983849](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f9838497f04b62174a5bfb54dea6550f58b4eee4))
* **ui:** templates HTML dinamicos (parseUiTemplate/loadUiTemplate) ([830adf9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/830adf98b9c163eebd98290efc1ec13552ac9e06))
* **ui:** UI de runtime com 2 backends (ADR-0102) — fase 6 COMPLETA e provada no teste4 ([421ec2c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/421ec2c6ea244dc40cb942c7689679e194fdad82))


### Performance Improvements

* **physics:** BVH acelera o raycast de colisão do Character (SPEC-0108) ([c53d404](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c53d404d0242b104f607e240a5b3826be8bd9bb0))


### Reverts

* **ui:** volta ao TextureLoader (o fetch nao era o fix) — mantem o dirty ([61b6ba4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/61b6ba4d2cf663346d2931e844becd36bcc169f2))

# [0.32.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.31.0...v0.32.0) (2026-07-05)


### Bug Fixes

* **csm:** cascatas seguem a câmera do FRAME (não a do 1º render/editor) ([108c0ab](https://github.com/BuuhV-Projects/cortex-game-engine/commit/108c0abac299d8bde1289e474ac9614df013df75))
* **csm:** seguir só a câmera de visão (perspectiva), não as ortográficas da sombra ([9a01944](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9a019448cc4d6abd9a7a8fe14551c08f658c0908))
* **editor:** cápsula só-visual (contorno limpo) + clique no player por bbox ([11852e1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/11852e10ebc59f92402211ea176a81f1b01eb738))
* **editor:** clicar no player seleciona o player (cápsula vira proxy de clique) ([8da9701](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8da9701abdf758d67ea8edf3eec0574af65e93df))
* **editor:** corrida no seed do overlay podia gravar uma fase por cima da outra ([5521d8c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5521d8c86ccedd0ad0c265387a4fb5626ba4fd7c))
* **editor:** helpers de edição em layer exclusiva da câmera do editor ([c01441e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c01441edb5c45345af44ebc6a530f30b053cdd7b))
* **editor:** remove o helper da luz hemisférica (octaedro no chão) ([3aa1a62](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3aa1a621f6fc01f09f4c2887b55d422afb91e463))
* **editor:** seção Shader mostra o material EFETIVO (nó incluído) ([0b4a731](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0b4a7318a3152e9f7073050dfaa3e7e9622bcaf4))
* **editor:** textura do terreno por 'tile (m)' (ciente da escala) — fim do esticado ([05381a6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/05381a64306155ca2b130e188fe5f04e92cc0e3c))
* **editor:** vegetação volta a ser selecionável (raycast religado) ([4d6d9f2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4d6d9f2da926e8ffd2600f40ae875f7ba3afc42c))
* **ide:** delega Gamepad API ao iframe de preview (allow=gamepad) ([fff93ab](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fff93ab3c28cab76d0e2c7b07690c2fd91ba1688))
* **ide:** VENDOR_TYPE_MODULES sincronizado com index-runtime — editor resolve scripts/veículo/etc. ([eaca17a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/eaca17a470ebccab11afbd0dc89901a13e2bfccd))
* **physics:** personagem não atravessa morro íngreme (anti-clip do terreno) ([28afa06](https://github.com/BuuhV-Projects/cortex-game-engine/commit/28afa06ff51448e7c0d5f841b8e476b197c81ffb))
* **renderer:** ignora resize/render com canvas 0×0 (WebGPU 'texture of size 0') ([75f93bb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/75f93bbf0f5c69ef12d16374ab0754f0202311d5))
* **road:** conforma malha inteira ao relevo + grade densa (fiel ao Road Architect) ([416c598](https://github.com/BuuhV-Projects/cortex-game-engine/commit/416c5987d7909eddb59faa4d0b15a1b53f19b011))
* **road:** textura da pista granulada/feia — filtragem PBR + curadoria ([2a7b096](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2a7b09603b869ed11000a4ba45c487c275b91fd6))
* **scene:** matte da água autorado no Inspector persiste no reload ([b4f6b62](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b4f6b62e6acc9232b0f4ed6aa169e74f87d64d86))
* **stage:** bake do transform da armature no convert_mixamo (escala p/ three.js) ([f3d8ff5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f3d8ff59d2b633f4c95510989a88820d787dc3ed))
* **stage:** convert_mixamo — material opaco/fosco + aliases de clipe + sem apply ([2006873](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2006873d53527438dde2ed97ca6b43884c28ce65))
* **stage:** remove mapa metallic-roughness do Mixamo (brilho da roupa) ([21d7cf5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/21d7cf57bf8cc0e431a9f2930ee818831b4ac5fd))
* **studio:** árvore de arquivos não perde o scroll no refresh ([65c225b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/65c225ba4ec7736cbe00510078cbb344c3bac018))
* **studio:** doc-close path-aware — glb abre de primeira na aba de preview ([1e0ab98](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1e0ab9800df56263937b90260ef7291fd3d7d79a))
* **studio:** saída do fullscreen do preview — botão flutuante ([e8fa26f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e8fa26f575929bdf06308f11c874773f9af089e3))
* **studio:** transport não pisca mais durante o Play ([8832698](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8832698b00248d91a353e1fc8e5f70c0f300353c))
* **template:** @types/three no template — projetos novos resolvem tipos do three (sem 'any') ([e070bd1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e070bd128e8646e4fc44cd428ff40851fc4f35eb))
* **underlay:** depthTest off + renderOrder alto — overlay translúcido sem z-fight (faixas verdes) ([4d1da9e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4d1da9eba548b725d0f94745078db47b253316e1))
* **vehicle:** chassisOffset — sobe a caixa do chassi acima das rodas (carro flutuava) ([16b5b13](https://github.com/BuuhV-Projects/cortex-game-engine/commit/16b5b131ff19bdc6bee27ab9e07572e72364cc7f))
* **vehicle:** combina gamepad+teclado (teclado dirige mesmo com controle-fantasma) ([e47ea40](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e47ea40ff9e246bb5227fbdaf9260c748656b676))
* **vehicle:** pitch do mouse na chase cam igual ao 3ª pessoa (estava invertido) ([3f2c82b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3f2c82b010207c1f86bcb6bdb18d95a8637d87cc))
* **vehicle:** rodas giram pela VELOCIDADE (todas), não só tração sob throttle ([4299c75](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4299c75e40c786e7a0f8d639dba19e07c8eb9b98))
* **vehicle:** VehicleControlSystem priority 30 (chase cam vence a 3ª pessoa ao dirigir) ([a64526f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a64526f0374edfb46153148e48caa3bcebf2d4fa))


### Features

* **camera:** modo orbit locked — câmera de perseguição com ângulo fixo ([b0cfbd5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b0cfbd581527d5477e8a98abf64157a2b93c3b00))
* **camera:** occlusion fade — oculta o personagem com a câmera colada ([9409377](https://github.com/BuuhV-Projects/cortex-game-engine/commit/94093770472a0768e44b302b02b4205d9714d259))
* **csm:** fade entre cascatas (default on) — tira a linha de corte da sombra ([4d049a0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4d049a00098cd56d26c985e91d839bc5dcebff08))
* **dialogue:** sistema de diálogo data-driven + 1ª UI de runtime (ADR-0070) ([e27a255](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e27a255d88c2a5b54d031e95aad3affd5cea7c2c))
* **ecs:** entityByObjectName — entidade pelo nome do objeto de cena ([4a279d9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4a279d98b2e26beb3ce469d82573a90d9ccdb5fb))
* **editor:** 'Adicionar Script' vira modal COM BUSCA (estilo Unity) ([f915f4d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f915f4d1e040db1ae11b9148cc5686bb0b4ff72b))
* **editor:** arrastar asset pra cena — FileTree/painel Add → viewport (SPEC-0090) ([71fc8f4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/71fc8f474e9a6acb732769e35fe66176d57cfaf6))
* **editor:** caixa de pesquisa no seletor de texturas ([99b07ec](https://github.com/BuuhV-Projects/cortex-game-engine/commit/99b07ec44cfe607a253abcaa2f6cfe3d70c11d33))
* **editor:** CTRL+C/CTRL+V duplica modelos .glb (SPEC-0095) ([3f9bede](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3f9bede2c6f3fc0b0b9da98ba7af184fa210f780))
* **editor:** CTRL+Z — fase 1a: CommandStack + undo de transform (gizmo) (SPEC-0084) ([022e491](https://github.com/BuuhV-Projects/cortex-game-engine/commit/022e491f5550814cb248a7313ad258a011aced6e))
* **editor:** CTRL+Z fase 1b — undo de adicionar/deletar nó (SPEC-0084) ([348e68a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/348e68a50d035ee19e0ef3a3f4f739a4407ccadd))
* **editor:** editar traçado da estrada (handles arrastáveis nos pontos) ([0635743](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0635743914beffb3a5300dc24cd3eae8ba7fbbfa))
* **editor:** expõe curso + amortecimento da suspensão na seção Veículo (ao vivo) ([2365529](https://github.com/BuuhV-Projects/cortex-game-engine/commit/236552924917b4cd508786b5d5254d406b6932d0))
* **editor:** focar top-down em objetos planos (terreno) + far 5000 (não corta o mundo) ([6931865](https://github.com/BuuhV-Projects/cortex-game-engine/commit/69318652cf8b9ad91c357064a333c3b19ed002c5))
* **editor:** gizmo de cápsula 3D pro CharacterBody (estilo Unity) ([85f50c7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/85f50c7a9b30c4532561a65c374e035afc69f475))
* **editor:** level design com .glb — picker com busca, thumbs 3D e desenhar moldado (SPEC-0093) ([9d0022b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9d0022b23dc954dc3c8c5091e7efd296f39fbdc4))
* **editor:** modal com preview pra textura do terreno + ADR-0073 ([1708f3a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1708f3a032cb486d8cfb62b85d756b1d485550c8))
* **editor:** névoa OFF + underlay escondido no modo edição (voltam no Play) ([183783e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/183783e66fcbdd9ee8533f443af153e1cbaafa0f))
* **editor:** overlay de cena POR FASE — Game.sceneDataUrl (SPEC-0094) ([045e52b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/045e52bb0a57de8f6562141405bd70a7b6a53bea))
* **editor:** picker de áudio do motor na seção Veículo (importa pro projeto) ([3f09a13](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3f09a1346184308d933540583a7e581a02500216))
* **editor:** pincel de espalhar vegetação (SPEC-0077, fase 2) ([5eedd6c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5eedd6ce47feb72e11732ae09b40f66292cacc67))
* **editor:** readout de tamanho REAL em metros no inspector (bbox) ([090378e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/090378ed86b0388a4590c2f0bcc11f1badabcdc1))
* **editor:** renomear objeto no Inspector — só nós adicionados (SPEC-0091) ([5108a2c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5108a2c52c8032eb2a37e18379ff9202eeec1bb0))
* **editor:** seção 'Veículo' no Inspector (ADR-0081, camada 2 do [#4](https://github.com/BuuhV-Projects/cortex-game-engine/issues/4)) ([d4800ce](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d4800cede9f9efe7fd444ef0c87353910f01956d))
* **editor:** seleção/Delete por instância de árvore (vegetação) ([156410a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/156410a6ddaefa8f278a635024301d6301e6906e))
* **editor:** seletor de modelo da vegetação vira modal com preview ([07a4e79](https://github.com/BuuhV-Projects/cortex-game-engine/commit/07a4e792ebfd6791c6481e85745ff3200f48e128))
* **editor:** Shift aproxima do foco (∝ distância) + voo escala com distância ao chão ([40bbd6d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/40bbd6d15d148a69e0bad5cbe95b534d98ca7622))
* **editor:** Tamanho (m) editável no inspector (metros ⇄ escala) ([9328950](https://github.com/BuuhV-Projects/cortex-game-engine/commit/93289502719b24c7a6a0f5213411ed6bdf8abcef))
* **editor:** toggles de sombra persistem (ShadowAuthoring — data.shadow) ([9e67996](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9e679969079817a11ad1a161ad199db8e8a0f713))
* **editor:** vegetação vira entrada única (modelo escolhido no picker) ([55a30ed](https://github.com/BuuhV-Projects/cortex-game-engine/commit/55a30eda07d4e9cdecfae7ade1103c88fbb63ce7))
* **editor:** voo (WASD/WASD+Shift) escala com a distância ao chão (sem Shift-foco) ([0ba20ce](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0ba20ce56f5512600a890b8694d393eaa4daf8bf))
* **engine:** scripts anexaveis (componente Script no Inspector, MonoBehaviour) — ADR-0085 ([f9b00c3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f9b00c30bebdc82f97f5d68e02e200d79a56e44d))
* **engine:** setupVehicle — liga carro raycast (Rapier) numa chamada (estilo setupThirdPerson) ([e406538](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e4065388ee1f6c2aac1ba81d5cc810ec2a47c152))
* **gamepad:** fallback pro primeiro pad conectado (slot 0 fantasma) ([100e6a5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/100e6a5e83a90b4b2c302fdc0eb7d6e0eff945ab))
* **input:** engine gamepad-first (Xbox) — poll central + 3ª pessoa no controle ([01e8026](https://github.com/BuuhV-Projects/cortex-game-engine/commit/01e8026870aa48ed5f21da80b5f712af3226431a))
* **input:** gatilhos analógicos (LT/RT) no GamepadManager + fix escala thintree ([383a0ce](https://github.com/BuuhV-Projects/cortex-game-engine/commit/383a0ce71b10ab1b7976dfd1a18aaf8969da5630))
* **interaction:** sistema de action genérico (engine) — SPEC-0080 ([29ee78c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/29ee78cfde371af872e1855217fb65c6d14bf176))
* **lighting:** Cascaded Shadow Maps (CSM/WebGPU) pra mundo aberto (SPEC-0082) ([c4a57d1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c4a57d10ee5f524523cd67b02f755cd1610e0647))
* **materials:** contorno de silhueta no preset unlit ('unlit toon') ([bd04f23](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bd04f230eb563af999c21d4f4f1210aaab1d39cc))
* **physics:** trimesh collider + VehicleControlSystem (carro físico dirigível) ([80304b2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/80304b2d53111e1d27b6fe5012c59d60bebd715f))
* **physics:** Vehicle — raycast vehicle do Rapier (ADR-0081, supersede 0029) ([21ad7f1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/21ad7f1a09a0fd936bbe5540b0a58ee437621733))
* **player:** controle 3ª pessoa (port do Unity StarterAssets) + personagem GLB ([29d1665](https://github.com/BuuhV-Projects/cortex-game-engine/commit/29d16654d8f35cd6c85221ea7005704d72b8d788))
* **player:** personagem 3ª pessoa com texturas (albedo+normal) e clipes ([471a6e0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/471a6e0e5281b32fb4e0031d05ff0911b97cbaae))
* **player:** trocar personagem pra KayKit (CC0) — anim glTF-nativa, sem licença ([93180da](https://github.com/BuuhV-Projects/cortex-game-engine/commit/93180dae6ba30da90bf0b602fb91df2d5256457c))
* **probuilder:** blockout estilo ProBuilder com nó mesh editável (SPEC-0071) ([cc7d9a0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cc7d9a07fb46ad0146121fea7655e23f50d0b22c))
* **road:** cut&fill — inclinação no Inspector, default 25% e ombro que cola o terreno ([71c33b9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/71c33b94bb1a8aa127f88e65883ff9646728306d))
* **road:** EasyRoad estendido fase 1-2 — perfis + extrusão + RegionSpec(zod) + navGraph (ADR-0087) ([8e163b9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8e163b9a776b656d2bd17716a78faabd4a68c4f0))
* **road:** escolher superfície/largura no Inspector + corrige pista preta ([be5811a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/be5811a69e3a77c5094b68edb582a604281b2d0e))
* **road:** marcação de pista (overlay) — ADR-0076 ([5ee97fe](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5ee97fefb793442dbcb4b21f46b394fa7f727e40))
* **road:** modal de seleção de textura com preview (todas de assets/roads) ([98b0d4f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/98b0d4f0c28174368afef1e7bd706095527d756a))
* **road:** RegionSpec.origin — coords de mapa → mundo (centrado); compileCity aplica (ADR-0087) ([8915ef9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8915ef9a5ffe67f1d1c03504eabd4769dd0f37d9))
* **road:** renderiza perfil via nó road (Group conformado) + compileCity (ADR-0087) ([696b43c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/696b43c7695efa25272694e59dbadda253ad1c5a))
* **road:** sistema de estradas por spline — Fase 1 (SPEC-0072) ([c2eed37](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c2eed378d2becd738c9e094c61570c8ba878e4b2))
* **road:** terreno se adapta à pista (cut & fill) — ADR-0075 ([4eb045c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4eb045c216ec1ab99853a50e7bfb15598a37bc84))
* **road:** tessellation adaptativa da spline (curvas mais lisas) ([fe4a680](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fe4a680dd34ea97963667077bc5fe64485c411a0))
* **scene:** config do veículo como DADO (campo vehicle no nó) — base do Inspector ([a31ae6b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a31ae6b38e419430e1c87c2e291e2b71d7b4f9e6)), closes [#4](https://github.com/BuuhV-Projects/cortex-game-engine/issues/4)
* **scene:** HDRI sky + hemisphere/ambient no outdoorLighting da cena ([8c8e4bf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8c8e4bf6ded4b9594ff7a924eb850d90912b5b39))
* **scene:** underlay — imagem de referência no chão pra blockout (SPEC-0083) ([f29f422](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f29f42246eb7f4228816241d7ea4b3ae088a6d62))
* **scripts:** auto-registro da pasta scripts/ — nome pelo arquivo (SPEC-0096) ([29d3df6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/29d3df60a177caa8e645a0ae053c605145d3ddac))
* **skybox:** céu gradiente procedural (Skybox.fromGradient) data-driven ([b3350b4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b3350b4be93d0fc342994fce680fc1ed0c02e7d8))
* **studio:** abas de preview estilo VSCode nos doc-tabs ([fdedee2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fdedee2690890d66d1902b6470710645a00c5520))
* **third-person:** colisão de câmera (spring arm) — não atravessa chão/objetos ([94de4ad](https://github.com/BuuhV-Projects/cortex-game-engine/commit/94de4ad96ae3df1267e8e5607e40227678b8989a))
* **third-person:** combina pauseWhen do jogo com a pausa interna ([ec5ed1f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ec5ed1fad2204d33bfbfc8769339115d6477a467))
* **third-person:** jumpBlocked + playAction (one-shot do jogo, ex.: soco) ([d07eae5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d07eae507f0a4e59efab951a451d6e0a05ed6225))
* **third-person:** transições run_stop / run_jump ([c855fea](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c855fea18fa90a9404c0ac54819cc0aa734a2dfa))
* **vegetation:** colisão, modelo default real e folhas alpha-cutout ([0ed5624](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0ed56246a8f717cb5c9f9cd5f6675bbd2e4dc057))
* **vegetation:** núcleo instanciado + nó vegetation (SPEC-0077, fase 1) ([a62b7b6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a62b7b6ee377cb85453b8914c521af91bc86f124))
* **vegetation:** seletor de modelo (.glb real) no pincel ([b4c0079](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b4c007957fc6b3dee2687862f0df0bd86afea3dd))
* **vehicle:** 'agilidade na curva' (yawInertiaScale) ao vivo — corrige carro pesado pra virar ([2f528fd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2f528fd8c3d10ff2d55c9b07ee7ac2077bd6e827))
* **vehicle:** anti-capotamento — centro de massa explícito baixo + esterço por velocidade ([2c27f27](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2c27f27411ff8f989de3df73114330bc2b06bc07))
* **vehicle:** chase cam ORBITAL (mouse + 2º stick) com auto-follow atrás ([4e4d166](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4e4d1666d0b0b9dcb98efac92e251a2522736136))
* **vehicle:** estabilizador anti-capotamento (keepUpright) — corrige rolagem sem mexer no esterço ([8663cfd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8663cfdf1a0ca6a10b60ffb188d14b835262102e))
* **vehicle:** fallback teclado quando não há controle (W/S/A/D + setas) ([fb3439e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fb3439ee37a80642ad1751a48e47d584ce774295))
* **vehicle:** freio no Espaço/A (handbrake), rodas giram/esterçam, esterço mais forte ([f01eb1a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f01eb1a497b3503431ac41317072d0e49eea38ef))
* **vehicle:** gripScale por roda (front/rear grip split) — FWD com traseira solta ([b18f916](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b18f9160c205f3d2d398b1b7fcb718f167692493))
* **vehicle:** handbrake mais forte (handbrakeForce 120) + maxSteer default 0.7 ([4cc8032](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4cc803221401dccc3b743042badc8c6c03e65237))
* **vehicle:** rampa de acelerador + freio-motor (resistência ao rolamento) ([39d1ff1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/39d1ff17a2e4ff875bbc71e5bffcf6d17f8ef958))
* **vehicle:** setMassProperties — massa + centro de massa AO VIVO (sem reload) ([e23b708](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e23b708b7654372e3ca5be0070e2f4f51feebd06))
* **vehicle:** som de motor (EngineSound) — loop + pitch pela velocidade ([4ec39d6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4ec39d6a9955eb61cec34af9453b68f18891b07f))
* **vehicle:** som de motor com MARCHAS (pitch sobe e cai na troca) no lugar do crossfade de volume ([4dc8f44](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4dc8f442dd62da299f569c2b6c267652cf100435))
* **vehicle:** som de motor EM CAMADAS + ré forte/limitada + teto de velocidade ([ace4139](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ace413911b4cf35ff9da9e3f9761015d64d39b63))
* **vehicle:** Vehicle.applyTuning — suspensão/grip ao vivo (sem reiniciar) ([0237a4c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0237a4c11e3fd41ea9808c647f7ad1281e22c3a3))
* **vehicle:** velocímetro (Speedometer) + marcas de pneu (SkidMarkSystem) nativos ([8f2074f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8f2074fef180e02796cad6b1889956b5170fdb21))
* **vehicle:** wheelspin visual — rodas com tração giram extra sob aceleração ([872bea4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/872bea4cf60eca3b6ccf39b6d81f06d4f7206a1f))


### Performance Improvements

* **physics:** raycast do personagem só na geometria relevante (road 5fps→fluido) ([7f85e01](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7f85e0115d4449381154bb74e772d71cfa36a0f1))
* **scene:** desliga raycast da malha do personagem (FPS no play) ([d3dd532](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d3dd5325316da03b56a4b48cc274171178d1b63c))
* **vegetation:** tira a floresta dos raycasts do personagem (5fps→fluido) ([0fd5400](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0fd54009f2b0ffc15bb4cb0f21977f86c905156e))

# [0.31.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.30.1...v0.31.0) (2026-06-16)


### Features

* **core:** multi-cena via game.setActiveScene (+ export PerspectiveCamera/Ortho) ([093ec3a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/093ec3a7435faf55bc3b7ddbe17f1331a827914a))
* **scene:** personagem modular (composeModularCharacter) p/ criador ([63f22da](https://github.com/BuuhV-Projects/cortex-game-engine/commit/63f22da3e50e7b6e030f7c3a541dcd14de990957))
* **topdown:** moveSpeed dinâmico (número ou função por frame) ([033ead7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/033ead766c323472a21a3e15b92fa9ebc165898a))

## [0.30.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.30.0...v0.30.1) (2026-06-15)


### Bug Fixes

* **input:** GamepadManager reconecta o controle via eventos do window ([b092d88](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b092d888870ec739a73878bdb5e7fe30fdfc6bf2))

# [0.30.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.29.0...v0.30.0) (2026-06-15)


### Bug Fixes

* **physics:** estabilizar aterrar de Character no terreno ([92bc43b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/92bc43bb453f61892b09714552828153b14683fe))
* **physics:** footOffset — character com mesh de origem central não afunda ([23e5b33](https://github.com/BuuhV-Projects/cortex-game-engine/commit/23e5b339faba11a74a39ddabb11ec8aea6055653))


### Features

* **engine:** demo padrão em 1ª pessoa (terreno + player cápsula) ([d8501c1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d8501c1b843bf470888b81eca2c2c4addac0775a))
* **engine:** setupTopDown + movimento top-down por eixo (input é do jogo) ([e47702f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e47702f122db519c0614ac4be5e11735130304fa))
* **physics:** expor impulso/velocidade/reset no PhysicsBody ([7b7c697](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7b7c697b4aef7052b9aca600b04809633dea2725))

# [0.29.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.28.0...v0.29.0) (2026-06-13)


### Bug Fixes

* **terrain:** blend de splat via TSL/NodeMaterial (onBeforeCompile não roda no WebGPURenderer) ([397cd43](https://github.com/BuuhV-Projects/cortex-game-engine/commit/397cd43fbeca5a2d5b1e9799572f67be0cd82aa8))


### Features

* **terrain:** pintura de textura com pincel (modo texturizar) no editor ([d3eccef](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d3eccef99f38bb27a9397a975319135421a23bba))

# [0.28.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.27.0...v0.28.0) (2026-06-11)


### Features

* **core:** logger de debug por escopo (debug/setDebug) ligado via .env ([a6da699](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a6da6990eb6d5a8056c30e996f05ee0c09ced5df))

# [0.27.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.26.0...v0.27.0) (2026-06-11)


### Bug Fixes

* **editor:** OverlayStore lê overlay.data dinamicamente (autoria não persistia) ([c7d2394](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c7d2394af55ce7305e5acbf52818f947c1740a79))
* **physics:** grava a troca de tipo de física na hora (persist imediato) ([255c267](https://github.com/BuuhV-Projects/cortex-game-engine/commit/255c2676da725255822c26b9e3d6299e93eb6acb))


### Features

* **editor:** autoria de corpo Rapier no Inspector — Tipo de corpo "Rígido" (ADR-0061) ([262c567](https://github.com/BuuhV-Projects/cortex-game-engine/commit/262c567c0c34918d2bdc79e3d1cad8f885bf3c6a))
* **editor:** bloqueia autoria de física em objetos criados em código (não-nós) ([e3577d3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e3577d324f331817d3ec2c0b2a21ad52f0f4f7bf))
* **scene:** rapierBody data-driven — física dinâmica no level.json (ADR-0061) ([cbea85f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cbea85f26b2c9525c2280f0f8114726c06876478))

# [0.26.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.25.0...v0.26.0) (2026-06-11)


### Features

* **physics:** integração Rapier↔ECS — RapierBodyComponent + RapierPhysicsSystem (ADR-0061) ([6525a42](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6525a4287af7e2a937003c76c139d9c3335303ad))
* **physics:** spike Rapier — wrapper headless + TDD (fase 2, TDR-0002) ([1bb6f44](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1bb6f44407262d785731de7f36770505ced33d29))

# [0.25.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.24.0...v0.25.0) (2026-06-11)


### Bug Fixes

* **character:** geometria vence o piso de fallback (não boia no ar) ([b96c2cc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b96c2ccc09d200230e3f44c0469ef39b63f437d9))
* **character:** remove grounding por raycast (tremia) — piso plano groundY estável ([36c1d42](https://github.com/BuuhV-Projects/cortex-game-engine/commit/36c1d42eb420f11537957cf3729ea46a48653d66))


### Features

* **character:** gravidade com colisão real (tipo Unity) + piso de fallback ([7d409aa](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7d409aa0a5f378d03cbe1fdfd04534d1954a4bb6))

# [0.24.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.23.0...v0.24.0) (2026-06-11)


### Bug Fixes

* **editor:** pincel de terreno não esculpia — gizmo roubava o clique ([d8be974](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d8be974c80625d33ae1d54687914f029ef49688a))
* **editor:** pincel de terreno respeita escala + anel de pincel (estilo Unity) ([ad180d7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ad180d7c4a485d9613f96cea24ce90762fc71bd5))
* **editor:** terreno do editor vira sólido na hora + maior/mais resolução ([decac9c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/decac9cb2766378fa3c7eef9dc554ed2e5a569b3))
* **ide:** botão do inspector com label dinâmico não atualizava (Esculpir⇄Parar) ([cf0a37a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cf0a37a63f56bc4bc9513b4fef15900e3bb2232f))
* **ide:** mata vite preso na porta do projeto (Play/stop/quit) ([cc33441](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cc33441ee249cdf4fd2471d649a3411893f433ab))


### Features

* **editor:** ferramenta de esculpir terreno — pincel raise/lower (SPEC-0059 T2) ([bfd4c09](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bfd4c098998d2dda9ea304d445aed2b46886b370))
* **editor:** tipo de corpo "Character" no Inspector + física editável (não no código) ([e05ed36](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e05ed36983d595524cde109ce6579a9f557b207f))
* **engine:** CharacterBodyComponent — character controller estilo UPBGE ([db120ba](https://github.com/BuuhV-Projects/cortex-game-engine/commit/db120ba3a6b559aafe886ed1d92f0a67f048c9e2))
* **engine:** CharacterGroundSystem — personagem fica em cima de qualquer mesh ([8a8bb97](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8a8bb97281a7bd244604015808700310f0e9b700))
* **engine:** terreno heightmap esculpível — Terrain + nó data-driven (SPEC-0059 T1) ([f6f6057](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f6f6057b612abeb31f22658cc94745b4662eafaa))
* **engine:** terreno sólido por padrão — colisão por heightmap (SPEC-0059 T3) ([f6a152c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f6a152ccfcfdd0d163057ca3a76c1921376f04e4))
* **ide:** DevTools do studio no menu View (só em dev) ([ab90c81](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ab90c811716bee2ae186af0397c36a005161379f))
* **ide:** menu Cena → "Adicionar terreno" cria um terreno na cena ([9b2df7c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9b2df7cac287f3cd9a4cba562f069ccc657b0c20))
* **ide:** opção "Re-vendorizar engine" no menu Projeto ([500bb49](https://github.com/BuuhV-Projects/cortex-game-engine/commit/500bb4964821c968af0a5f18fb626f9495ecdca9))

# [0.23.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.22.1...v0.23.0) (2026-06-10)


### Bug Fixes

* **ide:** Play roda o vite LOCAL do projeto (corrige "Cannot find package vite") ([9578c83](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9578c8361de576ac86a16c01666eee9b50e8f589))


### Features

* **engine:** TopDownCameraSystem — câmera vista de cima (jogos de fazenda/RPG 2D) ([369950c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/369950cf020bdcb858457d2d095a448c7a7efe7b))
* **ide:** git init + commit inicial ao criar projeto (template = 1ª versão) ([7439de9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7439de99f49b8126cfc74d9275f9d3164e67e0e4))
* **ide:** sidebar Projeto atualiza em tempo real (fs.watch) preservando expansão ([baa5306](https://github.com/BuuhV-Projects/cortex-game-engine/commit/baa53066fdc9716b1fb72edbdcd4cf10fbeb959d))

## [0.22.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.22.0...v0.22.1) (2026-06-10)


### Bug Fixes

* **editor:** rotação editada se perdia ao recarregar (TransformComponent sem rotationY) ([22a7217](https://github.com/BuuhV-Projects/cortex-game-engine/commit/22a7217c06219b8d211be86bf8ba52c283ebc5b8))

# [0.22.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.21.0...v0.22.0) (2026-06-10)


### Bug Fixes

* **editor:** shader — objeto sumia ao mexer no contorno + cor real + dropdown legível ([c09688b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c09688b11657dc5bd66ce8147b510c55d86ca05a))
* **electron:** tsconfig do electron é type-check puro (corrige TS6059 no blender.ts) ([b3d3927](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b3d3927378c5e9cc57933fa935e7872739cb7d7a))
* **engine:** material re-sombreia em cima do original sem achatar cores (toon/unlit) ([e25a64d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e25a64daf3be44f3f757a06d2ab21b0ae55a47fe))
* **engine:** objeto some no editor por frustum culling errado (esfera obsoleta/animado) ([3bd438c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3bd438ca7bba0dc2216fb3537d7b45ba8f5e0243))
* **input:** tecla não trava ao soltar com Shift (câmera do editor andava pra sempre) ([9136571](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9136571873465a13591d05fe7d7c57f16c394227))


### Features

* **editor:** seção Shader no inspector — escolhe material por objeto (SPEC-0058 S3) ([5c4b7a8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5c4b7a8fc3892abe562059f27c4071023f5e5817))
* **engine:** framedata 2D no kit.json — nó sprite herda grade/animações do kit ([d54a08e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d54a08e5a7c564f601f51c35af7d6e6f81a3be35))
* **engine:** nó sprite 2D data-driven na cena (SPEC-0057) ([a9114ab](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a9114abc59ef865eee7b55642de362b4d3ced032))
* **engine:** sistema de material/shader por objeto — preset unlit (SPEC-0058) ([430acc0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/430acc0b7cbe353760d91414a30e331b6558d7ef))
* **ia:** import_kit traz só os assets usados (list_kit_assets + nudge) ([8039a9d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8039a9daf2ae9ccf70abd1992cee163e30702b74))
* **ide:** preview/player de spritesheet 2D (rota A) ([26eaf66](https://github.com/BuuhV-Projects/cortex-game-engine/commit/26eaf667c79705e220b2c98264dfbff657df3fd5))
* **skill:** process-asset-kit-2d — pack de sprites 2D → kit do engine (sem Blender) ([f630d0e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f630d0efe35b938c74d5269f2a629afb879f50da))

# [0.21.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.20.0...v0.21.0) (2026-06-09)


### Bug Fixes

* **editor:** editar transform pelo inspector escreve no ECS (rotação não revertia) ([ff0a3a1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ff0a3a143ba9545826281a481f7a18a44be00c3b))
* **editor:** F (focar) em objeto sem geometria foca na posição, não na origem ([70b7fbb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/70b7fbbab4f6894b08b5934b3fd58dd31c7e9aae))
* **editor:** helpers de luz/câmera não roubam o clique nem tampam a cena ([dbe9858](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dbe985898895785480077fda7a2d9d3cc84b607a))
* **engine:** FollowCamera2D pausa no editor (não briga com a câmera no edit) ([f5aea8d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f5aea8d69dfeb3792511387acea00b9e6a0fd0f9))
* **ide:** inspector de animação/ações do player menos poluído ([88ba1ba](https://github.com/BuuhV-Projects/cortex-game-engine/commit/88ba1ba766b8665cfd3ee3f3d1183751b558daf3))
* **ide:** remove o botão + do dock esquerdo (sem função) ([5b15a42](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5b15a424dff37936ca5f8e45af751b9e3784c426))
* **ide:** scroll da hierarquia, busca da aba Projeto e limpeza da toolbar ([fb40dd8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fb40dd8603e64a5526e67b471e0f38398f5ce439))


### Features

* **editor:** câmera desacelera perto de superfícies + hierarquia colapsada por padrão ([597322a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/597322adbdf4d55c0c435b9a6a8f1af2d1669f32))
* **editor:** câmera livre mais lenta + tecla 0 vê pela câmera do jogo ([be39084](https://github.com/BuuhV-Projects/cortex-game-engine/commit/be3908409ddf486723ee33c2f929b5f6bb972ee2))
* **ide:** casca do redesign — menubar + toolbar + janela frameless (Layout A) ([4c61e2b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4c61e2bce25c6cdbc8d5cf9c4833bedd333cf5c8))
* **ide:** doc-tabs (Cena + arquivos) + ajustes do preview GLB ([eb5b43b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/eb5b43bca68912539172dd8a5e0daad5dacef0ba))
* **ide:** docks do Layout A — hierarquia/projeto à esq, inspector à dir ([75274e5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/75274e555166e679b096559bb129d42e87e2c0e1))
* **ide:** fundação do redesign — tema cortex-dark + fontes + design-system ([7dd351c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7dd351ce815227295c4f445cfdcae0bd62d20b07))
* **ide:** preview 3D (GLB) redesenhado + Asset inspector + dock contextual ([8e649a6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8e649a6fffd86e8dae8ccbc09b30013fa2557ca1))
* **ide:** reskin do inspector/hierarquia pro Layout A (ADR-0056) ([5698dae](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5698dae4c54f2c7be51aa4a5db6300048faab4fa))
* **ide:** transport controla a gameplay (Unity-style) + pause no engine ([fa129a6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fa129a67fb81d9063ffa5cceb81e49b88c4be4c7))
* **ide:** viewport limpo — HUD vira pills flutuantes (Layout A 100%) ([a28046d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a28046d808ed05d56776ddc0d7966963b29acfae))

# [0.20.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.19.0...v0.20.0) (2026-06-08)


### Features

* **editor:** painéis da IDE como chrome via ponte postMessage (ADR-0056) ([89b589f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/89b589ff24887af51f45883d36cd168176bcb6c6))

# [0.19.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.18.0...v0.19.0) (2026-06-08)


### Bug Fixes

* **editor:** atalhos não disparam ao digitar no inspector (Backspace deletava o objeto) ([dcb8049](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dcb8049d7c10f815b4839e12be013c9a73949c98))
* **editor:** só Delete apaga objeto, não Backspace (robustez do bug do inspector) ([00640dd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/00640dd7d93bb843baaa4c751242acfd94df20f8))


### Features

* **editor:** ▶ por ação no 'Ações do player' (preview de cada animação) ([0dd500c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0dd500ca185509c7cc89604e03cdbde175e6a733))
* **editor:** rotação livre no modo 2.5D (girar o player/objetos) ([ef6aac6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ef6aac62bad274f3cb5e6ad3a0571f92024aaf1f))
* **editor:** seção 'Ações do player' no inspector (mapa ação→clipe, slice 2) ([f3e6ff0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f3e6ff0e45d9637a5c9e0ed499b8f514bb3f09c9))
* **engine:** Logic Bricks — fundação (schema + runtime), slice 1 do ADR-0055 ([62a171b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/62a171bd0893ff281e7e1346557a3af84e0e16fa))
* **engine:** state machine de animação do player (slice 1) ([36efc5a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/36efc5a9fcb9557e276f57c75f42e52ac4352624))
* **ide:** prompt ensina animação do player por ação (slice 3) ([22a5424](https://github.com/BuuhV-Projects/cortex-game-engine/commit/22a54246c2daf11ae9ca60ca015fb47d0b3c99bc))

# [0.18.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.17.0...v0.18.0) (2026-06-08)


### Bug Fixes

* **editor:** painéis opacos + z-index máximo (HUD do jogo não sobrepõe) ([5860e43](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5860e438409f66f98efca36e6a012566a7c44188))
* **ide:** mata o vite/terminal ao fechar o Studio (before-quit) ([4a771fa](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4a771fa9f726d42803d80beafb5daf87e73c2660))


### Features

* **editor:** câmera do jogo visível no editor (hierarquia + frustum) ([a64f222](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a64f22295a4a4984a748cba3ab9b351ef9066408))
* **editor:** helpers visuais de luz no editor (direção/cone/esfera, estilo Blender) ([d8e1bf4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d8e1bf419c8b80575fca3a9e6d60f5f2dc65160f))
* **editor:** seção Animação no inspector (escolher clipe + play/stop + loop/velocidade) ([6251a1b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6251a1b28b3c913203b26cd79df2d3e23f2ffdc2)), closes [#4](https://github.com/BuuhV-Projects/cortex-game-engine/issues/4)
* **engine:** animação data-driven de modelos (SceneAnimator + nó animation) ([6fc02b8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6fc02b8e6b963fc0f29f2ba982c6c48c3a0d4d53))

# [0.17.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.16.0...v0.17.0) (2026-06-08)


### Features

* **ide:** 'Fechar projeto' no menu Projeto; menu some na tela inicial ([e7f944e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e7f944ee6949a44f1ec9aa7204ddaeb462d2ec52))
* **ide:** fechar projeto → volta pra tela inicial (recentes/abrir) ([6a58b02](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6a58b021f9c5bfd72c729688020a209c56b86eb8))

# [0.16.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.15.0...v0.16.0) (2026-06-08)


### Bug Fixes

* **ide:** Chat IA não usa mais AskUserQuestion (perguntava sem dar opção) ([9ce850c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9ce850ce0347d9638b632fb9099c154cbf82a9c2))
* **ide:** import_kit põe thumbnails em .cortex (fora do build do jogo) ([181c142](https://github.com/BuuhV-Projects/cortex-game-engine/commit/181c1429eeb689fd6fe384d699223dad0b970fea))
* **ide:** vendorizar os tipos de scene/Kit (módulo novo do ADR-0053) ([23df02a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/23df02a6802108777f4edaf675391cc7bf4d418f))


### Features

* **editor:** persistir o toggle Fosco (matte) no overlay (autorar de vez) ([e2036fb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e2036fbc32d7e5d502b13f070c9e730310178344))
* **editor:** toggle Fosco (matte) no inspector — liga/desliga por objeto ([35742f0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/35742f02fc43ced0503f2edb04dde115ec85c9e5))
* **engine:** backdrop 2D com parallax (Background + nó background) ([1964e87](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1964e87ca3ac892ef34eae79665d91915b3c9034))
* **engine:** roles character/enemy no kit (KIT_ROLES) + classify KayKit/Quaternius ([2b4cc84](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2b4cc8429aac73f889bfb7f6c6278f0ff89548a2))
* **engine:** setMatte — look fosco/cartoon (mata o brilho PBR dos .glb) ([61d1ab5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/61d1ab59b30d9b161bcfd60d06eb69dc944f812f))
* **ide:** botão Fechar nos previews de glb e imagem/markdown ([6b45ad6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6b45ad632cdb45cb9bf573b5953dfb0f491d4f1a))
* **ide:** kits de assets dentro do engine + tools list_kits/import_kit (ADR-0053) ([b7354a5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b7354a50cb0d0b33a9745d1988337fdf2e0e3f91))
* **ide:** preview 3D de .glb/.gltf com lista de animações + playback ([7f4de73](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7f4de734097e1cd88c89a401e9b956f235b08c50))
* **ide:** splash com logo + tela inicial (criar/abrir jogo + recentes) ([e80e6ed](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e80e6ed697288950bc3cb1fe7a7863754c641028))
* **skill+ide:** catalogar backdrops 2D (kit role background) + IA usa background node ([dd1642e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dd1642ee10e40692bf6bc5bccc4da25008acebef))
* **template:** look fosco (matte) por padrão + hints de câmera iso/pitch ([c2f8dd8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c2f8dd8004fe58e5a200089175232213b85bb621))

# [0.15.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.14.0...v0.15.0) (2026-06-08)


### Features

* **engine:** câmera isométrica no 2.5D (yaw + preset isometric) ([93902c6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/93902c6af8d88c2f6655977d6be8d805b759c99e))
* **engine:** kit.json (vocabulário ADR-0053) + attach por socket no buildScene ([2bdcab8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2bdcab82a59a01fbbb7aff45a79ef0799f9b6e8f))
* **ide:** Chat IA consome o kit.json (Fase 4+5 do ADR-0053) ([1a81aac](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1a81aac078f8f38ec673d85fb2077079cfa44077))
* **skill:** process-asset-kit — pack bruto → kit curado + vocabulário (ADR-0053) ([47c2459](https://github.com/BuuhV-Projects/cortex-game-engine/commit/47c2459e131724b79b13e9899ad620c891ec5ae3))

# [0.14.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.13.1...v0.14.0) (2026-06-07)


### Features

* **engine:** camada 2D / pixel art (ortográfica, sprite, spritesheet, tilemap) ([f786954](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f786954a19f51d1f8fb2ca252140c9c72a2ab250))
* **ide:** escolher 2D ou 2.5D ao criar projeto (template + Chat IA orientados) ([53b677f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/53b677f6e237b261a8e170d9f215f0932a9b634a))

## [0.13.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.13.0...v0.13.1) (2026-06-07)


### Bug Fixes

* **ide:** salvar arquivo aberto via peek/Ctrl+click usa o path real ([7ace6db](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7ace6db93772fdc9469e9451585f48a31543e2af))

# [0.13.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.12.0...v0.13.0) (2026-06-07)


### Features

* **editor:** boot em modo edição + botão Play/Stop (estilo Unity) ([e4aa5b4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e4aa5b47bbab6c4ff175c3ec8a2364c49d42f9ba))

# [0.12.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.11.0...v0.12.0) (2026-06-07)


### Features

* **editor:** heightfield — arrastar pontos + auto-traçar do mesh ([1d1c645](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1d1c6458736241a1787063c42b33aa91576ea94c))

# [0.11.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.10.0...v0.11.0) (2026-06-07)


### Bug Fixes

* **editor:** contorno do collider vira frame de mesh azul (visível no WebGPU) ([464513f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/464513fcd847dc78bfdbf1c6a246329640b4a7da))
* **editor:** desenho de heightfield raycasta no mesh (não no plano de perfil) ([797edb7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/797edb719a9aa4333bbcb487271de94c969e4d7b))
* **editor:** gizmo de collider lê posição do TransformComponent ([b34c8f7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b34c8f7eba63ff5b62a21ba19ed7820bbcf58a8e))
* **editor:** libera todos os eixos no modo edição (3D pleno) ([e027a32](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e027a32785cecab9dd750e4975ce1dfcef398d31))
* **ide:** 'Apagar histórico' também reseta o session_id do Agent SDK ([5b5c241](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5b5c241f48dbda1a633f256d821c4f735f6d7983))
* **ide:** comprime screenshots de playtest pra não estourar 32MB/request ([1053548](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1053548a3b8e1543beee08bc685d0351eb7a42ab))
* **ide:** inspect_assets devolve só a tabela; imagem sob demanda (zero precarga) ([5ab350d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5ab350dacc90c04480471f70923060c22dbb1f78))
* **ide:** não despeja dezenas de thumbnails no contexto (tabela = referência) ([f9f9c1f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f9f9c1f1ebc536d0a1c7ed44abe31c8bc2fb5aab))
* **template:** externaliza logo do splash pra public/logo.png ([80c0442](https://github.com/BuuhV-Projects/cortex-game-engine/commit/80c04422bb2c01d3fb39fe39efad5211e327e423))
* **template:** plataformas alcançáveis e remove textura de água órfã ([a0eb9fc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a0eb9fc3416d247d29c965d5e255fec116f7677b))


### Features

* **editor:** contorno (AABB) dos colliders no modo edição ([eb5124e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/eb5124ed008d792d857a31f8b1854982576e9c17))
* **editor:** ferramenta de desenhar heightfield clicando no viewport ([4a24ae0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4a24ae0ac4e8df1e6e760008b7b23e3909fec672))
* **editor:** inspector mostra collider 2D do objeto selecionado (read-only) ([6c15838](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6c158384a525d4c7a0ce34ae2a1d39677689213a))
* **engine:** collider 2D ganha formas círculo e cápsula ([6ba36ee](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6ba36ee5f3502903b9feccaa61836f63467b3f86))
* **engine:** collider como propriedade do objeto (autorável no editor, acoplado) ([0df0527](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0df05278d35b36fe4316eadb567c6f458b2819da))
* **engine:** collider heightfield — perfil de chão que o player segue ([578e64b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/578e64b9ae1249a0d554ad1f1e3a53470382025a))
* **engine:** FollowCamera2DSystem expõe pitch (tilt no eixo X) ([a05b3e5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a05b3e509a932e3aa385da5d46a112a71ca6c49c))
* **ide:** jogo ocupa o espaço do editor quando nada está aberto ([756de12](https://github.com/BuuhV-Projects/cortex-game-engine/commit/756de12f0e90aa4ce790905a1d5aa0ab7e5b6f89))

# [0.10.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.9.0...v0.10.0) (2026-06-06)


### Features

* **editor:** pausa gameplay e grava edições no Transform (ponte editor↔ECS) ([eab93bc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/eab93bc95e544d55131842a81d63ae7d5c387778))
* **engine:** câmera 2D-follow do plataformer (XY + roll opcional) [pivô fase 2] ([1c3f464](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1c3f46425cc283fa88fef6b9916b69300cb7b38f))
* **engine:** editor 2.5D — trava no plano XY + snap de grade [pivô fase 4] ([50aa649](https://github.com/BuuhV-Projects/cortex-game-engine/commit/50aa6490471a25467feb78ed19a5e33db934444e))
* **engine:** física de plataforma 2.5D (controller + colisão AABB) [pivô fase 1] ([1f6e807](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1f6e8072ecf6e0d1b063597b689ce4ce6b6f0270))
* **engine:** plataformer jogável data-driven (setupPlatformer + level) [pivô fase 3] ([f617b4f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f617b4f06113016cf3e0d47027a25a32577667ac))
* **ide:** abre imagem como preview, não no editor de código ([9574067](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9574067b4c59a81278bce79155f9e0a20efe9fda))
* **ide:** abre markdown como preview renderizado ([f5cf29a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f5cf29a02113ecd440f74c30f0ca8ae5b373e6ca))
* **ide:** carrega a Game Design Bible no system prompt do Chat IA ([73f23dc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/73f23dc8a1c164440ff44cde69be99063102398f))
* **ide:** reorienta o prompt da IA pra level design de plataforma [pivô fase 5] ([955010b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/955010b1381bf17ab85cce7c741a529a86b291f8))

# [0.9.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.8.0...v0.9.0) (2026-06-05)


### Features

* **engine:** add de asset pela UI do editor [fase 3] ([55aa018](https://github.com/BuuhV-Projects/cortex-game-engine/commit/55aa01840a78eb969354c4cffdf1fb2031d0b1b3))
* **engine:** cena data-driven (SceneDefinition + SceneBuilder) [fase 1] ([496ce2e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/496ce2e3141ac3d0205f3b8f0c7ae24d027f67af)), closes [#9fd6](https://github.com/BuuhV-Projects/cortex-game-engine/issues/9fd6)
* **engine:** editor remove objeto com Delete (preview na sessão) ([4261826](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4261826976f1fbb6fb539237b5b19052fe3b8694))
* **engine:** write-back do editor via overlay (autosave + delete) [fase 2] ([c4ae95d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c4ae95ddaf71b9df680e5d0822e819c27066ccfa))
* **ide:** IA autora cena data-driven (JSON) [fase 4] ([f5f46a5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f5f46a5c03b3754310e9a76213d935785b660f03))
* **ide:** memória de aprendizados + validação de cena por partes em close-up ([9188c70](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9188c7081960323f72a56bf65002779f6ed84ad7))

# [0.8.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.7.0...v0.8.0) (2026-06-05)


### Features

* **engine:** Game.setPostFX destrava atmosfera (pós-processamento) ([cabfedf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cabfedff55387a8d5d2e5c48131462fa93967e5e))
* **ide:** passe de crítica de beleza via sub-agente (critique_scene) ([ef6aaa0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ef6aaa083e27346ef1a1457ffc54cab61975dad9))
* **ide:** prompt prioriza ATMOSFERA, spec de referência e crítica de beleza ([532ab32](https://github.com/BuuhV-Projects/cortex-game-engine/commit/532ab32434107ccb6239c1b991a11b8247e010d2))

# [0.7.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.6.0...v0.7.0) (2026-06-05)


### Bug Fixes

* **engine:** seleção do editor ignora objetos internos (gizmo) ([d65e28b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d65e28b6178c8b08993f95fc75edf40130825122))
* **ide:** chat IA no app empacotado (asar + PATH do yarn/node) ([55d4d61](https://github.com/BuuhV-Projects/cortex-game-engine/commit/55d4d6134c713404cec59fd4ed7be09b4825b4aa))
* **template:** alinha devUrl do Tauri com a porta do Vite (5174) ([494692e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/494692e540e2b80e828e2aec019321542cd63729))


### Features

* **engine:** facade Game com editor automático dev-only (reativo) ([26c1868](https://github.com/BuuhV-Projects/cortex-game-engine/commit/26c186851e82832cee573b8a09c3759394a9746e))
* **engine:** grounding por bbox, água experimental e exports de textura ([bb25258](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bb25258d64c9fbbe6972288582dbde73f222a63b))
* **engine:** helpers de autoria de cena (assets, iluminação, água v2) ([35b89ba](https://github.com/BuuhV-Projects/cortex-game-engine/commit/35b89bad24237d0def40ae85d0d9ee755a756f8a))
* **engine:** hierarquia e inspector no editor com seleção observável ([2e0b3e2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2e0b3e22e777305fed6a67daa7ec27f384bebbf0))
* **ide:** atualiza regra de grounding no prompt para a nova API de cena ([bc840d6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bc840d664d4945fa8c7e2378ac9b89f6aea62df6))
* **ide:** disciplina de grounding e validação de cena no prompt do Chat IA ([c2db722](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c2db7225edf5e0d112aa96c5e5c50ccf2ec3cfb6))
* **ide:** tool inspect_assets e diretrizes de level design no Chat IA ([b76aac4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b76aac45144293a8ef0293f3ee1d75c5465107f3))
* **ide:** vendoriza os 2 bundles e corrige tipos vendorizados ([1eb1093](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1eb109334f7f74978d6f9ea5c91b0e7d7fac14ca))
* **template:** bootstrap via Game (zero editor) + água com cáusticas ([1fe9afa](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1fe9afae0a6f26a73866a9684639369e842793dd))
* **template:** chão cinza neutro (estilo Unity) no starter ([90c527f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/90c527f58d33f92f2ceca9d861b41cc57aa0cd22))
* **template:** liga hierarquia + inspector ao editor F2 ([eaf4769](https://github.com/BuuhV-Projects/cortex-game-engine/commit/eaf4769dd3741daab6d9e23c1b051de4c5d15096))
* **template:** liga o editor embutido no starter e orienta a IA a reusá-lo ([1218b09](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1218b096235a7c25d0c800a16256f6d96dd58d45))
* **template:** starter com água, ilha e iluminação exterior sobre o Editor F2 ([ac0b72d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ac0b72daba63b7faa59465e9f60139c184af9f3e))
* **template:** tsconfig.json + script typecheck no projeto novo ([61f4c48](https://github.com/BuuhV-Projects/cortex-game-engine/commit/61f4c48995543d38ab40e5cb7776c48a6d8109bf))

# [0.6.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.5.0...v0.6.0) (2026-06-01)


### Bug Fixes

* **installer:** empacota recursos do IDE via extraResources ([ca99bdd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ca99bdde7e44052fdf6fac4ea0b4cb7a88cd3314)), closes [#7512](https://github.com/BuuhV-Projects/cortex-game-engine/issues/7512)


### Features

* **engine:** classe PostFX consolida pós-processamento (pipeline+pass+bloom) ([6af4aa7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/6af4aa7205748984311596fe63ac313ee7f2c3b3))
* **engine:** pós-processamento WebGPU (PostProcessing+TSL) e Skybox/HDRI ([18a19b8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/18a19b8ff176f1988200c24a5202a2942425ff09))
* **engine:** PostFX ganha tone mapping/exposição, vinheta e FXAA ([2d06c51](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2d06c51cec1b577e6516e6719b969af1b1afe5b8))
* **engine:** re-exporta constantes de tone mapping + fxaa/renderOutput ([fb27839](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fb278392474ab410bfed6fb7eb8fa1e2695fd54f))
* **engine:** re-exporta SkeletonUtils.clone para clonar SkinnedMesh ([8a0cf7b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8a0cf7b66851173b8c3a8f3cc7839c79630b1317))
* **ide:** gera doc no build e vendoriza API.md pro Chat IA ([a88f25f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a88f25ffdd0f0cae5655f05f75a3e41fbee49d69))
* **ide:** plan mode no Chat IA (3º modo do toggle) ([a772760](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a7727603ae403f99f56ba01caac81bd26143b6ca))
* **ide:** playtest_game injeta input de teclado e captura logs ([db76c28](https://github.com/BuuhV-Projects/cortex-game-engine/commit/db76c288eecd4cf56e05c257c3c9cc04508d4627))
* **template:** cena starter (céu + chão com névoa + cubo) e expõe Fog ([a574730](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a574730fc5aad6713dcbcea9c859f214d85a1ea3))

# [0.5.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.4.1...v0.5.0) (2026-05-31)


### Bug Fixes

* **ide:** playtest spawna vite como comando único (evita DEP0190) ([ac4a7b0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ac4a7b0bb6157459cfddd3de46c7eb317b37ab13))


### Features

* **engine:** cena em JSON + IO writers + tela de loading (migração fase 5) ([0bd5f77](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0bd5f776c7a3b354dfcdfb0471d69123ce686da7))
* **engine:** componentes de gameplay genéricos + Object3DSyncSystem (migração fase 1) ([d47a749](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d47a7498ae039e5a4c417a61ce69a89fbac5b636))
* **engine:** física cinemática de veículo — gravidade, colisão com deslize, VehiclePhysics (migração fase 2) ([756a1ec](https://github.com/BuuhV-Projects/cortex-game-engine/commit/756a1ec54614956149bda9967a3fd7e37437a363))
* **engine:** modo editor embutido — câmera livre, gizmo, HUD (migração fase 4) ([2c6277a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2c6277a2aaecbf4dcd2331019f34f7b9ec416d64))
* **engine:** renderer baseado em WebGPU (obrigatório, sem fallback WebGL) ([b46cca9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b46cca958e52c199f34f05d684f2e490d34338cc))
* **engine:** ThirdPersonCameraSystem — câmera de perseguição (migração fase 3) ([81bd630](https://github.com/BuuhV-Projects/cortex-game-engine/commit/81bd63053cf3f5e3204bacd7616c2c36029c0a47))
* **ide:** tool playtest_game — Chat IA roda o jogo, screenshot e lê erros ([c526bed](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c526bedf94352fac86416e8d65b9145db412bd98))

## [0.4.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.4.0...v0.4.1) (2026-05-31)


### Bug Fixes

* **installer:** copiar recursos de app.asar.unpacked (fs.cp falha dentro do asar) ([139ef28](https://github.com/BuuhV-Projects/cortex-game-engine/commit/139ef2836a3b64cd07bce78796d54704e8244f88))

# [0.4.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.3.0...v0.4.0) (2026-05-31)


### Bug Fixes

* **chat:** destravar input ao clicar Parar sem esperar ai:done ([9af7890](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9af7890dd81344e51f3c94177f9854005b43027b))
* **installer:** copiar assets/ pro dist/ no vite build do template ([e0ea996](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e0ea9966f404e7f385290d726498755832e23be5))


### Features

* **editor:** SceneEditor — Fase 1 do ADR-0026 (edit-in-place) ([1bfe908](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1bfe9080857b34bd2dc28bd72bdcc7e83d6519ed))
* **engine:** re-exportar instancing + math/colisão do three ([51f03d5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/51f03d5ddea1d9741a588082f70437121d49b220))
* **engine:** suporte a FBX + re-exports de skeletal animation ([98a6110](https://github.com/BuuhV-Projects/cortex-game-engine/commit/98a611081bb5e5715648e5ab6f4cf590defca9ff))
* **installer:** build debug opt-in (DevTools) + fix CSP blob: pra texturas GLB ([248ec53](https://github.com/BuuhV-Projects/cortex-game-engine/commit/248ec536d96c7e344458cddfdcb189d42911f165))
* **physics:** colisão capsule via composição cylinder + 2 esferas (SPEC-0027 Fase 5) ([4b20193](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4b20193465ca79a8bf7f05e7af1c7d61dcdd525a))
* **physics:** colisão cylinder + box↔cylinder + sphere↔cylinder (SPEC-0027 Fase 4) ([d90d118](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d90d118f38dc86cc16be467ee8dfabc6255f6740))
* **physics:** colisão sphere e box↔sphere (SPEC-0027 Fase 3) ([076a782](https://github.com/BuuhV-Projects/cortex-game-engine/commit/076a78267729cc2996206027abe1c7a6fa677fd7))
* **physics:** ColliderComponent ganha shape discriminado (SPEC-0027 Fase 1) ([8b7725c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8b7725c94f9171c25520de0531cde63fcffc4629))


### Reverts

* **editor:** remover SceneEditor — descartar ADR-0026 Fase 1 ([7d877be](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7d877be54f8ae6caa8c0d1c8dbc144b02a8b7099))

# [0.3.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.2.0...v0.3.0) (2026-05-30)


### Features

* **ide:** i18n EN/PT com welcome modal, menu Language e modo release ([d3db13e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d3db13e897fc5093e4cef55f6cded8980e8cd6db))
* **installer:** splash screen do jogo com logo Cortex real ([0dfcf97](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0dfcf971f22a8ab7fe8c95ed8ab31794d4096b93))
* **web:** i18n EN/PT na landing e na documentação ([f5b5552](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f5b5552b163ac18e9d34819d8d58a11557f80375))

# [0.2.0](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.1.2...v0.2.0) (2026-05-30)


### Features

* **security:** hardening em runtime da IDE e do jogo Tauri ([9963069](https://github.com/BuuhV-Projects/cortex-game-engine/commit/996306915334b6c94557df2294120fb4708b143e))

## [0.1.2](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.1.1...v0.1.2) (2026-05-30)


### Bug Fixes

* **ci:** usar REPO_ACCESS_TOKEN || github.token + injetar GH_TOKEN no electron-builder ([ebfa68a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ebfa68aede8aaa30f7a0d74cf50848a23fb32354))

## [0.1.1](https://github.com/BuuhV-Projects/cortex-game-engine/compare/v0.1.0...v0.1.1) (2026-05-30)


### Bug Fixes

* **installer:** WebGL no WebView2 + canvas com dimensões válidas ([3129407](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3129407b472747c776bd1538a796a5b91aafa2d7))

# 0.1.0 (2026-05-30)


### Bug Fixes

* **blender:** detectar export silenciosamente falhado + alertar sobre Boolean.solver ([fa8270e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/fa8270e8b6788c2ba3c73caa22bda5795e0d52b1))
* **blender:** simplificar params do export_scene.gltf no system prompt ([cec90c1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cec90c16787a2f7bc76be644413478addb78119e))
* **chat-ia:** ajustar autenticacao OAuth e formatar erro 429 ([ac17350](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ac17350ce97dff15b3a18f6aab835e8534dfa5ab))
* **chat-ia:** corrigir abertura da janela PowerShell no Windows ([5dc4e0e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5dc4e0e0a19f5754afeb8dd9656c09f7a0c1be9f))
* **chat-ia:** corrigir spawn do claude login no Windows ([33ec9b8](https://github.com/BuuhV-Projects/cortex-game-engine/commit/33ec9b8622ae77239353c151d83b992b2b9d49ef))
* **chat-ia:** resolver claude bin via require.resolve ([5556106](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5556106231c295e8b2fba4c8887857acd66afa3f))
* **chat-ia:** usar powershell em vez de cmd no Windows ([ee135e7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ee135e7afd8a37940080e8abbe8acd414cf2fcd0))
* **chat:** adiar dispatch do project-open restaurado para próximo microtask ([2f571c0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2f571c0cf4aa3d4659d6ac8edd0c7cf80c9bbaca))
* **chat:** destravar input após Limpar histórico ([64cc780](https://github.com/BuuhV-Projects/cortex-game-engine/commit/64cc780bb436347eff45f255de219347c3ab2e3a))
* **chat:** forçar input habilitado após Limpar mesmo sem histórico ([f1cd971](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f1cd971c9de4e47c446e1caa17362b63c4415656))
* **chat:** garantir que o agente só toque no projeto ativo ([b437187](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b4371874ed46cb6bc9436a54493f64f4029fe659))
* **config:** restaurar descoberta de testes em tests/ no vitest ([161cb52](https://github.com/BuuhV-Projects/cortex-game-engine/commit/161cb5274fc03d42d0daedf9cc4086a12d4122ca))
* **editor:** Ctrl+click em imports do projeto + middle-click fecha aba ([dc1d90f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dc1d90f77df257f7f020c2ed7877c31f941a860d))
* **electron:** alinhar caminhos de saída com diretório out/ ([d7690a7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d7690a712c118025c72214670e7ada169d0e21a2))
* **electron:** impedir path traversal no handler fs:writeFile ([484b55c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/484b55c6224b48a85ab1f05e17448a1767c847bd))
* **electron:** matar árvore de processos no Stop (Windows) ([de00ec0](https://github.com/BuuhV-Projects/cortex-game-engine/commit/de00ec0f1c266d1f88aecfdeab7cfd755b0d59c0))
* **electron:** permitir salvar em qualquer path (não só userData/projects) ([f5c3b1f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f5c3b1f4b02abb6b2bb5172bb1770e94c015e0a4))
* **ide:** botão "Abrir Projeto" usar diálogo nativo do SO ([32e449e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/32e449e0f409c80ce5e860b77445b4ce5f169782))
* **ide:** strippar ANSI no console + bloquear terminal durante Play ([580b34e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/580b34e78c93fb9f740d9f6f8fe47e6ebcbfef1f))
* **tooling:** postinstall força download do Electron com --use-system-ca ([05350b5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/05350b5e3c372662b0ebd76e2c2cc5c52385d0c2))
* **types:** consolidar tipos do renderer + tsconfig próprio ([4b9a36a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/4b9a36af36997d968b06a05dc853b6a726a451b3))


### Features

* adicionar ponto de entrada público com re-exports do motor ([2551ac4](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2551ac4dcb16ab97db11ed2cb5e5c0e822a07d38))
* **agent:** direcionar IA a usar cortex-game-engine, não three direto ([f6f8f8d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/f6f8f8df564d89006b013f749072d9d923c6de31))
* **agent:** expor generate_blender_model como tool MCP no chat ([2570bb9](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2570bb9bed9bf85184a3693436ab869ee03cbf56))
* **agent:** proibir comandos de build/dev no Bash do chat IA ([c6306ba](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c6306ba1061acfe308a0ba7b499d08464d8f1c26))
* **ai:** implementar ScriptGenerator e BlenderModelGenerator via Claude API ([2767b6c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/2767b6c15d6761314228ff6c54f10a4528a64f8e))
* **blender:** usar claude-agent-sdk no BlenderModelGenerator ([de9defd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/de9defd5b0807271a218b997faaa2d4e3f83ee8a))
* **chat-ia:** banner de auth sempre visivel com botao trocar conta ([791667b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/791667ba9f7238383863870d1c2600f82848f64d))
* **chat-ia:** botao de login no Claude direto pelo chat ([aa40161](https://github.com/BuuhV-Projects/cortex-game-engine/commit/aa401611e921062fed1026b266f2b9f85ccf350f))
* **chat-ia:** migrar agente para @anthropic-ai/claude-agent-sdk ([7d3a3fe](https://github.com/BuuhV-Projects/cortex-game-engine/commit/7d3a3fe493a337af156a9382a830978616c7ee4e))
* **chat-ia:** permitir minimizar a sidebar do chat ([988c174](https://github.com/BuuhV-Projects/cortex-game-engine/commit/988c174e3f6727063b9cda227b969bdbebcaf028))
* **chat-ia:** transformar chat em agente com tool use ([cfef7dd](https://github.com/BuuhV-Projects/cortex-game-engine/commit/cfef7ddc23b368de7e2b3b80a7ea8cee1a27a583))
* **chat:** apagar imagens de paste após o turno do agente terminar ([0074739](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0074739fc00a657b5436c9ceb21807bfd4c7a003))
* **chat:** chips visuais para imagens coladas (estilo Claude) ([229f5d7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/229f5d7d6b1f46935606e77970f4daaccc9e73d6))
* **chat:** indicador 'Pensando...' entre envio e primeira resposta ([22c99a2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/22c99a2730f6eac30f4f392eaa338b23a5722500))
* **chat:** modos Ask/Auto para aprovação de tools ([ef8bc45](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ef8bc452a252b08a8ce37527707f735534ec05d4))
* **chat:** mostrar tempo e custo do turno após cada resposta ([053d819](https://github.com/BuuhV-Projects/cortex-game-engine/commit/053d819eafa0c7de80eb6d9c5dcbed11590118c4))
* **chat:** paste de imagem (Ctrl+V) no chat IA ([28e799e](https://github.com/BuuhV-Projects/cortex-game-engine/commit/28e799e559598da719fdf2f832a328c4327354c4))
* **chat:** persistir histórico por projeto em userData/chats/ ([9cda378](https://github.com/BuuhV-Projects/cortex-game-engine/commit/9cda37818a4edf4ec146e07814ac37dbb7a9fe7a))
* **chat:** renderizar markdown nas respostas do assistente ([e35e80b](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e35e80b0aba17eee31681e438875563694ed935a))
* **cli:** adicionar CLI jsgame-ai com comandos generate-script e generate-model ([c6cb6a2](https://github.com/BuuhV-Projects/cortex-game-engine/commit/c6cb6a2567fe32d4a856fb03b4afb57b77fda92a))
* **core:** implementa AudioManager com THREE.AudioListener ([a423ef3](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a423ef3c6e6007270186f51dfff47b78606ee51c))
* **core:** implementar AssetLoader com cache para texturas, GLTF e áudio ([0bf9050](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0bf905070ba8f864ababbec86e0351ea06db028d))
* **core:** implementar GameLoop com rAF, setInterval e passo fixo ([dd5da56](https://github.com/BuuhV-Projects/cortex-game-engine/commit/dd5da561e7b198aa5de13afd22f5dce5e6e0e431))
* **core:** implementar Scene como wrapper fino de THREE.Scene ([82c802a](https://github.com/BuuhV-Projects/cortex-game-engine/commit/82c802afc162b589cf08fe93712a2e3eb9551564))
* **demo:** demo ECS com cubo rotacionando e câmera WASD (T017) ([8e2d746](https://github.com/BuuhV-Projects/cortex-game-engine/commit/8e2d746799a035be25162cb6373240f006aaea7f))
* **editor:** dirty state nas abas + read-only para arquivos do engine ([3fad405](https://github.com/BuuhV-Projects/cortex-game-engine/commit/3fad4057d179fe643248cd3cb22986a16ae72a53))
* **editor:** implementar Monaco com abertura e salvamento de arquivos ([51628a1](https://github.com/BuuhV-Projects/cortex-game-engine/commit/51628a11ce8c8a083aac26a2bda413687dd3a67b))
* **electron:** adicionar FileTree.ts e completar estrutura do renderer ([60694fb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/60694fbe054f6db6ed11113c747e6259c40baf51))
* **electron:** configurar electron-builder e campo main do package.json ([194e588](https://github.com/BuuhV-Projects/cortex-game-engine/commit/194e5883628a5a3772820e0679ba03080770e8b6))
* **electron:** seletor de pasta nativo via dialog do SO ([5402af5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5402af53f44e0a7cec3db5e5bf95120b310d4614))
* **engine:** empacotar engine como bundle ESM autocontido ([e73c005](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e73c00553f18260a56b6af777497fc9612c7ec35))
* **engine:** re-exports de three + template com cubo girando ([94571de](https://github.com/BuuhV-Projects/cortex-game-engine/commit/94571de2ba631b1eba642b9141f6714287e809c7))
* **engine:** suporte nativo a split-screen e gamepad ([bcbc5e5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bcbc5e5f0e56ad9e38ff4f42786e78023ec3c476))
* **filetree:** botão refresh manual na toolbar + log de debug do auto-refresh ([e26880d](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e26880d5b6327614e2e7bd86c155b17dbd60231e))
* **filetree:** recarregar árvore após tool do agente mexer no FS ([d573a3f](https://github.com/BuuhV-Projects/cortex-game-engine/commit/d573a3f5d760a27b95d3bb931fe85d394e7eecd6))
* **filetree:** sidebar estilo Cursor — header + ícones + file-icons ([5695c64](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5695c64cce61d4a0718e313bcd5049c9568f914b))
* **ide:** aplicar tema Atom One Dark em todo o IDE ([ab0a3fc](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ab0a3fc1f16d5f3a6b381444b6005d1a356b75c7))
* **ide:** botão de criar arquivo na sidebar ([255a089](https://github.com/BuuhV-Projects/cortex-game-engine/commit/255a0898165b7b6333f5b0a7728506e052536971))
* **ide:** chat IA, resize, criar pasta + fixes IPC e ANSI ([a6c5387](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a6c5387005822ec81324c2cc646faa6038c09254))
* **ide:** painél Preview com Play/Stop e console de saída ([ca4dd44](https://github.com/BuuhV-Projects/cortex-game-engine/commit/ca4dd44bb27bdffadb0c92a4dcad47db0b911ed3))
* **ide:** paste centralizado em userData + retomar sessão entre execuções ([5b3d4bf](https://github.com/BuuhV-Projects/cortex-game-engine/commit/5b3d4bff8c9de4eee45c2f2c227ff5cdcaa6e21e))
* **ide:** prompt custom + context menu + drag/drop no FileTree, auth Claude Code ([166a7d6](https://github.com/BuuhV-Projects/cortex-game-engine/commit/166a7d633cefcc9ccab90792a683a104d2eadb2e))
* **ide:** resize vertical preview/bottom-panel + fix terminal travado ([93aa8c7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/93aa8c7d7b5d1262be1bb526ece643ce047f50d5))
* **ide:** terminal embutido + painel inferior com abas Console/Terminal ([55e2fca](https://github.com/BuuhV-Projects/cortex-game-engine/commit/55e2fcaaca6161c65fbccb05645c28cd2f3eed51))
* **ide:** vendoriza engine em projetos + IntelliSense + abas no editor ([0329893](https://github.com/BuuhV-Projects/cortex-game-engine/commit/0329893271a428a03e8ec1118fd43165d6d206d0))
* **ide:** yarn install automático após criar projeto ([bd4aff7](https://github.com/BuuhV-Projects/cortex-game-engine/commit/bd4aff73df6745b0e1422428fbd376c298c4c015))
* **installer:** empacotar jogo como .exe Windows via Tauri 2 ([e8e0553](https://github.com/BuuhV-Projects/cortex-game-engine/commit/e8e05531c127327e9bff636d1fbaadf11b22b945))
* **installer:** jogo final em fullscreen sem decorações + sem UI de WebView ([b584eae](https://github.com/BuuhV-Projects/cortex-game-engine/commit/b584eae0320b92a6885aa7f3090b4d1c5eba959d))
* **physics:** implementar PhysicsSystem AABB com impulso elástico ponderado por massa ([a7ec897](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a7ec8977733961d6e42c153e8ee236faa9a6eb42))
* **preview:** botão fullscreen do preview dentro da janela do IDE ([813e7fb](https://github.com/BuuhV-Projects/cortex-game-engine/commit/813e7fb79d8d65d2eb48e8495bf555650b2233bc))
* **renderer:** adicionar ProjectManager para criar novos projetos ([a872045](https://github.com/BuuhV-Projects/cortex-game-engine/commit/a872045875390c7e4a821fbcbc1e386d742ff0fa))
* **template+agent:** padrão arquitetural ECS — pastas, READMEs e regras ([872ddb5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/872ddb54a68232d9b16bc6aa17b6b738dc73c02d))
* **templates:** adicionar scaffold de novo projeto e substituição de placeholder ([53ddf2c](https://github.com/BuuhV-Projects/cortex-game-engine/commit/53ddf2cd1b6e5fdbf4916a9d39509e39616b5d26))
* **web:** landing + visualizador de docs em Vite + Tailwind v4 ([44fd3ae](https://github.com/BuuhV-Projects/cortex-game-engine/commit/44fd3aebcc58d6cab16fb0aad1bf1492ca7697e1))


### Reverts

* **chat-ia:** remover botao de login, voltar a usar so env/credenciais do SO ([1f79fe5](https://github.com/BuuhV-Projects/cortex-game-engine/commit/1f79fe5be9096c632398769b1e84c79e8d8570d7))
