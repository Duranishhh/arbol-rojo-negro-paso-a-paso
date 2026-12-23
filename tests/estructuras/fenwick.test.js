import test from 'node:test';
import assert from 'node:assert/strict';
import fenwick from '../../sitio/app/estructuras/rangos/fenwick/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es un arreglo normal: se cambia una posición y se suma con un
// bucle, sin ningún atajo. Sus posiciones también empiezan en 1.

const SEMILLAS = 25;

const numeroDe = dato => Number(dato.texto.replace('−', '-'));
const sumar = (valores, desde, hasta) => valores.slice(desde, hasta + 1).reduce((s, v) => s + v, 0);
const valoresDe = datos => datos.map(d => d?.v ?? null);
const cuadro = (sesion, clave) => sesion.traza.find(c => c.clave === clave) || null;
const unos = i => i.toString(2).replaceAll('0', '').length;

/** Cuántos valores suma la casilla i, partiéndola por la mitad mientras salga exacto. */
function largoDe(i) {
	let largo = 1;
	for (; i % 2 === 0; i /= 2) {
		largo *= 2;
	}
	return largo;
}

/** Las casillas cuyo tramo incluye una posición, mirándolas todas. */
const casillasQueCubren = (posicion, n) => Array.from({ length: n }, (_, k) => k + 1).filter(i => i - largoDe(i) < posicion && posicion <= i);

const con = valores => {
	const sesion = new Sesion(fenwick, { variante: 'clasico' });
	sesion.ejecutar('construir', { valores });
	return sesion;
};

test('todo sale igual que con un arreglo normal', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let valores = null;
		alAzar(fenwick, 'clasico', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			valores ??= valoresDe(new Sesion(fenwick, { parametros: sesion.parametros }).modelo.valores);
			const n = () => valores.length - 1;
			const ultimo = sesion.traza.at(-1);
			if (nombre === 'construir') {
				valores = [null, ...args.valores];
				assert.ok((ultimo.cuenta.calculos || 0) < args.valores.length, `${contexto}: construir es lineal`);
			}
			if (nombre === 'cambiar') {
				const antes = valores[args.posicion];
				valores[args.posicion] = args.modo === 'poner' ? args.cantidad : antes + args.cantidad;
				const tocadas = valores[args.posicion] === antes ? 0 : casillasQueCubren(args.posicion, n()).length;
				assert.equal(ultimo.cuenta.calculos || 0, tocadas, `${contexto}: casillas tocadas`);
			}
			if (nombre === 'sumar') {
				assert.equal(numeroDe(ultimo.datos.total), sumar(valores, 1, args.posicion), contexto);
				assert.equal(ultimo.cuenta.accesos, unos(args.posicion), `${contexto}: una casilla por cada 1 en binario`);
			}
			if (nombre === 'tramo') {
				const [desde, hasta] = [Math.min(args.desde, args.hasta), Math.max(args.desde, args.hasta)];
				const { clave, datos } = ultimo;
				assert.equal(numeroDe(clave === 'tramo.resta' ? datos.queda : datos.total), sumar(valores, desde, hasta), contexto);
			}
			if (nombre === 'buscar') {
				revisarBusqueda(valores, args.meta, ultimo, contexto);
			}
			assert.deepEqual(valoresDe(sesion.modelo.valores), valores, contexto);
			assert.deepEqual(valoresDe(sesion.modelo.arbol), valores.map((_, i) => (i === 0 ? null : sumar(valores, i - largoDe(i) + 1, i))), contexto);
		} });
	}
});

function revisarBusqueda(valores, meta, ultimo, contexto) {
	if (valores.some(v => v < 0)) {
		assert.equal(ultimo.clave, 'buscar.negativos', contexto);
		return;
	}
	const primera = valores.findIndex((_, i) => i > 0 && sumar(valores, 1, i) >= meta);
	if (primera === -1) {
		assert.equal(ultimo.clave, 'buscar.noHay', contexto);
	}
	else {
		assert.equal(numeroDe(ultimo.datos.posicion), primera, contexto);
	}
}

test('todos los tramos y todas las búsquedas, con todos los tamaños', () => {
	for (let n = 1; n <= 16; n++) {
		const valores = [null, ...Array.from({ length: n }, (_, i) => (i * 7) % 5)];
		const sesion = con(valores.slice(1));
		for (let desde = 1; desde <= n; desde++) {
			for (let hasta = desde; hasta <= n; hasta++) {
				sesion.ejecutar('tramo', { desde, hasta });
				const { clave, datos } = sesion.traza.at(-1);
				assert.equal(clave, desde === 1 ? 'tramo.desdeUno' : 'tramo.resta');
				assert.equal(numeroDe(datos.queda ?? datos.total), sumar(valores, desde, hasta), `${n} valores, de ${desde} a ${hasta}`);
			}
		}
		for (let meta = 1; meta <= sumar(valores, 1, n) + 1; meta++) {
			sesion.ejecutar('buscar', { meta });
			revisarBusqueda(valores, meta, sesion.traza.at(-1), `${n} valores, meta ${meta}`);
		}
	}
});

test('al sumar se salta hacia atrás y al cambiar, hacia delante, solo por las casillas que tocan', () => {
	const sesion = con(Array(16).fill(1));
	const camino = clave => sesion.traza.filter(c => c.clave.startsWith(clave) && c.datos.casilla).map(c => numeroDe(c.datos.casilla));
	sesion.ejecutar('sumar', { posicion: 15 });
	assert.deepEqual(camino('juntar'), [15, 14, 12, 8]);
	sesion.ejecutar('sumar', { posicion: 16 });
	assert.deepEqual(camino('juntar'), [16]);
	for (let posicion = 1; posicion <= 16; posicion++) {
		sesion.ejecutar('cambiar', { posicion, modo: 'sumar', cantidad: 1 });
		assert.deepEqual(camino('subir'), casillasQueCubren(posicion, 16));
	}
});

test('cada casilla dice bien cuánto abarca', () => {
	const sesion = con(Array(16).fill(1));
	for (let posicion = 1; posicion <= 16; posicion++) {
		sesion.ejecutar('mirar', { posicion });
		const { datos } = cuadro(sesion, 'mirar.cubre');
		assert.equal(numeroDe(datos.cuantas), largoDe(posicion));
		assert.equal(numeroDe(datos.suma), largoDe(posicion));
	}
});

test('la respuesta correcta de cada pregunta es la casilla que viene', () => {
	const sesion = con(Array(13).fill(2));
	for (let posicion = 1; posicion <= 13; posicion++) {
		for (const [nombre, args] of [['sumar', { posicion }], ['cambiar', { posicion, modo: 'sumar', cantidad: 3 }], ['construir', { valores: Array(posicion).fill(2) }], ['construir', { valores: Array(13).fill(2) }]]) {
			sesion.ejecutar(nombre, args);
			for (const { respuesta, datos } of sesion.traza.filter(c => c.respuesta)) {
				assert.equal(respuesta.opciones[respuesta.correcta], `La ${(datos.siguiente ?? datos.casilla).texto}`);
				assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length);
			}
		}
	}
});
