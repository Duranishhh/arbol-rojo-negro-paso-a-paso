import test from 'node:test';
import assert from 'node:assert/strict';
import tablaPotencias from '../../sitio/app/estructuras/rangos/tabla-potencias/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La referencia: los valores en un arreglo normal, recorriendo el tramo entero.

const SEMILLAS = 20;
const INICIALES = [7, 3, 9, 6, 8, 5, 10, 4];

const numeroDe = dato => Number(dato.texto);
const sumar = lista => lista.reduce((s, v) => s + v, 0);
const trozo = (valores, a, b) => valores.slice(Math.min(a, b), Math.max(a, b) + 1);
const cuadro = (sesion, clave) => sesion.traza.find(c => c.clave === clave) || null;

/** Todos los mínimos que tiene que haber, calculados desde cero. */
function tablaEsperada(valores) {
	const filas = [];
	for (let largo = 1; largo <= valores.length; largo *= 2) {
		filas.push(valores.slice(0, valores.length - largo + 1).map((_, i) => Math.min(...valores.slice(i, i + largo))));
	}
	return filas;
}

const tablaDe = sesion => sesion.modelo.filas.map(fila => fila.map(d => d.v));

function comprobarMinimo(sesion, valores, { desde, hasta }, contexto) {
	const dentro = trozo(valores, desde, hasta);
	const { clave, datos, cuenta } = sesion.traza.at(-1);
	const unaCasilla = [1, 2, 4, 8].includes(dentro.length);
	assert.equal(numeroDe(datos.total ?? datos.valor), Math.min(...dentro), contexto);
	assert.equal(['minimo.uno', 'minimo.justo'].includes(clave), unaCasilla, contexto);
	assert.equal(cuenta.accesos, unaCasilla ? 1 : 2, `${contexto}: casillas miradas`);
}

function comprobarSuma(sesion, valores, { desde, hasta }, contexto) {
	const dentro = trozo(valores, desde, hasta);
	const { clave, datos } = sesion.traza.at(-1);
	if (clave === 'suma.justo') {
		assert.equal(numeroDe(datos.suma), sumar(dentro), contexto);
		return;
	}
	assert.equal(numeroDe(datos.buena), sumar(dentro), contexto);
	assert.equal(numeroDe(datos.total) - numeroDe(datos.repetido), sumar(dentro), contexto);
	assert.ok(numeroDe(datos.total) > sumar(dentro), `${contexto}: tenía que salir de más`);
}

test('cualquier mínimo sale igual que recorriendo el tramo, con dos accesos como mucho', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let valores = INICIALES;
		alAzar(tablaPotencias, 'minimo', { semilla, revisar(sesion, contexto, nombre, args) {
			if (nombre === 'construir') {
				valores = [...args.valores];
				const calculadas = sumar(tablaEsperada(valores).slice(1).map(fila => fila.length));
				assert.equal(sesion.traza.at(-1).cuenta.comparaciones || 0, calculadas, `${contexto}: una comparación por casilla`);
			}
			if (nombre === 'minimo') {
				comprobarMinimo(sesion, valores, args, contexto);
			}
			if (nombre === 'probarSuma') {
				comprobarSuma(sesion, valores, args, contexto);
			}
			assert.deepEqual(tablaDe(sesion), tablaEsperada(valores), contexto);
		} });
	}
});

test('todos los tramos de todos los tamaños de arreglo, también al revés', () => {
	const todos = [14, 8, 21, 6, 17, 11, 6, 19, 9, 12];
	for (let n = 1; n <= todos.length; n++) {
		const valores = todos.slice(0, n);
		const sesion = new Sesion(tablaPotencias, { variante: 'minimo' });
		sesion.ejecutar('construir', { valores });
		assert.deepEqual(tablaDe(sesion), tablaEsperada(valores));
		for (let desde = 0; desde < n; desde++) {
			for (let hasta = 0; hasta < n; hasta++) {
				const contexto = `${n} valores, de ${desde} a ${hasta}`;
				sesion.ejecutar('minimo', { desde, hasta });
				comprobarMinimo(sesion, valores, { desde, hasta }, contexto);
				sesion.ejecutar('probarSuma', { desde, hasta });
				comprobarSuma(sesion, valores, { desde, hasta }, contexto);
			}
		}
	}
});

test('los dos bloques cubren el tramo entero sin salirse y se pisan en lo que dice el paso', () => {
	const sesion = new Sesion(tablaPotencias, { variante: 'minimo' });
	for (let desde = 0; desde < 8; desde++) {
		for (let hasta = desde; hasta < 8; hasta++) {
			sesion.ejecutar('minimo', { desde, hasta });
			const solape = cuadro(sesion, 'minimo.solape');
			if (!solape) {
				continue;
			}
			const datos = cuadro(sesion, 'minimo.segundo').datos;
			const [bloque, segundo] = [numeroDe(datos.bloque), numeroDe(datos.segundo)];
			const veces = Array(8).fill(0);
			for (let i = 0; i < bloque; i++) {
				veces[desde + i]++;
				veces[segundo + i]++;
			}
			assert.ok(veces.every((v, i) => (v > 0) === (i >= desde && i <= hasta)), `de ${desde} a ${hasta}`);
			assert.equal(numeroDe(solape.datos.cuantos), veces.filter(v => v === 2).length);
		}
	}
});

test('la pregunta del tamaño ofrece el bloque correcto', () => {
	const sesion = new Sesion(tablaPotencias, { variante: 'minimo' });
	for (const [hasta, bloque] of [[1, 2], [2, 2], [3, 4], [6, 4], [7, 8]]) {
		sesion.ejecutar('minimo', { desde: 0, hasta });
		const { respuesta } = cuadro(sesion, 'minimo.tamano');
		assert.equal(respuesta.opciones[respuesta.correcta], `El de ${bloque}`);
	}
});

/** Los valores que quedan debajo de un corchete, según el dibujo de ese paso. */
function bajoElCorchete(paso, valores, cual) {
	const pieza = id => paso.figura.piezas.get(id);
	const corchete = pieza(`corchete.${cual}`);
	return valores.filter((_, i) => Math.abs(pieza(`t[0,${i}]`).x - corchete.x) < corchete.w / 2);
}

test('los corchetes abarcan justo los valores de cada bloque, al construir y al preguntar', () => {
	const valores = [14, 8, 21, 6, 17, 11, 6, 19, 9, 12];
	const sesion = new Sesion(tablaPotencias, { variante: 'minimo' });
	const revisar = (paso, cual, desde, largo, menor) => {
		const debajo = bajoElCorchete(paso, valores, cual);
		assert.deepEqual(debajo, valores.slice(desde, desde + largo), `${paso.clave}, ${cual}`);
		assert.equal(Math.min(...debajo), numeroDe(menor), `${paso.clave}, ${cual}`);
	};
	sesion.ejecutar('construir', { valores });
	for (const paso of sesion.traza.filter(c => ['bloque.pareja', 'bloque.junta'].includes(c.clave))) {
		const { inicio, otro, mitad, primera, segunda, menor } = paso.datos;
		revisar(paso, 'primero', numeroDe(inicio), numeroDe(mitad), primera);
		revisar(paso, 'segundo', numeroDe(inicio) + numeroDe(mitad), numeroDe(mitad), segunda);
		assert.equal(numeroDe(otro), numeroDe(inicio) + numeroDe(mitad));
		assert.equal(numeroDe(menor), Math.min(numeroDe(primera), numeroDe(segunda)));
	}
	for (const [desde, hasta, bloque] of [[0, 2, 2], [1, 6, 4], [3, 9, 4], [0, 8, 8], [0, 9, 8]]) {
		sesion.ejecutar('minimo', { desde, hasta });
		const final = sesion.traza.at(-1);
		revisar(final, 'tramo', desde, hasta - desde + 1, final.datos.total);
		revisar(final, 'primero', desde, bloque, cuadro(sesion, 'minimo.primero').datos.valor);
		revisar(final, 'segundo', hasta - bloque + 1, bloque, cuadro(sesion, 'minimo.segundo').datos.valor);
	}
});
