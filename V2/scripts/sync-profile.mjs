import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const profile = JSON.parse(readFileSync(join(root, 'profile', 'profile.json'), 'utf8'));
const outDir = join(root, 'profile', 'generated');
const languages = [
  ['pt', 'Português'],
  ['en', 'English'],
  ['es', 'Español'],
];

const asset = (path) => new URL(path, profile.siteUrl).href;

function experienceMarkdown(lang) {
  return profile.experience
    .map((item) => {
      const lines = [`- **${item.role[lang]}** · ${item.company} _(${item.period[lang]})_`];
      if (item.highlights?.[lang]?.length) {
        for (const bullet of item.highlights[lang]) lines.push(`  - ${bullet}`);
      } else if (item.description) {
        lines.push(`  ${item.description[lang]}`);
      }
      return lines.join('\n');
    })
    .join('\n');
}

function githubReadme() {
  const translations = languages
    .slice(1)
    .map(
      ([lang, label]) => `<details>
<summary>${label}</summary>

**${profile.headline[lang]}**

${profile.summary[lang]}

</details>`,
    )
    .join('\n\n');

  return `<!-- Gerado a partir de V2/profile/profile.json (repositório daniloavasc.github.io). Não edite aqui. -->
<div align="center">
  <img src="${asset(profile.photo)}" alt="${profile.name}" width="160" />
  <h1>${profile.name}</h1>
  <p><b>${profile.headline.pt}</b></p>
  <p>${profile.location.pt}</p>
  <p><a href="${profile.siteUrl}">Site</a> · <a href="${profile.links.linkedin}">LinkedIn</a> · <a href="${profile.links.github}">GitHub</a></p>
</div>

## Sobre

${profile.summary.pt}

${translations}

## Experiência

${experienceMarkdown('pt')}

## Tecnologias

${profile.skills.map((skill) => `\`${skill}\``).join(' · ')}

<div align="center">
  <img height="130em" src="https://github-readme-stats.vercel.app/api?username=M1l1CO&show_icons=true&theme=tokyonight&include_all_commits=true&count_private=true" alt="Estatísticas do GitHub" />
  <img height="130em" src="https://github-readme-stats.vercel.app/api/top-langs/?username=M1l1CO&layout=compact&langs_count=7&theme=tokyonight" alt="Linguagens mais usadas" />
</div>
`;
}

function linkedinText() {
  const sections = languages.map(
    ([lang, label]) => `## ${label}

**Título (headline):** ${profile.headline[lang]}

**Local:** ${profile.location[lang]}

**Sobre:**

${profile.summary[lang]}

**Experiência:**

${experienceMarkdown(lang)}`,
  );

  return `# Texto para o LinkedIn

> Gerado a partir de V2/profile/profile.json. O LinkedIn não permite atualização automática de perfis pessoais: copie e cole os campos abaixo e envie a foto manualmente.

**Foto de perfil:** ${asset(profile.photo)}

**Habilidades:** ${profile.skills.join(', ')}

${sections.join('\n\n---\n\n')}
`;
}

const files = {
  'github-README.md': githubReadme(),
  'linkedin.md': linkedinText(),
};

function siteDivergences() {
  const read = (path) => readFileSync(join(root, path), 'utf8');
  const translations = read('src/app/shared/i18n/language.service.ts');
  const escape = (text) => text.replaceAll("'", "\\'");
  const problems = [];

  const texts = [
    ...Object.values(profile.headline),
    ...Object.values(profile.location),
    ...Object.values(profile.summary),
    ...profile.experience.flatMap((item) => [
      ...Object.values(item.role),
      ...Object.values(item.period),
      ...Object.values(item.description ?? {}),
    ]),
  ];
  for (const text of texts) {
    if (!translations.includes(text) && !translations.includes(escape(text))) {
      problems.push(`Texto ausente no site (language.service.ts): "${text.slice(0, 60)}..."`);
    }
  }

  if (!read('src/app/sections/about/about.html').includes(profile.photo)) {
    problems.push(`Foto de perfil do site diferente de profile.json: ${profile.photo}`);
  }
  const shareUrl = asset(profile.shareImage);
  if (read('src/index.html').split(shareUrl).length - 1 !== 2) {
    problems.push(`og:image/twitter:image de src/index.html diferentes de profile.json: ${shareUrl}`);
  }
  return problems;
}

if (process.argv.includes('--check')) {
  const stale = Object.entries(files).filter(([name, content]) => {
    try {
      return readFileSync(join(outDir, name), 'utf8') !== content;
    } catch {
      return true;
    }
  });
  const problems = siteDivergences();
  if (stale.length > 0) {
    problems.push(`Arquivos desatualizados: ${stale.map(([name]) => name).join(', ')}. Execute: npm run profile:sync`);
  }
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('Perfil, site e arquivos gerados estão consistentes.');
} else {
  mkdirSync(outDir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(outDir, name), content);
  }
  console.log(`Gerado em ${outDir}`);
}
