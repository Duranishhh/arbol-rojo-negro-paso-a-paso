// El contrato que cumple cada estructura. definir() comprueba la forma al cargar
// el módulo, para que un olvido se vea enseguida y con un mensaje claro.
//
// La guía completa para escribir una estructura está en docs/nueva-estructura.md

import { Modelo } from './modelo.js';

const TIPOS_CAMPO = ['numero', 'texto', 'opcion', 'elemento', 'lista'];

export function definir(e) {
	exigir(e.id && e.variantes && e.textos && e.guia, e.id, 'faltan id, variantes, textos o guia');
	const comun = e.comun || {};
	const variantes = {};
	for (const [id, propia] of Object.entries(e.variantes)) {
		const v = { ...comun, ...propia, id };
		const donde = `${e.id}.${id}`;
		exigir(v.titulo && v.resumen, donde, 'la variante necesita titulo y resumen');
		exigir(typeof v.modelo === 'function', donde, 'falta modelo');
		exigir(typeof v.dibujar === 'function', donde, 'falta dibujar');
		exigir(v.operaciones && Object.keys(v.operaciones).length > 0, donde, 'faltan operaciones');
		for (const [nombre, op] of Object.entries(v.operaciones)) {
			exigir(op.titulo, donde, `la operación ${nombre} necesita titulo`);
			exigir(!(nombre in Modelo.prototype), donde, `la operación no puede llamarse ${nombre}: ese método es de Modelo`);
			exigir(typeof v.modelo.prototype[nombre] === 'function', donde, `el modelo no tiene el método ${nombre}`);
			for (const campo of op.campos || []) {
				exigir(campo.nombre && campo.titulo && TIPOS_CAMPO.includes(campo.tipo), donde, `campo mal declarado en ${nombre}`);
				exigir(campo.tipo !== 'opcion' || campo.opciones?.length, donde, `el campo ${campo.nombre} de ${nombre} necesita opciones`);
			}
		}
		exigir(!v.vistaMovil || v.vistas?.[v.vistaMovil], donde, `vistaMovil es ${v.vistaMovil}, que no está en vistas`);
		exigir(Array.isArray(v.reglas) && v.reglas.every(r => r.texto && typeof r.revisar === 'function'), donde, 'cada regla necesita texto y revisar');
		exigir(v.escenarios?.length > 0, donde, 'hace falta al menos un escenario');
		for (const s of v.escenarios) {
			exigir(s.titulo && s.texto && s.mostrar?.length > 0, donde, `el escenario «${s.titulo}» necesita texto y mostrar`);
			exigir(s.muestra?.every(clave => e.textos[clave]), donde, `el escenario «${s.titulo}» necesita «muestra»: los pasos que promete enseñar`);
			for (const [op] of [...(s.preparar || []), ...s.mostrar]) {
				exigir(v.operaciones[op], donde, `el escenario «${s.titulo}» usa la operación ${op}, que no existe`);
			}
		}
		for (const r of v.retos || []) {
			exigir(r.titulo && r.texto && typeof r.logrado === 'function' && r.solucion?.length > 0, donde, `el reto «${r.titulo}» está incompleto`);
		}
		variantes[id] = Object.freeze(v);
	}
	return Object.freeze({ ...e, variantes: Object.freeze(variantes) });
}

function exigir(condicion, donde, mensaje) {
	if (!condicion) {
		throw new Error(`${donde}: ${mensaje}`);
	}
}

// ---- Campos habituales --------------------------------------------------------

/** Número entero que escribe el alumno. Admite de -999 a 999 si no se dice otra cosa. */
export const numero = (nombre = 'valor', titulo = 'Valor', extra = {}) => ({ nombre, titulo, tipo: 'numero', min: -999, max: 999, ...extra });

/** Un número que normalmente ya está dentro: para buscar o eliminar. */
export const presente = (valores, extra = {}) => numero(extra.nombre, extra.titulo, {
	proponer: (m, azar) => {
		const dentro = valores(m);
		return dentro.length > 0 && azar.real() < 0.8 ? azar.elegir(dentro) : azar.entre(1, 99);
	},
	...extra
});

/** Posición dentro de la estructura. hasta(m) da la última válida. */
export const posicion = (hasta, titulo = 'Posición', nombre = 'posicion') => ({
	nombre, titulo, tipo: 'numero', min: 0, max: hasta, proponer: (m, azar) => azar.entero(hasta(m) + 1)
});

export const texto = (nombre, titulo, extra = {}) => ({ nombre, titulo, tipo: 'texto', largo: 24, ...extra });

export const opcion = (nombre, titulo, opciones, extra = {}) => ({ nombre, titulo, tipo: 'opcion', opciones, ...extra });

/** Un elemento del dibujo (un vértice, un nodo) que se elige tocándolo o de una lista. */
export const elemento = (nombre, titulo, opciones, extra = {}) => ({ nombre, titulo, tipo: 'elemento', opciones, ...extra });

/** Valores separados por comas o espacios. */
export const lista = (nombre, titulo, extra = {}) => ({ nombre, titulo, tipo: 'lista', maximo: 16, min: -999, max: 999, ...extra });

const resolver = (v, m) => (typeof v === 'function' ? v(m) : v);

/** Lee lo escrito en un campo. Devuelve { valor } o { error } con cómo arreglarlo. */
export function leerCampo(campo, escrito, modelo) {
	// Con espacios: true, los espacios del principio y del final cuentan.
	const crudo = campo.espacios ? String(escrito ?? '') : String(escrito ?? '').trim();
	if (campo.tipo === 'numero') {
		const n = Number(crudo.replace(',', '.').replace('−', '-'));
		const [min, max] = [resolver(campo.min, modelo), resolver(campo.max, modelo)];
		if (crudo === '' || !Number.isFinite(n)) {
			return { error: `${campo.titulo}: escribe un número.` };
		}
		if (!campo.decimales && !Number.isInteger(n)) {
			return { error: `${campo.titulo}: tiene que ser un número entero.` };
		}
		if (max < min) {
			return { error: `${campo.titulo}: ahora mismo no hay ninguna válida.` };
		}
		if (n < min || n > max) {
			return { error: `${campo.titulo}: escribe un número entre ${min} y ${max}.` };
		}
		return { valor: n };
	}
	if (campo.tipo === 'texto') {
		if (crudo === '' && !campo.vacio) {
			return { error: `${campo.titulo}: escribe algo.` };
		}
		if (crudo.length > campo.largo) {
			return { error: `${campo.titulo}: como mucho ${campo.largo} letras.` };
		}
		if (campo.patron && !campo.patron.test(crudo)) {
			return { error: `${campo.titulo}: ${campo.ayuda || 'hay caracteres que no se admiten.'}` };
		}
		return { valor: campo.minusculas ? crudo.toLowerCase() : crudo };
	}
	if (campo.tipo === 'lista') {
		const partes = crudo.split(/[\s,;]+/).filter(Boolean);
		const valores = partes.map(p => Number(p.replace('−', '-')));
		if (valores.length === 0 || valores.some(v => !Number.isInteger(v) || v < campo.min || v > campo.max)) {
			return { error: `${campo.titulo}: escribe números enteros entre ${campo.min} y ${campo.max}, separados por comas.` };
		}
		if (valores.length > campo.maximo) {
			return { error: `${campo.titulo}: como mucho ${campo.maximo} valores.` };
		}
		return { valor: valores };
	}
	const opciones = resolver(campo.opciones, modelo).map(o => (Array.isArray(o) ? o[0] : o));
	const elegida = opciones.find(o => String(o) === crudo);
	return elegida === undefined ? { error: `${campo.titulo}: elige una de las opciones.` } : { valor: elegida };
}

/** Un valor razonable para un campo: el botón «al azar» y las pruebas. */
export function proponerCampo(campo, modelo, azar) {
	if (campo.proponer) {
		return campo.proponer(modelo, azar);
	}
	switch (campo.tipo) {
		case 'numero': {
			const [min, max] = [resolver(campo.min, modelo), resolver(campo.max, modelo)];
			return azar.entre(Math.max(min, 1), Math.min(max, 99));
		}
		case 'lista': return Array.from({ length: Math.min(8, campo.maximo) }, () => azar.entre(Math.max(1, campo.min), Math.min(99, campo.max)));
		case 'texto': throw new Error(`El campo ${campo.nombre} necesita proponer(modelo, azar)`);
		default: {
			const opciones = resolver(campo.opciones, modelo);
			const o = opciones.length ? azar.elegir(opciones) : null;
			return Array.isArray(o) ? o[0] : o;
		}
	}
}

/** Opciones de un campo con su rótulo: [[valor, rótulo], ...] */
export const opcionesDe = (campo, modelo) => resolver(campo.opciones, modelo).map(o => (Array.isArray(o) ? o : [o, String(o)]));
