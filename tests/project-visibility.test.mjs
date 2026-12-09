import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";
import { resolveConfig } from "../scripts/app-config.mjs";
import { localReview, localPublic, production } from "./config-fixtures.mjs";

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
      if (name === '@build/content') return { projects: resolveConfig(env).profile === 'review' ? load(path.resolve('src/content/project-candidates.ts')).projectCandidates : [] };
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

test('local development exposes only the nine selected candidates', () => {
  const selectors = loadSelectors(localReview);
  const projects = selectors.getVisibleProjects();
  assert.equal(projects.length, 9);
  assert.equal(new Set(projects.map(project => project.slug)).size, 9);
  assert.equal(selectors.getPublishedProjects().length, 0);
  assert.equal(selectors.getProject('academic-system'), undefined);
  assert.equal(selectors.getProject('event-management-platform'), undefined);
  for (const location of ['home', 'portfolio']) {
    assert.equal(selectors.getFeaturedProjects(location).map(project => project.slug).join(','),
      'rafapet,invitaciones-digitales,estrada-engineering');
  }
  const counts = {};
  for (const project of projects) counts[project.categoryId] = (counts[project.categoryId] || 0) + 1;
  assert.deepEqual(counts, { 'digital-products': 3, 'process-digitalization': 2, 'corporate-web': 1, 'technology-engineering': 3 });
  for (const project of projects) {
    assert.ok(project.details.need && project.details.solution && project.details.scope);
    assert.ok(project.details.modules.length && project.relatedServiceIds.length);
  }
});

test('production and Vercel environments never expose unauthorized candidates', () => {
  for (const env of [
    localPublic, production,
    { NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: 'preview.example.com' },
    { NODE_ENV: 'development', VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: 'preview.example.com' },
  ]) {
    const selectors = loadSelectors(env);
    assert.equal(selectors.isLocalProjectReview(), false);
    assert.equal(selectors.getVisibleProjects().length, 0);
    assert.equal(selectors.getFeaturedProjects('home').length, 0);
    assert.equal(selectors.getProject('rafapet'), undefined);
  }
});

test('category filtering preserves the approved groups and the empty state', () => {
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
  assert.equal(filter(projects, 'technology-engineering').length, 3);
  assert.equal(filter(projects, 'corporate-web').length, 1);
  assert.equal(filter([], 'corporate-web').length, 0);
});

test('refined candidates have complete modules, valid diagrams and unchanged authorization', () => {
  const projects = loadSelectors(localReview).getVisibleProjects();
  for (const project of projects) {
    assert.equal(project.publication, 'draft');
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
