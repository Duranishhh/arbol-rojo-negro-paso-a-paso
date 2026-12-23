import test from 'node:test';
import assert from 'node:assert/strict';
import recorridos from '../../sitio/app/estructuras/arboles/recorridos/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';
import { enumerar } from '../../sitio/app/nucleo/textos.js';

// ---- Referencia: lo que dicen las definiciones, sin pilas ni colas ----------------

const preorden = n => (n ? [n.v, ...preorden(n.izq), ...preorden(n.der)] : []);
const inorden = n => (n ? [...inorden(n.izq), n.v, ...inorden(n.der)] : []);
const postorden = n => (n ? [...postorden(n.izq), ...postorden(n.der), n.v] : []);
const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);

/** Cada nivel es la lista de hijos del anterior. */
function niveles(raiz) {
	const filas = [];
	for (let fila = [raiz].filter(Boolean); fila.length; fila = fila.flatMap(n => [n.izq, n.der]).filter(Boolean)) {
		filas.push(fila.map(n => n.v));
	}
	return filas;
}

const REFERENCIA = { preorden, inorden, postorden, niveles: raiz => niveles(raiz).flat() };
const TAREAS = { preorden: ['visita', 'izq', 'der'], inorden: ['izq', 'visita', 'der'], postorden: ['izq', 'der', 'visita'] };
const SEMILLAS = 16;

const letras = datos => datos.map(d => d.v);
const clavesDe = sesion => sesion.traza.map(c => c.clave);
const piezas = (cuadro, tipo, prefijo) => [...cuadro.figura.piezas.values()].filter(p => p.tipo === tipo && p.clave.startsWith(prefijo));

/** Un árbol cualquiera hecho con las operaciones de la página. */
function sesionCon(variante, colgados) {
	const sesion = new Sesion(recorridos, { variante, parametros: { ejemplo: 'letras' } });
	sesion.ejecutar('quitar', { nodo: 'A' });
	colgados.forEach(([nombre, padre, lado]) => sesion.ejecutar('colgar', { nombre, padre, lado }));
	return sesion;
}

// ---- Pruebas ----------------------------------------------------------------------

for (const variante of Object.keys(REFERENCIA)) {
	test(`${variante}: sale lo que dice su definición, con y sin recursión`, () => {
		let recorridosHechos = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(recorridos, variante, { semilla, revisar({ modelo, traza }, contexto, nombre) {
				if (!['recorrer', 'conPila'].includes(nombre)) {
					assert.deepEqual(modelo.salida, [], `${contexto}: al retocar el árbol se borra la salida anterior`);
					return;
				}
				recorridosHechos++;
				assert.deepEqual(letras(modelo.salida), REFERENCIA[variante](modelo.raiz), contexto);
				assert.equal(traza.at(-1).cuenta.visitas || 0, modelo.salida.length, `${contexto}: una visita por nodo`);
				assert.equal((modelo.pila || modelo.cola).length, 0, `${contexto}: no queda nadie esperando`);
			} });
		}
		assert.ok(recorridosHechos > SEMILLAS * 4);
	});
}

test('la pila de llamadas llega justo a la altura del árbol y la propia no la supera', () => {
	for (const variante of Object.keys(TAREAS)) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(recorridos, variante, { semilla: semilla + 50, operaciones: 20, revisar({ modelo }, contexto, nombre) {
				if (nombre === 'recorrer') {
					assert.equal(modelo.maximo, altura(modelo.raiz), contexto);
				}
				if (nombre === 'conPila') {
					assert.ok(modelo.maximo <= altura(modelo.raiz), contexto);
				}
			} });
		}
	}
});

test('la cola guarda, al acabar cada nivel, justo el nivel siguiente', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(recorridos, 'niveles', { semilla: semilla + 100, operaciones: 20, revisar(sesion, contexto, nombre) {
			if (nombre !== 'recorrer' || !sesion.modelo.raiz) {
				return;
			}
			const filas = niveles(sesion.modelo.raiz);
			const cambios = sesion.traza.filter(c => c.clave === 'niv.nivel');
			assert.deepEqual(cambios.map(c => [c.datos.nivel.texto, c.datos.cola.texto]), filas.slice(1).map((f, i) => [enumerar(filas[i]), enumerar(f)]), contexto);
			assert.ok(sesion.modelo.maximo >= Math.max(...filas.map(f => f.length)), contexto);
		} });
	}
});

test('en cada nodo se hacen las tres tareas, en el orden de cada recorrido', () => {
	for (const [variante, orden] of Object.entries(TAREAS)) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(recorridos, variante, { semilla: semilla + 150, operaciones: 20, revisar(sesion, contexto, nombre) {
				if (nombre !== 'recorrer') {
					return;
				}
				const hecho = new Map(sesion.modelo.nodos().map(n => [n.v, []]));
				for (const { clave, datos } of sesion.traza) {
					if (clave.includes('.visita')) { hecho.get(datos.nodo.texto).push('visita'); }
					if (/\.izq$/.test(clave)) { hecho.get(datos.padre.texto).push('izq'); }
					if (/\.(der|soloDer)$/.test(clave)) { hecho.get(datos.padre.texto).push('der'); }
				}
				sesion.modelo.nodos().forEach(n => assert.deepEqual(hecho.get(n.v), orden.filter(t => t === 'visita' || n[t]), `${contexto}: tareas de ${n.v}`));
			} });
		}
	}
});

test('la respuesta de cada pregunta es lo que pasa en ese paso', () => {
	const esperada = clave => (clave.includes('.visita') ? 0 : clave.endsWith('.izq') ? 1 : clave.startsWith('volver') ? 3 : 2);
	for (const variante of Object.keys(TAREAS)) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(recorridos, variante, { semilla: semilla + 200, operaciones: 20, revisar({ traza }, contexto, nombre) {
				if (nombre === 'recorrer') {
					traza.filter(c => c.respuesta !== undefined).forEach(c => assert.equal(c.respuesta, esperada(c.clave), `${contexto}, ${c.clave}`));
				}
			} });
		}
	}
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(recorridos, 'niveles', { semilla: semilla + 200, operaciones: 20, revisar({ traza }, contexto) {
			traza.filter(c => c.respuesta).forEach(c => assert.equal(c.respuesta.opciones[c.respuesta.correcta], c.datos.nodo.texto, contexto));
		} });
	}
});

test('con la pila a mano, la respuesta es lo que le pasa a la pila', () => {
	for (const variante of ['inorden', 'postorden']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(recorridos, variante, { semilla: semilla + 250, operaciones: 20, revisar({ traza }, contexto, nombre) {
				if (nombre !== 'conPila') {
					return;
				}
				const altos = traza.map(c => piezas(c, 'valor', 'lado/pila/').length);
				traza.forEach((c, i) => {
					if (c.respuesta !== undefined) {
						assert.equal(altos[i] - altos[i - 1], c.respuesta === 0 ? 1 : -1, `${contexto}, ${c.clave}`);
						assert.ok(altos[i - 1] > 0, `${contexto}: con la pila vacía no se pregunta`);
					}
				});
			} });
		}
	}
});

test('un reto se logra también con un nombre de dos letras', () => {
	const sesion = new Sesion(recorridos, { variante: 'inorden' });
	sesion.ejecutar('colgar', { nombre: 'AB', padre: 'D', lado: 'izq' });
	sesion.ejecutar('recorrer');
	const [reto] = recorridos.variantes.inorden.retos;
	assert.ok(reto.logrado({ modelo: sesion.modelo, operaciones: ['colgar', 'recorrer'] }));
});

test('una sola vuelta alrededor del árbol da los tres recorridos', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(recorridos, 'contorno', { semilla, operaciones: 25, revisar(sesion, contexto, nombre) {
			const { listas, raiz } = sesion.modelo;
			if (nombre !== 'rodear') {
				return;
			}
			assert.deepEqual([letras(listas.pre), letras(listas.in), letras(listas.post)], [preorden(raiz), inorden(raiz), postorden(raiz)], contexto);
			const nodos = sesion.modelo.nodos().length;
			assert.equal(sesion.traza.at(-1).cuenta.toques || 0, 3 * nodos, contexto);
			// El trazo dibujado es continuo: cada tramo empieza donde acabó el anterior.
			const tramos = piezas(sesion.traza.at(-1), 'linea', 'trazo-');
			assert.equal(tramos.length, Math.max(0, 3 * nodos - 1), contexto);
			tramos.slice(1).forEach((t, i) => assert.deepEqual([t.x, t.y], [tramos[i].x2, tramos[i].y2], contexto));
		} });
	}
});

test('lo dibujado coincide con lo que dice cada paso', () => {
	for (const variante of Object.keys(TAREAS)) {
		alAzar(recorridos, variante, { semilla: 7, revisar({ traza }, contexto, nombre) {
			if (nombre !== 'recorrer') {
				return;
			}
			for (const cuadro of traza.filter(c => c.clave.includes('.visita'))) {
				assert.equal(piezas(cuadro, 'valor', 'lado/salida/').at(-1)?.texto ?? piezas(cuadro, 'valor', 'salida/').at(-1).texto, cuadro.datos.nodo.texto, contexto);
				assert.equal(piezas(cuadro, 'valor', 'lado/pila/').at(-1).texto, cuadro.datos.nodo.texto, `${contexto}: arriba de la pila está el nodo en que estamos`);
			}
		} });
	}
});

test('casos con nombre propio', () => {
	const recorrido = (variante, ejemplo, operacion = 'recorrer') => {
		const sesion = new Sesion(recorridos, { variante, parametros: { ejemplo } });
		sesion.ejecutar(operacion);
		return letras(sesion.modelo.salida).join(' ');
	};
	assert.equal(recorrido('preorden', 'expresion'), '× + 3 4 − 9 5');
	assert.equal(recorrido('inorden', 'expresion'), '3 + 4 × 9 − 5');
	assert.equal(recorrido('postorden', 'expresion'), '3 4 + 9 5 − ×');
	assert.equal(recorrido('inorden', 'busqueda'), '10 20 30 40 50 60 70');
	assert.equal(recorrido('postorden', 'cadena', 'conPila'), 'E D C B A');
	assert.equal(recorrido('niveles', 'letras'), 'A B C D E F G');
});

test('un árbol vacío y uno de un solo nodo', () => {
	for (const variante of Object.keys(recorridos.variantes)) {
		const operaciones = Object.keys(recorridos.variantes[variante].operaciones).filter(o => ['recorrer', 'conPila', 'rodear'].includes(o));
		const vacio = sesionCon(variante, []);
		const uno = sesionCon(variante, [['Z', 'raíz', 'izq']]);
		for (const operacion of operaciones) {
			vacio.ejecutar(operacion);
			assert.deepEqual(clavesDe(vacio), ['vacio'], `${variante}, ${operacion}`);
			uno.ejecutar(operacion);
			assert.deepEqual(variante === 'contorno' ? letras(uno.modelo.listas.in) : letras(uno.modelo.salida), ['Z'], `${variante}, ${operacion}`);
		}
	}
});

test('no se puede repetir un nombre, ocupar un sitio ni pasarse de tamaño', () => {
	const sesion = new Sesion(recorridos, { variante: 'preorden' });
	const clave = (...args) => {
		sesion.ejecutar('colgar', { nombre: args[0], padre: args[1], lado: args[2] });
		return clavesDe(sesion).at(-1);
	};
	assert.equal(clave('B', 'F', 'izq'), 'colgar.repetido');
	assert.equal(clave('X', 'A', 'izq'), 'colgar.ocupado');
	assert.equal(clave('X', 'W', 'izq'), 'noEsta');
	assert.equal(clave('H', 'G', 'izq'), 'colgar.fin');
	assert.equal(clave('I', 'H', 'der'), 'colgar.fin');
	assert.equal(clave('J', 'I', 'der'), 'colgar.hondo');
	assert.equal(sesion.modelo.nodos().length, 9);
	sesion.ejecutar('quitar', { nodo: 'B' });
	assert.deepEqual(preorden(sesion.modelo.raiz), ['A', 'C', 'F'], 'quitar se lleva la rama entera');
});
