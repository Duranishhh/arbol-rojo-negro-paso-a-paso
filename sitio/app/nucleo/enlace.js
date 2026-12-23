// Una secuencia de operaciones escrita en una dirección web:
//   insertar~8_insertar~3_eliminar~8
// Solo se guardan los argumentos en el orden de los campos.

import { leerCampo } from './definir.js';

const proteger = t => encodeURIComponent(t).replace(/[_~.!*'()-]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());

export function escribirAcciones(acciones, operaciones) {
	return acciones.map(([nombre, args]) => [nombre, ...(operaciones[nombre].campos || []).map(c => {
		const v = args[c.nombre];
		return Array.isArray(v) ? v.join('.') : typeof v === 'number' ? String(v) : proteger(String(v));
	})].join('~')).join('_');
}

/** Lo contrario. Las acciones que no se entienden se ignoran. */
export function leerAcciones(escrito, operaciones, modelo) {
	const acciones = [];
	for (const trozo of (escrito || '').split('_').filter(Boolean)) {
		const [nombre, ...valores] = trozo.split('~');
		const op = Object.hasOwn(operaciones, nombre) ? operaciones[nombre] : null;
		if (!op) {
			continue;
		}
		const args = {};
		const sirve = (op.campos || []).every((campo, i) => {
			let crudo = valores[i] ?? '';
			if (campo.tipo === 'lista') {
				crudo = crudo.split('.').join(',');
			}
			else if (campo.tipo !== 'numero') {
				try {
					crudo = decodeURIComponent(crudo);
				}
				catch {
					return false;
				}
			}
			// Los límites que dependen del estado los comprueba cabe(), al ejecutar.
			const libre = campo.tipo === 'elemento' ? { valor: crudo } : leerCampo({ ...campo, max: typeof campo.max === 'function' ? 999 : campo.max }, crudo, modelo);
			args[campo.nombre] = libre.valor;
			return !libre.error;
		});
		if (sirve) {
			acciones.push([nombre, args]);
		}
	}
	return acciones;
}

/** ¿Están los números dentro de lo que admite la estructura en este momento? Un enlace se puede escribir a mano. */
export function cabe(op, args, modelo) {
	const limite = v => (typeof v === 'function' ? v(modelo) : v);
	return (op?.campos || []).filter(c => c.tipo === 'numero').every(c => !(args[c.nombre] < limite(c.min)) && !(args[c.nombre] > limite(c.max)));
}
