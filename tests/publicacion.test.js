import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicar } from '../herramientas/publicar.mjs';
import { FAMILIAS, todas, fichaDe, buscar, vecinas } from '../sitio/app/estructuras/catalogo.js';
import { RUTA, COMPARACIONES, NECESIDADES } from '../sitio/app/estructuras/rutas.js';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));

test('lo publicado no mezcla versiones ni tiene enlaces rotos', () => {
	const salida = fs.mkdtempSync(path.join(os.tmpdir(), 'edpp-publicado-'));
	try {
		publicar({ salida, version: 'abc1234', direccion: 'https://ejemplo.test/' });
		const paginas = fs.readdirSync(salida).filter(f => f.endsWith('.html'));
		assert.ok(paginas.includes('index.html') && paginas.includes('estructura.html') && paginas.includes('404.html'));
		for (const pagina of paginas) {
			const html = fs.readFileSync(path.join(salida, pagina), 'utf8');
			for (const [, ruta] of html.matchAll(/(?:src|href)="([^"#?]+)"/g)) {
				if (!/^https?:|^\.\/$/.test(ruta)) {
					assert.ok(fs.existsSync(path.join(salida, ruta)), `${pagina}: no existe ${ruta}`);
					assert.match(ruta, /^app-abc1234\//, `${pagina}: ${ruta} no lleva versión`);
				}
			}
		}
		assert.ok(!fs.existsSync(path.join(salida, 'app')));
		assert.match(fs.readFileSync(path.join(salida, 'sitemap.xml'), 'utf8'), /estructura\.html\?e=/);
	}
	finally {
		fs.rmSync(salida, { recursive: true, force: true });
	}
});

test('todos los import del sitio llevan a un fichero que existe', () => {
	const recorrer = carpeta => fs.readdirSync(carpeta, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? recorrer(path.join(carpeta, e.name)) : e.name.endsWith('.js') ? [path.join(carpeta, e.name)] : []));
	for (const fichero of recorrer(path.join(RAIZ, 'sitio', 'app'))) {
		for (const [, ruta] of fs.readFileSync(fichero, 'utf8').matchAll(/(?:from|import) '(\.[^']+)'/g)) {
			assert.ok(fs.existsSync(path.resolve(path.dirname(fichero), ruta)), `${path.relative(RAIZ, fichero)} importa ${ruta}`);
		}
	}
});

test('el núcleo, el dibujo y las estructuras no dependen de la página', () => {
	const recorrer = carpeta => fs.readdirSync(carpeta, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? recorrer(path.join(carpeta, e.name)) : [path.join(carpeta, e.name)]));
	for (const capa of ['nucleo', 'vista', 'estructuras']) {
		for (const fichero of recorrer(path.join(RAIZ, 'sitio', 'app', capa)).filter(f => f.endsWith('.js'))) {
			const texto = fs.readFileSync(fichero, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
			const donde = path.relative(RAIZ, fichero);
			assert.doesNotMatch(texto, /\bdocument\.|\bwindow\.|localStorage|Math\.random|Date\.now|new Date\b/, `${donde} usa algo de la página o no repetible`);
			assert.doesNotMatch(texto, /from '[^']*\/(ui|motor|paginas)\//, `${donde} importa de una capa superior`);
		}
	}
});

test('el catálogo es coherente', () => {
	const ids = FAMILIAS.flatMap(f => f.estructuras.map(e => e.id));
	assert.equal(new Set(ids).size, ids.length, 'hay identificadores repetidos');
	for (const f of FAMILIAS) {
		for (const e of f.estructuras) {
			assert.ok(e.titulo && e.resumen && e.alias.length && [1, 2, 3].includes(e.nivel), e.id);
			e.antes.forEach(a => assert.ok(fichaDe(a), `${e.id} pide antes ${a}, que no existe`));
		}
	}
	RUTA.flatMap(t => t.paradas).forEach(id => assert.ok(fichaDe(id), `la ruta pasa por ${id}`));
	NECESIDADES.flatMap(([, l]) => l).forEach(id => assert.ok(fichaDe(id), `necesidades nombra ${id}`));
	const orden = todas();
	assert.equal(vecinas(orden[0].id)[0], null);
	assert.equal(vecinas(orden[0].id)[1], orden[1]);
});

test('las comparaciones propuestas existen y comparten operaciones', async () => {
	const { cargarEstructura } = await import('../sitio/app/estructuras/catalogo.js');
	for (const c of COMPARACIONES) {
		const lados = [c.a, c.b].map(x => x.split('.'));
		if (lados.some(([id]) => fichaDe(id).pendiente)) {
			continue;
		}
		const [a, b] = await Promise.all(lados.map(async ([id, v]) => (await cargarEstructura(id)).variantes[v]));
		assert.ok(a && b, `${c.a} o ${c.b} no existe`);
		assert.ok(Object.keys(a.operaciones).some(op => b.operaciones[op]), `${c.a} y ${c.b} no tienen operaciones en común`);
	}
});

test('el buscador entiende sinónimos, acentos e inglés', () => {
	const primero = q => buscar(q)[0]?.id;
	assert.equal(primero('heap'), 'monticulo');
	assert.equal(primero('MONTICULO'), 'monticulo');
	assert.equal(primero('red-black'), 'rojo-negro');
	assert.equal(primero('bfs'), 'anchura');
	assert.equal(primero('camino más corto'), 'dijkstra');
	assert.equal(primero('b-tree'), 'arbol-b');
	// Lo básico, antes que sus variantes.
	assert.equal(primero('hash'), 'funciones-hash');
	assert.equal(primero('lista'), 'lista-simple');
	assert.deepEqual(buscar('zzzz'), []);
	assert.deepEqual(buscar('  '), []);
});
