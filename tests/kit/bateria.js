// Lo que toda estructura del catálogo tiene que cumplir, sin escribir pruebas a
// mano. Se comprueba con operaciones al azar y con sus ejemplos y retos.

import test from 'node:test';
import assert from 'node:assert/strict';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { proponerCampo } from '../../sitio/app/nucleo/definir.js';
import { escribirAcciones, leerAcciones, cabe } from '../../sitio/app/nucleo/enlace.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { COSTES } from '../../sitio/app/textos-comunes.js';
import { FAMILIAS, cargarEstructura, fichaDe } from '../../sitio/app/estructuras/catalogo.js';
import { seLogra } from '../../sitio/app/nucleo/reto.js';

const PALABRAS_POR_PASO = 42;
const PARECE_CODIGO = /[{}]|;\s*$|==|!=|=>|->|<-|\+\+|&&|\|\||\(\)|\bnull\b|\bNULL\b|\bNone\b|\bvoid\b|\breturn\b|\bwhile\b|\w\.\w+\(|\w\[\w+\]/;

// «Quedan 1 nodos». Se libran «la posición 1 dejamos» y otras en las que el 1 no cuenta nada.
const MAL_CONCORDADO = /(?<!\b(posición|casilla|puesto|nivel|cubeta|grupo|ronda|vuelta|versión|cola|número|componente|bloque|fila|columna|dice|el|un|los|a|y|,)[ ,]*)(?<![\d.,−-])\b1 (?!(más|menos|es|tras|veces más|vez|entonces|además|después|antes|detrás|dos|tres|seis|pues|sus|los|las|nos|mientras|jamás|ambos)\b)(?!\w+mos\b)[a-záéíóúñ]+s\b/;
const DATO_ROTO = /undefined|NaN|\[object/;

/** Pruebas de todas las estructuras de una familia. */
export async function probarFamilia(idFamilia) {
	const familia = FAMILIAS.find(f => f.id === idFamilia);
	assert.ok(familia, `no existe la familia ${idFamilia}`);
	for (const ficha of familia.estructuras.filter(e => !e.pendiente)) {
		await test(ficha.titulo, async () => probarEstructura(await cargarEstructura(ficha.id), ficha));
	}
}

export function probarEstructura(estructura, ficha = fichaDe(estructura.id)) {
	assert.ok(ficha, `${estructura.id} no está en el catálogo`);
	assert.equal(estructura.id, ficha.id);
	const vistas = new Set();
	const preguntadas = new Set();
	const estados = new Set();

	for (const variante of Object.values(estructura.variantes)) {
		const donde = `${estructura.id}.${variante.id}`;
		const revisar = (sesion, contexto) => {
			const traza = sesion.traza;
			traza.forEach((cuadro, i) => revisarCuadro(estructura, cuadro, `${contexto}, paso ${i + 1} (${cuadro.clave})`, { vistas, preguntadas, estados }));
			const ultimo = traza.at(-1);
			// Una regla orientativa puede acabar rota: es justo lo que la variante enseña.
			ultimo.reglas.forEach((r, i) => assert.ok(r.cumple || variante.reglas[i].orientativa, `${contexto}: al terminar no se cumple «${variante.reglas[i].texto}» (${ultimo.descripcion})`));
			assert.ok(ultimo.descripcion, `${contexto}: describir() no devuelve nada`);
			sinSolapes(ultimo.figura, contexto);
		};

		variante.escenarios.forEach(e => {
			const sesion = new Sesion(estructura, { variante: variante.id, parametros: e.parametros, ajustes: e.ajustes });
			for (const [nombre, args] of [...(e.preparar || []), ...e.mostrar]) {
				sesion.ejecutar(nombre, args);
				revisar(sesion, `${donde}, ejemplo «${e.titulo}», ${nombre} ${JSON.stringify(args || {})}`);
			}
			const vistos = new Set(e.mostrar.flatMap((_, i) => sesion.trazaDe((e.preparar || []).length + i).map(c => c.clave)));
			assert.deepEqual(e.muestra.filter(clave => !vistos.has(clave)), [], `${donde}, ejemplo «${e.titulo}»: promete pasos que no enseña`);
		});

		(variante.retos || []).forEach(r => {
			const sesion = new Sesion(estructura, { variante: variante.id, parametros: r.parametros });
			sesion.ejecutarVarias(r.preparar || [], Infinity);
			const desde = sesion.historial.length;
			assert.ok(!seLogra(r, sesion, desde), `${donde}, reto «${r.titulo}»: ya está logrado antes de empezar`);
			for (const [nombre, args] of r.solucion) {
				sesion.ejecutar(nombre, args);
				revisar(sesion, `${donde}, reto «${r.titulo}», ${nombre} ${JSON.stringify(args || {})}`);
			}
			sesion.irAlFinal();
			assert.ok(seLogra(r, sesion, desde), `${donde}, reto «${r.titulo}»: su propia solución no lo logra`);
		});

		(variante.casosLimite || []).forEach((caso, i) => {
			const { acciones, parametros } = Array.isArray(caso) ? { acciones: caso } : caso;
			const sesion = new Sesion(estructura, { variante: variante.id, parametros });
			for (const [nombre, args] of acciones) {
				sesion.ejecutar(nombre, args);
				revisar(sesion, `${donde}, caso límite ${i + 1}, ${nombre} ${JSON.stringify(args || {})}`);
			}
		});

		// Las demás vistas y ajustes tienen que dibujar lo mismo sin estropearse.
		const otras = [{ estrecho: true }, ...Object.keys(variante.vistas || {}).map(vista => ({ vista })), ...Object.keys(variante.ajustes || {}).map(a => ({ [a]: !variante.ajustes[a].inicial }))];
		otras.forEach(ajustes => variante.escenarios.forEach(e => {
			const sesion = new Sesion(estructura, { variante: variante.id, parametros: e.parametros, ajustes });
			sesion.ejecutarVarias([...(e.preparar || []), ...e.mostrar]);
			sesion.historial.forEach((_, i) => sinSolapes(sesion.trazaDe(i).at(-1).figura, `${donde}, ${JSON.stringify(ajustes)}, ejemplo «${e.titulo}»`));
		}));

		for (let semilla = 1; semilla <= 4; semilla++) {
			alAzar(estructura, variante.id, { semilla, operaciones: 70, revisar });
		}
		seRepite(estructura, variante.id, donde);

		(variante.costes || []).forEach(c => revisarCoste(c, donde));
		variante.reglas.forEach(r => sinCodigo(r.texto, `${donde}, regla`));
		[...variante.escenarios, ...(variante.retos || [])].forEach(e => [e.titulo, e.texto, e.pista].filter(Boolean).forEach(t => sinCodigo(t, `${donde}, «${e.titulo}»`)));
	}

	revisarTextos(estructura, vistas, preguntadas);
	revisarGuia(estructura);
	if (estructura.estados) {
		const sobran = [...estados].filter(e => !estructura.estados.includes(e));
		assert.deepEqual(sobran, [], `${estructura.id}: estados usados que faltan en «estados»`);
	}
}

/** Operaciones al azar. revisar(sesion, contexto, nombre, args) se llama tras cada una. */
export function alAzar(estructura, idVariante, { semilla = 1, operaciones = 40, parametros, revisar }) {
	const azar = crearAzar(semilla * 7919);
	const variante = estructura.variantes[idVariante];
	const elegidos = parametros || (semilla % 2 ? {} : Object.fromEntries(Object.entries(variante.parametros || {}).map(([k, p]) => [k, p.opciones ? azar.elegir(p.opciones)[0] : azar.entre(p.min, p.max)])));
	const sesion = new Sesion(estructura, { variante: idVariante, parametros: elegidos });
	// Las operaciones con más campos cambian la estructura; vaciar, pocas veces.
	const bolsa = Object.entries(variante.operaciones).flatMap(([nombre, op]) => Array(op.frecuencia ?? (nombre === 'vaciar' ? 1 : op.principal ? 9 : 4)).fill(nombre));
	for (let k = 0; k < operaciones; k++) {
		const nombre = azar.elegir(bolsa);
		const args = { ...variante.operaciones[nombre].proponer?.(sesion.modelo, azar) };
		let posible = true;
		for (const campo of variante.operaciones[nombre].campos || []) {
			if (args[campo.nombre] !== undefined) {
				continue;
			}
			const maximo = typeof campo.max === 'function' ? campo.max(sesion.modelo) : campo.max;
			if (campo.tipo === 'numero' && maximo < (typeof campo.min === 'function' ? campo.min(sesion.modelo) : campo.min)) {
				posible = false;
				break;
			}
			args[campo.nombre] = proponerCampo(campo, sesion.modelo, azar);
			posible &&= args[campo.nombre] !== null && args[campo.nombre] !== undefined;
		}
		if (!posible) {
			continue;
		}
		const contexto = `${estructura.id}.${idVariante} ${JSON.stringify(elegidos)}, semilla ${semilla}, operación ${k + 1}: ${nombre} ${JSON.stringify(args)}`;
		try {
			sesion.ejecutar(nombre, args);
		}
		catch (error) {
			error.message = `${contexto}: ${error.message}`;
			throw error;
		}
		revisar?.(sesion, contexto, nombre, args);
	}
	return sesion;
}

function revisarCuadro(estructura, cuadro, contexto, { vistas, preguntadas, estados }) {
	const texto = estructura.textos[cuadro.clave];
	assert.ok(texto, `${contexto}: falta el texto`);
	vistas.add(cuadro.clave);
	const frase = rellenar(texto.t, cuadro.datos);
	const palabras = frase.split(/\s+/).length;
	assert.ok(palabras <= PALABRAS_POR_PASO, `${contexto}: ${palabras} palabras son demasiadas para un paso: «${frase}»`);
	bienEscrito(frase, contexto);
	bienEscrito(cuadro.descripcion, contexto);
	if (texto.porque) {
		bienEscrito(rellenar(texto.porque, cuadro.datos), contexto);
	}
	if (cuadro.respuesta !== undefined) {
		assert.ok(texto.pregunta, `${contexto}: tiene respuesta pero el texto no tiene pregunta`);
		preguntadas.add(cuadro.clave);
		bienEscrito(rellenar(texto.pregunta.t, cuadro.datos), contexto);
		const opciones = texto.pregunta.opciones || cuadro.respuesta.opciones;
		const correcta = typeof cuadro.respuesta === 'object' ? cuadro.respuesta.correcta : cuadro.respuesta;
		assert.ok(opciones.length >= 2 && correcta >= 0 && correcta < opciones.length, `${contexto}: la respuesta ${correcta} no está entre las opciones`);
		const rellenas = opciones.map(o => rellenar(o, cuadro.datos));
		rellenas.forEach(o => bienEscrito(o, contexto));
		assert.equal(rellenas.filter(o => o === rellenas[correcta]).length, 1, `${contexto}: hay dos opciones iguales a la correcta (${rellenas.join(' / ')}). No preguntes cuando coincidan`);
	}
	assert.ok(cuadro.figura.piezas.size > 0, `${contexto}: el dibujo está vacío`);
	assert.ok(cuadro.figura.piezas.size < 900, `${contexto}: el dibujo tiene ${cuadro.figura.piezas.size} piezas`);
	for (const p of cuadro.figura.piezas.values()) {
		if (p.estado) {
			estados.add(p.estado);
		}
	}
}

/** La frase ya rellena: con sus datos y con el singular cuando hay uno. */
function bienEscrito(frase, contexto) {
	assert.doesNotMatch(frase, DATO_ROTO, `${contexto}: falta un dato: «${frase}»`);
	assert.doesNotMatch(frase, MAL_CONCORDADO, `${contexto}: mala concordancia con 1 (usa {n|uno|varios}): «${frase}»`);
}

/** Dos piezas del mismo tipo no pueden pisarse. */
function sinSolapes(figura, contexto) {
	for (const tipo of ['nodo', 'ficha', 'marco', 'casilla']) {
		const piezas = [...figura.piezas.values()].filter(p => p.tipo === tipo && p.forma !== 'punto');
		for (let i = 0; i < piezas.length; i++) {
			for (let j = i + 1; j < piezas.length; j++) {
				const [a, b] = [piezas[i], piezas[j]];
				const ancho = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
				const alto = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2);
				assert.ok(ancho < 3 || alto < 3, `${contexto}: ${a.clave} y ${b.clave} se pisan`);
			}
		}
	}
}

/** Repetir las mismas acciones da exactamente los mismos pasos. */
function seRepite(estructura, idVariante, donde) {
	const sesion = alAzar(estructura, idVariante, { semilla: 9, operaciones: 14 });
	if (sesion.historial.length === 0) {
		return;
	}
	const contar = traza => traza.map(c => `${c.clave} ${JSON.stringify(c.datos)} ${JSON.stringify([...c.figura.piezas.values()])}`);
	const final = sesion.modelo.fotografiar();
	const antes = sesion.historial.map((_, i) => contar(sesion.trazaDe(i)));
	sesion.historial.forEach(e => { e.traza = null; });
	sesion.historial.forEach((e, i) => assert.deepEqual(contar(sesion.trazaDe(i)), antes[i], `${donde}: repetir ${e.nombre} no da los mismos pasos`));
	assert.deepEqual(sesion.modelo.fotografiar(), final, `${donde}: mirar hacia atrás cambia el estado`);

	sesion.irAOperacion(sesion.historial.length - 1);
	const { operaciones } = estructura.variantes[idVariante];
	const otra = new Sesion(estructura, { variante: idVariante, parametros: sesion.parametros });
	const leidas = leerAcciones(escribirAcciones(sesion.acciones, operaciones), operaciones, otra.modelo);
	assert.deepEqual(leidas, sesion.acciones, `${donde}: un enlace compartido no conserva las operaciones`);
	otra.ejecutarVarias(leidas, Infinity, cabe);
	assert.deepEqual(otra.modelo.fotografiar(), final, `${donde}: abrir un enlace no llega al mismo estado`);
}

function revisarTextos(estructura, vistas, preguntadas) {
	const { id, textos } = estructura;
	const nunca = Object.keys(textos).filter(k => !vistas.has(k));
	assert.deepEqual(nunca, [], `${id}: textos que ningún ejemplo ni operación al azar llega a mostrar`);
	for (const [clave, { t, porque, pregunta }] of Object.entries(textos)) {
		for (const frase of [t, porque, pregunta?.t, ...(pregunta?.opciones || [])].filter(Boolean)) {
			sinCodigo(frase.replace(/\{\w+\|[^|{}]*\|([^|{}]*)\}/g, '$1').replace(/\{\w+\}/g, '7'), `${id}, ${clave}`);
		}
		assert.match(t, /[.!?:…]$/, `${id}, ${clave}: la frase no termina en punto`);
		assert.ok(!pregunta || preguntadas.has(clave), `${id}, ${clave}: la pregunta nunca se hace (falta la respuesta en el modelo)`);
	}
}

function revisarGuia({ id, guia, variantes }) {
	assert.ok(guia.idea && guia.usos?.length && guia.errores?.length, `${id}: la guía necesita idea, usos y errores`);
	const costes = guia.costes || [];
	assert.ok(costes.length > 0 || Object.values(variantes).every(v => v.costes?.length), `${id}: falta la tabla de costes`);
	costes.forEach(c => revisarCoste(c, id));
	const frases = [guia.idea, guia.analogia, guia.memoria, ...(guia.partes || []).flat(), ...guia.usos, ...(guia.evitar || []), ...guia.errores].filter(Boolean);
	frases.forEach(f => sinCodigo(f, `${id}, guía`));
}

function revisarCoste(c, donde) {
	assert.ok(c.operacion && c.peor, `${donde}: coste incompleto`);
	for (const k of ['mejor', 'medio', 'peor']) {
		assert.ok(!c[k] || c[k] in COSTES, `${donde}: «${c[k]}» no está entre los costes conocidos (${Object.keys(COSTES).join(', ')})`);
	}
}

function sinCodigo(frase, contexto) {
	assert.doesNotMatch(frase.replaceAll('C++', 'C'), PARECE_CODIGO, `${contexto}: parece código: «${frase}»`);
}

/** Una edición de un grafo que no cambió nada (unir dos ya unidos, cortar lo que no hay): el resultado anterior sigue en pie. */
export function sinEfecto(sesion) {
	return /^grafo\.(lleno|noEsta|bucle|yaUnidos|noUnidos)$/.test(sesion.traza.at(-1).clave);
}
