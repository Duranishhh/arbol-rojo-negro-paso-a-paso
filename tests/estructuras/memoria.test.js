import test from 'node:test';
import assert from 'node:assert/strict';
import memoria from '../../sitio/app/estructuras/fundamentos/memoria/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { mostrar, enumerar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: la memoria como una tabla de números, sin nodos ni objetos -------

const NOMBRES = ['p', 'q', 'r'];

/** punteros: nombre → dirección o null. celdas: dirección → [dato, dirección del siguiente]. */
class Tabla {
	constructor() {
		this.punteros = { p: null, q: null, r: null };
		this.celdas = new Map();
	}

	/** Todas las direcciones a las que se llega, repasando hasta que no salga ninguna nueva. */
	alcanzadas() {
		const vistas = new Set(Object.values(this.punteros).filter(d => this.celdas.has(d)));
		for (let antes = -1; antes !== vistas.size;) {
			antes = vistas.size;
			for (const [dir, [, sig]] of this.celdas) {
				if (vistas.has(dir) && this.celdas.has(sig)) {
					vistas.add(sig);
				}
			}
		}
		return vistas;
	}

	perdidas() {
		const vistas = this.alcanzadas();
		return [...this.celdas.keys()].filter(d => !vistas.has(d)).sort();
	}

	/** El número que se copiaría, o undefined si no se puede leer. */
	leer(destino) {
		if (destino === 'nulo') {
			return null;
		}
		const [nombre, campo] = destino.split('.');
		return campo ? this.celdas.get(this.punteros[nombre])?.[1] : this.punteros[nombre];
	}

	hacer(nombre, { valor, puntero, destino }, dadas) {
		const { punteros, celdas } = this;
		if (nombre === 'reservar' && celdas.size < 5) {
			assert.ok(!celdas.has(dadas), 'se da un sitio que ya tenía dueño');
			celdas.set(dadas, [valor, null]);
			punteros[puntero] = dadas;
		}
		if (nombre === 'redirigir' && this.leer(destino) !== undefined) {
			punteros[puntero] = this.leer(destino);
		}
		if (nombre === 'enlazar' && celdas.has(punteros[puntero]) && this.leer(destino) !== undefined) {
			celdas.get(punteros[puntero])[1] = this.leer(destino);
		}
		if (nombre === 'liberar') {
			celdas.delete(punteros[puntero]);
		}
		if (nombre === 'recoger') {
			this.perdidas().forEach(d => celdas.delete(d));
		}
		if (nombre === 'vaciar') {
			Object.assign(this, new Tabla());
		}
	}
}

const numero = v => (v === 'nulo' ? null : v);
const claves = sesion => sesion.traza.map(c => c.clave);

function comparar(modelo, tabla, contexto) {
	for (const p of NOMBRES) {
		assert.equal(numero(modelo.punteros[p].v), tabla.punteros[p], `${contexto}: el puntero ${p}`);
	}
	const celdas = new Map(modelo.nodos.map(n => [modelo.direccion(n.hueco), [n.v, numero(n.sig.v)]]));
	assert.deepEqual([...celdas].sort(), [...tabla.celdas].sort(), `${contexto}: lo que hay escrito`);
	assert.deepEqual(modelo.perdidos().map(n => modelo.direccion(n.hueco)).sort(), tabla.perdidas(), `${contexto}: los nodos perdidos`);
	assert.equal(modelo.nodos.length + modelo.libres.length, 5, `${contexto}: sobran o faltan huecos`);
}

test('nodos sueltos: punteros, enlaces y nodos perdidos coinciden con una tabla de números', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		let tabla = new Tabla();
		let perdidasAntes = [];
		alAzar(memoria, 'dinamica', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			tabla.hacer(nombre, args, nombre === 'reservar' ? numero(modelo.punteros[args.puntero].v) : null);
			comparar(modelo, tabla, contexto);
			// Se avisa de los nodos perdidos justo cuando se pierden, ni antes ni después.
			const nuevas = tabla.perdidas().filter(d => !perdidasAntes.includes(d));
			assert.equal(claves(sesion).some(c => c.startsWith('perdido.')), nuevas.length > 0, contexto);
			perdidasAntes = tabla.perdidas();
		} });
	}
});

test('al liberar se cuentan todos los que se quedan colgando', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		alAzar(memoria, 'dinamica', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, { puntero }) {
			const paso = sesion.traza.find(c => c.clave.startsWith('liberar.cuelga'));
			if (nombre !== 'liberar' || !paso) {
				return;
			}
			const { modelo } = sesion;
			const dir = modelo.punteros[puntero].v;
			const quienes = [
				...NOMBRES.filter(p => modelo.punteros[p].v === dir), ...modelo.nodos.filter(n => n.sig.v === dir).map(n => `el enlace de ${mostrar(n.v)}`)
			];
			assert.equal(paso.datos.quienes.texto, enumerar(quienes), contexto);
			assert.equal(paso.clave === 'liberar.cuelga', quienes.length === 1, contexto);
		} });
	}
});

function hacer(variante, acciones, parametros) {
	const sesion = new Sesion(memoria, { variante, parametros });
	for (const [nombre, args = {}] of acciones) {
		sesion.ejecutar(nombre, args);
	}
	return sesion;
}

const reservar = (valor, puntero) => ['reservar', { valor, puntero }];
const redirigir = (puntero, destino) => ['redirigir', { puntero, destino }];
const enlazar = (puntero, destino) => ['enlazar', { puntero, destino }];

test('seguir las flechas pasa por los mismos datos que se leen a mano, dirección a dirección', () => {
	let largos = 0;
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(memoria, 'dinamica', { semilla, operaciones: 40, revisar(sesion, contexto) {
			const { modelo } = sesion;
			const celdas = new Map(modelo.nodos.map(n => [modelo.direccion(n.hueco), [n.v, n.sig.v]]));
			for (const puntero of NOMBRES) {
				const datos = [];
				let dir = modelo.punteros[puntero].v;
				for (; celdas.has(dir) && datos.length <= 5; dir = celdas.get(dir)[1]) {
					datos.push(celdas.get(dir)[0]);
				}
				// Seguir no cambia nada, así que se puede hacer entre dos operaciones.
				sesion.ejecutar('seguir', { puntero });
				const final = sesion.traza.at(-1);
				const esperada = datos.length > 5 ? 'seguir.vuelta' : dir !== 'nulo' ? 'llegar.colgante' : datos.length > 0 ? 'seguir.fin' : 'llegar.nulo';
				assert.equal(final.clave, esperada, contexto);
				if (esperada === 'seguir.fin') {
					assert.equal(final.datos.valores.texto, enumerar(datos), contexto);
					largos += datos.length > 1 ? 1 : 0;
				}
			}
		} });
	}
	assert.ok(largos > 20);
});

test('perder los nodos y recogerlos después no vale para dejarlo todo limpio', () => {
	const reto = memoria.variantes.dinamica.retos.find(r => r.titulo === 'Dejarlo todo limpio');
	const sesion = hacer('dinamica', reto.preparar);

	const usadas = [];
	for (const [nombre, args] of [redirigir('p', 'nulo'), ['recoger', {}]]) {
		sesion.ejecutar(nombre, args);
		usadas.push(...claves(sesion));
	}
	assert.equal(sesion.modelo.nodos.length, 0);
	assert.equal(reto.logrado({ modelo: sesion.modelo, claves: usadas }), false);
});

test('copiar un puntero no copia el nodo', () => {
	const { modelo } = hacer('dinamica', [reservar(5, 'p'), redirigir('q', 'p')]);
	assert.equal(modelo.nodos.length, 1);
	assert.equal(modelo.destino(modelo.punteros.p), modelo.destino(modelo.punteros.q));
});

test('el sitio liberado se vuelve a dar, y el puntero colgante encuentra al nuevo', () => {
	const sesion = hacer('dinamica', [reservar(5, 'p'), redirigir('q', 'p'), ['liberar', { puntero: 'p' }], reservar(9, 'r'), ['seguir', { puntero: 'q' }]]);
	const { modelo } = sesion;
	assert.equal(modelo.punteros.q.v, modelo.punteros.r.v);
	assert.ok(modelo.cuelga(modelo.punteros.q) && !modelo.cuelga(modelo.punteros.r));
	assert.deepEqual(claves(sesion), ['llegar.ajeno', 'seguir.empieza', 'seguir.fin']);
});

test('liberar dos veces, seguir nulo y dar vueltas en círculo se detectan', () => {
	assert.deepEqual(claves(hacer('dinamica', [reservar(5, 'p'), ['liberar', { puntero: 'p' }], ['liberar', { puntero: 'p' }]])), ['llegar.colgante']);
	assert.deepEqual(claves(hacer('dinamica', [['seguir', { puntero: 'q' }]])), ['llegar.nulo']);
	assert.equal(claves(hacer('dinamica', [reservar(5, 'p'), reservar(8, 'q'), enlazar('p', 'q'), enlazar('q', 'p'), ['seguir', { puntero: 'p' }]])).at(-1), 'seguir.vuelta');
});

test('al perder el primero de una cadena se pierde lo que colgaba de él, y el recolector lo recupera', () => {
	const cadena = [reservar(5, 'p'), reservar(8, 'q'), enlazar('p', 'q'), redirigir('q', 'nulo')];
	const sesion = hacer('dinamica', [...cadena, redirigir('p', 'nulo')]);
	assert.deepEqual(sesion.modelo.perdidos().map(n => n.v), [5, 8]);
	sesion.ejecutar('recoger', {});
	assert.equal(sesion.modelo.nodos.length, 0);
	assert.equal(sesion.modelo.libres.length, 5);
});

test('las preguntas sobre un nodo que se deja de señalar tienen la respuesta buena', () => {
	let hechas = 0;
	for (let semilla = 1; semilla <= 25; semilla++) {
		alAzar(memoria, 'dinamica', { semilla, operaciones: 60, revisar(sesion, contexto) {
			sesion.traza.filter(c => c.datos.antes?.id && c.respuesta !== undefined).forEach(c => {
				const perdido = sesion.modelo.perdidos().some(n => n.id === c.datos.antes.id);
				assert.equal(c.respuesta, perdido ? 0 : 1, contexto);
				hechas++;
			});
		} });
	}
	assert.ok(hechas > 100);
});

test('el bloque se comporta como un arreglo de tamaño fijo, y las direcciones van de 4 en 4', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		let esperado = null;
		alAzar(memoria, 'estatica', { semilla, revisar(sesion, contexto, nombre, { valor, posicion }) {
			const { modelo } = sesion;
			esperado ??= Array(sesion.parametros.casillas).fill(null);
			if (nombre === 'anadir' && esperado.includes(null)) {
				esperado[esperado.indexOf(null)] = valor;
			}
			if (nombre === 'guardar') {
				esperado[posicion] = valor;
			}
			if (nombre === 'vaciar') {
				esperado.fill(null);
			}
			if (nombre === 'leer') {
				const final = sesion.traza.at(-1);
				assert.equal(final.datos.dir.texto, String(108 + 4 * posicion), contexto);
				assert.equal(final.clave, esperado[posicion] === null ? 'leer.vacia' : 'leer.dato', contexto);
			}
			assert.deepEqual(modelo.datos.map(d => d && d.v), esperado, contexto);
		} });
	}
});

test('un bloque lleno no crece', () => {
	const acciones = [1, 2, 3, 4].map(valor => ['anadir', { valor }]);
	const sesion = hacer('estatica', acciones, { casillas: 3 });
	assert.deepEqual(claves(sesion), ['anadir.lleno']);
	assert.deepEqual(sesion.modelo.datos.map(d => d.v), [1, 2, 3]);
});
