# V2 — Portfólio Angular

## Desenvolvimento local

```bash
npm ci
npm start
```

O servidor fica disponível em `http://localhost:4200`.

## Testes e build

```bash
npm test -- --watch=false
npm run build -- --base-href /daniloavasc.github.io/
```

O GitHub Actions publica o conteúdo de `dist/portfolio-angular/browser` no
GitHub Pages quando há alterações na branch `main`.

## Sincronização com GitHub e LinkedIn

`profile/profile.json` concentra os dados compartilhados do perfil (título,
local, resumo, experiência, habilidades, links, foto e imagem de compartilhamento).

- `npm run profile:sync` gera `profile/generated/github-README.md` (README do
  perfil do GitHub) e `profile/generated/linkedin.md` (texto para copiar no
  LinkedIn).
- `npm run profile:check` falha se o site (`language.service.ts`, `about.html`,
  `index.html`) divergir de `profile.json` ou se os arquivos gerados estiverem
  desatualizados. Ele roda antes do build no deploy.
- O workflow `profile-sync.yml` publica o README em `M1l1CO/M1l1CO` quando
  `profile.json` muda. Requer o secret `PROFILE_REPO_TOKEN` (token com permissão
  de escrita em conteúdo desse repositório); sem ele, o passo apenas avisa.
- O LinkedIn não permite atualização automática de perfis pessoais: copie o
  texto de `linkedin.md` (também disponível como artefato do workflow) e envie
  a foto manualmente. A foto do GitHub também é trocada manualmente.

## Currículo em PDF (ATS)

O botão **Baixar currículo (PDF)** entrega `curriculo-danilo-vasconcellos.pdf`,
gerado a partir da mesma fonte do site (`profile/profile.json`) por
`scripts/generate-resume-pdf.mjs` (Node, sem dependências), em formato
validado em parser ATS
(seções, cargos e datas em inglês; descrições em português).

- O gerador roda sozinho antes de `npm run build` e `npm start`
  (`prebuild`/`prestart`), escrevendo em `public/`; no deploy ele entra no
  build publicado sem passo extra no workflow. O PDF não é versionado
  (está no `.gitignore`).
- Para gerar avulso: `npm run resume:pdf`.
- Textos fixos do PDF (headline, resumo, projeto, formação, skills) e os
  cargos/datas em inglês por empresa ficam no próprio script; nome e
  experiências (empresa e descrição) vêm de `profile.json`.

## Analytics de visitas

O Cloudflare Web Analytics está configurado em `src/index.html` usando o JS
Snippet. Após o deploy e os primeiros acessos, as métricas ficam disponíveis no
painel **Web Analytics** da conta Cloudflare. O token é público por natureza e
fica visível no código entregue ao navegador.

`src/legacy-base.css` mantém uma cópia dos estilos-base usados pela V1 para que
a V2 possa ser compilada e publicada de forma independente.
