import test from 'node:test';
import assert from 'node:assert/strict';
import raizCuadrada from '../../sitio/app/estructuras/rangos/raiz-cuadrada/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es un arreglo normal que se recorre entero cada vez.

const SEMILLAS = 20;
const RESUMIR = {
	suma: lista => lista.reduce((s, v) => s + v, 0),
	minimo: lista => lista.reduce((a, b) => (b < a ? b : a))
};

const numeroDe = dato => Number(dato.texto.replace('−', '-'));
const claves = sesion => sesion.traza.map(c => c.clave);
const nueva = (variante, valores) => {
	const sesion = new Sesion(raizCuadrada, { variante });
	if (valores) {
		sesion.ejecutar('construir', { valores });
	}
	return sesion;
};

/** Los números que hay que tomar: por cada bloque, uno si entra entero; si no, sus valores del tramo. */
function esperadas(n, tamano, a, b) {
	let total = 0;
	for (let i = 0; i < n; i += tamano) {
		const fin = Math.min(i + tamano, n) - 1;
		total += a <= i && fin <= b ? 1 : Math.max(0, Math.min(fin, b) - Math.max(i, a) + 1);
	}
	return total;
}

function comprobarConsulta(sesion, variante, valores, desde, hasta, contexto) {
	const [a, b] = [Math.min(desde, hasta), Math.max(desde, hasta)];
	const { datos, cuenta } = sesion.traza.at(-1);
	const { tamano } = sesion.modelo;
	assert.equal(numeroDe(datos.total), RESUMIR[variante](valores.slice(a, b + 1)), contexto);
	assert.equal(cuenta.accesos, esperadas(valores.length, tamano, a, b), contexto);
	assert.ok(cuenta.accesos <= 3 * tamano, `${contexto}: mira demasiadas casillas`);
}

for (const variante of ['suma', 'minimo']) {
	test(`${variante}: lo mismo que recorrer el arreglo, con operaciones al azar`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let valores = nueva(variante).modelo.valores.map(d => d.v);
			alAzar(raizCuadrada, variante, { semilla, revisar(sesion, contexto, nombre, args) {
				const m = sesion.modelo;
				if (nombre === 'construir') {
					valores = [...args.valores];
				}
				if (nombre === 'cambiar') {
					valores[args.posicion] = args.valor;
				}
				if (nombre === 'consultar') {
					comprobarConsulta(sesion, variante, valores, args.desde, args.hasta, contexto);
				}
				assert.deepEqual(m.valores.map(d => d.v), valores, contexto);
				m.resumenes.forEach((r, b) => assert.equal(r.v, RESUMIR[variante](valores.slice(b * m.tamano, (b + 1) * m.tamano)), contexto));
			} });
		}
	});

	test(`${variante}: todos los tamaños y todos los tramos, también al revés`, () => {
		const base = [7, -3, 0, 12, -20, 5, 5, 41, -8, 2, 9, -1, 30, 6, -20, 4];
		for (let n = 1; n <= 16; n++) {
			const valores = base.slice(0, n);
			const sesion = nueva(variante, valores);
			assert.equal(sesion.modelo.tamano, [1, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4][n - 1]);
			for (let desde = 0; desde < n; desde++) {
				for (let hasta = 0; hasta < n; hasta++) {
					sesion.ejecutar('consultar', { desde, hasta });
					comprobarConsulta(sesion, variante, valores, desde, hasta, `n ${n}, de ${desde} a ${hasta}`);
				}
			}
		}
	});

	test(`${variante}: un cambio toca un solo resumen`, () => {
		for (let posicion = 0; posicion < 16; posicion++) {
			for (const valor of [-50, 3, 90]) {
				const sesion = nueva(variante);
				const antes = sesion.modelo.resumenes.map(r => r.v);
				sesion.ejecutar('cambiar', { valor, posicion });
				const distintos = sesion.modelo.resumenes.flatMap((r, b) => (r.v === antes[b] ? [] : [b]));
				assert.ok(distintos.every(b => b === Math.floor(posicion / 4)));
			}
		}
	});
}

test('mínimo: solo se repasa el bloque cuando se va su menor valor', () => {
	const casos = [
		[[3, 5, 8, 9], 1, 1, 'minimo.gana'],
		[[3, 5, 8, 9], 6, 1, 'minimo.sigue'],
		[[3, 5, 8, 9], 3, 1, 'minimo.sigue'],
		[[3, 5, 8, 9], 2, 0, 'minimo.gana'],
		[[3, 5, 8, 9], 7, 0, 'minimo.recalculado'],
		[[3, 3, 8, 9], 7, 0, 'minimo.repetido'],
		[[3, 5, 8], 9, 2, 'minimo.unico'],
		[[3, 5, 8], 1, 2, 'minimo.unico']
	];
	for (const [valores, valor, posicion, ultima] of casos) {
		const sesion = nueva('minimo', valores);
		sesion.ejecutar('cambiar', { valor, posicion });
		assert.equal(claves(sesion).at(-1), ultima);
		assert.equal(claves(sesion).includes('minimo.repasa'), ['minimo.recalculado', 'minimo.repetido'].includes(ultima));
	}
});

test('el resumen está mal solo entre el cambio y su corrección', () => {
	const sesion = nueva('suma');
	sesion.ejecutar('cambiar', { valor: 40, posicion: 3 });
	assert.deepEqual(sesion.traza.map(c => c.reglas.every(r => r.cumple)), [false, true]);
});

test('no se pregunta cuando dos opciones acertarían', () => {
	const conPregunta = sesion => sesion.traza.filter(c => c.respuesta !== undefined).map(c => c.clave);
	const minimo = nueva('minimo', [3, 3, 8, 9]);
	minimo.ejecutar('cambiar', { valor: 7, posicion: 0 });
	assert.deepEqual(conPregunta(minimo), []);
	const deUno = nueva('minimo', [3, 5, 8]);
	deUno.ejecutar('cambiar', { valor: 1, posicion: 2 });
	assert.deepEqual(conPregunta(deUno), []);
	const tramo = nueva('minimo');
	// El 2 de la posición 14 es el resumen del bloque 3 y cae dentro del tramo.
	tramo.ejecutar('consultar', { desde: 2, hasta: 14 });
	assert.deepEqual(conPregunta(tramo), ['minimo.entero']);
	tramo.ejecutar('consultar', { desde: 2, hasta: 13 });
	assert.deepEqual(conPregunta(tramo), ['minimo.entero', 'minimo.sueltos']);
});
