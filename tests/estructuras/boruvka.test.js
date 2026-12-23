import test from 'node:test';
import assert from 'node:assert/strict';
import boruvka from '../../sitio/app/estructuras/grafos/boruvka/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 30;
const EJEMPLOS = ['barrio', 'tresRondas', 'cadena', 'triangulo', 'completo', 'dosPartes'];

// ---- Referencias ------------------------------------------------------------------

const clave = e => [e.de, e.a].sort().join('');
const antes = (e, f) => e.peso - f.peso || (clave(e) < clave(f) ? -1 : 1);

/** Las partes de un grafo, inundando desde cada vértice. */
function partes(vertices, aristas) {
	const vistos = new Set();
	const salida = [];
	for (const { id } of vertices) {
		if (vistos.has(id)) {
			continue;
		}
		const parte = [id];
		vistos.add(id);
		for (const actual of parte) {
			for (const { de, a } of aristas) {
				const otro = de === actual ? a : a === actual ? de : null;
				if (otro && !vistos.has(otro)) {
					vistos.add(otro);
					parte.push(otro);
				}
			}
		}
		salida.push(parte.sort().join(''));
	}
	return salida.sort();
}

/** Kruskal con el mismo desempate: el árbol tiene que ser idéntico, no solo pesar igual. */
function kruskal({ vertices, aristas }) {
	const elegidas = [];
	for (const e of [...aristas].sort(antes)) {
		if (partes(vertices, [...elegidas, e]).length < partes(vertices, elegidas).length) {
			elegidas.push(e);
		}
	}
	return elegidas;
}

/** Rondas hechas desde cero sobre las partes, para comparar una a una. */
function rondas({ vertices, aristas }) {
	const lista = [];
	const arbol = [];
	for (;;) {
		const elecciones = partes(vertices, arbol)
			.map(p => aristas.filter(e => p.includes(e.de) !== p.includes(e.a)).sort(antes)[0])
			.filter(Boolean)
			.map(e => e.id);
		if (elecciones.length === 0) {
			return lista;
		}
		lista.push(elecciones);
		new Set(elecciones).forEach(id => arbol.push(aristas.find(e => e.id === id)));
	}
}

const nombres = m => m.grupos.map(g => g.miembros.join('')).sort();
const deElegir = traza => traza.filter(c => c.clave.startsWith('elige.'));
const conArbol = (nombre, traza) => nombre === 'construir' && !traza[0].clave.startsWith('nada.');

/** Muchos grafos distintos, con pesos pequeños para que haya empates. */
function enCadaArbol(desde, revisar) {
	let vistos = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(boruvka, 'rondas', { semilla: semilla + desde, operaciones: 60, revisar(sesion, contexto, nombre) {
			if (conArbol(nombre, sesion.traza)) {
				vistos++;
				revisar(sesion, contexto);
			}
		} });
	}
	assert.ok(vistos > SEMILLAS, 'se han construido pocos árboles');
}

// ---- Pruebas ----------------------------------------------------------------------

test('sale el mismo árbol que con Kruskal y el mismo desempate', () => {
	enCadaArbol(0, ({ modelo, traza }, contexto) => {
		const esperadas = kruskal(modelo);
		assert.deepEqual([...modelo.elegidas].sort(), esperadas.map(e => e.id).sort(), contexto);
		const peso = esperadas.reduce((suma, e) => suma + e.peso, 0);
		assert.equal(modelo.pesoTotal(), peso, contexto);
		assert.equal(traza.at(-1).cuenta.peso ?? 0, peso, `${contexto}: el contador de peso`);
		assert.deepEqual(nombres(modelo), partes(modelo.vertices, modelo.aristas), contexto);
		// La última frase cuenta todo lo que sobra, también lo descartado en rondas anteriores.
		const final = traza.at(-1);
		const sobran = modelo.aristas.length - esperadas.length;
		assert.equal(final.datos.sobran.texto, String(sobran), `${contexto}: las que sobran`);
		if (modelo.grupos.length === 1) {
			assert.equal(final.clave, sobran > 0 ? 'fin.sobran' : 'fin.justas', contexto);
		}
		assert.equal(modelo.elegidas.length + modelo.descartadas.length, modelo.aristas.length, `${contexto}: toda arista acaba decidida`);
	});
});

test('en cada ronda elige cada grupo, y elige lo que debe', () => {
	enCadaArbol(100, ({ modelo, traza }, contexto) => {
		const esperadas = rondas(modelo);
		assert.equal(modelo.ronda, esperadas.length, contexto);
		assert.deepEqual(deElegir(traza).map(c => c.datos.arista.id).sort(), esperadas.flat().sort(), contexto);
		// Las repetidas se cuentan como tales, y solo ellas.
		const repetidas = esperadas.reduce((suma, r) => suma + r.length - new Set(r).size, 0);
		assert.equal(deElegir(traza).filter(c => c.clave.endsWith('.repetida')).length, repetidas, contexto);
	});
});

test('de los grupos que eligen queda como mucho la mitad', () => {
	enCadaArbol(200, ({ modelo }, contexto) => {
		const porRonda = rondas(modelo).map(r => r.length);
		porRonda.slice(1).forEach((n, i) => assert.ok(n <= porRonda[i] / 2, contexto));
		assert.ok(modelo.ronda <= Math.log2(modelo.vertices.length), contexto);
	});
});

test('ronda a ronda se llega a lo mismo que de una vez', () => {
	for (const ejemplo of EJEMPLOS) {
		const [entera, suelta] = [1, 2].map(() => new Sesion(boruvka, { parametros: { ejemplo } }));
		entera.ejecutar('construir');
		const esperadas = rondas(suelta.modelo);
		const arbol = new Set();
		esperadas.forEach((elecciones, i) => {
			suelta.ejecutar('avanzar');
			elecciones.forEach(id => arbol.add(id));
			assert.equal(suelta.modelo.ronda, i + 1, ejemplo);
			assert.deepEqual([...suelta.modelo.elegidas].sort(), [...arbol].sort(), ejemplo);
		});
		assert.deepEqual(suelta.modelo.grupos, entera.modelo.grupos, ejemplo);
		suelta.ejecutar('avanzar');
		assert.deepEqual(suelta.traza.map(c => c.clave), ['nada.terminado'], ejemplo);
		assert.deepEqual(suelta.modelo.elegidas, entera.modelo.elegidas, ejemplo);
	}
});

test('cada ejemplo tarda las rondas que anuncia', () => {
	const esperadas = { barrio: 2, tresRondas: 3, cadena: 1, triangulo: 1 };
	for (const [ejemplo, cuantas] of Object.entries(esperadas)) {
		const sesion = new Sesion(boruvka, { parametros: { ejemplo } });
		sesion.ejecutar('construir');
		assert.equal(sesion.modelo.ronda, cuantas, ejemplo);
	}
});

test('la respuesta de cada pregunta es la arista elegida o los grupos que quedan', () => {
	enCadaArbol(300, ({ traza }, contexto) => {
		for (const { clave: paso, datos, respuesta } of traza.filter(c => c.respuesta)) {
			const correcta = respuesta.opciones[respuesta.correcta];
			const esperada = paso.startsWith('elige.') ? `${datos.arista.texto}, de peso ${datos.peso.texto}` : String(datos.grupos.texto);
			assert.equal(correcta, esperada, contexto);
		}
	});
});

test('dos grupos distintos nunca comparten color, ni con doce vértices en parejas', () => {
	const sesion = new Sesion(boruvka, { parametros: { ejemplo: 'dosPartes' } });
	for (let i = 0; i < 5; i++) {
		sesion.ejecutar('agregarVertice');
	}
	for (const { de, a } of [...sesion.modelo.aristas]) {
		sesion.ejecutar('desconectar', { de, a });
	}
	['AB', 'CD', 'EF', 'GH', 'IJ', 'KL'].forEach(([de, a], i) => sesion.ejecutar('conectar', { de, a, peso: i + 1 }));
	sesion.ejecutar('construir');
	const tonos = sesion.modelo.grupos.map(g => g.tono);
	assert.equal(new Set(tonos).size, 6);
	assert.ok(tonos.every(Boolean));
});

test('sin vértices, con uno solo o sin aristas no hay nada que elegir', () => {
	const sesion = new Sesion(boruvka);
	const claveAlConstruir = () => {
		sesion.ejecutar('construir');
		return sesion.traza.at(-1).clave;
	};
	['A', 'B', 'C', 'D', 'E'].forEach(vertice => sesion.ejecutar('quitarVertice', { vertice }));
	assert.equal(claveAlConstruir(), 'fin.justas');
	assert.deepEqual(sesion.modelo.elegidas, ['F>G']);
	sesion.ejecutar('desconectar', { de: 'F', a: 'G' });
	assert.equal(claveAlConstruir(), 'nada.sinAristas');
	sesion.ejecutar('quitarVertice', { vertice: 'F' });
	assert.equal(claveAlConstruir(), 'nada.unSolo');
	sesion.ejecutar('quitarVertice', { vertice: 'G' });
	assert.equal(claveAlConstruir(), 'nada.vacio');
});
