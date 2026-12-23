import test from 'node:test';
import assert from 'node:assert/strict';
import peso from '../../sitio/app/estructuras/equilibrados/arbol-peso/index.js';
import { ArbolPeso } from '../../sitio/app/estructuras/equilibrados/arbol-peso/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: el algoritmo recursivo de Hirai y Yamamoto, sin enlace al padre ----

const tam = n => (n ? 1 + tam(n.izq) + tam(n.der) : 0);
const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);
const crear = (v, izq = null, der = null) => ({ v, izq, der });

function conParametros(delta, gamma) {
	const equilibradas = (a, b) => delta * (tam(a) + 1) >= tam(b) + 1;
	const unGiro = (dentro, fuera) => tam(dentro) + 1 < gamma * (tam(fuera) + 1);

	function equilibrar({ v, izq, der }) {
		if (!equilibradas(izq, der)) {
			if (unGiro(der.izq, der.der) || !der.izq) {
				return crear(der.v, crear(v, izq, der.izq), der.der);
			}
			return crear(der.izq.v, crear(v, izq, der.izq.izq), crear(der.v, der.izq.der, der.der));
		}
		if (!equilibradas(der, izq)) {
			if (unGiro(izq.der, izq.izq) || !izq.der) {
				return crear(izq.v, izq.izq, crear(v, izq.der, der));
			}
			return crear(izq.der.v, crear(izq.v, izq.izq, izq.der.izq), crear(v, izq.der.der, der));
		}
		return crear(v, izq, der);
	}

	function meter(n, v) {
		if (!n) {
			return crear(v);
		}
		return equilibrar(v < n.v ? crear(n.v, meter(n.izq, v), n.der) : crear(n.v, n.izq, meter(n.der, v)));
	}

	/** Quita el último de un lado: devuelve su valor y lo que queda. */
	function sacarExtremo(n, lado) {
		if (!n[lado]) {
			return [n.v, n.izq || n.der];
		}
		const [v, resto] = sacarExtremo(n[lado], lado);
		return [v, equilibrar({ ...n, [lado]: resto })];
	}

	function sacar(n, v) {
		if (n.v !== v) {
			return equilibrar(v < n.v ? { ...n, izq: sacar(n.izq, v) } : { ...n, der: sacar(n.der, v) });
		}
		if (!n.izq || !n.der) {
			return n.izq || n.der;
		}
		if (tam(n.izq) > tam(n.der)) {
			const [relevo, izq] = sacarExtremo(n.izq, 'der');
			return crear(relevo, izq, n.der);
		}
		const [relevo, der] = sacarExtremo(n.der, 'izq');
		return crear(relevo, n.izq, der);
	}

	const cumple = n => !n || (equilibradas(n.izq, n.der) && equilibradas(n.der, n.izq) && cumple(n.izq) && cumple(n.der));
	return { meter, sacar, cumple };
}

const { meter, sacar, cumple } = conParametros(3, 2);

// ---- Ayudas ----------------------------------------------------------------------

const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);
const clavesDe = sesion => sesion.traza.map(c => c.clave);
const cuantos = (claves, prefijo) => claves.filter(c => c.startsWith(prefijo)).length;

function revisarAnotado(n, padre, contexto) {
	if (n) {
		assert.equal(n.tam, tam(n), `${contexto}: tamaño de ${n.v}`);
		assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
		revisarAnotado(n.izq, n, contexto);
		revisarAnotado(n.der, n, contexto);
	}
}

function sesionCon(valores) {
	const sesion = new Sesion(peso);
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

/** Todos los árboles equilibrados con n nodos, con valores 10, 20, 30... */
function todosLosArboles(n, desde = 1) {
	if (n === 0) {
		return [null];
	}
	const arboles = [];
	for (let izq = 0; izq < n; izq++) {
		const der = n - 1 - izq;
		if (3 * (izq + 1) >= der + 1 && 3 * (der + 1) >= izq + 1) {
			for (const i of todosLosArboles(izq, desde)) {
				for (const d of todosLosArboles(der, desde + izq + 1)) {
					arboles.push(crear(10 * (desde + izq), i, d));
				}
			}
		}
	}
	return arboles;
}

/** Un modelo con esa forma exacta, sin pasar por las inserciones. */
function modeloCon(arbol) {
	const m = new ArbolPeso();
	m.crear();
	const montar = (n, padre) => {
		if (!n) {
			return null;
		}
		const nodo = m.nodo(n.v, { tam: tam(n) });
		nodo.padre = padre;
		nodo.izq = montar(n.izq, nodo);
		nodo.der = montar(n.der, nodo);
		return nodo;
	};
	m.raiz = montar(arbol, null);
	m.tamano = tam(arbol);
	return m;
}

// ---- Pruebas ---------------------------------------------------------------------

test('queda exactamente el mismo árbol que con el algoritmo del artículo', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		let esperado = null;
		let valores = [];
		alAzar(peso, 'clasico', { semilla, operaciones: 90, revisar(sesion, contexto, nombre, { valor, puesto } = {}) {
			const { traza, modelo } = sesion;
			if (nombre === 'insertar' && traza[0].clave !== 'lleno') {
				esperado = meter(esperado, valor);
				valores.push(valor);
			}
			if (nombre === 'eliminar' && valores.includes(valor)) {
				esperado = sacar(esperado, valor);
				valores.splice(valores.indexOf(valor), 1);
			}
			if (nombre === 'vaciar') {
				esperado = null;
				valores = [];
			}
			valores.sort((a, b) => a - b);
			const ultimo = traza.at(-1);
			if (nombre === 'buscar' && valores.length > 0) {
				assert.equal(ultimo.clave, valores.includes(valor) ? 'buscar.si' : 'buscar.no', contexto);
			}
			if (nombre === 'porPuesto') {
				const quien = ultimo.clave === 'puesto.es' ? Number(ultimo.datos.nodo.texto.replace('−', '-')) : undefined;
				assert.equal(quien, valores[puesto - 1], `${contexto}: puesto ${puesto}`);
			}
			assert.deepEqual(modelo.valores(), valores, contexto);
			assert.equal(modelo.tamano, valores.length, contexto);
			assert.deepEqual(forma(modelo.raiz), forma(esperado), contexto);
			revisarAnotado(modelo.raiz, null, contexto);
			assert.ok(cumple(modelo.raiz), `${contexto}: desequilibrado`);
			assert.ok(altura(modelo.raiz) <= Math.log(valores.length + 1) / Math.log(4 / 3) + 1e-9, `${contexto}: demasiado alto`);
			const giros = cuantos(clavesDe(sesion), 'giro.');
			assert.equal(ultimo.cuenta.rotaciones || 0, giros, `${contexto}: cada giro se cuenta una vez`);
			assert.equal(giros, cuantos(clavesDe(sesion), 'caso.uno') + 2 * cuantos(clavesDe(sesion), 'caso.dos'), contexto);
		} });
	}
});

test('desde cualquier árbol equilibrado de hasta 9 nodos, insertar o eliminar cualquier valor lo deja equilibrado', () => {
	let revisados = 0;
	const revisar = (m, contexto) => {
		assert.ok(cumple(m.raiz), contexto);
		revisarAnotado(m.raiz, null, contexto);
		revisados++;
	};
	for (let n = 1; n <= 9; n++) {
		for (const arbol of todosLosArboles(n)) {
			for (let hueco = 0; hueco <= n; hueco++) {
				const m = modeloCon(arbol);
				m.insertar({ valor: 10 * hueco + 5 });
				revisar(m, `${JSON.stringify(forma(arbol))} + ${10 * hueco + 5}`);
			}
			for (let k = 1; k <= n; k++) {
				const m = modeloCon(arbol);
				m.eliminar({ valor: 10 * k });
				revisar(m, `${JSON.stringify(forma(arbol))} − ${10 * k}`);
			}
		}
	}
	assert.ok(revisados > 5000, `solo se han revisado ${revisados}`);
});

test('el arreglo deja la rama equilibrada en el mismo paso en que lo dice', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(peso, 'clasico', { semilla: semilla + 300, operaciones: 80, revisar(sesion, contexto) {
			for (const { clave, datos } of sesion.traza) {
				const [izq, der] = [Number(datos.izq?.texto), Number(datos.der?.texto)];
				if (/^(revisar\.(sigue|raiz)|arreglado)/.test(clave)) {
					assert.ok(izq <= 3 * der && der <= 3 * izq, `${contexto}, ${clave}: ${izq} y ${der}`);
					assert.equal(Number(datos.tam.texto) + 1, izq + der, `${contexto}, ${clave}`);
				}
				if (clave.startsWith('revisar.rompe')) {
					assert.ok(clave.endsWith('izq') ? izq > 3 * der : der > 3 * izq, `${contexto}, ${clave}: ${izq} y ${der}`);
				}
				if (clave.startsWith('caso.')) {
					const [dentro, fuera] = [Number(datos.dentro.texto), Number(datos.fuera.texto)];
					assert.equal(clave === 'caso.uno', dentro < 2 * fuera, `${contexto}: dentro ${dentro}, fuera ${fuera}`);
				}
			}
		} });
	}
});

test('insertar y eliminar revisan siempre todo el camino hasta la raíz', () => {
	const sesion = sesionCon([20, 65, 5, 10, 75, 30, 95, 90, 45, 35, 70, 50]);
	assert.equal(cuantos(clavesDe(sesion), 'caso.uno'), 2, 'una sola inserción con dos arreglos');
	assert.equal(clavesDe(sesion).at(-1), 'arreglado.raiz');
});

test('decide por peso y no por altura: ni gira cuando un AVL, ni deja de girar', () => {
	const fila = sesionCon([1, 2, 3]);
	assert.equal(altura(fila.modelo.raiz), 3, 'tres en fila se admiten');
	fila.ejecutar('insertar', { valor: 4 });
	assert.deepEqual(forma(fila.modelo.raiz), [2, [1, null, null], [3, null, [4, null, null]]]);

	const ancho = sesionCon([25, 15, 65, 10, 20, 45, 85, 5, 35, 55, 75, 95, 30, 40, 50, 60, 70, 80, 90]);
	const { raiz } = ancho.modelo;
	assert.equal(raiz.v, 25);
	// El 99 cae junto al 90, así que las alturas no cambian al insertarlo.
	assert.deepEqual([altura(raiz.izq), altura(raiz.der)], [3, 4], 'las ramas se llevan un solo nivel');
	ancho.ejecutar('insertar', { valor: 99 });
	assert.equal(ancho.traza.find(c => c.clave === 'revisar.rompe.der').datos.nodo.texto, '25');
	assert.equal(ancho.modelo.raiz.v, 65);
});

test('de los números enteros, el triple y el doble son los únicos que funcionan', () => {
	/** ¿Hay algún tamaño de las ramas con el que el arreglo no deje las cosas en su sitio? */
	const falla = (delta, gamma) => {
		const bien = (a, b) => delta * (a + 1) >= b + 1 && delta * (b + 1) >= a + 1;
		for (let i = 0; i < 12 ** 4; i++) {
			// Tamaños: la rama ligera, las dos mitades de la de dentro y la de fuera.
			const [ligera, a, b, fuera] = [i, i / 12, i / 144, i / 1728].map(x => Math.floor(x) % 12);
			const dentro = a + b + 1;
			const pesada = dentro + fuera + 1;
			const eraPosible = bien(ligera, pesada - 1) || bien(ligera + 1, pesada);
			if (!bien(a, b) || !bien(dentro, fuera) || !eraPosible || delta * (ligera + 1) >= pesada + 1) {
				continue;
			}
			const arreglado = dentro + 1 < gamma * (fuera + 1)
				? bien(ligera, dentro) && bien(ligera + dentro + 1, fuera)
				: bien(ligera, a) && bien(b, fuera) && bien(ligera + a + 1, b + fuera + 1);
			if (!arreglado) {
				return true;
			}
		}
		return false;
	};
	for (let delta = 2; delta <= 7; delta++) {
		for (let gamma = 1; gamma <= 6; gamma++) {
			assert.equal(falla(delta, gamma), !(delta === 3 && gamma === 2), `con ${delta} y ${gamma}`);
		}
	}
});

test('los repetidos se eliminan de uno en uno hasta vaciar el árbol', () => {
	const sesion = sesionCon([7, 7, 7, 7, 7, 7, 7]);
	for (let quedan = 6; quedan >= 0; quedan--) {
		sesion.ejecutar('eliminar', { valor: 7 });
		assert.deepEqual(sesion.modelo.valores(), Array(quedan).fill(7));
		assert.ok(cumple(sesion.modelo.raiz));
	}
	sesion.ejecutar('eliminar', { valor: 7 });
	assert.deepEqual(clavesDe(sesion), ['vacio']);
});
