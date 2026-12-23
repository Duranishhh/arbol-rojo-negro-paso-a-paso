import test from 'node:test';
import assert from 'node:assert/strict';
import coloreo from '../../sitio/app/estructuras/grafos/coloreo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

/** Vecinos como conjuntos, sacados directamente de las aristas. */
function vecindario({ vertices, aristas }) {
	const de = new Map(vertices.map(v => [v.id, new Set()]));
	aristas.forEach(e => { de.get(e.de).add(e.a); de.get(e.a).add(e.de); });
	return de;
}

function menorLibre(v, vecinos, color) {
	const vistos = new Set([...vecinos.get(v)].map(w => color[w]));
	return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find(c => !vistos.has(c));
}

/** Pinta siguiendo los turnos que decida siguiente(). */
function pintar(vecinos, siguiente) {
	const color = {};
	while (Object.keys(color).length < vecinos.size) {
		const v = siguiente(color);
		color[v] = menorLibre(v, vecinos, color);
	}
	return color;
}

const primeroDe = orden => color => orden.find(v => !color[v]);

/** Por grado: agotar cada color da lo mismo que ir de uno en uno por la fila ordenada. */
const REFERENCIAS = {
	voraz: (m, vecinos) => pintar(vecinos, primeroDe(m.enFila().map(v => v.id))),
	grado: (m, vecinos) => pintar(vecinos, primeroDe([...vecinos.keys()].sort((a, b) => vecinos.get(b).size - vecinos.get(a).size || a.localeCompare(b)))),
	saturacion: (m, vecinos) => pintar(vecinos, color => {
		const nota = v => {
			const suyos = [...vecinos.get(v)];
			return 100 * new Set(suyos.map(w => color[w]).filter(Boolean)).size + suyos.filter(w => !color[w]).length;
		};
		return [...vecinos.keys()].filter(v => !color[v]).sort((a, b) => nota(b) - nota(a) || a.localeCompare(b))[0];
	})
};

/** Mínimo de colores por conjuntos: una familia de vértices sueltos entre sí es un color. */
function minimo(vecinos) {
	const ids = [...vecinos.keys()];
	const sueltos = Array.from({ length: 2 ** ids.length }, (_, s) => ids.every((v, i) => !(s >> i & 1) || ids.every((w, j) => !(s >> j & 1) || !vecinos.get(v).has(w))));
	const mejor = [0];
	for (let s = 1; s < sueltos.length; s++) {
		mejor[s] = Infinity;
		for (let t = s; t > 0; t = (t - 1) & s) {
			if (sueltos[t]) { mejor[s] = Math.min(mejor[s], mejor[s ^ t] + 1); }
		}
	}
	return mejor.at(-1);
}

for (const variante of ['voraz', 'grado', 'saturacion']) {
	test(`${variante}: el reparto es el de la referencia y el final dice la verdad`, () => {
		let coloreados = 0;
		for (let semilla = 1; semilla <= 20; semilla++) {
			alAzar(coloreo, variante, {
				semilla, revisar(sesion, contexto, nombre) {
					const m = sesion.modelo;
					if (nombre !== 'colorear' || m.vertices.length === 0) { return; }
					coloreados++;
					const vecinos = vecindario(m);
					assert.deepEqual({ ...m.color }, REFERENCIAS[variante](m, vecinos), contexto);
					assert.ok(m.aristas.every(e => m.color[e.de] !== m.color[e.a]), contexto);
					assert.equal(m.abiertos, Math.max(...Object.values(m.color)), contexto);
					if (m.vertices.length <= 8) {
						const clave = m.abiertos === minimo(vecinos) ? 'fin.justo' : 'fin.sobran';
						assert.equal(sesion.traza.at(-1).clave, clave, contexto);
					}
				}
			});
		}
		assert.ok(coloreados > 80, `solo ${coloreados}`);
	});
}

test('el mismo horario gasta cinco, cuatro y tres colores según el método', () => {
	const gasta = (variante, ejemplo) => {
		const sesion = new Sesion(coloreo, { variante, parametros: { ejemplo } });
		sesion.ejecutar('colorear', {});
		return sesion.modelo.abiertos;
	};
	assert.deepEqual(['voraz', 'grado', 'saturacion'].map(v => gasta(v, 'examenes')), [5, 4, 3]);
	assert.deepEqual(['voraz', 'grado', 'saturacion'].map(v => gasta(v, 'corona')), [4, 4, 2]);
});

test('el orden nuevo se conserva, coloca detrás a los no nombrados y rechaza letras ajenas', () => {
	const sesion = new Sesion(coloreo, { variante: 'voraz', parametros: { ejemplo: 'pentagono' } });
	const fila = () => sesion.modelo.enFila().map(v => v.id).join('');
	sesion.ejecutar('ordenar', { orden: 'dbd' });
	assert.equal(fila(), 'DBACE');
	sesion.ejecutar('ordenar', { orden: 'AZ' });
	assert.equal(fila(), 'DBACE');
	sesion.ejecutar('quitarVertice', { vertice: 'B' });
	sesion.ejecutar('agregarVertice', {});
	assert.equal(fila(), 'DABCE');
});

test('las preguntas tienen una sola respuesta y es la verdadera', () => {
	const sesion = new Sesion(coloreo, { variante: 'voraz', parametros: { ejemplo: 'corona' } });
	sesion.ejecutar('colorear', {});
	const preguntas = sesion.traza.filter(p => p.clave.startsWith('mira.') && p.respuesta);
	assert.equal(preguntas.length, 7);
	for (const { datos, respuesta } of preguntas) {
		assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length);
		assert.equal(respuesta.opciones[respuesta.correcta], Number(datos.k.texto) ? datos.k.texto : 'Ninguno');
	}
});

test('el primer turno por saturación distingue el empate de la victoria', () => {
	const primera = ejemplo => {
		const sesion = new Sesion(coloreo, { variante: 'saturacion', parametros: { ejemplo } });
		sesion.ejecutar('colorear', {});
		return sesion.traza[1].clave;
	};
	assert.deepEqual(['mapa', 'corona', 'examenes'].map(primera), ['elige.primero', 'elige.primeroIgual', 'elige.primeroIgual']);
});
