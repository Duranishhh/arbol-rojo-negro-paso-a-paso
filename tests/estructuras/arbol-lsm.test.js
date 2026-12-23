import test from 'node:test';
import assert from 'node:assert/strict';
import arbolLSM from '../../sitio/app/estructuras/multicamino/arbol-lsm/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const CAPACIDADES = [2, 3, 4];
const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);
const LAPIDA = null;

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const cuentaDe = sesion => sesion.traza.at(-1).cuenta;
const porClave = pares => [...pares].sort((a, b) => a[0] - b[0]);
const plano = tramo => tramo.claves.map(e => [e.v, e.contenido]);

const nuevaSesion = (capacidad = 3) => new Sesion(arbolLSM, { variante: 'niveles', parametros: { capacidad } });
const poner = (sesion, pares) => pares.forEach(([clave, contenido]) => sesion.ejecutar('poner', { clave, contenido }));

/** Reúne tramos, del más nuevo al más viejo, escribiéndolos en un Map de viejo a nuevo. */
function reunir(tramos, sinLapidas) {
	const junto = new Map([...tramos].reverse().flat());
	return porClave(junto).filter(([, contenido]) => !(sinLapidas && contenido === LAPIDA));
}

/** El mismo almacén con listas de pares y sin mezclar en orden: sirve para comparar tramo a tramo. */
class Referencia {
	constructor(capacidad) {
		this.capacidad = capacidad;
		this.vaciar();
	}

	vaciar() {
		this.memoria = new Map();
		this.niveles = [[], [], []];
	}

	escribir(clave, contenido) {
		const cambia = this.memoria.has(clave);
		this.memoria.set(clave, contenido);
		if (!cambia && this.memoria.size === this.capacidad) {
			this.volcar();
		}
	}

	volcar() {
		if (this.memoria.size === 0) {
			return;
		}
		if (this.niveles[0].length === 2) {
			this.bajar([...this.niveles[0], ...this.niveles[1]], 1);
			if ((this.niveles[1][0] || []).length > 2 * this.capacidad) {
				this.bajar(this.niveles.slice(1).flat(), 2);
			}
		}
		this.niveles[0].unshift(porClave(this.memoria));
		this.memoria = new Map();
	}

	bajar(tramos, destino) {
		const debajo = this.niveles.slice(destino + 1).flat();
		const junto = reunir(tramos, debajo.length === 0);
		this.niveles = this.niveles.map((nivel, k) => (k < destino ? [] : k === destino ? (junto.length ? [junto] : []) : nivel));
	}

	compactar() {
		if (this.niveles.flat().length > 0) {
			this.bajar(this.niveles.flat(), 2);
		}
	}
}

test('cada operación deja la memoria y los tramos que tocan, y busca como un Map', () => {
	const vistas = new Set();
	for (const capacidad of CAPACIDADES) {
		for (const semilla of SEMILLAS) {
			const esperado = new Map();
			const referencia = new Referencia(capacidad);
			alAzar(arbolLSM, 'niveles', { semilla, operaciones: 90, parametros: { capacidad }, revisar(sesion, contexto, nombre, { clave, contenido }) {
				const claves = clavesDe(sesion);
				claves.forEach(c => vistas.add(c));
				if (nombre === 'poner' && claves[0] !== 'lleno') {
					esperado.set(clave, contenido);
					referencia.escribir(clave, contenido);
				}
				if (nombre === 'borrar' && claves[0] !== 'lleno') {
					esperado.delete(clave);
					referencia.escribir(clave, LAPIDA);
				}
				if (nombre === 'volcar' || nombre === 'compactar') { referencia[nombre](); }
				if (nombre === 'vaciar') {
					esperado.clear();
					referencia.vaciar();
				}
				if (nombre === 'buscar') {
					const final = sesion.traza.at(-1);
					const esta = /^buscar\.(si|enMemoria)$/.test(final.clave);
					assert.equal(esta, esperado.has(clave), contexto);
					assert.ok(!esta || final.datos.contenido.texto === esperado.get(clave), contexto);
				}
				const { modelo } = sesion;
				assert.deepEqual(modelo.vigentes(), porClave(esperado), contexto);
				assert.deepEqual(plano({ claves: modelo.memoria }), porClave(referencia.memoria), contexto);
				assert.deepEqual(modelo.niveles.map(nivel => nivel.map(plano)), referencia.niveles, contexto);
			} });
		}
	}
	assert.deepEqual(Object.keys(arbolLSM.textos).filter(c => c.startsWith('mezcla.') && !vistas.has(c)), []);
});

test('las lecturas de una búsqueda son las que hacen falta, contadas a mano', () => {
	let falsas = 0;
	for (const capacidad of CAPACIDADES) {
		for (const semilla of SEMILLAS) {
			alAzar(arbolLSM, 'niveles', { semilla: semilla + 50, operaciones: 60, parametros: { capacidad }, revisar({ modelo, traza }, contexto) {
				const sonda = nuevaSesion(capacidad);
				sonda.modelo.restaurar(modelo.fotografiar());
				if (modelo.lugares().every(l => l.claves.length === 0)) {
					return;
				}
				for (let clave = 0; clave < 100; clave += 7) {
					sonda.modelo.cuenta = {};
					const pasos = [];
					sonda.modelo.grabador = { pasos: 0, alPaso: (...p) => pasos.push(p) };
					sonda.modelo.buscar({ clave });
					const dentro = modelo.memoria.some(e => e.v === clave);
					const lista = modelo.tramos();
					const donde = lista.findIndex(t => t.claves.some(e => e.v === clave));
					const recorridos = dentro ? [] : donde < 0 ? lista : lista.slice(0, donde + 1);
					const falsaAlarma = pasos.filter(([c]) => c === 'buscar.falsaAlarma').length;
					falsas += falsaAlarma;
					assert.equal(pasos.filter(([c]) => c.startsWith('filtro.')).length, recorridos.length, `${contexto}, al buscar ${clave}`);
					assert.equal(sonda.modelo.cuenta.lecturas ?? 0, falsaAlarma + (!dentro && donde >= 0 ? 1 : 0), `${contexto}, al buscar ${clave}`);
				}
				assert.ok(traza.length > 0);
			} });
		}
	}
	assert.ok(falsas > 0, 'tiene que haber alguna falsa alarma');
});

test('un tramo escrito nunca se modifica, ni siquiera mientras se mezcla', () => {
	for (const capacidad of CAPACIDADES) {
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 13 + capacidad);
			const { modelo } = nuevaSesion(capacidad);
			const escritos = new Map();
			modelo.grabador = { pasos: 0, alPaso(clave) {
				modelo.tramos().filter(t => t.filtro).forEach(t => {
					const ahora = JSON.stringify(t);
					assert.equal(escritos.get(t.id) ?? ahora, ahora, `${clave}, semilla ${semilla}`);
					escritos.set(t.id, ahora);
				});
			} };
			for (let k = 0; k < 80; k++) {
				modelo.cuenta = {};
				const clave = azar.entre(1, 14);
				azar.real() < 0.7 ? modelo.poner({ clave, contenido: `${k}` }) : modelo.borrar({ clave });
			}
			assert.ok(escritos.size > 5);
		}
	}
});

test('la mezcla escribe en orden, sin repetir, y cada pregunta tiene la respuesta correcta', () => {
	for (const capacidad of CAPACIDADES) {
		for (const semilla of SEMILLAS) {
			alAzar(arbolLSM, 'niveles', { semilla: semilla + 100, operaciones: 80, parametros: { capacidad }, revisar: ({ traza }, contexto) => traza.forEach(({ clave, datos, respuesta, figura }, i) => {
				const donde = `${contexto}, paso ${i + 1} (${clave})`;
				const haySegundoNivel = figura.piezas.has('hueco2') === false;
				if (clave === 'mezcla.menor') {
					const opciones = respuesta.opciones.map(o => Number(datos[o.slice(1, -1)].texto));
					assert.equal(opciones[respuesta.correcta], Math.min(...opciones), donde);
				}
				if (clave === 'mezcla.lapidaPasa') { assert.ok(haySegundoNivel && figura.piezas.has('nombre.mezcla'), donde); }
				if (clave === 'volcar.escribe' && respuesta !== undefined) { assert.ok(!clavesDe({ traza }).includes('nivel0.lleno'), donde); }
				if (clave === 'mezcla.siguen' || clave === 'mezcla.resto') {
					assert.equal(Number(datos.n.texto), datos.claves.texto.split(/, | y | e /).length, donde);
				}
			}) });
		}
	}
});

test('borrar no libera sitio hasta que una mezcla llega al fondo', () => {
	const sesion = nuevaSesion();
	poner(sesion, [[10, 'A'], [20, 'B'], [40, 'C']]);
	const ocupadas = () => sesion.modelo.lugares().reduce((n, l) => n + l.claves.length, 0);
	sesion.ejecutar('borrar', { clave: 20 });
	assert.equal(ocupadas(), 4, 'la lápida se suma a lo que ya había');
	sesion.ejecutar('volcar');
	sesion.ejecutar('compactar');
	assert.equal(ocupadas(), 2);
	assert.deepEqual(sesion.modelo.versiones(20), []);
});

test('una lápida sobrevive mientras quede algo más abajo', () => {
	const ejemplo = arbolLSM.variantes.niveles.escenarios.find(e => e.titulo === 'Una lápida que aún hace falta');
	const sesion = nuevaSesion();
	sesion.ejecutarVarias([...ejemplo.preparar, ...ejemplo.mostrar], Infinity);
	assert.deepEqual(sesion.modelo.versiones(20).map(e => e.contenido), [LAPIDA, 'B']);
	assert.equal(clavesDe(sesion).at(-1), 'buscar.lapida');
	sesion.ejecutar('compactar');
	assert.deepEqual(sesion.modelo.versiones(20), []);
	assert.equal(cuentaDe(sesion).lecturas, 3);
});
