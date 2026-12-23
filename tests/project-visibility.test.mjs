import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { resolveConfig } from "../scripts/app-config.mjs";
import { assertPublicationInventory, assertPublishedSubset, draftProjects, loadCandidates, publishedProjects } from "../scripts/project-content.mjs";
import { approvedPublishedSlugs, publishedProjectPath } from "../src/content/project-publication.mjs";
import { forbiddenText, publishedText } from "../scripts/inspect-artifact.mjs";
import { localReview, localPublic, production } from "./config-fixtures.mjs";

const approved = ['estrada-engineering', 'containerized-applications-lab', 'integracion-analisis-datos', 'invitaciones-digitales'];
// Same content app.mjs writes to @build/content: the whole inventory in REVIEW, the published subset otherwise.
const buildContent = env => resolveConfig(env).profile === 'review' ? assertPublicationInventory(loadCandidates()) : publishedProjects(loadCandidates());

// Load the real server selectors with isolated environments, without changing
// the application process or enabling server-only imports in client code.
function loadSelectors(env) {
  const cache = new Map();
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename).exports;
    const record = { exports: {} };
    cache.set(filename, record);
    const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const requireSource = name => {
      if (name === 'server-only') return {};
      if (name === '@/lib/app-config') return { appConfig: resolveConfig(env) };
      if (name === '@build/content') return { projects: buildContent(env) };
      const target = name.startsWith('@/')
        ? path.resolve('src', name.slice(2))
        : path.resolve(path.dirname(filename), name);
      return load(`${target}.ts`);
    };
    vm.runInNewContext(source, { module: record, exports: record.exports, require: requireSource, process: { env } });
    return record.exports;
  }
  return load(path.resolve('src/lib/projects.ts'));
}

test('the approved list is the single, explicit source of PUBLIC publication', () => {
  assert.ok(Object.isFrozen(approvedPublishedSlugs));
  assert.deepEqual([...approvedPublishedSlugs], approved);
  const inventory = loadCandidates();
  assert.equal(assertPublicationInventory(inventory).length, 9);
  assert.deepEqual(publishedProjects(inventory).map(project => project.slug).sort(), [...approved].sort());
  assert.equal(publishedProjects(inventory).length, 4);
  assert.equal(draftProjects(inventory).length, 5);
  assert.ok(draftProjects(inventory).every(project => project.publication === 'draft'));
  // The launcher and the container staging use the shared cross-check, never their own copy.
  const launcher = fs.readFileSync('scripts/app.mjs', 'utf8');
  assert.match(launcher, /assertPublicationInventory\(loadCandidates\(root\)\)/);
  assert.match(launcher, /readPublishedContext\(root\)/);
  assert.match(launcher, /publishedProjects\(loadCandidates\(root\)\)/);
  assert.doesNotMatch(launcher, /projectCandidates/);
});

test('the publication cross-check fails closed when published and the approved list differ, in both directions', () => {
  const inventory = loadCandidates();
  const withState = (slug, publication) => inventory.map(project => project.slug === slug ? { ...project, publication } : project);
  // A record marked published without approval.
  assert.throws(() => publishedProjects(withState('rafapet', 'published')), /Publicados sin aprobación: rafapet\. Aprobados sin publicar: ninguno/);
  // An approved record left as draft.
  assert.throws(() => publishedProjects(withState('estrada-engineering', 'draft')), /Publicados sin aprobación: ninguno\. Aprobados sin publicar: estrada-engineering/);
  // The approved list adds or drops a slug without changing the inventory.
  assert.throws(() => publishedProjects(inventory, [...approved, 'roomies']), /Aprobados sin publicar: roomies/);
  assert.throws(() => publishedProjects(inventory, approved.slice(1)), /Publicados sin aprobación: estrada-engineering/);
  assert.throws(() => publishedProjects(inventory, [...approved, approved[0]]), /duplicados/);
  // REVIEW is protected by the same check, plus the exact inventory size and valid states.
  assert.throws(() => assertPublicationInventory(withState('rafapet', 'published')), /Publicados sin aprobación: rafapet/);
  assert.throws(() => assertPublicationInventory(inventory.slice(1)), /se esperaban 9 y hay 8/);
  assert.throws(() => assertPublicationInventory(withState('roomies', 'approved')), /Estado de publicación inválido: roomies/);
  // The derived file read inside the PUBLIC container is validated the same way.
  const published = publishedProjects(inventory);
  assert.equal(assertPublishedSubset(published).length, 4);
  assert.throws(() => assertPublishedSubset(published.slice(1)), /Aprobados sin publicar/);
  assert.throws(() => assertPublishedSubset([...published, inventory.find(project => project.slug === 'rafapet')]), /no publicados/);
  assert.throws(() => assertPublishedSubset([...published, { ...inventory.find(project => project.slug === 'rafapet'), publication: 'published' }]), /Publicados sin aprobación: rafapet/);
});

test('private markers cover the expanded draft fields and never match published texts', () => {
  const inventory = loadCandidates();
  const markers = forbiddenText();
  const publishedStrings = [];
  function collect(value) {
    if (typeof value === 'string') publishedStrings.push(value);
    else if (value && typeof value === 'object') Object.values(value).forEach(collect);
  }
  collect(publishedProjects(inventory));
  for (const project of draftProjects(inventory)) {
    const details = project.details;
    const texts = [project.summary, details.context, details.solution, details.need, details.scope, details.experience, details.value, ...details.modules.map(module => module.description)].filter(text => text && text.length > 40);
    assert.ok(texts.some(text => text === details.need) && texts.some(text => text === details.scope), `${project.slug}: campos ampliados`);
    for (const text of texts) assert.ok(markers.includes(text) || publishedStrings.some(value => value.includes(text)), `${project.slug}: ${text.slice(0, 60)}`);
  }
  for (const marker of markers) assert.ok(!publishedStrings.some(value => value.includes(marker)), `falso positivo: ${marker.slice(0, 60)}`);
  assert.deepEqual(publishedText().map(item => item.slug).sort(), [...approved].sort());
  assert.ok(publishedText().every(item => item.marker.length > 40));
});

test('legacy project redirects derive their destination from the approved list', () => {
  assert.equal(publishedProjectPath('invitaciones-digitales'), '/projects/invitaciones-digitales');
  assert.equal(publishedProjectPath('rafapet'), '/projects');
  const config = fs.readFileSync('next.config.ts', 'utf8');
  assert.match(config, /source: "\/projects\/amipet", destination: publishedProjectPath\("rafapet"\), permanent: true/);
  assert.match(config, /source: "\/projects\/event-management-platform", destination: publishedProjectPath\("invitaciones-digitales"\), permanent: true/);
});

test('local development exposes the nine candidates, featured Estrada first', () => {
  const selectors = loadSelectors(localReview);
  const projects = selectors.getVisibleProjects();
  assert.equal(projects.length, 9);
  assert.equal(new Set(projects.map(project => project.slug)).size, 9);
  assert.deepEqual(selectors.getPublishedProjects().map(project => project.slug).sort(), [...approved].sort());
  assert.equal(selectors.getProject('academic-system'), undefined);
  assert.equal(selectors.getProject('event-management-platform'), undefined);
  for (const location of ['home', 'portfolio']) {
    assert.equal(selectors.getFeaturedProjects(location).map(project => project.slug).join(','), 'estrada-engineering,rafapet');
  }
  const counts = {};
  for (const project of projects) counts[project.categoryId] = (counts[project.categoryId] || 0) + 1;
  assert.deepEqual(counts, { 'digital-products': 3, 'process-digitalization': 2, 'technology-engineering': 4 });
  for (const project of projects) {
    assert.ok(project.details.need && project.details.solution && project.details.scope);
    assert.ok(project.details.modules.length && project.relatedServiceIds.length);
  }
});

test('production and Vercel environments expose only the approved projects', () => {
  for (const env of [
    localPublic, production,
    { NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'production' },
    { NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: 'preview.example.com' },
    { NODE_ENV: 'development', VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: 'preview.example.com' },
  ]) {
    const selectors = loadSelectors(env);
    assert.equal(selectors.isLocalProjectReview(), false);
    assert.deepEqual(selectors.getVisibleProjects().map(project => project.slug).sort(), [...approved].sort());
    assert.ok(selectors.getVisibleProjects().every(project => project.publication === 'published'));
    for (const location of ['home', 'portfolio']) assert.equal(selectors.getFeaturedProjects(location).map(project => project.slug).join(','), 'estrada-engineering');
    for (const slug of ['rafapet', 'bandtour', 'pethealth', 'roomies', 'diseno-redes-empresariales']) assert.equal(selectors.getProject(slug), undefined, slug);
    for (const slug of approved) assert.equal(selectors.getProject(slug)?.slug, slug);
  }
});

test('category filtering preserves the approved groups and hides empty categories', () => {
  const source = ts.transpileModule(fs.readFileSync('src/lib/project-filter.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const record = { exports: {} };
  vm.runInNewContext(source, { module: record, exports: record.exports });
  const projects = loadSelectors(localReview).getVisibleProjects();
  const filter = record.exports.filterProjectCards;
  assert.equal(filter(projects, 'all').length, 9);
  assert.equal(filter(projects, 'digital-products').length, 3);
  assert.equal(filter(projects, 'process-digitalization').length, 2);
  assert.equal(filter(projects, 'technology-engineering').length, 4);
  assert.equal(filter(projects, 'corporate-web').length, 0);
  assert.equal(filter([], 'corporate-web').length, 0);
  const published = loadSelectors(production).getVisibleProjects();
  assert.equal(filter(published, 'all').length, 4);
  assert.equal(filter(published, 'technology-engineering').length, 3);
  assert.equal(filter(published, 'process-digitalization').length, 1);
  // The portfolio only offers categories that have visible projects, so no filter shows an empty list.
  assert.match(fs.readFileSync('src/components/projects/PortfolioPage.tsx', 'utf8'), /projectCategories\.filter\(category => getVisibleProjects\(\)\.some\(project => project\.categoryId === category\.id\)\)/);
});

test('refined candidates have complete modules, valid diagrams and the approved authorization', () => {
  const projects = loadSelectors(localReview).getVisibleProjects();
  for (const project of projects) {
    assert.equal(project.publication, approved.includes(project.slug) ? 'published' : 'draft', project.slug);
    assert.notEqual(project.summary, project.details.context);
    assert.ok(project.details.modules.length >= 4);
    assert.equal(new Set(project.details.modules.map(item => item.id)).size, project.details.modules.length);
    assert.ok(project.details.technologyGroups.every(group => group.items.length));
    assert.ok(project.details.diagrams.length);
    for (const diagram of project.details.diagrams) {
      const ids = new Set(diagram.nodes.map(node => node.id));
      assert.equal(ids.size, diagram.nodes.length);
      for (const node of diagram.nodes) {
        assert.ok(node.x >= 110 && node.x <= diagram.width - 110);
        assert.ok(node.y >= 40 && node.y <= diagram.height - 40);
      }
      for (const edge of diagram.edges) {
        assert.ok(ids.has(edge.from) && ids.has(edge.to));
        assert.notEqual(edge.from, edge.to);
      }
    }
  }
  const estrada = projects.find(project => project.slug === 'estrada-engineering');
  assert.equal(estrada.details.diagrams.map(diagram => diagram.kind).join(','), 'deployment');
  assert.match(fs.readFileSync('src/components/projects/ProjectDiagram.tsx', 'utf8'), /deployment: "Flujo de despliegue"/);
  const roomies = projects.find(project => project.id === 'roomies');
  assert.equal(roomies.relatedServiceIds.join(','), 'software,transformation,cloud');
  const containers = projects.find(project => project.id === 'containers-lab');
  assert.equal(containers.details.diagrams.map(diagram => diagram.kind).join(','), 'build,kubernetes');
  const kubernetes = containers.details.diagrams[1];
  assert.equal(kubernetes.edges.filter(edge => edge.from === 'deployment' && edge.control).length, 2);
  assert.equal(kubernetes.edges.filter(edge => edge.from === 'service' && !edge.control).length, 2);
});

test('edited presentation and candidate text preserve Spanish characters', () => {
  for (const file of ['src/content/project-candidates.ts', 'src/components/projects/ProjectDetail.tsx']) {
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(!content.includes('\uFFFD'));
    assert.ok(!content.includes('prop?sito'));
    assert.ok(!content.includes('informaci?n'));
  }
  assert.ok(fs.readFileSync('src/components/projects/ProjectDetail.tsx', 'utf8').includes('Valor y propósito'));
});
