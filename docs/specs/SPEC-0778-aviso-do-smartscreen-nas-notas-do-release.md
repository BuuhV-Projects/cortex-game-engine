# SPEC-0778 - Aviso do SmartScreen nas notas do Release

**Data:** 2026-11-29
**Status:** aceito

## Contexto

O instalador do Studio para Windows sai da pipeline sem assinatura de código (`electron-builder.json` não tem
certificado). Ao abrir o `.exe` baixado, o Microsoft Defender SmartScreen mostra "O Windows protegeu o computador" e
só oferece "Não executar"; o caminho para instalar ("Mais informações" → "Executar assim mesmo") não é óbvio.

Assinar custa (Azure Artifact Signing, certificado OV) ou muda a distribuição (Microsoft Store). Ficou decidido
(usuário, 29/11/2026) não assinar por enquanto e avisar nas notas do Release.

## Decisão

1. O texto do aviso fica em `.github/release-notes-footer.md`.
2. No `release.yml`, o job `release` ganha o passo "Aviso do SmartScreen nas notas", logo depois do
   semantic-release e só quando há release nova: lê o corpo da Release (`gh release view`), acrescenta o rodapé e
   grava (`gh release edit`).
3. O passo é idempotente: se o corpo já contém o marcador `<!-- smartscreen -->` do rodapé, não faz nada. Rodar o
   job de novo não duplica o aviso.
4. O `CHANGELOG.md` não recebe o aviso: ele só entra no corpo da Release no GitHub.

## Consequências

- Quem baixa o instalador vê, na própria página do Release, como passar pelo SmartScreen.
- O aviso não remove o bloqueio; isso só vem com assinatura de código. Quando o instalador passar a ser assinado,
  remove-se o passo e o arquivo do rodapé.
- Releases já publicadas não mudam; o aviso vale da próxima em diante.
