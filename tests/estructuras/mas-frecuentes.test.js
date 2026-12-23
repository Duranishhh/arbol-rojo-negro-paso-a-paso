import test from 'node:test';
import assert from 'node:assert/strict';
import frecuentes from '../../sitio/app/estructuras/conjuntos/mas-frecuentes/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const MAXIMO = 24;

// ---- Referencias: los métodos escritos con un Map, sin fichas ni dibujo -------------

const REFERENCIA = {
	mayoria(letras) {
		let [candidata, cuenta] = [null, 0];
		for (const letra of letras) {
			if (cuenta === 0) { [candidata, cuenta] = [letra, 1]; }
			else { cuenta += letra === candidata ? 1 : -1; }
		}
		return cuenta === 0 ? [] : [[candidata, cuenta]];
	},

	misraGries(letras, contadores) {
		const cuentas = new Map();
		for (const letra of letras) {
			if (cuentas.has(letra) || cuentas.size < contadores) {
				cuentas.set(letra, (cuentas.get(letra) || 0) + 1);
				continue;
			}
			for (const [otra, cuenta] of [...cuentas]) {
				if (cuenta === 1) { cuentas.delete(otra); }
				else { cuentas.set(otra, cuenta - 1); }
			}
		}
		return [...cuentas].sort();
	},

	ahorro(letras, contadores) {
		const sitios = [];
		for (const letra of letras) {
			const suyo = sitios.find(s => s[0] === letra);
			if (suyo) { suyo[1]++; }
			else if (sitios.length < contadores) { sitios.push([letra, 1]); }
			else {
				const bajo = Math.min(...sitios.map(s => s[1]));
				const i = sitios.findIndex(s => s[1] === bajo);
				sitios[i] = [letra, bajo + 1];
			}
		}
		return sitios.sort();
	}
};

/** Una de cada cuántas veces hay que salir, según el método y sus contadores. */
const PARTES = { mayoria: () => 2, misraGries: c => c + 1, ahorro: c => c };

const contar = letras => letras.reduce((veces, l) => veces.set(l, (veces.get(l) || 0) + 1), new Map());
const masDeUnaParte = (letras, partes) => [...contar(letras)].filter(([, veces]) => veces * partes > letras.length).map(([l]) => l).sort();
const cuentasDe = m => m.contadores.filter(c => c.letra !== null).map(c => [c.letra, c.fichas.length]).sort();
const soloLetras = texto => [...texto.toUpperCase()].filter(l => /[A-ZÑ]/.test(l));

/** Todas las palabras de un largo dado con unas letras dadas. */
function* palabras(alfabeto, largo, inicio = '') {
	if (inicio.length === largo) {
		yield inicio;
		return;
	}
	for (const letra of alfabeto) {
		yield* palabras(alfabeto, largo, inicio + letra);
	}
}

/** El modelo solo, sin dibujar nada, para poder probar muchos flujos. */
function procesar(variante, letras, contadores) {
	const modelo = new frecuentes.variantes[variante].modelo();
	modelo.crear({ contadores });
	modelo.llegan({ letras });
	return modelo;
}

/** Hace unas acciones y devuelve los pasos de la última. */
function ultima(variante, acciones, parametros) {
	const sesion = new Sesion(frecuentes, { variante, parametros });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion.traza;
}
const llegan = letras => ['llegan', { letras }];

// ---- Los tres métodos -----------------------------------------------------------------

for (const variante of ['mayoria', 'misraGries', 'ahorro']) {
	test(`${variante}: los contadores son los de la referencia y no se escapa ninguna frecuente`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let letras = [];
			alAzar(frecuentes, variante, { semilla, operaciones: 40, revisar(sesion, contexto, nombre, args) {
				const { modelo, traza, parametros } = sesion;
				const contadores = parametros.contadores ?? 1;
				if (nombre === 'vaciar') { letras = []; }
				if (nombre === 'llega') { letras = [...letras, ...soloLetras(args.valor)].slice(0, MAXIMO); }
				if (nombre === 'llegan') { letras = [...letras, ...soloLetras(args.letras)].slice(0, MAXIMO); }

				assert.equal(modelo.pasadas, letras.length, contexto);
				assert.deepEqual(cuentasDe(modelo), REFERENCIA[variante](letras, contadores), contexto);
				const esperadas = masDeUnaParte(letras, PARTES[variante](contadores));
				const con = new Set(cuentasDe(modelo).map(([l]) => l));
				assert.ok(esperadas.every(l => con.has(l)), `${contexto}: se ha escapado alguna de ${esperadas}`);
				if (nombre === 'comprobar') {
					const confirmadas = traza.filter(p => ['comprobar.si', 'comprobar.mayoria'].includes(p.clave)).map(p => p.datos.letra.texto).sort();
					assert.deepEqual(confirmadas, esperadas, contexto);
				}
				if (nombre === 'consultar') { revisarMargenes(traza.at(-1), letras, contexto); }
			} });
		}
	});
}

/** Lo que se asegura sin repasar tiene que ser verdad: cada letra, entre lo mínimo y lo máximo que se dice. */
function revisarMargenes({ clave, datos }, letras, contexto) {
	if (!datos.veces) {
		return;
	}
	const reales = contar(letras);
	for (const [, letra, min, max] of datos.veces.texto.matchAll(/(\p{L}), (?:entre )?(\d+)(?: y (\d+))?/gu)) {
		const veces = reales.get(letra);
		assert.ok(veces >= Number(min) && veces <= Number(max ?? min), `${contexto}: ${letra} sale ${veces} y se dice ${datos.veces.texto}`);
		reales.delete(letra);
	}
	const fuera = Number((clave === 'consultar.cortas' ? datos.perdidas : clave === 'consultar.largas' ? datos.minimo : { texto: 0 }).texto);
	reales.forEach((veces, letra) => assert.ok(veces <= fuera, `${contexto}: ${letra}, sin contador, sale ${veces} y se dice que como mucho ${fuera}`));
}

test('con todos los flujos cortos posibles, nunca se escapa una frecuente', () => {
	for (let largo = 1; largo <= 7; largo++) {
		for (const letras of palabras('ABCD', largo)) {
			for (const [variante, contadores] of [['mayoria', 1], ['misraGries', 2], ['misraGries', 3], ['ahorro', 2], ['ahorro', 3]]) {
				const con = cuentasDe(procesar(variante, letras, contadores)).map(([l]) => l);
				const faltan = masDeUnaParte([...letras], PARTES[variante](contadores)).filter(l => !con.includes(l));
				assert.deepEqual(faltan, [], `${variante} con ${contadores}: ${letras}`);
			}
		}
	}
});

test('la segunda vuelta dice bien cuántas veces hacen falta', () => {
	const minimo = (variante, letras) => ultima(variante, [llegan(letras), ['comprobar', {}]])[0].datos.minimo.texto;
	// La mitad de 6 y un tercio de 9 son justos: hace falta una más. Con 7 y con 5 se redondea hacia arriba.
	assert.equal(minimo('mayoria', 'AAAABC'), '4');
	assert.equal(minimo('mayoria', 'ABACAAB'), '4');
	assert.equal(minimo('misraGries', 'ABACBADBA'), '4');
	assert.equal(minimo('misraGries', 'ABCDE'), '2');
	assert.equal(minimo('ahorro', 'A'), '1');
});

// ---- Mayoría ------------------------------------------------------------------------

test('mayoría: ser la candidata no basta, y la segunda vuelta lo descubre', () => {
	const traza = ultima('mayoria', [llegan('AABBC'), ['comprobar', {}]]);
	assert.deepEqual(traza.map(p => p.clave), ['comprobar.candidata', 'comprobar.sinMayoria']);
	assert.equal(traza.at(-1).datos.letra.texto, 'C');
	assert.equal(traza.at(-1).datos.veces.texto, '1');
});

test('mayoría: con la mitad justa no hay mayoría', () => {
	assert.equal(ultima('mayoria', [llegan('AABACC'), ['comprobar', {}]]).at(-1).clave, 'mayoria.nadie');
	assert.equal(ultima('mayoria', [llegan('BCBA'), ['comprobar', {}]]).at(-1).clave.startsWith('comprobar.mayoria'), false);
	assert.equal(ultima('mayoria', [llegan('ABACAAB'), ['comprobar', {}]]).at(-1).clave, 'comprobar.mayoria');
});

test('en cada grupo anulado las letras son distintas, y con las que quedan suman todas', () => {
	for (const [variante, contadores] of [['mayoria', 1], ['misraGries', 2], ['misraGries', 4]]) {
		for (const letras of ['ABCABDAEBFAGAHABACAADA', 'AAAABBBBCCCCDDDDEEEE', 'ABCDEFGHIJKLMNOP']) {
			const m = procesar(variante, letras, contadores);
			m.grupos.forEach(g => assert.equal(new Set(g.fichas.map(f => f.v)).size, contadores + 1));
			const quedan = m.contadores.flatMap(c => c.fichas);
			const todas = [...m.grupos.flatMap(g => g.fichas), ...quedan].map(f => f.v).sort().join('');
			assert.equal(todas, [...letras].sort().join(''), `${variante}: ${letras}`);
		}
	}
});

// ---- Misra-Gries y Space-Saving --------------------------------------------------------

test('misra-gries: la que hace bajar a todos no ocupa el contador que deja libre', () => {
	const sesion = new Sesion(frecuentes, { variante: 'misraGries' });
	sesion.ejecutar(...llegan('AAB'));
	sesion.ejecutar('llega', { valor: 'c' });
	assert.deepEqual(sesion.traza.map(p => p.clave), ['misra.anula', 'misra.libera']);
	assert.deepEqual(cuentasDe(sesion.modelo), [['A', 1]]);
	sesion.ejecutar('llega', { valor: 'd' });
	assert.deepEqual(cuentasDe(sesion.modelo), [['A', 1], ['D', 1]]);
});

test('space-saving: la nueva hereda la cuenta más baja y suma la suya', () => {
	const sesion = new Sesion(frecuentes, { variante: 'ahorro' });
	sesion.ejecutar(...llegan('AAABBBCC'));
	sesion.ejecutar('llega', { valor: 'D' });
	assert.deepEqual(sesion.traza.map(p => p.clave), ['ahorro.menor', 'ahorro.hereda']);
	assert.deepEqual(cuentasDe(sesion.modelo), [['A', 3], ['B', 3], ['D', 3]]);
	assert.equal(sesion.modelo.contadores[2].fichas.filter(f => f.ajena).length, 2);
});

test('el dibujo se llena en 24 letras y lo dice, sin perder ninguna de las que cabían', () => {
	const sesion = new Sesion(frecuentes, { variante: 'misraGries' });
	sesion.ejecutar(...llegan('a, b a'.repeat(7)));
	sesion.ejecutar(...llegan('CCCCC'));
	assert.equal(sesion.traza.at(-1).clave, 'lleno');
	assert.equal(sesion.modelo.pasadas, MAXIMO);
	assert.equal(sesion.modelo.vecesReales('C'), 3);
	sesion.ejecutar('llega', { valor: 'Z' });
	assert.deepEqual(sesion.traza.map(p => p.clave), ['lleno']);
});
