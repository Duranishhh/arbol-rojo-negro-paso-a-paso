import test from 'node:test';
import assert from 'node:assert/strict';
import wavelet from '../../sitio/app/estructuras/rangos/arbol-wavelet/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es un arreglo normal: para saber quién ocupa un lugar se ordena el
// tramo, y para contar los menores se recorre entero.

const SEMILLAS = 25;

const numeroDe = dato => Number(dato.texto.replace('−', '-'));
const tramoDe = (valores, { desde, hasta }) => valores.slice(Math.min(desde, hasta), Math.max(desde, hasta) + 1);
const enOrden = valores => [...valores].sort((a, b) => a - b);

const con = valores => {
	const sesion = new Sesion(wavelet, { variante: 'basica' });
	sesion.ejecutar('construir', { valores });
	return sesion;
};

/** La respuesta que da el último paso tiene que ser la de la referencia. */
function revisarRespuesta(sesion, nombre, args, valores, contexto) {
	const { clave, datos } = sesion.traza.at(-1);
	const tramo = tramoDe(valores, args);
	if (nombre === 'kesimo') {
		assert.equal(clave, args.k > tramo.length ? 'kesimo.pasa' : 'kesimo.hoja', contexto);
		if (args.k <= tramo.length) {
			assert.equal(numeroDe(datos.valor), enOrden(tramo)[args.k - 1], contexto);
		}
	}
	if (nombre === 'menores') {
		assert.equal(numeroDe(datos.total), tramo.filter(v => v < args.valor).length, contexto);
	}
	if (nombre === 'leer') {
		assert.equal(numeroDe(datos.valor), valores[args.posicion], contexto);
	}
}

/** Cada nodo reparte sus valores distintos en mitades y conserva el orden del arreglo. */
function revisarArbol(m, valores, contexto) {
	const revisar = (n, suyos) => {
		assert.deepEqual(n.datos.map(d => d.v), suyos, contexto);
		const distintos = enOrden(new Set(suyos));
		if (distintos.length === 1) {
			assert.deepEqual([n.bits, n.izq, n.der], [null, null, null], contexto);
			return 0;
		}
		const pequenos = distintos.slice(0, Math.ceil(distintos.length / 2));
		assert.deepEqual(n.bits, suyos.map(v => (pequenos.includes(v) ? 0 : 1)), contexto);
		return 1 + Math.max(revisar(n.izq, suyos.filter(v => pequenos.includes(v))), revisar(n.der, suyos.filter(v => !pequenos.includes(v))));
	};
	const altura = revisar(m.raiz, valores);
	assert.equal(altura, Math.ceil(Math.log2(new Set(valores).size)), `${contexto}: altura`);
	assert.ok(m.completo().every(n => n.visible && n.partido), `${contexto}: queda algo por enseñar`);
}

test('todo sale igual que ordenando y recorriendo el arreglo', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let valores = null;
		alAzar(wavelet, 'basica', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			valores ??= new Sesion(wavelet, { variante: 'basica', parametros: sesion.parametros }).modelo.valores();
			if (nombre === 'construir') {
				valores = [...args.valores];
			}
			revisarRespuesta(sesion, nombre, args, valores, contexto);
			revisarArbol(sesion.modelo, valores, contexto);
		} });
	}
});

test('todos los tramos, lugares y valores, con varios tamaños y repetidos', () => {
	for (const n of [1, 2, 3, 5, 7, 10]) {
		for (const distintos of [2, 11]) {
			const valores = Array.from({ length: n }, (_, i) => ((i * 7 + 3) % distintos) - 4);
			const sesion = con(valores);
			const niveles = Math.ceil(Math.log2(new Set(valores).size)) + 1;
			const probar = (nombre, args) => {
				sesion.ejecutar(nombre, args);
				revisarRespuesta(sesion, nombre, args, valores, `${valores}: ${nombre} ${JSON.stringify(args)}`);
				assert.ok(sesion.traza.at(-1).cuenta.visitas <= niveles, 'se visita un nodo por nivel como mucho');
			};
			for (let desde = 0; desde < n; desde++) {
				probar('leer', { posicion: desde });
				for (let hasta = desde; hasta < n; hasta++) {
					Array.from({ length: hasta - desde + 2 }, (_, i) => probar('kesimo', { desde, hasta, k: i + 1 }));
					[-5, -4, -3, 0, 3, 7].forEach(valor => probar('menores', { desde, hasta, valor }));
				}
			}
		}
	}
});

test('al bajar, el tramo contiene en cada nodo justo los valores que le tocan', () => {
	const valores = [5, 2, 7, 1, 4, 8, 2, 6];
	const { modelo } = con(valores);
	for (let desde = 0; desde < valores.length; desde++) {
		for (let hasta = desde; hasta < valores.length; hasta++) {
			for (const bit of [0, 1]) {
				modelo.recoger();
				modelo.entrar(modelo.raiz, desde, hasta);
				modelo.bajar(bit);
				const { nodo, desde: a, hasta: b } = modelo.actual();
				const esperado = tramoDe(valores, { desde, hasta }).filter(v => (v > 5 ? 1 : 0) === bit);
				assert.deepEqual(nodo.datos.slice(a, b + 1).map(d => d.v), esperado, `de ${desde} a ${hasta}, bit ${bit}`);
			}
		}
	}
	modelo.recoger();
});

test('con un solo valor distinto el árbol es una hoja y se contesta sin bajar', () => {
	const sesion = con([7, 7, 7]);
	assert.deepEqual(sesion.traza.map(c => c.clave), ['construir.unico']);
	sesion.ejecutar('kesimo', { desde: 0, hasta: 2, k: 2 });
	assert.deepEqual(sesion.traza.map(c => c.clave), ['kesimo.unico', 'kesimo.hoja']);
});

test('la hoja señala al que ocupa de verdad el lugar, también entre iguales', () => {
	const sesion = con([4, 9, 4, 2, 9]);
	sesion.ejecutar('kesimo', { desde: 0, hasta: 4, k: 5 });
	const hoja = sesion.modelo.completo().find(n => !n.izq && n.alfabeto[0] === 9);
	assert.equal(sesion.traza.at(-1).datos.valor.id, hoja.datos[1].id);
});

test('si en el tramo solo hay ceros o solo unos, se dice y se acaba si no queda nada', () => {
	const sesion = con([1, 2, 7, 8]);
	const claves = (desde, hasta, valor) => {
		sesion.ejecutar('menores', { desde, hasta, valor });
		return sesion.traza.map(c => c.clave);
	};
	assert.deepEqual(claves(0, 1, 5), ['menores.pide', 'menores.soloCeros', 'menores.vacio']);
	assert.deepEqual(claves(2, 3, 2), ['menores.pide', 'menores.soloUnos', 'menores.vacio']);
});

test('la opción correcta al traducir una posición es la posición nueva', () => {
	const sesion = con([5, 2, 7, 1, 4, 8, 2, 6]);
	sesion.ejecutar('leer', { posicion: 7 });
	const preguntas = sesion.traza.filter(c => c.respuesta);
	assert.equal(preguntas.length, 3);
	preguntas.forEach(({ respuesta, datos }) => {
		assert.equal(respuesta.opciones[respuesta.correcta], `En la ${datos.antes.texto}`);
		assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length);
	});
});
