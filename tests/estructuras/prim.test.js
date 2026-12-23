import test from 'node:test';
import assert from 'node:assert/strict';
import prim from '../../sitio/app/estructuras/grafos/prim/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 30;

// ---- Referencias ------------------------------------------------------------------

const suma = aristas => aristas.reduce((total, e) => total + e.peso, 0);

/** Los vértices a los que se llega desde uno, usando solo esas aristas. */
function alcanzables(aristas, origen) {
	const vistos = new Set([origen]);
	for (let antes = 0; antes < vistos.size;) {
		antes = vistos.size;
		aristas.filter(e => vistos.has(e.de) || vistos.has(e.a)).forEach(e => vistos.add(e.de).add(e.a));
	}
	return vistos;
}

/** El de Kruskal: de menor a mayor peso, saltándose las que cierran un ciclo. */
function kruskal(aristas) {
	const elegidas = [];
	for (const e of [...aristas].sort((p, q) => p.peso - q.peso)) {
		if (!alcanzables(elegidas, e.de).has(e.a)) {
			elegidas.push(e);
		}
	}
	return elegidas;
}

/** Prueba todos los grupos de n − 1 aristas y se queda con el que menos pesa. */
function fuerzaBruta({ vertices, aristas }) {
	let mejor = Infinity;
	const elegir = (desde, elegidas) => {
		if (elegidas.length === vertices.length - 1) {
			if (alcanzables(elegidas, vertices[0].id).size === vertices.length) {
				mejor = Math.min(mejor, suma(elegidas));
			}
			return;
		}
		for (let i = desde; i < aristas.length; i++) {
			elegir(i + 1, [...elegidas, aristas[i]]);
		}
	};
	elegir(0, []);
	return mejor;
}

/** Floyd-Warshall: la distancia más corta entre todos los pares. */
function distancias(vertices, aristas) {
	const d = Object.fromEntries(vertices.map(v => [v.id, Object.fromEntries(vertices.map(w => [w.id, v === w ? 0 : Infinity]))]));
	aristas.forEach(({ de, a, peso }) => { d[de][a] = d[a][de] = Math.min(d[de][a], peso); });
	for (const { id: k } of vertices) {
		for (const { id: i } of vertices) {
			for (const { id: j } of vertices) {
				d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
			}
		}
	}
	return d;
}

// ---- Pruebas ----------------------------------------------------------------------

test('une todo lo que se alcanza con el mismo peso que Kruskal', () => {
	let revisados = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(prim, 'frontera', { semilla, operaciones: 60, revisar({ modelo, traza }, contexto, nombre, { origen } = {}) {
			if (nombre !== 'construir') {
				return;
			}
			revisados++;
			const parte = alcanzables(modelo.aristas, origen);
			const suyas = modelo.aristas.filter(e => parte.has(e.de));
			const elegidas = modelo.elegidas.map(id => modelo.arista(id));
			assert.deepEqual([...modelo.dentro].sort(), [...parte].sort(), `${contexto}: vértices unidos`);
			assert.deepEqual(alcanzables(elegidas, origen), new Set(modelo.dentro), `${contexto}: las elegidas no los unen`);
			assert.equal(elegidas.length, parte.size - 1, `${contexto}: sobran o faltan aristas`);
			assert.equal(modelo.pesoTotal(), suma(kruskal(suyas)), `${contexto}: peso`);
			assert.deepEqual(modelo.frontera, [], `${contexto}: la frontera no se vació`);
			const fin = parte.size < modelo.vertices.length ? (parte.size === 1 ? 'fin.aislado' : 'fin.faltan') : parte.size === 1 ? 'fin.unSolo' : 'fin.todos';
			assert.equal(traza.at(-1).clave, fin, contexto);
		} });
	}
	assert.ok(revisados > 200, `solo se han revisado ${revisados} árboles`);
});

test('en los grafos de ejemplo no hay otro árbol más barato, se empiece donde se empiece', () => {
	for (const ejemplo of ['barrio', 'circulo', 'iguales', 'completo']) {
		const sesion = new Sesion(prim, { parametros: { ejemplo } });
		const minimo = fuerzaBruta(sesion.modelo);
		for (const { id } of [...sesion.modelo.vertices]) {
			sesion.ejecutar('construir', { origen: id });
			assert.equal(sesion.modelo.pesoTotal(), minimo, `${ejemplo} desde ${id}`);
		}
	}
});

test('en cada vuelta entra la más barata de las que salen del árbol, y se dice bien por qué', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(prim, 'frontera', { semilla: semilla + 100, operaciones: 40, revisar({ modelo, traza }, contexto, nombre, { origen } = {}) {
			if (nombre !== 'construir') {
				return;
			}
			const dentro = new Set([origen]);
			for (const { clave, datos } of traza.filter(c => c.clave.startsWith('elige'))) {
				const elegida = modelo.arista(datos.arista.id);
				const salen = modelo.aristas.filter(e => dentro.has(e.de) !== dentro.has(e.a));
				const minimo = Math.min(...salen.map(e => e.peso));
				assert.ok(salen.includes(elegida), `${contexto}: ${elegida.id} no sale del árbol`);
				assert.equal(elegida.peso, minimo, `${contexto}: ${elegida.id} no es la más barata`);
				const iguales = salen.filter(e => e.peso === minimo).length;
				assert.equal(clave, salen.length === 1 ? 'elige.unica' : iguales > 1 ? 'elige.empate' : 'elige', contexto);
				dentro.add(elegida.de).add(elegida.a);
			}
		} });
	}
});

test('cada arista descartada es la más cara del ciclo que cerraría', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(prim, 'frontera', { semilla: semilla + 200, operaciones: 40, revisar({ modelo }, contexto) {
			assert.equal(modelo.elegidas.length + modelo.descartadas.length, modelo.aristas.filter(e => modelo.dentro.includes(e.de)).length, `${contexto}: alguna arista quedó sin decidir`);
			for (const id of modelo.descartadas) {
				const { de, a, peso } = modelo.arista(id);
				// Sin las que pesan más que ella, el árbol todavía une sus extremos.
				const ligeras = modelo.elegidas.map(e => modelo.arista(e)).filter(e => e.peso <= peso);
				assert.ok(alcanzables(ligeras, de).has(a), `${contexto}: ${id}`);
			}
		} });
	}
});

test('ir por el árbol da su único camino y avisa cuando hay otro más corto', () => {
	let rodeos = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(prim, 'frontera', { semilla: semilla + 300, operaciones: 60, revisar({ modelo, traza }, contexto, nombre, { de, a } = {}) {
			if (nombre !== 'irPorElArbol') {
				return;
			}
			const clave = traza.at(-1).clave;
			if (!modelo.dentro.includes(de) || !modelo.dentro.includes(a) || de === a) {
				assert.ok(['ir.sinArbol', 'ir.fuera', 'ir.mismo'].includes(clave), contexto);
				return;
			}
			const arbol = modelo.elegidas.map(id => modelo.arista(id));
			const porArbol = distancias(modelo.vertices, arbol)[de][a];
			const real = distancias(modelo.vertices, modelo.aristas)[de][a];
			assert.equal(modelo.pesoDe(modelo.camino), porArbol, contexto);
			assert.ok(modelo.aristasDe(modelo.camino).every(e => modelo.elegidas.includes(e.id)), contexto);
			assert.equal(clave, real < porArbol ? 'ir.rodeo' : 'ir.igual', contexto);
			if (clave === 'ir.rodeo') {
				rodeos++;
				assert.equal(Number(traza.at(-1).datos.pesoMejor.texto), real, contexto);
			}
		} });
	}
	assert.ok(rodeos > 5, `solo han salido ${rodeos} rodeos`);
});

test('funciona también con pesos negativos', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const sesion = new Sesion(prim, { parametros: { ejemplo: semilla % 2 ? 'barrio' : 'completo' } });
		sesion.modelo.aristas.forEach((e, i) => { e.peso = (semilla * 37 + i * i * 13 + i * 5) % 19 - 9; });
		sesion.ejecutar('construir', { origen: 'B' });
		assert.equal(sesion.modelo.pesoTotal(), fuerzaBruta(sesion.modelo), `semilla ${semilla}`);
	}
});

test('las preguntas tienen una sola respuesta buena, y es lo que pasa después', () => {
	const vistas = { elige: 0, sobra: 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(prim, 'frontera', { semilla: semilla + 400, operaciones: 40, revisar({ modelo, traza }, contexto, nombre, { origen } = {}) {
			if (nombre !== 'construir') {
				return;
			}
			const dentro = new Set([origen]);
			for (const { clave, datos, respuesta } of traza) {
				const arista = datos.arista && modelo.arista(datos.arista.id);
				if (respuesta) {
					vistas[clave]++;
					const opciones = respuesta.opciones.map((_, i) => modelo.arista(datos[`opcion${i}`].id));
					assert.ok(opciones.length > 1 && new Set(opciones).size === opciones.length, `${contexto}: opciones repetidas`);
					assert.equal(opciones[respuesta.correcta], arista, contexto);
					const sirven = opciones.filter(e => (clave === 'elige' ? dentro.has(e.de) !== dentro.has(e.a) && e.peso <= arista.peso : dentro.has(e.de) && dentro.has(e.a)));
					assert.deepEqual(sirven, [arista], `${contexto}: ${clave} tiene más de una respuesta`);
				}
				if (clave.startsWith('elige')) {
					dentro.add(arista.de).add(arista.a);
				}
			}
		} });
	}
	assert.ok(vistas.elige > 50 && vistas.sobra > 20, JSON.stringify(vistas));
});
