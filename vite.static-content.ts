/**
 * Writes the page's main facts into index.html as plain HTML at build time.
 *
 * The site is drawn by React, so its raw HTML had no text at all. Google runs JavaScript, but most AI
 * answer engines and link previews do not, and they saw an empty page. The text comes from src/data.ts,
 * so it can never say something different from the site. Visitors with JavaScript never see it.
 */
import { build } from 'esbuild';
import type { Plugin } from 'vite';
import type * as Data from './src/data';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const link = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`;
const list = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

async function loadData(): Promise<typeof Data> {
  const out = await build({
    entryPoints: ['src/data.ts'],
    bundle: true,
    write: false,
    format: 'esm',
    logLevel: 'error',
    loader: { '.webp': 'empty', '.jpg': 'empty', '.png': 'empty', '.svg': 'empty' },
  });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
}

const render = (d: typeof Data) => {
  const p = d.PORTFOLIO_DATA;
  const work = (w: Data.WorkProject) =>
    `<b>${esc(w.title)}</b>: ${esc(w.summary)}${(w.links ?? []).map((l) => ` ${link(l.href, l.label)}`).join('')}`;
  const project = (w: Data.Project) => {
    const url = w.github ?? w.paperUrl;
    return `<b>${esc(w.title)}</b>: ${esc(w.subtitle ?? w.category)}${url ? ` ${link(url, w.github ? 'Code' : 'Paper')}` : ''}`;
  };
  return [
    `<h1>${esc(p.name)}, AI Engineer &amp; Applied Researcher</h1>`,
    `<p>${esc(p.role)} at Hrud.ai, based in ${esc(p.location)}. Also known as ${esc(p.alias)}.</p>`,
    `<p>${esc(p.summary)}</p>`,
    `<h2>Work experience</h2>${list(p.experience.map((e) => `<b>${esc(e.role)}, ${esc(e.company)}</b> (${esc(e.period)}): ${esc(e.description)}`))}`,
    `<h2>Projects at Hrud.ai</h2>${list(d.WORK_PROJECTS.map(work))}`,
    `<h2>Personal projects</h2>${list((p.projects as Data.Project[]).map(project))}`,
    `<h2>Research</h2>${list((p.researchPapers as Data.Project[]).map(project))}`,
    `<h2>Skills</h2>${list(d.SKILLSET.map((c) => `<b>${esc(c.title)}</b>: ${esc(c.items.map(([n]) => n).join(', '))}`))}`,
    `<h2>Education</h2>${list(d.JOURNEY.filter((j) => j.kind === 'education').map((j) => `${esc(j.place)}, ${esc(j.period)}`).reverse())}`,
    `<h2>Achievements</h2>${list(d.ACHIEVEMENTS.map((a) => `<b>${esc(a.title)}</b>: ${esc(a.detail)}`))}`,
    `<h2>Contact</h2><p>${link('mailto:pulipavan696@gmail.com', 'pulipavan696@gmail.com')} · ${link('https://www.linkedin.com/in/solige-pullaiah-478462270', 'LinkedIn')} · ${link('https://github.com/puli-pro', 'GitHub')} · ${link('/Solige_Pullaiah_AI_Resume.pdf', 'Resume (PDF)')}</p>`,
  ].join('\n');
};

export const staticContent = (): Plugin => ({
  name: 'static-content',
  async transformIndexHtml(html) {
    const marker = '<!--static-content-->';
    if (!html.includes(marker)) throw new Error('index.html lost its static-content marker');
    const text = render(await loadData());
    return html.replace(marker, () => `<div id="static">\n${text}\n</div>`);
  },
});
