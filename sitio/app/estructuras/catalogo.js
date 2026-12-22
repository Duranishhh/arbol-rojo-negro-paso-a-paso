// El índice de todo el sitio. Es ligero a propósito: la portada y el buscador lo
// cargan entero, y cada estructura se descarga solo al abrirla.
//
// nivel: 1 básica, 2 intermedia, 3 avanzada. alias: otros nombres con los que se
// busca (también en inglés). El orden dentro de cada familia es el de estudio.

import { FAMILIAS } from './familias.js';

export { FAMILIAS };

const DECLARADAS = FAMILIAS.flatMap(f => f.estructuras.map(e => ({ ...e, familia: f.id })));
const TODAS = DECLARADAS.filter(e => !e.pendiente);
const POR_ID = new Map(DECLARADAS.map(e => [e.id, e]));

export const todas = () => TODAS;
export const fichaDe = id => POR_ID.get(id) || null;
export const familiaDe = id => FAMILIAS.find(f => f.id === POR_ID.get(id)?.familia);

/** La anterior y la siguiente en el orden de estudio. */
export function vecinas(id) {
	const i = TODAS.findIndex(e => e.id === id);
	return [TODAS[i - 1] || null, TODAS[i + 1] || null];
}

const plano = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Busca por nombre, alias o descripción; lo que coincide mejor, primero. */
export function buscar(consulta) {
	const palabras = plano(consulta).split(/\s+/).filter(Boolean);
	return TODAS.map(e => {
		const titulo = plano(e.titulo);
		const alias = (e.alias || []).map(plano);
		const resto = plano(`${e.resumen} ${FAMILIAS.find(f => f.id === e.familia).titulo}`);
		let puntos = 0;
		for (const p of palabras) {
			const mejor = titulo.startsWith(p) ? 10 : titulo.includes(p) ? 7 : alias.some(a => a === p) ? 9 : alias.some(a => a.startsWith(p)) ? 6 : alias.some(a => a.includes(p)) ? 4 : resto.includes(p) ? 1 : 0;
			if (!mejor) {
				return [e, 0];
			}
			puntos += mejor;
		}
		return [e, puntos - titulo.length / 100];
	}).filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1]).map(([e]) => e);
}

export async function cargarEstructura(id) {
	const e = POR_ID.get(id);
	return (await import(`./${e.familia}/${e.id}/index.js`)).default;
}
