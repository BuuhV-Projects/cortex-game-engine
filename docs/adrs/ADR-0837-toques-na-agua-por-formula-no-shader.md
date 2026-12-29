# ADR-0837 - Toques na água por fórmula no shader

**Data:** 2026-12-29
**Status:** aceito
**Spec:** SPEC-0838

## Contexto

A água realista (ADR-0807) só tem as ondas próprias: nada que cai, nada ou passa nela muda a superfície. No Backstitch, o jogo tentou resolver por fora,
com um anel de espuma desenhado por cima: ele não acompanha a onda (a altura dela só existe na placa de vídeo), corta nas cristas e parece adesivo.

## Alternativas

1. **Toques por fórmula, no `waterShade`** (escolhida): cada toque é um centro, um instante e uma força; o shader calcula, por ponto da tela, a inclinação
   dos anéis de onda e a espuma. Oito toques vivos, em linhas do bloco do material.
2. **Simulação de altura numa textura** (compute ou duas texturas alternadas): interferência e reflexo nas margens de graça, mas pede passe próprio nos dois
   renderizadores, estado por superfície e uma área que segue a câmera. Muito mais código e custo para um efeito de meio metro.
3. **Devolver a altura da onda ao jogo**: refazer a soma Gerstner em JS/C++ com a mesma precisão do WGSL (o hash em `f32` diverge). Resolveria a posição do
   adesivo, não o adesivo.

## Decisão

Alternativa 1, atrás da opção `touches` (desligada por padrão): sem ela, nem o código entra no shader e a água é a de antes.

## Consequências

- Os anéis inclinam a normal, não movem a malha: não há silhueta de onda nova, só o brilho e o reflexo dela. Para respingo que sobe, o jogo usa malha própria.
- Toques não interferem entre si além da soma, e atravessam pedras.
- O bloco de parâmetros da água cresce de 56 para 120 `f32` em toda água; são copiados por material, não por ponto.
