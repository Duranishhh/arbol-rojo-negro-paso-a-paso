import test from 'node:test';
import assert from 'node:assert/strict';
import burrows from '../../sitio/app/estructuras/textos/burrows-wheeler/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;

// ---- Referencias por fuerza bruta -------------------------------------------------

const ALFABETO = '$abcdefghijklmnñopqrstuvwxyz';
const cifrar = texto => [...texto].map(c => String.fromCharCode(65 + ALFABETO.indexOf(c))).join('');
const descifrar = texto => [...texto].map(c => ALFABETO[c.charCodeAt(0) - 65]).join('');
const porAlfabeto = lista => lista.map(cifrar).sort().map(descifrar);

const rotaciones = texto => [...texto].map((_, i) => texto.slice(i) + texto.slice(0, i));
const transformada = texto => porAlfabeto(rotaciones(`${texto}$`)).map(fila => fila.at(-1)).join('');

/** La inversa de manual: poner la columna delante y ordenar, una vez por letra. */
function inversa(columna) {
	let filas = [...columna].map(() => '');
	for (let k = 0; k < columna.length; k++) {
		filas = porAlfabeto(filas.map((fila, i) => columna[i] + fila));
	}
	return filas.find(fila => fila.endsWith('$')).slice(0, -1);
}

const sitios = (texto, patron) => [...texto].map((_, i) => i).filter(i => texto.startsWith(patron, i));

/** Textos al azar con pocas letras, para que se repitan mucho. */
function textosAlAzar(cuantos, semilla) {
	const azar = crearAzar(semilla);
	return Array.from({ length: cuantos }, () => {
		const letras = azar.elegir(['ab', 'abc', 'anñz', 'aeiourst']);
		return Array.from({ length: azar.entre(1, 11) }, () => azar.elegir(letras)).join('');
	});
}

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const ultimo = sesion => sesion.traza.at(-1);
const abrir = (variante, ...acciones) => {
	const sesion = new Sesion(burrows, { variante });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
};

/** Las letras de una tira del dibujo, de izquierda a derecha. */
const leerTira = (figura, prefijo) => [...figura.piezas.values()].filter(p => p.tipo === 'valor' && p.clave.startsWith(prefijo)).sort((a, b) => a.x - b.x).map(p => p.texto).join('');

// ---- Transformar --------------------------------------------------------------------

test('la transformada es la última columna de las rotaciones ordenadas', () => {
	assert.equal(abrir('transformar', ['transformar', { valor: 'banana' }]).modelo.ultimaColumna, 'annb$aa');
	assert.equal(abrir('transformar', ['transformar', { valor: 'abracadabra' }]).modelo.ultimaColumna, 'ard$rcaaaabb');
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let texto = null;
		alAzar(burrows, 'transformar', { semilla, operaciones: 25, revisar(sesion, contexto, nombre, { valor }) {
			texto = nombre === 'transformar' ? valor : texto;
			if (texto === null) {
				assert.deepEqual(clavesDe(sesion), ['sinTexto'], contexto);
				return;
			}
			const m = sesion.modelo;
			assert.equal(m.texto, `${texto}$`, contexto);
			assert.deepEqual(m.filas.map((_, k) => m.fila(k)), porAlfabeto(rotaciones(`${texto}$`)), contexto);
			assert.equal(m.salida.map(d => d.v).join(''), transformada(texto), contexto);
			assert.equal(leerTira(ultimo(sesion).figura, 'lado/salida/'), transformada(texto), `${contexto}: lo dibujado`);
		} });
	}
});

test('sin la tabla sale lo mismo, y con textos muy repetidos también', () => {
	for (const texto of textosAlAzar(150, 5)) {
		const sesion = abrir('transformar', ['transformar', { valor: texto }], ['sinTabla', {}]);
		assert.equal(sesion.modelo.salida.map(d => d.v).join(''), transformada(texto), texto);
		assert.equal(leerTira(ultimo(sesion).figura, 'lado/salida/'), transformada(texto), texto);
	}
});

test('mientras se ordenan, las filas empatadas se arreglan bloque a bloque', () => {
	const sesion = abrir('transformar', ['transformar', { valor: 'abracadabra' }]);
	assert.equal(clavesDe(sesion).filter(c => c === 'ordena.empate').length, 3, 'empatan las que empiezan por a, por b y por r');
	assert.equal(clavesDe(abrir('transformar', ['transformar', { valor: 'luz' }])).includes('ordena.empate'), false);
	for (const cuadro of sesion.traza.filter(c => c.clave === 'ordena.empate')) {
		assert.equal(cuadro.respuesta.opciones[cuadro.respuesta.correcta], cuadro.datos.primera.texto);
	}
});

test('sin la tabla, la última frase cuenta bien las filas que faltan', () => {
	const clave = texto => ultimo(abrir('transformar', ['transformar', { valor: texto }], ['sinTabla', {}])).clave;
	assert.equal(clave('a'), 'sufijos.nada');
	assert.equal(clave('ab'), 'sufijos.resto');
});

// ---- Deshacer -----------------------------------------------------------------------

test('deshacer recupera cualquier texto', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		for (const texto of textosAlAzar(12, semilla)) {
			const sesion = abrir('deshacer', ['deshacer', { valor: transformada(texto) }]);
			assert.equal(sesion.modelo.textoRecuperado, `${texto}$`, texto);
			assert.equal(ultimo(sesion).clave, 'leer.fin', texto);
			assert.equal(ultimo(sesion).datos.texto.texto, `«${texto}»`);
			assert.equal(leerTira(ultimo(sesion).figura, 'texto/'), `${texto}$`, `${texto}: lo dibujado`);
		}
	}
});

test('las preguntas tienen una sola respuesta, y es la que se ve después', () => {
	let hechas = 0;
	for (const texto of textosAlAzar(80, 7)) {
		const deshecho = abrir('deshacer', ['deshacer', { valor: transformada(texto) }]);
		for (const { clave, datos, respuesta } of deshecho.traza.filter(c => c.clave.startsWith('leer.') && c.respuesta)) {
			assert.equal(respuesta.opciones[respuesta.correcta], `En ${clave === 'leer.fin' ? '«$»' : datos.letra.texto}`, texto);
			assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length, texto);
			hechas++;
		}
		const buscado = abrir('buscar', ['preparar', { texto }], ['buscar', { valor: texto.slice(-3) }]);
		for (const { datos, respuesta } of buscado.traza.filter(c => c.clave === 'buscar.salta' && c.respuesta)) {
			assert.match(respuesta.opciones[respuesta.correcta], new RegExp(`^En las? filas? ${datos.filas.texto}$`), texto);
			assert.ok(respuesta.opciones.length > 1 && new Set(respuesta.opciones).size === respuesta.opciones.length, texto);
			hechas++;
		}
	}
	assert.ok(hechas > 80, String(hechas));
});

test('una columna cualquiera se da por buena solo si sale de algún texto', () => {
	const vistas = { buenas: 0, malas: 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(burrows, 'deshacer', { semilla, operaciones: 25, revisar(sesion, contexto, nombre, { valor }) {
			const candidato = inversa(valor);
			const buena = transformada(candidato) === valor;
			assert.equal(ultimo(sesion).clave, buena ? 'leer.fin' : 'leer.corta', contexto);
			if (buena) {
				assert.equal(sesion.modelo.textoRecuperado, `${candidato}$`, contexto);
			}
			vistas[buena ? 'buenas' : 'malas']++;
		} });
	}
	assert.ok(vistas.buenas > SEMILLAS && vistas.malas > SEMILLAS, JSON.stringify(vistas));
});

test('todas las columnas de cuatro letras o menos con «a» y «b»', () => {
	let columnas = ['$'];
	for (let largo = 1; largo <= 4; largo++) {
		columnas = [...new Set(columnas.flatMap(c => [...c, ''].flatMap((_, i) => ['a', 'b'].map(l => c.slice(0, i) + l + c.slice(i)))))];
		for (const columna of columnas) {
			const buena = transformada(inversa(columna)) === columna;
			assert.equal(ultimo(abrir('deshacer', ['deshacer', { valor: columna }])).clave, buena ? 'leer.fin' : 'leer.corta', columna);
		}
	}
});

// ---- Buscar -------------------------------------------------------------------------

test('buscar cuenta y sitúa las apariciones igual que mirando el texto', () => {
	const vistas = { ninguna: 0, una: 0, varias: 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let texto = null;
		alAzar(burrows, 'buscar', { semilla, operaciones: 50, revisar(sesion, contexto, nombre, args) {
			texto = nombre === 'preparar' ? args.texto : texto;
			if (nombre !== 'buscar' || texto === null) {
				return;
			}
			const esperados = sitios(texto, args.valor);
			const claves = clavesDe(sesion);
			assert.equal(claves.includes('buscar.fin'), esperados.length > 0, contexto);
			if (esperados.length > 0) {
				const fin = sesion.traza.find(c => c.clave === 'buscar.fin');
				assert.equal(Number(fin.datos.cuantas.texto), esperados.length, contexto);
				const corchetes = [...ultimo(sesion).figura.piezas.values()].filter(p => p.tipo === 'tramo').map(p => Number(p.id.slice(4)));
				assert.deepEqual(corchetes.sort((a, b) => a - b), esperados, contexto);
			}
			vistas[['ninguna', 'una'][esperados.length] || 'varias']++;
		} });
	}
	assert.ok(Object.values(vistas).every(n => n > SEMILLAS), JSON.stringify(vistas));
});

test('en cada paso, las filas marcadas son las que empiezan por lo leído', () => {
	for (const [i, texto] of textosAlAzar(60, 11).entries()) {
		const patron = texto.slice(i % texto.length, i % texto.length + 4);
		const sesion = abrir('buscar', ['preparar', { texto }], ['buscar', { valor: patron }]);
		const filas = porAlfabeto(rotaciones(`${texto}$`));
		const pasos = sesion.traza.filter(c => ['buscar.ultima', 'buscar.salta'].includes(c.clave));
		assert.equal(pasos.length, patron.length, `${texto}, ${patron}`);
		pasos.forEach((cuadro, k) => {
			const leido = patron.slice(patron.length - 1 - k);
			const esperadas = filas.map((f, fila) => (f.startsWith(leido) ? fila : -1)).filter(f => f >= 0);
			assert.deepEqual(cuadro.datos.filas.texto.split(/, | y /).map(Number), esperadas, `${texto}, ${leido}`);
			const tramo = cuadro.figura.piezas.get('tramo');
			assert.equal(tramo.h / 32, esperadas.length, `${texto}, ${leido}: lo dibujado`);
		});
	}
});

test('el trabajo de buscar depende del patrón y no del texto', () => {
	for (const texto of textosAlAzar(40, 3)) {
		const patron = texto.slice(0, 3);
		const sesion = abrir('buscar', ['preparar', { texto }], ['buscar', { valor: patron }]);
		assert.equal(ultimo(sesion).cuenta.consultas, 2 * patron.length - 1);
	}
});
