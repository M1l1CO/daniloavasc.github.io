#!/usr/bin/env node
/**
 * Gera o currículo em PDF (formato ATS) a partir de profile/profile.json.
 *
 * Roda automaticamente antes de `npm run build` e `npm start` (prebuild /
 * prestart no package.json), escrevendo em public/, de onde o build do
 * Angular copia para a raiz do site publicado. Assim, site e PDF nascem da
 * mesma fonte: ao atualizar profile.json, o próximo deploy regenera o PDF.
 * Sem dependências: o PDF é montado aqui mesmo (fonte Helvetica padrão).
 *
 * O formato foi validado no parser ATS do OpenResume
 * (https://open-resume.com/resume-parser): seções em inglês (Summary,
 * Work Experience, Projects, Education, Skills), empresa/cargo/data em
 * linhas separadas e cargos/datas em inglês, pois parsers ATS em geral não
 * reconhecem títulos de seção, cargos e meses em português. As descrições
 * continuam em português, vindas de profile.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const profile = JSON.parse(readFileSync(join(root, 'profile', 'profile.json'), 'utf8'));
const output = process.argv[2] ?? join(root, 'public', 'curriculo-danilo-vasconcellos.pdf');

// Textos fixos do PDF que não estão em profile.json (validados no parser ATS).
const HEADLINE = 'Senior Full Stack Developer | .NET, Azure, Angular';
const CONTACT =
  'Sao Paulo, SP | daniloaraujo.vasconcellos@gmail.com | linkedin.com/in/daniloavasc';
const SUMMARY =
  'Engenheiro de software sênior com trajetória em sistemas financeiros de ' +
  'missão crítica — crédito, prevenção a fraudes e crimes financeiros — em ' +
  'instituições como Banco ASA, XP e BTG Pactual. Trabalho com C#/.NET, ' +
  'ASP.NET Core, APIs REST, microsserviços e mensageria, com Azure ' +
  '(Azure DevOps e Kubernetes) e Angular no frontend. Diferencial em ' +
  'operabilidade: regras reutilizáveis, logs estruturados, monitoramento, ' +
  'runbooks e critérios de aceite claros.';
const PROJECT = [
  'Equipe de Agentes de IA - Jarvis',
  '2026 - Present',
  'Projeto pessoal de orquestração de 12 agentes de IA especializados — ' +
    'finanças, carreira, segurança, compras, saúde, estudos e outras áreas — ' +
    'coordenados por um agente central, com memória compartilhada, rotinas ' +
    'agendadas, alertas e regras de aprovação humana para ações consequentes.',
];
const EDUCATION = [
  ['FIAP College', 'Postgraduate Degree in .NET Systems Architecture with Azure', '2023 - 2024'],
  ['FATEC-SP College', 'Bachelor Degree in Information Security', '2018 - 2021'],
  ['UNIP University', 'Bachelor Degree in Computer Science', '2014 - 2018'],
  ['ETEC Technical School', 'Technical Degree in Administration', '2012 - 2013'],
];
const SKILLS =
  'C#, .NET, ASP.NET Core, APIs REST, microsserviços, mensageria (Kafka, ' +
  'RabbitMQ), Azure, Azure DevOps, Kubernetes, Docker, Angular, TypeScript, ' +
  'SQL Server, Oracle, PostgreSQL, DynamoDB, Redis, CI/CD, testes ' +
  'automatizados, observabilidade.';
const ALURA =
  'Alura: 31 cursos concluídos (2023-2026), incluindo trilha de C# com ' +
  'Orientação a Objetos, Angular Material, Integração Contínua com GitHub ' +
  'Actions, Masterclass IA, Amazon EC2, Amazon Lightsail e AWS SQS.';

// Cargos em inglês por empresa. O role.en de profile.json traz o nível
// ("Mid-level ..."), que o parser não reconheceu; estes são os validados.
// Empresas novas caem para role.en de profile.json.
const ROLE_EN = {
  'Banco ASA': 'Senior Full Stack Developer',
  'XP Inc.': 'Software Engineer',
  'Banco BTG Pactual': 'Software Developer',
  'Vidalink do Brasil': 'Systems Support Analyst',
  'DXC Technology': 'IT Support Analyst',
};

// Datas validadas por empresa (formato curto que o parser reconhece).
// Vidalink traz só o ano final em profile.json; as demais derivariam de
// period.en, mas o mapa garante o formato exato já validado.
const PERIOD_EN = {
  'Banco ASA': 'Oct 2026 - Present',
  'XP Inc.': 'Sep 2025 - Oct 2026',
  'Banco BTG Pactual': 'Nov 2023 - Sep 2025',
  'Vidalink do Brasil': 'Dec 2021 - Dec 2023',
  'DXC Technology': 'Jan 2020 - Dec 2021',
};

const MONTHS_EN = {
  january: 'Jan', february: 'Feb', march: 'Mar', april: 'Apr', may: 'May',
  june: 'Jun', july: 'Jul', august: 'Aug', september: 'Sep', october: 'Oct',
  november: 'Nov', december: 'Dec',
};

function derivePeriod(periodEn) {
  // 'October 2026 - Current' -> 'Oct 2026 - Present'
  let text = periodEn;
  for (const [month, short] of Object.entries(MONTHS_EN)) {
    text = text.replace(new RegExp(month, 'gi'), short);
  }
  return text.replace('Current', 'Present');
}

// --- Montagem do PDF (A4, Helvetica, sem dependências) ---------------------

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 45.35; // 16mm
const MARGIN_TOP = 39.69; // 14mm
const MARGIN_BOTTOM = 39.69;
const TEXT_W = PAGE_W - 2 * MARGIN_X;

const STYLES = {
  name: { font: 'F2', size: 20, leading: 24, color: [0, 0, 0] },
  head: { font: 'F1', size: 10.5, leading: 14, color: [0.216, 0.255, 0.318] },
  h: { font: 'F2', size: 12, leading: 15, color: [0.725, 0.11, 0.11], spaceBefore: 12, spaceAfter: 4 },
  company: { font: 'F2', size: 11, leading: 14, color: [0, 0, 0], spaceBefore: 9 },
  title: { font: 'F3', size: 10.5, leading: 13, color: [0, 0, 0] },
  date: { font: 'F1', size: 9.8, leading: 12, color: [0.294, 0.333, 0.388] },
  body: { font: 'F1', size: 9.8, leading: 13.5, color: [0, 0, 0] },
};

// Largura aproximada de caracteres Helvetica (em frações do tamanho da fonte),
// suficiente para quebrar linhas sem estourar a margem.
function charWidth(ch) {
  if ('ilj.,:;!|\' '.includes(ch)) return 0.28;
  if ('ftr()[]-'.includes(ch)) return 0.36;
  if ('mwMW'.includes(ch)) return 0.88;
  if (ch >= 'A' && ch <= 'Z') return 0.68;
  return 0.52;
}

function wrap(text, style) {
  const maxUnits = TEXT_W / style.size;
  const lines = [];
  let line = '';
  let units = 0;
  for (const word of text.split(/\s+/)) {
    const wordUnits = [...word].reduce((sum, ch) => sum + charWidth(ch), 0);
    if (line && units + 0.28 + wordUnits > maxUnits) {
      lines.push(line);
      line = word;
      units = wordUnits;
    } else {
      units += (line ? 0.28 : 0) + wordUnits;
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// WinAnsi (cp1252): acentos do português e travessão.
const WINANSI_EXTRA = { '—': 0x97, '–': 0x96, '“': 0x93, '”': 0x94, '‘': 0x91, '’': 0x92 };
function pdfText(text) {
  let out = '';
  for (const ch of text) {
    const code = WINANSI_EXTRA[ch] ?? ch.codePointAt(0);
    if (code > 0xff) continue;
    if ('()\\'.includes(ch)) out += '\\';
    out += code < 0x80 ? ch : `\\${code.toString(8).padStart(3, '0')}`;
  }
  return out;
}

const pages = [[]];
let y = PAGE_H - MARGIN_TOP;

function addLine(text, styleName) {
  const style = STYLES[styleName];
  if (y - style.leading < MARGIN_BOTTOM) {
    pages.push([]);
    y = PAGE_H - MARGIN_TOP;
  }
  y -= style.leading;
  const [r, g, b] = style.color;
  pages[pages.length - 1].push(
    `BT /${style.font} ${style.size} Tf ${r} ${g} ${b} rg ` +
      `${MARGIN_X} ${y.toFixed(2)} Td (${pdfText(text)}) Tj ET`,
  );
}

function addParagraph(text, styleName) {
  const style = STYLES[styleName];
  y -= style.spaceBefore ?? 0;
  for (const line of wrap(text, style)) addLine(line, styleName);
  y -= style.spaceAfter ?? 0;
}

function addRule() {
  y -= 6;
  pages[pages.length - 1].push(
    `0.725 0.11 0.11 RG 1 w ${MARGIN_X} ${y.toFixed(2)} m ${(PAGE_W - MARGIN_X).toFixed(2)} ${y.toFixed(2)} l S`,
  );
  y -= 6;
}

addParagraph(profile.name, 'name');
addParagraph(HEADLINE, 'head');
addParagraph(CONTACT, 'head');
addRule();
addParagraph('Summary', 'h');
addParagraph(SUMMARY, 'body');
addParagraph('Work Experience', 'h');

for (const item of profile.experience) {
  addParagraph(item.company, 'company');
  addParagraph(ROLE_EN[item.company] ?? item.role.en, 'title');
  addParagraph(PERIOD_EN[item.company] ?? derivePeriod(item.period.en), 'date');
  // Bullets curtos e escaneáveis (highlights de profile.json); descrição
  // corrida só como fallback para experiências sem highlights.
  if (item.highlights?.pt?.length) {
    for (const bullet of item.highlights.pt) addParagraph(`- ${bullet}`, 'body');
  } else if (item.description?.pt) {
    addParagraph(item.description.pt, 'body');
  }
}

addParagraph('Projects', 'h');
addParagraph(PROJECT[0], 'company');
addParagraph(PROJECT[1], 'date');
addParagraph(PROJECT[2], 'body');

addParagraph('Education', 'h');
for (const [school, degree, date] of EDUCATION) {
  addParagraph(school, 'company');
  addParagraph(degree, 'title');
  addParagraph(date, 'date');
}

addParagraph('Skills', 'h');
addParagraph(SKILLS, 'body');
addParagraph(ALURA, 'body');

// Serializa objetos com xref.
const objects = [];
const addObject = (content) => objects.push(content);

addObject('<< /Type /Catalog /Pages 2 0 R >>');
const pageIds = pages.map((_, i) => 3 + i * 2);
addObject(
  `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`,
);
pages.forEach((ops, i) => {
  const stream = ops.join('\n');
  addObject(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> ` +
      `/F2 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >> ` +
      `/F3 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >> >> >> ` +
      `/Contents ${pageIds[i] + 1} 0 R >>`,
  );
  addObject(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
});
addObject(`<< /Title (${pdfText(`Currículo - ${profile.name}`)}) >>`);

let pdf = '%PDF-1.4\n';
const offsets = [];
objects.forEach((content, i) => {
  offsets.push(Buffer.byteLength(pdf, 'latin1'));
  pdf += `${i + 1} 0 obj\n${content}\nendobj\n`;
});
const xrefAt = Buffer.byteLength(pdf, 'latin1');
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
pdf +=
  `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${objects.length} 0 R >>\n` +
  `startxref\n${xrefAt}\n%%EOF\n`;

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, Buffer.from(pdf, 'latin1'));
console.log(`Gerado: ${output} (${Buffer.byteLength(pdf, 'latin1')} bytes)`);
