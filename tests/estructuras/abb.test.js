import test from 'node:test';
import assert from 'node:assert/strict';
import abb from '../../sitio/app/estructuras/arboles/abb/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTES = ['predecesor', 'sucesor'];
const MAXIMO = 31;

// ---- Referencia: el árbol recursivo de los libros, sin enlace al padre ------------

const crear = (v, izq = null, der = null) => ({ v, izq, der });

function meter(n, v) {
	if (!n) {
		return crear(v);
	}
	return v < n.v ? crear(n.v, meter(n.izq, v), n.der) : crear(n.v, n.izq, meter(n.der, v));
}

function sacar(n, v, variante) {
	if (!n) {
		return null;
	}
	if (v !== n.v) {
		return v < n.v ? crear(n.v, sacar(n.izq, v, variante), n.der) : crear(n.v, n.izq, sacar(n.der, v, variante));
	}
	if (!n.izq || !n.der) {
		return n.izq || n.der;
	}
	if (variante === 'predecesor') {
		const relevo = Math.max(...valoresDe(n.izq));
		return crear(relevo, sacar(n.izq, relevo, variante), n.der);
	}
	const relevo = Math.min(...valoresDe(n.der));
	return crear(relevo, n.izq, sacar(n.der, relevo, variante));
}

const valoresDe = n => (n ? [...valoresDe(n.izq), n.v, ...valoresDe(n.der)] : []);

// ---- Ayudas ----------------------------------------------------------------------

const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);
const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);
const profundidad = (n, v) => (n.v === v ? 1 : 1 + profundidad(v < n.v ? n.izq : n.der, v));
const clavesDe = sesion => sesion.traza.map(c => c.clave);

function revisarPadres(n, padre, contexto) {
	if (n) {
		assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
		revisarPadres(n.izq, n, contexto);
		revisarPadres(n.der, n, contexto);
	}
}

function sesionCon(variante, valores) {
	const sesion = new Sesion(abb, { variante });
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

/** Llama a mirar(sesion, clave, datos, marcas, cuadro) en cada paso, con el modelo tal como está en ese momento. */
function espiar(sesion, mirar) {
	const { fotograma } = sesion;
	sesion.fotograma = (clave, datos, marcas, extra) => {
		const cuadro = fotograma.call(sesion, clave, datos, marcas, extra);
		mirar(clave, datos, marcas, cuadro);
		return cuadro;
	};
}

// ---- Pruebas ---------------------------------------------------------------------

for (const variante of VARIANTES) {
	test(`${variante}: queda el mismo árbol que con el algoritmo de los libros`, () => {
		for (let semilla = 1; semilla <= 40; semilla++) {
			let esperado = null;
			alAzar(abb, variante, { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { valor } = {}) {
				const antes = valoresDe(esperado);
				const esta = antes.includes(valor);
				const claves = clavesDe(sesion);
				if (nombre === 'insertar' && !esta && antes.length < MAXIMO) {
					esperado = meter(esperado, valor);
				}
				if (nombre === 'insertar' && antes.length === MAXIMO) {
					assert.deepEqual(claves, ['lleno'], contexto);
				}
				else if (nombre === 'insertar' && esta) {
					assert.equal(claves.at(-1), 'insertar.repetido', contexto);
				}
				if (nombre === 'eliminar') {
					esperado = sacar(esperado, valor, variante);
				}
				if (nombre === 'vaciar') {
					esperado = null;
				}
				if (nombre === 'buscar' && antes.length > 0) {
					assert.equal(claves.at(-1), esta ? 'buscar.si' : 'buscar.no', contexto);
					if (esta) {
						assert.equal(sesion.traza.at(-1).cuenta.comparaciones, profundidad(esperado, valor), `${contexto}: una comparación por nivel`);
					}
				}
				const { modelo } = sesion;
				assert.deepEqual(forma(modelo.raiz), forma(esperado), contexto);
				assert.equal(modelo.tamano, valoresDe(esperado).length, contexto);
				revisarPadres(modelo.raiz, null, contexto);
				for (const campo of ['viajero', 'hueco', 'salto', 'vuela', 'salida', 'ideal']) {
					assert.equal(modelo[campo], null, `${contexto}: ${campo} se queda puesto`);
				}
			} });
		}
	});

	test(`${variante}: mínimo, máximo, siguiente y recorrido coinciden con mirar la lista ordenada`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			const { modelo } = alAzar(abb, variante, { semilla: semilla + 300, operaciones: 30 });
			const valores = modelo.valores();
			if (valores.length === 0) {
				continue;
			}
			const sesion = sesionCon(variante, []);
			sesion.modelo.restaurar(modelo.fotografiar());
			const dicho = (nombre, args) => {
				sesion.ejecutar(nombre, args);
				return sesion.traza.at(-1);
			};
			assert.equal(dicho('minimo').datos.nodo.texto, String(Math.min(...valores)));
			assert.equal(dicho('maximo').datos.nodo.texto, String(Math.max(...valores)));
			for (let v = 0; v <= 100; v++) {
				const mayores = valores.filter(x => x > v);
				const ultimo = dicho('siguiente', { valor: v });
				assert.equal(ultimo.clave, mayores.length ? 'siguiente.si' : 'siguiente.no', `siguiente de ${v}`);
				if (mayores.length) {
					assert.equal(ultimo.datos.nodo.texto, String(Math.min(...mayores)), `siguiente de ${v}`);
				}
			}
			dicho('recorrer');
			const salidos = sesion.traza.slice(0, -1).map(c => Number(c.datos.nodo.texto));
			assert.deepEqual(salidos, [...valores].sort((a, b) => a - b));
		}
	});

	test(`${variante}: lo que se descarta nunca es lo que se busca, y al fallar está todo descartado`, () => {
		const sesion = sesionCon(variante, [50, 30, 70, 20, 40, 60, 80, 35, 65]);
		let vistos = 0;
		espiar(sesion, (clave, datos, marcas) => {
			const descartados = (marcas.descartado || []).filter(d => d && d.v !== undefined).map(d => d.v);
			if (clave.startsWith('bajar.')) {
				assert.ok(!descartados.includes(datos.valor.v), `${clave}: se descarta ${datos.valor.v}`);
				vistos++;
			}
			if (clave === 'buscar.no') {
				assert.deepEqual([...descartados].sort((a, b) => a - b), sesion.modelo.valores());
				vistos++;
			}
		});
		for (let valor = 15; valor <= 85; valor += 5) {
			sesion.ejecutar('buscar', { valor });
		}
		assert.ok(vistos > 30);
	});

	test(`${variante}: los enlaces dibujados son los que hay en ese momento`, () => {
		const sesion = sesionCon(variante, []);
		let saltos = 0;
		espiar(sesion, (clave, datos, marcas, { figura }) => {
			const { modelo } = sesion;
			const dibujados = new Map([...figura.piezas.values()].filter(p => p.tipo === 'arista' && !p.clave.includes('/') && !p.a.endsWith('.hueco')).map(p => [p.id, p.a]));
			// Además de los del árbol, el nodo que se salta conserva el suyo.
			const nodos = [...modelo.nodos(), ...(modelo.salto ? [modelo.salto.nodo] : [])];
			const reales = new Map(nodos.flatMap(n => ['izq', 'der'].filter(lado => n[lado]).map(lado => [`${n.id}.${lado}`, n[lado].id])));
			assert.deepEqual([...dibujados].sort(), [...reales].sort(), clave);
			if (modelo.raiz) {
				assert.equal(figura.piezas.get('puntero:raíz').a, modelo.raiz.id, clave);
			}
			saltos += modelo.salto ? 1 : 0;
		});
		const valores = [50, 30, 70, 20, 40, 60, 80, 35, 65, 10, 90, 85];
		valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
		[50, 90, 20, 70, 40, 30].forEach(valor => sesion.ejecutar('eliminar', { valor }));
		// También cuando el que se salta es la raíz.
		sesion.ejecutar('vaciar');
		[5, 8, 6].forEach(valor => sesion.ejecutar('insertar', { valor }));
		sesion.ejecutar('eliminar', { valor: 5 });
		assert.ok(clavesDe(sesion).includes('unHijo.saltaRaiz'));
		sesion.ejecutar('compararAltura');
		assert.ok(saltos >= 3, 'hay que haber visto algún salto');
	});

	test(`${variante}: el orden solo se rompe mientras el valor copiado está dos veces`, () => {
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(abb, variante, { semilla: semilla + 200, revisar(sesion, contexto) {
				sesion.traza.forEach(c => {
					assert.equal(c.reglas[0].cumple, !c.clave.endsWith('.copia'), `${contexto}, ${c.clave}`);
					assert.ok(c.reglas[1].cumple, `${contexto}, ${c.clave}`);
				});
			} });
		}
	});
}

test('la opción que se da por buena en cada pregunta es la que toca', () => {
	const DEBE_DECIR = {
		'bajar.izq': 'izquierda', 'bajar.izq.sola': 'izquierda', 'bajar.der': 'derecha', 'bajar.der.sola': 'derecha', 'buscar.si': 'iguales', 'insertar.repetido': 'iguales',
		'hoja.ver': 'soltarlo', 'unHijo.ver': 'único hijo', 'dosHijos.ver': 'otro valor', 'abajo.suelta': 'soltarlo', 'abajo.suelta.pegado': 'soltarlo', 'abajo.salta': 'único hijo',
		'abajo.salta.pegado': 'único hijo', 'minimo.sigue': 'Seguir por la izquierda', 'maximo.sigue': 'Seguir por la derecha', 'minimo.es': 'Parar', 'maximo.es': 'Parar',
		'siguiente.candidato': 'Apuntarlo', 'siguiente.pasa': 'Descartarlo', 'siguiente.igual': 'Descartarlo'
	};
	const vistas = new Set();
	for (const variante of VARIANTES) {
		for (let semilla = 1; semilla <= 20; semilla++) {
			alAzar(abb, variante, { semilla: semilla + 400, operaciones: 120, revisar(sesion, contexto) {
				sesion.traza.filter(c => DEBE_DECIR[c.clave]).forEach(c => {
					vistas.add(c.clave);
					assert.ok(abb.textos[c.clave].pregunta.opciones[c.respuesta].includes(DEBE_DECIR[c.clave]), `${contexto}, ${c.clave}`);
				});
				const eleccion = sesion.traza.find(c => /^(pre|suc)\.(busca|directo)$/.test(c.clave));
				if (eleccion) {
					const { correcta, opciones } = eleccion.respuesta;
					const copiado = sesion.traza.find(c => c.clave.endsWith('.copia')).datos.valor.texto;
					assert.equal(opciones[correcta], `El ${copiado}`, contexto);
				}
			} });
		}
	}
	assert.deepEqual(Object.keys(DEBE_DECIR).filter(clave => !vistas.has(clave)), [], 'preguntas que no se han llegado a hacer');
});

test('cada variante pone en el sitio del eliminado a su propio relevo', () => {
	const raizTrasEliminar = (variante, valores) => {
		const sesion = sesionCon(variante, valores);
		sesion.ejecutar('eliminar', { valor: valores[0] });
		return sesion.modelo.raiz.v;
	};
	const conNietos = [50, 30, 70, 20, 40, 60, 80];
	assert.equal(raizTrasEliminar('predecesor', conNietos), 40);
	assert.equal(raizTrasEliminar('sucesor', conNietos), 60);
	assert.equal(raizTrasEliminar('predecesor', [50, 30, 70]), 30);
	assert.equal(raizTrasEliminar('sucesor', [50, 30, 70]), 70);
});

test('eliminar la raíz con un solo hijo cambia la raíz del árbol', () => {
	for (const valores of [[5, 8, 6], [5, 2, 3]]) {
		const sesion = sesionCon('predecesor', valores);
		sesion.ejecutar('eliminar', { valor: 5 });
		assert.ok(clavesDe(sesion).includes('unHijo.saltaRaiz'));
		assert.equal(sesion.modelo.raiz.v, valores[1]);
		assert.equal(sesion.modelo.raiz.padre, null);
	}
});

test('con datos en orden hay tantos niveles como valores, y el árbol propuesto es el más bajo', () => {
	for (let n = 2; n <= MAXIMO; n++) {
		const sesion = sesionCon('predecesor', Array.from({ length: n }, (_, i) => i + 1));
		assert.equal(altura(sesion.modelo.raiz), n);
		let ideal = null;
		espiar(sesion, clave => {
			if (clave === 'altura.ideal') {
				ideal = structuredClone(sesion.modelo.ideal);
			}
		});
		sesion.ejecutar('compararAltura');
		const minimo = Math.ceil(Math.log2(n + 1));
		if (n === minimo) {
			assert.equal(sesion.traza.at(-1).clave, 'altura.optima');
			continue;
		}
		assert.equal(altura(ideal), minimo, `con ${n} valores`);
		assert.deepEqual(valoresDe(ideal), sesion.modelo.valores());
		const { datos, clave } = sesion.traza.at(-1);
		assert.equal(clave, 'altura.precio');
		assert.equal(Number(datos.alli.texto), profundidad(ideal, Number(datos.nodo.texto)));
	}
});
