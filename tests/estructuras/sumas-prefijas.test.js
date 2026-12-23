import test from 'node:test';
import assert from 'node:assert/strict';
import sumasPrefijas from '../../sitio/app/estructuras/arreglos/sumas-prefijas/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es siempre la misma: tener los valores en un arreglo normal y
// sumar o cambiar uno a uno, sin ningún atajo.

const SEMILLAS = 20;

const numeroDe = dato => Number(dato.texto.replace('−', '-'));
const alEmpezar = sesion => new Sesion(sumasPrefijas, { variante: sesion.idVariante, parametros: sesion.parametros }).modelo;
const entre = (a, b) => [Math.min(a, b), Math.max(a, b)];
const sumar = lista => lista.reduce((s, v) => s + v, 0);

/** El primer cuadro de una clave, o nulo. */
const cuadro = (sesion, clave) => sesion.traza.find(c => c.clave === clave) || null;

test('sumas: cualquier tramo sale igual que sumando uno a uno, con dos accesos', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let valores = null;
		alAzar(sumasPrefijas, 'sumas', { semilla, revisar(sesion, contexto, nombre, args) {
			valores ??= alEmpezar(sesion).valores.map(d => d.v);
			if (nombre === 'construir') {
				valores = [...args.valores];
			}
			if (nombre === 'cambiar') {
				const distinto = valores[args.posicion] !== args.valor;
				valores[args.posicion] = args.valor;
				assert.equal(sesion.traza.at(-1).cuenta.calculos || 0, distinto ? valores.length - args.posicion : 0, contexto);
			}
			if (nombre === 'sumar') {
				const [desde, hasta] = entre(args.desde, args.hasta);
				const { datos, cuenta } = cuadro(sesion, 'sumar.resta');
				assert.equal(numeroDe(datos.total), sumar(valores.slice(desde, hasta + 1)), contexto);
				assert.equal(cuenta.accesos, 2, contexto);
			}
			assert.deepEqual(sesion.modelo.valores.map(d => d.v), valores, contexto);
			assert.deepEqual(sesion.modelo.sumas.map(d => d.v), Array.from({ length: valores.length + 1 }, (_, i) => sumar(valores.slice(0, i))), contexto);
		} });
	}
});

test('sumas: todos los tramos posibles, también al revés', () => {
	const sesion = new Sesion(sumasPrefijas, { variante: 'sumas' });
	sesion.ejecutar('construir', { valores: [7, -3, 0, 12, -20, 5] });
	for (let desde = 0; desde < 6; desde++) {
		for (let hasta = 0; hasta < 6; hasta++) {
			sesion.ejecutar('sumar', { desde, hasta });
			const [a, b] = entre(desde, hasta);
			assert.equal(numeroDe(cuadro(sesion, 'sumar.resta').datos.total), sumar([7, -3, 0, 12, -20, 5].slice(a, b + 1)));
			assert.equal(Boolean(cuadro(sesion, 'sumar.desdeCero')), a === 0);
		}
	}
});

test('diferencias: acumularlas da los valores que saldrían sumando uno a uno', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let valores = null;
		alAzar(sumasPrefijas, 'diferencias', { semilla, revisar(sesion, contexto, nombre, args) {
			const m = sesion.modelo;
			valores ??= alEmpezar(sesion).valores.map(d => d.v);
			if (nombre === 'construir') {
				valores = [...args.valores];
			}
			if (nombre === 'sumarTramo') {
				const [desde, hasta] = entre(args.desde, args.hasta);
				valores = valores.map((v, i) => (i >= desde && i <= hasta ? v + args.valor : v));
				const tocadas = args.valor === 0 ? 0 : hasta === valores.length - 1 ? 1 : 2;
				assert.equal(sesion.traza.at(-1).cuenta.cambios || 0, tocadas, `${contexto}: casillas tocadas`);
			}
			if (nombre === 'reconstruir') {
				assert.deepEqual(m.valores.map(d => d.v), valores, contexto);
				assert.ok(m.valores.every(d => !d.viejo), contexto);
			}
			if (nombre === 'leer') {
				const { clave, datos } = sesion.traza.at(-1);
				assert.equal(numeroDe(clave === 'leer.total' ? datos.total : datos.valor), valores[args.posicion], contexto);
			}
			assert.deepEqual(m.diferencias.map((_, i) => sumar(m.diferencias.slice(0, i + 1).map(d => d.v))), valores, contexto);
			m.valores.forEach((d, i) => assert.ok(d.viejo || d.v === valores[i], `${contexto}: la posición ${i} parece al día y no lo está`));
		} });
	}
});

test('diferencias: entre entrar y salir del tramo se rompe la regla, y al salir se arregla', () => {
	const sesion = new Sesion(sumasPrefijas, { variante: 'diferencias' });
	sesion.ejecutar('sumarTramo', { valor: 6, desde: 2, hasta: 4 });
	const rotas = Object.fromEntries(sesion.traza.map(c => [c.clave, c.reglas.some(r => !r.cumple)]));
	assert.deepEqual(rotas, { 'tramo.pide': false, 'tramo.entra': true, 'tramo.sale': false });
});

test('sumas: solo se pregunta qué casillas dejan de valer si hay más de una', () => {
	const sesion = new Sesion(sumasPrefijas, { variante: 'sumas' });
	sesion.ejecutar('cambiar', { valor: 1, posicion: 7 });
	assert.ok(!cuadro(sesion, 'cambiar.valor').respuesta);
	sesion.ejecutar('cambiar', { valor: 1, posicion: 6 });
	assert.ok(cuadro(sesion, 'cambiar.valor').respuesta);
});

test('sumas: un negativo detrás de un signo va entre paréntesis', () => {
	const sesion = new Sesion(sumasPrefijas, { variante: 'sumas' });
	sesion.ejecutar('construir', { valores: [-4, 9] });
	assert.equal(cuadro(sesion, 'acumular.suma').datos.sumando.texto, '(−4)');
	sesion.ejecutar('sumar', { desde: 1, hasta: 1 });
	assert.equal(cuadro(sesion, 'sumar.resta').datos.resta.texto, '(−4)');
	assert.equal(cuadro(sesion, 'sumar.resta').datos.total.texto, '9');
});

test('diferencias: sin cambios pendientes se lee arriba; si los hay, se suman las diferencias', () => {
	const sesion = new Sesion(sumasPrefijas, { variante: 'diferencias' });
	sesion.ejecutar('leer', { posicion: 4 });
	assert.deepEqual(sesion.traza.map(c => c.clave), ['leer.alDia']);
	sesion.ejecutar('sumarTramo', { valor: 6, desde: 2, hasta: 4 });
	sesion.ejecutar('leer', { posicion: 4 });
	assert.equal(numeroDe(cuadro(sesion, 'leer.total').datos.total), 21);
	assert.equal(cuadro(sesion, 'leer.total').cuenta.accesos, 5);
});

test('las opciones de las preguntas calculadas son distintas e incluyen la buena', () => {
	for (const [variante, clave, buena] of [['sumas', 'acumular.suma', 'suma'], ['diferencias', 'reconstruir.suma', 'valor']]) {
		let vistas = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(sumasPrefijas, variante, { semilla, revisar(sesion, contexto) {
				for (const c of sesion.traza.filter(x => x.clave === clave && x.respuesta)) {
					vistas++;
					assert.equal(new Set(c.respuesta.opciones).size, c.respuesta.opciones.length, contexto);
					assert.equal(c.respuesta.opciones[c.respuesta.correcta], c.datos[buena].texto, contexto);
				}
			} });
		}
		assert.ok(vistas > 0, `${variante}: la pregunta no sale nunca`);
	}
});

const sumarRectangulo = (tabla, f1, c1, f2, c2) => sumar(tabla.slice(f1, f2 + 1).flatMap(fila => fila.slice(c1, c2 + 1)));

test('plano: cualquier rectángulo sale igual que sumando sus casillas, con cuatro accesos', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let tabla = null;
		alAzar(sumasPrefijas, 'plano', { semilla, operaciones: 30, revisar(sesion, contexto, nombre, args) {
			tabla ??= alEmpezar(sesion).valores.map(fila => fila.map(d => d.v));
			if (nombre === 'cambiar') {
				tabla[args.fila][args.columna] = args.valor;
			}
			if (nombre === 'sumar') {
				const [f1, f2] = entre(args.arriba, args.abajo);
				const [c1, c2] = entre(args.izquierda, args.derecha);
				const { datos, cuenta } = cuadro(sesion, 'rectangulo.total');
				assert.equal(numeroDe(datos.total), sumarRectangulo(tabla, f1, c1, f2, c2), contexto);
				assert.equal(cuenta.accesos, 4, contexto);
				assert.equal(Boolean(cuadro(sesion, 'rectangulo.esquina')), f1 > 0 && c1 > 0, contexto);
			}
			assert.deepEqual(sesion.modelo.valores.map(fila => fila.map(d => d.v)), tabla, contexto);
			sesion.modelo.sumas.forEach((fila, f) => fila.forEach((d, c) => assert.equal(d.v, f && c ? sumarRectangulo(tabla, 0, 0, f - 1, c - 1) : 0, contexto)));
		} });
	}
});

test('plano: construir llega a la misma tabla de sumas en todos los tamaños', () => {
	for (let filas = 2; filas <= 4; filas++) {
		for (let columnas = 3; columnas <= 5; columnas++) {
			const sesion = new Sesion(sumasPrefijas, { variante: 'plano', parametros: { filas, columnas } });
			const antes = sesion.modelo.sumas.map(fila => fila.map(d => d.v));
			sesion.ejecutar('construir');
			assert.deepEqual(sesion.modelo.sumas.map(fila => fila.map(d => d.v)), antes);
			assert.equal(sesion.traza.at(-1).cuenta.calculos, filas * columnas);
		}
	}
});
