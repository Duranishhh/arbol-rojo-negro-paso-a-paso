import test from 'node:test';
import assert from 'node:assert/strict';
import filtro from '../../sitio/app/estructuras/conjuntos/filtro-cociente/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const VACIA = { resto: null, ocupada: 0, continua: 0, desplazada: 0 };

/**
 * Referencia: la tabla solo depende de qué huellas hay, no del orden en que
 * llegaron. Se ordenan y cada una va a su casilla o a la siguiente a la última
 * usada. Con dos vueltas, la segunda ya cuenta lo que se sale por el final.
 */
function tablaDe(claves) {
	const huellas = [...new Set(claves.map(c => c % 100))].sort((a, b) => a - b);
	const tabla = Array.from({ length: 10 }, () => ({ ...VACIA }));
	let libre = 0;
	for (const vuelta of [0, 10]) {
		huellas.forEach((huella, i) => {
			const q = Math.floor(huella / 10);
			const sitio = Math.max(libre, vuelta + q);
			libre = sitio + 1;
			if (vuelta === 10) {
				const continua = i > 0 && Math.floor(huellas[i - 1] / 10) === q;
				Object.assign(tabla[sitio % 10], { resto: huella % 10, continua: Number(continua), desplazada: Number(sitio % 10 !== q) });
				tabla[q].ocupada = 1;
			}
		});
	}
	return tabla;
}

const tablaReal = modelo => modelo.casillas.map(({ dato, ocupada, continua, desplazada }) => ({ resto: dato ? dato.v : null, ocupada, continua, desplazada }));

/** La respuesta de una consulta, leída de sus pasos. */
const dijoQuiza = traza => traza.some(p => p.clave === 'mirar.igual');

function hacer(acciones) {
	const sesion = new Sesion(filtro, { variante: 'clasico' });
	const pasos = acciones.flatMap(([nombre, valor]) => {
		sesion.ejecutar(nombre, { valor });
		return [...sesion.traza];
	});
	return { sesion, modelo: sesion.modelo, pasos, claves: pasos.map(p => p.clave) };
}
const con = (operacion, ...valores) => valores.map(v => [operacion, v]);

test('la tabla, con sus tres bits, es la de la referencia tras cada operación', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		let anadidas = [];
		alAzar(filtro, 'clasico', { semilla, operaciones: 60, revisar({ modelo, traza }, contexto, nombre, args) {
			if (nombre === 'vaciar') { anadidas = []; }
			if (nombre === 'anadir' && anadidas.length < 8 && !anadidas.includes(args.valor)) { anadidas.push(args.valor); }
			assert.deepEqual(modelo.claves.map(d => d.v), anadidas, contexto);
			assert.deepEqual(tablaReal(modelo), tablaDe(anadidas), contexto);
			if (nombre === 'consultar') {
				const huellaDentro = anadidas.some(c => c % 100 === args.valor % 100);
				assert.equal(dijoQuiza(traza), huellaDentro, contexto);
				assert.equal(traza.at(-1).clave === 'consultar.acierto', anadidas.includes(args.valor), contexto);
				assert.equal(traza.at(-1).clave === 'consultar.falso', huellaDentro && !anadidas.includes(args.valor), contexto);
			}
		} });
	}
});

test('responde bien a las cien huellas posibles, también con racimos que dan la vuelta', () => {
	const tablas = [[], [41, 47, 52, 63], [90, 91, 95, 98, 8, 3, 15, 99], [77, 71, 82, 88, 93, 94, 1, 5], [0, 9, 10, 19, 20, 29, 30, 39]];
	for (const claves of tablas) {
		const { sesion } = hacer(con('anadir', ...claves));
		for (let huella = 0; huella < 100; huella++) {
			sesion.ejecutar('consultar', { valor: huella });
			assert.equal(dijoQuiza(sesion.traza), claves.includes(huella), `${huella} en ${claves}`);
		}
	}
});

test('el orden de llegada no cambia la tabla', () => {
	const claves = [90, 95, 8, 91, 3];
	const permutar = lista => (lista.length < 2 ? [lista] : lista.flatMap((c, i) => permutar(lista.filter((_, j) => j !== i)).map(r => [c, ...r])));
	for (const orden of permutar(claves)) {
		assert.deepEqual(tablaReal(hacer(con('anadir', ...orden)).modelo), tablaDe(claves), orden.join(' '));
	}
});

test('las huellas se recuperan solo con los restos y los bits', () => {
	for (const claves of [[341, 47, 152, 563], [90, 91, 95, 98, 8, 3]]) {
		const { modelo } = hacer(con('anadir', ...claves));
		assert.deepEqual(Object.values(modelo.recuperar()).sort((a, b) => a - b), claves.map(c => c % 100).sort((a, b) => a - b));
	}
});

test('una huella repetida no ocupa otra casilla', () => {
	const { modelo, claves } = hacer(con('anadir', 47, 147, 47));
	assert.equal(modelo.casillas.filter(c => c.dato).length, 1);
	assert.equal(claves.filter(c => c === 'anadir.mismaHuella').length, 1);
	assert.equal(claves.at(-1), 'anadir.repetida');
});

test('con «ocupada» a 0 basta mirar una casilla, aunque tenga un resto de otra', () => {
	const { pasos } = hacer([...con('anadir', 41, 47), ['consultar', 58]]);
	assert.equal(pasos.at(-1).clave, 'consultar.ajena');
	assert.equal(pasos.at(-1).cuenta.accesos, 1);
});

test('lleno: no entra ninguna más y todas siguen estando', () => {
	const { modelo, claves } = hacer(con('anadir', 90, 91, 92, 93, 94, 95, 96, 97, 98));
	assert.equal(claves.at(-1), 'lleno');
	assert.deepEqual(tablaReal(modelo), tablaDe([90, 91, 92, 93, 94, 95, 96, 97]));
});

test('al buscar un tramo empujado se nombra la casilla donde empieza de verdad', () => {
	const { sesion } = hacer(con('anadir', 90, 91, 95, 8, 3, 15));
	const empiezaEn = { 0: 2, 1: 4 };
	for (const [q, inicio] of Object.entries(empiezaEn)) {
		sesion.ejecutar('consultar', { valor: q * 10 + 9 });
		const paso = sesion.traza.find(p => p.clave === 'racimo.llegar');
		assert.equal(paso.datos.inicio.texto, '9');
		assert.equal(paso.datos.p.texto, String(inicio));
	}
});
