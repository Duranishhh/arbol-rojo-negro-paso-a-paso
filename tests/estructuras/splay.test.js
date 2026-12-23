import test from 'node:test';
import assert from 'node:assert/strict';
import splay from '../../sitio/app/estructuras/equilibrados/splay/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: sin enlaces al padre ni giros. Se guarda el camino de bajada y se
// ---- reconstruye el árbol plegándolo de abajo arriba, con los dibujos del artículo.

const crear = (izq, v, der) => ({ izq, v, der });

/** Baja hasta v (o hasta el hueco, si nuevo) apuntando el camino recorrido. */
function bajar(raiz, v, nuevo = false) {
	const camino = [];
	let n = raiz;
	while (n && (nuevo || n.v !== v)) {
		const lado = v < n.v ? 'izq' : 'der';
		camino.push({ n, lado });
		n = n[lado];
	}
	return { camino, n };
}

function plegar({ izq, v, der }, camino) {
	const pila = [...camino];
	while (pila.length > 0) {
		const { n: p, lado } = pila.pop();
		const g = pila.pop();
		if (!g) {
			[izq, der] = lado === 'izq' ? [izq, crear(der, p.v, p.der)] : [crear(p.izq, p.v, izq), der];
		}
		else if (lado === 'izq' && g.lado === 'izq') {
			der = crear(der, p.v, crear(p.der, g.n.v, g.n.der));
		}
		else if (lado === 'der' && g.lado === 'der') {
			izq = crear(crear(g.n.izq, g.n.v, p.izq), p.v, izq);
		}
		else if (lado === 'der') {
			[izq, der] = [crear(p.izq, p.v, izq), crear(der, g.n.v, g.n.der)];
		}
		else {
			[izq, der] = [crear(g.n.izq, g.n.v, izq), crear(der, p.v, p.der)];
		}
	}
	return crear(izq, v, der);
}

function acceder(raiz, v) {
	const { camino, n } = bajar(raiz, v);
	return n ? plegar(n, camino) : plegar(camino.at(-1).n, camino.slice(0, -1));
}

const meter = (raiz, v) => plegar(crear(null, v, null), bajar(raiz, v, true).camino);

function sacar(raiz, v) {
	const arriba = acceder(raiz, v);
	if (arriba.v !== v) {
		return arriba;
	}
	if (!arriba.izq || !arriba.der) {
		return arriba.izq || arriba.der;
	}
	const { camino } = bajar(arriba.izq, Infinity);
	const izq = plegar(camino.at(-1).n, camino.slice(0, -1));
	return crear(izq.izq, izq.v, arriba.der);
}

// ---- Ayudas ----------------------------------------------------------------------

const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);
const contar = n => (n ? 1 + contar(n.izq) + contar(n.der) : 0);
/** Suma de los logaritmos de los tamaños: la «energía» con la que se demuestra el coste. */
const potencial = n => (n ? Math.log2(contar(n)) + potencial(n.izq) + potencial(n.der) : 0);
const clavesDe = sesion => sesion.traza.map(c => c.clave);

function revisarPadres(n, padre, contexto) {
	if (n) {
		assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
		revisarPadres(n.izq, n, contexto);
		revisarPadres(n.der, n, contexto);
	}
}

function sesionCon(valores) {
	const sesion = new Sesion(splay);
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

// ---- Pruebas ---------------------------------------------------------------------

test('queda exactamente el mismo árbol que con el algoritmo del artículo', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		let esperado = null;
		let valores = [];
		alAzar(splay, 'ascendente', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { valor } = {}) {
			const { modelo } = sesion;
			const claves = clavesDe(sesion);
			if (nombre === 'insertar' && claves[0] !== 'lleno') {
				esperado = meter(esperado, valor);
				valores.push(valor);
				assert.equal(modelo.raiz.v, valor, contexto);
			}
			if (nombre === 'buscar' && esperado) {
				esperado = acceder(esperado, valor);
				assert.equal(claves.some(c => c.startsWith('buscar.no')), !valores.includes(valor), contexto);
				assert.equal(modelo.raiz.v === valor, valores.includes(valor), contexto);
			}
			if (nombre === 'eliminar' && esperado) {
				esperado = sacar(esperado, valor);
				if (valores.includes(valor)) {
					valores.splice(valores.indexOf(valor), 1);
				}
			}
			if (nombre === 'vaciar') {
				esperado = null;
				valores = [];
			}
			valores.sort((a, b) => a - b);
			assert.deepEqual(modelo.valores(), valores, contexto);
			assert.equal(modelo.tamano, valores.length, contexto);
			assert.equal(modelo.suelto, null, contexto);
			assert.deepEqual(forma(modelo.raiz), forma(esperado), contexto);
			revisarPadres(modelo.raiz, null, contexto);
		} });
	}
});

test('el coste amortizado de cada búsqueda no pasa de 3 log n + 1 giros', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		let antes = 0;
		alAzar(splay, 'ascendente', { semilla: semilla + 100, operaciones: 80, revisar(sesion, contexto, nombre) {
			const { raiz, tamano } = sesion.modelo;
			const ahora = potencial(raiz);
			if (nombre === 'buscar' && raiz) {
				const giros = sesion.traza.at(-1).cuenta.rotaciones || 0;
				assert.ok(giros + ahora - antes <= 3 * Math.log2(tamano) + 1 + 1e-9, contexto);
			}
			antes = ahora;
		} });
	}
});

test('cada giro contado se ve, y el orden no se rompe en ningún paso', () => {
	const orden = splay.variantes.ascendente.reglas.findIndex(r => r.texto.startsWith('Leídos'));
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(splay, 'ascendente', { semilla: semilla + 200, revisar(sesion, contexto) {
			const claves = clavesDe(sesion);
			const cuantos = prefijo => claves.filter(c => c.startsWith(prefijo)).length;
			assert.equal(sesion.traza.at(-1).cuenta.rotaciones || 0, cuantos('giro.'), contexto);
			assert.equal(cuantos('giro.'), cuantos('caso.uno') + 2 * (cuantos('caso.linea') + cuantos('caso.codo')), contexto);
			sesion.traza.forEach(c => assert.ok(c.reglas[orden].cumple, `${contexto}, ${c.clave}`));
		} });
	}
});

test('los casos de tres nodos', () => {
	const cadena = sesionCon([1, 2, 3]);
	cadena.ejecutar('buscar', { valor: 1 });
	assert.ok(clavesDe(cadena).includes('caso.linea'));
	assert.deepEqual(forma(cadena.modelo.raiz), [1, null, [2, null, [3, null, null]]], 'en línea, el padre queda en medio');

	const codo = sesionCon([1, 3, 2]);
	assert.ok(clavesDe(codo).includes('caso.codo'));
	assert.deepEqual(forma(codo.modelo.raiz), [2, [1, null, null], [3, null, null]]);
});

test('recorrer una cadena hasta el fondo la acorta más o menos a la mitad', () => {
	const sesion = sesionCon(Array.from({ length: 31 }, (_, i) => i + 1));
	assert.equal(sesion.modelo.altura(), 31);
	sesion.ejecutar('buscar', { valor: 1 });
	assert.equal(sesion.modelo.altura(), 17);
});

test('con el padre del mismo valor no se pregunta quién sube', () => {
	const sesion = sesionCon([7, 7]);
	const caso = sesion.traza.find(c => c.clave === 'caso.uno');
	assert.ok(caso);
	assert.equal(caso.respuesta ?? null, null);
	const distintos = sesionCon([7, 8]).traza.find(c => c.clave === 'caso.uno');
	assert.equal(distintos.respuesta, 0);
});
