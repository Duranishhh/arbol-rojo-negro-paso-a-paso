// Prepara la carpeta que se sube a GitHub Pages: node herramientas/publicar.mjs
//
// GitHub Pages guarda cada fichero diez minutos en el navegador. Para que nunca
// se mezclen módulos de dos versiones, app/ se publica como app-<versión>/ y las
// páginas apuntan a ella. También se conserva la carpeta de la versión anterior,
// por si alguien tiene todavía una página antigua abierta.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FAMILIAS } from '../sitio/app/estructuras/familias.js';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();

/**
 * @param {object} opciones
 * @param {string} opciones.salida Carpeta de destino; se vacía antes.
 * @param {string} opciones.version Identificador corto de esta versión.
 * @param {string} [opciones.anterior] Versión publicada hasta ahora, si se conoce.
 * @param {string} [opciones.direccion] URL pública, para el mapa del sitio.
 */
export function publicar({ salida, version, anterior, direccion }) {
	fs.rmSync(salida, { recursive: true, force: true });
	fs.mkdirSync(salida, { recursive: true });
	for (const nombre of fs.readdirSync(path.join(RAIZ, 'sitio'))) {
		const origen = path.join(RAIZ, 'sitio', nombre);
		if (nombre === 'app') {
			fs.cpSync(origen, path.join(salida, `app-${version}`), { recursive: true });
		}
		else if (nombre.endsWith('.html')) {
			fs.writeFileSync(path.join(salida, nombre), fs.readFileSync(origen, 'utf8').replace(/((?:src|href)=")app\//g, `$1app-${version}/`));
		}
		else {
			fs.cpSync(origen, path.join(salida, nombre), { recursive: true });
		}
	}
	if (anterior && anterior !== version) {
		conservar(salida, anterior);
	}
	fs.writeFileSync(path.join(salida, 'version.txt'), version);
	fs.writeFileSync(path.join(salida, '.nojekyll'), '');
	if (direccion) {
		const paginas = ['', 'guia.html', 'comparar.html', ...FAMILIAS.flatMap(f => f.estructuras).filter(e => !e.pendiente).map(e => `estructura.html?e=${e.id}`)];
		fs.writeFileSync(path.join(salida, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paginas.map(p => `\t<url><loc>${direccion}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
	}
}

/** Recupera sitio/app de la versión anterior desde git. Si no se puede, no pasa nada. */
function conservar(salida, anterior) {
	if (!/^[0-9a-f]{7,40}$/.test(anterior)) {
		return;
	}
	try {
		const ficheros = git('ls-tree', '-r', '--name-only', anterior, 'sitio/app').split('\n').filter(Boolean);
		for (const f of ficheros) {
			const destino = path.join(salida, `app-${anterior}`, path.relative('sitio/app', f));
			fs.mkdirSync(path.dirname(destino), { recursive: true });
			fs.writeFileSync(destino, execFileSync('git', ['show', `${anterior}:${f}`], { cwd: RAIZ, maxBuffer: 1 << 28 }));
		}
	}
	catch {
		console.log(`No se ha podido conservar la versión ${anterior}.`);
	}
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const direccion = process.env.DIRECCION || '';
	const anterior = direccion ? await fetch(`${direccion}version.txt`, { cache: 'no-store' }).then(r => (r.ok ? r.text() : ''), () => '') : '';
	const version = git('rev-parse', '--short=9', 'HEAD');
	publicar({ salida: path.join(RAIZ, 'publicado'), version, anterior: anterior.trim(), direccion });
	console.log(`Versión ${version} lista en publicado/${anterior ? `, conservando la ${anterior.trim()}` : ''}.`);
}
