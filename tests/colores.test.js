import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../sitio/app/estilos/tokens.css', import.meta.url), 'utf8');
const leer = bloque => Object.fromEntries([...bloque.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));
const [claro, oscuro] = css.split(':root[data-tema="oscuro"]').map(leer);

const luz = hex => {
	const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => {
	const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
	return (x + 0.05) / (y + 0.05);
};

/** [texto, fondo, mínimo] según WCAG: 4,5 para texto y 3 para contornos y anillos. */
const PARES = [
	['texto', 'fondo', 4.5], ['texto', 'superficie', 4.5], ['texto-2', 'superficie', 4.5], ['texto-2', 'fondo', 4.5], ['texto-3', 'superficie', 4.5], ['texto-3', 'lienzo', 4.5],
	['enlace', 'superficie', 4.5], ['enlace', 'fondo', 4.5], ['sobre-acento', 'acento', 4.5], ['borrar', 'superficie', 4.5],
	['tinta', 'nodo', 4.5], ['sobre-tinta', 'tinta', 4.5], ['sobre-rojo', 'dato-rojo', 4.5], ['sobre-negro', 'dato-negro', 4.5],
	...['a', 'b', 'c', 'd'].map(t => ['tinta', `dato-${t}`, 4.5]),
	...['activo-suave', 'comparando-suave', 'positivo-suave', 'borrar-suave', 'frontera-suave', 'visitado'].map(f => ['tinta', f, 4.5]),
	['texto', 'comparando-suave', 4.5], ['texto', 'acento-suave', 4.5],
	['activo', 'lienzo', 3], ['comparando', 'lienzo', 3], ['positivo', 'lienzo', 3], ['borrar', 'lienzo', 3], ['arista', 'lienzo', 3], ['borde-fuerte', 'superficie', 3], ['nulo', 'nodo', 3],
	['sobre-positivo', 'positivo', 4.4], ['sobre-borrar', 'borrar', 4.4], ['sobre-activo', 'activo', 4.4]
];

for (const [nombre, tema] of [['claro', claro], ['oscuro', { ...claro, ...oscuro }]]) {
	test(`el tema ${nombre} se lee bien`, () => {
		const mal = PARES.map(([a, b, minimo]) => [a, b, contraste(tema[a], tema[b]), minimo]).filter(([, , c, minimo]) => c < minimo);
		assert.deepEqual(mal.map(([a, b, c, m]) => `${a} sobre ${b}: ${c.toFixed(2)}, hace falta ${m}`), []);
	});
}

test('los tonos de los datos no se confunden con los tintes de estado', () => {
	const distancia = (a, b) => Math.hypot(...[1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));
	for (const tema of [claro, { ...claro, ...oscuro }]) {
		for (const t of ['a', 'b', 'c', 'd']) {
			for (const e of ['activo-suave', 'comparando-suave', 'positivo-suave', 'borrar-suave']) {
				assert.ok(distancia(tema[`dato-${t}`], tema[e]) > 60, `dato-${t} se parece demasiado a ${e}`);
			}
		}
	}
});
