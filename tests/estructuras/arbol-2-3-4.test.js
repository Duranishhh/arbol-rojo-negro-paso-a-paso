import test from 'node:test';
import assert from 'node:assert/strict';
import arbol234 from '../../sitio/app/estructuras/multicamino/arbol-2-3-4/index.js';
import { MAXIMO_CLAVES } from '../../sitio/app/estructuras/multicamino/arbol-2-3-4/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = Array.from({ length: 25 }, (_, i) => i + 1);
const VARIANTES = ['ascendente', 'descendente'];

const sesionCon = (variante, valores = []) => {
	const sesion = new Sesion(arbol234, { variante });
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
};
const pasosDe = sesion => sesion.traza.map(c => c.clave);
const ordenados = valores => [...valores].sort((a, b) => a - b);
const barajar = (azar, lista) => lista.map(v => [azar.real(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** El árbol como listas anidadas: [claves, hijos]. */
const forma = nodo => nodo && [nodo.claves.map(c => c.v), nodo.hijos.map(forma)];
const hoja = (...claves) => [claves, []];

/** Comprueba un árbol 2-3-4 mirándolo desde cero. Devuelve su altura. */
function revisarArbol([claves, hijos], contexto, desde = -Infinity, hasta = Infinity) {
	assert.ok(claves.length >= 1 && claves.length <= 3, `${contexto}: un nodo tiene ${claves.length} claves`);
	const cotas = [desde, ...claves, hasta];
	cotas.slice(1).forEach((c, i) => assert.ok(cotas[i] < c, `${contexto}: ${c} está fuera de sitio`));
	if (hijos.length === 0) {
		return 1;
	}
	assert.equal(hijos.length, claves.length + 1, contexto);
	const alturas = new Set(hijos.map((h, i) => revisarArbol(h, contexto, cotas[i], cotas[i + 1])));
	assert.equal(alturas.size, 1, `${contexto}: hay hojas a distinto nivel`);
	return 1 + [...alturas][0];
}

/** Comprueba un rojo-negro. Devuelve cuántos negros hay en cada camino. */
function revisarRojoNegro(n, contexto) {
	if (!n) {
		return 0;
	}
	assert.ok(!(n.rojo && (n.izq?.rojo || n.der?.rojo)), `${contexto}: dos rojos seguidos en ${n.v}`);
	const [izq, der] = [revisarRojoNegro(n.izq, contexto), revisarRojoNegro(n.der, contexto)];
	assert.equal(izq, der, `${contexto}: los caminos bajo ${n.v} no tienen los mismos negros`);
	return izq + (n.rojo ? 0 : 1);
}

const enOrden = n => (n ? [...enOrden(n.izq), n.v, ...enOrden(n.der)] : []);

// ---- Los dos algoritmos, escritos aparte sobre listas ---------------------------

const ramaDe = (claves, valor) => claves.filter(c => c < valor).length;
const menorDe = ([claves, hijos]) => (hijos.length ? menorDe(hijos[0]) : claves[0]);
const mayorDe = ([claves, hijos]) => (hijos.length ? mayorDe(hijos.at(-1)) : claves.at(-1));

/** Parte por la clave k: [izquierda, clave, derecha]. */
const partirPor = ([claves, hijos], k) => [[claves.slice(0, k), hijos.slice(0, k + 1)], claves[k], [claves.slice(k + 1), hijos.slice(k + 1)]];

/** Une los hijos s y s + 1 con la clave que los separa. */
const unidos = ([claves, hijos], s) => {
	const [[c1, h1], [c2, h2]] = hijos.slice(s, s + 2);
	return [claves.toSpliced(s, 1), hijos.toSpliced(s, 2, [[...c1, claves[s], ...c2], [...h1, ...h2]])];
};

/** El hijo i recibe una clave de otro o se une con él, si tiene menos de las que hacen falta. */
function reponer([claves, hijos], i, minimo) {
	if (hijos[i][0].length >= minimo) {
		return [claves, hijos];
	}
	const [suyas, nietos] = hijos[i];
	if (hijos[i - 1]?.[0].length > 1) {
		const [c, h] = hijos[i - 1];
		return [claves.with(i - 1, c.at(-1)), hijos.toSpliced(i - 1, 2, [c.slice(0, -1), h.slice(0, -1)], [[claves[i - 1], ...suyas], [...h.slice(-1), ...nietos]])];
	}
	if (hijos[i + 1]?.[0].length > 1) {
		const [c, h] = hijos[i + 1];
		return [claves.with(i, c[0]), hijos.toSpliced(i, 2, [[...suyas, claves[i]], [...nietos, ...h.slice(0, 1)]], [c.slice(1), h.slice(1)])];
	}
	return unidos([claves, hijos], Math.max(0, i - 1));
}

/** Si la raíz se queda sin claves, vale su único hijo. */
const sinRaizVacia = ([claves, hijos]) => (claves.length ? [claves, hijos] : hijos[0] ?? null);

const referencia = {
	ascendente: {
		meter(arbol, valor) {
			/** Devuelve [nodo] o, si se ha partido, [izquierda, clave, derecha]. */
			const meterEn = ([claves, hijos], v) => {
				const i = ramaDe(claves, v);
				let nuevo = [claves.toSpliced(i, 0, v), hijos];
				if (hijos.length) {
					const [izq, sube, der] = meterEn(hijos[i], v);
					if (sube === undefined) {
						return [[claves, hijos.with(i, izq)]];
					}
					nuevo = [claves.toSpliced(i, 0, sube), hijos.toSpliced(i, 1, izq, der)];
				}
				// La del medio antes de llegar la nueva es la segunda de las tres que había.
				return nuevo[0].length < 4 ? [nuevo] : partirPor(nuevo, i <= 1 ? 2 : 1);
			};
			const [izq, sube, der] = meterEn(arbol, valor);
			return sube === undefined ? izq : [[sube], [izq, der]];
		},
		sacar(arbol, valor) {
			const sacarDe = ([claves, hijos], v) => {
				if (hijos.length === 0) {
					return hoja(...claves.filter(c => c !== v));
				}
				const k = claves.indexOf(v);
				if (k < 0) {
					const i = ramaDe(claves, v);
					return reponer([claves, hijos.with(i, sacarDe(hijos[i], v))], i, 1);
				}
				const relevo = menorDe(hijos[k + 1]);
				return reponer([claves.with(k, relevo), hijos.with(k + 1, sacarDe(hijos[k + 1], relevo))], k + 1, 1);
			};
			return sinRaizVacia(sacarDe(arbol, valor));
		}
	},
	descendente: {
		meter(arbol, valor) {
			const meterEn = ([claves, hijos]) => {
				if (claves.includes(valor)) {
					return [claves, hijos];
				}
				let i = ramaDe(claves, valor);
				if (hijos.length === 0) {
					return hoja(...claves.toSpliced(i, 0, valor));
				}
				if (hijos[i][0].length === 3) {
					const [izq, sube, der] = partirPor(hijos[i], 1);
					[claves, hijos] = [claves.toSpliced(i, 0, sube), hijos.toSpliced(i, 1, izq, der)];
					if (valor === sube) {
						return [claves, hijos];
					}
					i = ramaDe(claves, valor);
				}
				return [claves, hijos.with(i, meterEn(hijos[i]))];
			};
			if (arbol[0].length === 3) {
				const [izq, sube, der] = partirPor(arbol, 1);
				arbol = [[sube], [izq, der]];
			}
			return meterEn(arbol);
		},
		sacar(arbol, valor) {
			const sacarDe = ([claves, hijos], v) => {
				const k = claves.indexOf(v);
				if (hijos.length === 0) {
					return hoja(...claves.filter(c => c !== v));
				}
				if (k < 0) {
					const listo = reponer([claves, hijos], ramaDe(claves, v), 2);
					const i = ramaDe(listo[0], v);
					return [listo[0], listo[1].with(i, sacarDe(listo[1][i], v))];
				}
				if (hijos[k][0].length > 1) {
					const relevo = mayorDe(hijos[k]);
					return [claves.with(k, relevo), hijos.with(k, sacarDe(hijos[k], relevo))];
				}
				if (hijos[k + 1][0].length > 1) {
					const relevo = menorDe(hijos[k + 1]);
					return [claves.with(k, relevo), hijos.with(k + 1, sacarDe(hijos[k + 1], relevo))];
				}
				const [c, h] = unidos([claves, hijos], k);
				return [c, h.with(k, sacarDe(h[k], v))];
			};
			return sinRaizVacia(sacarDe(arbol, valor));
		}
	}
};

// ---- Un rojo-negro de libro, para comparar las inserciones ------------------------

/** Inserta como en los libros: tío rojo, cambio de colores; tío negro, uno o dos giros. */
function insertarRojoNegro(arbol, v) {
	const nuevo = { v, rojo: true, izq: null, der: null, padre: null };
	let lado;
	for (let n = arbol.raiz; n; n = n[lado]) {
		nuevo.padre = n;
		lado = v < n.v ? 'izq' : 'der';
	}
	if (nuevo.padre) {
		nuevo.padre[lado] = nuevo;
	}
	else {
		arbol.raiz = nuevo;
	}
	const girar = (n, hacia) => {
		const otro = hacia === 'izq' ? 'der' : 'izq';
		const sube = n[otro];
		n[otro] = sube[hacia];
		if (n[otro]) {
			n[otro].padre = n;
		}
		sube.padre = n.padre;
		if (n.padre) {
			n.padre[n.padre.izq === n ? 'izq' : 'der'] = sube;
		}
		else {
			arbol.raiz = sube;
		}
		sube[hacia] = n;
		n.padre = sube;
	};
	for (let n = nuevo; n.padre?.rojo;) {
		const abuelo = n.padre.padre;
		const mismo = abuelo.izq === n.padre ? 'izq' : 'der';
		const otro = mismo === 'izq' ? 'der' : 'izq';
		if (abuelo[otro]?.rojo) {
			n.padre.rojo = abuelo[otro].rojo = false;
			abuelo.rojo = true;
			n = abuelo;
			continue;
		}
		if (n.padre[otro] === n) {
			n = n.padre;
			girar(n, mismo);
		}
		n.padre.rojo = false;
		abuelo.rojo = true;
		girar(abuelo, otro);
	}
	arbol.raiz.rojo = false;
}

const formaRojoNegro = n => n && [n.v, Boolean(n.rojo), formaRojoNegro(n.izq), formaRojoNegro(n.der)];

// ---- Pruebas ----------------------------------------------------------------------

test('se comporta como un conjunto, tiene la forma de los libros y nunca se tuerce', () => {
	const vistos = new Set();
	for (const variante of VARIANTES) {
		for (const semilla of SEMILLAS) {
			const esperado = new Set();
			let arbol = null;
			let altura = 0;
			alAzar(arbol234, variante, { semilla, operaciones: 100, revisar(sesion, donde, nombre, { valor }) {
				const contexto = `${variante}, ${donde}`;
				const { modelo, traza } = sesion;
				const pasos = pasosDe(sesion);
				pasos.forEach(p => vistos.add(p));
				const estaba = esperado.has(valor);
				const { meter, sacar } = referencia[variante];
				if (nombre === 'insertar') {
					const cabia = esperado.size < MAXIMO_CLAVES;
					assert.equal(pasos.at(-1) === 'lleno', !cabia, contexto);
					assert.equal(pasos.at(-1).endsWith('.repetida'), estaba && cabia, contexto);
					if (cabia && (!estaba || variante === 'descendente')) {
						esperado.add(valor);
						arbol = arbol ? meter(arbol, valor) : hoja(valor);
					}
				}
				if (nombre === 'eliminar' && arbol && (estaba || variante === 'descendente')) {
					esperado.delete(valor);
					arbol = sacar(arbol, valor);
				}
				if (nombre === 'vaciar') {
					esperado.clear();
					arbol = null;
				}
				if (nombre === 'buscar') {
					assert.equal(pasos.at(-1), estaba ? 'buscar.si' : esperado.size ? 'buscar.no' : 'vacio', contexto);
				}
				if (nombre === 'recorrer' && esperado.size) {
					const salida = [...traza.at(-1).figura.piezas.values()].filter(p => p.clave.startsWith('salida/sd')).map(p => Number(p.texto));
					assert.deepEqual(salida, ordenados(esperado), contexto);
				}
				assert.deepEqual(modelo.valores(), ordenados(esperado), contexto);
				assert.deepEqual(forma(modelo.raiz), arbol, contexto);

				const ahora = arbol ? revisarArbol(forma(modelo.raiz), contexto) : 0;
				assert.equal(ahora, modelo.altura(), contexto);
				modelo.nodos().forEach(n => n.hijos.forEach(h => assert.equal(h.padre, n, `${contexto}: un hijo no conoce a su padre`)));
				assert.equal(modelo.raiz?.padre ?? null, null, contexto);

				// El rojo-negro equivalente tiene las mismas claves y tantos negros por camino como niveles hay aquí.
				const rojoNegro = modelo.rojoNegro();
				assert.deepEqual(enOrden(rojoNegro), ordenados(esperado), contexto);
				assert.equal(revisarRojoNegro(rojoNegro, contexto), ahora, contexto);

				// Los niveles solo aparecen y desaparecen por la raíz.
				if (nombre === 'insertar') {
					assert.equal(ahora - altura, pasos.includes('dividir.raiz') || pasos.includes('insertar.primera') ? 1 : 0, contexto);
				}
				if (nombre === 'eliminar') {
					const pierde = ['raiz.fuera', 'eliminar.vacio', 'refuerzo.uneRaiz', 'juntar.uneRaiz'].some(p => pasos.includes(p));
					assert.equal(altura - ahora, pierde ? 1 : 0, contexto);
				}
				altura = ahora;
			} });
		}
	}
	const faltan = Object.keys(arbol234.textos).filter(c => c !== 'lleno' && !vistos.has(c));
	assert.deepEqual(faltan, [], 'el azar no ha llegado a todos los casos');
});

test('de arriba abajo no se rompe ninguna regla en ningún paso', () => {
	for (const semilla of SEMILLAS) {
		alAzar(arbol234, 'descendente', { semilla: semilla + 200, operaciones: 80, revisar({ traza }, contexto) {
			traza.forEach(({ clave, reglas }) => assert.ok(reglas.every(r => r.cumple), `${contexto}, ${clave}`));
		} });
	}
});

test('un árbol lleno se vacía clave a clave, en cualquier orden', () => {
	for (const variante of VARIANTES) {
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 53);
			const valores = barajar(azar, Array.from({ length: MAXIMO_CLAVES }, (_, i) => i * 3 - 20));
			const sesion = sesionCon(variante, valores);
			sesion.ejecutar('insertar', { valor: 500 });
			assert.deepEqual(pasosDe(sesion), ['lleno']);
			const quedan = new Set(valores);
			for (const valor of barajar(azar, valores)) {
				sesion.ejecutar('eliminar', { valor });
				quedan.delete(valor);
				const contexto = `${variante}, semilla ${semilla}, al eliminar ${valor}`;
				assert.deepEqual(sesion.modelo.valores(), ordenados(quedan), contexto);
				if (quedan.size) {
					revisarArbol(forma(sesion.modelo.raiz), contexto);
				}
			}
			assert.equal(sesion.modelo.raiz, null);
		}
	}
});

test('insertando de abajo arriba, el rojo-negro equivalente es el de los libros', () => {
	for (const semilla of SEMILLAS) {
		const sesion = sesionCon('ascendente');
		const libro = { raiz: null };
		for (const valor of barajar(crearAzar(semilla * 31), Array.from({ length: MAXIMO_CLAVES }, (_, i) => i))) {
			sesion.ejecutar('insertar', { valor });
			insertarRojoNegro(libro, valor);
			assert.deepEqual(formaRojoNegro(sesion.modelo.rojoNegro()), formaRojoNegro(libro.raiz), `semilla ${semilla}, al insertar ${valor}`);
		}
	}
});

test('cada caso deja el árbol que toca', () => {
	const casos = [
		{ inicial: [10, 20, 30], accion: ['insertar', 40], variante: 'ascendente', pasos: ['insertar.desborda', 'dividir.raiz'], queda: [[20], [hoja(10), hoja(30, 40)]] },
		// Sube la que estaba en el medio, no la recién llegada.
		{ inicial: [10, 20, 30], accion: ['insertar', 15], variante: 'ascendente', pasos: ['dividir.hoja'], queda: [[20], [hoja(10, 15), hoja(30)]] },
		// El ejemplo de los libros: el nodo 22 · 24 · 29 está lleno y se parte al bajar.
		{ inicial: [5, 10, 15, 20, 22, 24, 29], accion: ['insertar', 25], variante: 'descendente', pasos: ['abajo.lleno', 'abajo.sube', 'abajo.mitadDer', 'abajo.entra'], queda: [[10, 20, 24], [hoja(5), hoja(15), hoja(22), hoja(25, 29)]] },
		// Las mismas claves dan árboles distintos.
		{ inicial: [10, 20, 30, 40, 50, 60, 70, 80], accion: ['insertar', 90], variante: 'ascendente', pasos: ['insertar.cabe'], queda: [[20, 40, 60], [hoja(10), hoja(30), hoja(50), hoja(70, 80, 90)]] },
		{ inicial: [10, 20, 30, 40, 50, 60, 70, 80], accion: ['insertar', 90], variante: 'descendente', pasos: ['abajo.raizLlena', 'dividir.raiz'], queda: [[40], [[[20], [hoja(10), hoja(30)]], [[60], [hoja(50), hoja(70, 80, 90)]]]] },
		// La clave que sube es justo la que se quería insertar.
		{ inicial: [10, 20, 30], accion: ['insertar', 20], variante: 'descendente', pasos: ['dividir.raiz', 'abajo.repetida'], queda: [[20], [hoja(10), hoja(30)]] },
		{ inicial: [10, 20, 30, 40], accion: ['eliminar', 20], variante: 'descendente', pasos: ['siguiente.ver', 'abajo.releva'], queda: [[30], [hoja(10), hoja(40)]] },
		{ inicial: [20, 10, 30, 5], accion: ['eliminar', 20], variante: 'descendente', pasos: ['anterior.ver', 'abajo.releva'], queda: [[10], [hoja(5), hoja(30)]] }
	];
	for (const { inicial, accion: [nombre, valor], variante, pasos, queda } of casos) {
		const sesion = sesionCon(variante, inicial);
		sesion.ejecutar(nombre, { valor });
		const contexto = `${variante}: ${inicial.join(' ')}, ${nombre} ${valor}`;
		assert.deepEqual(pasos.filter(p => !pasosDe(sesion).includes(p)), [], contexto);
		assert.deepEqual(forma(sesion.modelo.raiz), queda, contexto);
	}
});

test('lo que se dice del rojo-negro coincide con lo que le pasa', () => {
	const vigilar = ({ modelo }, contexto) => assert.ok(!modelo.cambio?.mal, `${contexto}: al terminar no puede quedar nada mal`);
	for (const variante of VARIANTES) {
		for (const semilla of SEMILLAS) {
			alAzar(arbol234, variante, { semilla: semilla + 300, operaciones: 50, revisar: vigilar });
		}
	}
	const textoTras = (valores, valor) => sesionCon('ascendente', [...valores, valor]).modelo.cambio.texto;
	assert.equal(textoTras([], 20), 'La raíz siempre es negra.');
	assert.equal(textoTras([20], 10), '10 cuelga en rojo de un negro. No hay nada que arreglar.');
	assert.equal(textoTras([20, 10], 5), '5 entra en rojo y hay un giro.');
	assert.equal(textoTras([20, 10], 15), '15 entra en rojo y hay dos giros.');
});

test('en cada paso están todas las claves, una sola vez y con la misma identidad', () => {
	for (const variante of VARIANTES) {
		for (const semilla of SEMILLAS) {
			const ids = new Map();
			alAzar(arbol234, variante, { semilla: semilla + 100, operaciones: 60, revisar({ modelo, traza }, contexto, nombre, { valor }) {
				const antes = new Map(ids);
				ids.clear();
				modelo.enOrden().forEach(c => ids.set(c.v, c.id));
				if (nombre !== 'insertar' && nombre !== 'eliminar') {
					return;
				}
				// A mitad de la operación solo puede faltar la clave que entra o la que sale.
				const deLaOperacion = [antes.get(valor), ids.get(valor)];
				const fijas = [...ids.values()].filter(id => !deLaOperacion.includes(id));
				for (const { clave, figura } of traza) {
					const dibujadas = [...figura.piezas.keys()].filter(k => /^d\d+$/.test(k) && !deLaOperacion.includes(k));
					assert.deepEqual(dibujadas.sort(), [...fijas].sort(), `${variante}, ${contexto}, ${clave}`);
				}
			} });
		}
	}
});
