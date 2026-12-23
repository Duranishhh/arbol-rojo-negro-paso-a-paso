import { definir, texto } from '../../../nucleo/definir.js';
import { FiltroBloom, FiltroContadores, casilla } from './modelo.js';
import { dibujarBits, dibujarContadores } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Campos --------------------------------------------------------------------

const PALABRAS = 'gato perro luna sol mar casa pan queso mesa silla lobo pato rana tren barco nube flor piedra libro reloj llave vino sal uva pera coco kiwi mango tigre zorro oso foca pez red rey voz tarta hoja nido lago'.split(' ');
const ayuda = 'solo letras de la a a la z, sin tildes, y como mucho 8 por palabra.';
const unaPalabra = proponer => texto('valor', 'Palabra', { largo: 8, minusculas: true, patron: /^[a-zñ]+$/i, ayuda, proponer });
const nueva = unaPalabra((m, azar) => azar.elegir(PALABRAS));
/** A veces una que está y a veces cualquiera, para ver los dos casos. */
const estaOno = unaPalabra((m, azar) => (m.palabras.length > 0 && azar.real() < 0.5 ? azar.elegir(m.palabras).v : azar.elegir(PALABRAS)));
const varias = texto('palabras', 'Palabras', {
	largo: 107, minusculas: true, patron: /^[a-zñ]{1,8}([ ,]+[a-zñ]{1,8}){0,11}$/i, ayuda,
	proponer: (m, azar) => [...new Set(Array.from({ length: 5 }, () => azar.elegir(PALABRAS)))].join(' ')
});

const hacer = operacion => (...palabras) => palabras.map(valor => [operacion, { valor }]);
const anadir = hacer('anadir');
const consultar = hacer('consultar');
const quitar = hacer('quitar');
const cargar = palabras => [['cargar', { palabras }]];

// ---- Reglas --------------------------------------------------------------------

/** Las posiciones de palabras añadidas que están a 0. Nunca debería haber ninguna. */
const negadas = m => [...new Set(m.palabras.flatMap(d => m.posicionesDe(d.v)))].filter(p => m.casillas[p] === 0).map(casilla);
const sinCulpables = culpables => culpables.length === 0 || culpables;
/** Los unos que no ha puesto nadie. La palabra que se está añadiendo también cuenta. */
const sinDueño = m => m.casillas.flatMap((valor, p) => (valor === 1 && m.usan(p).length === 0 && !m.actual?.posiciones.includes(p) ? [casilla(p)] : []));
const dondeFalla = (m, falla) => sinCulpables(m.casillas.map((valor, p) => [valor, p]).filter(([valor, p]) => falla(valor, m.usan(p).length)).map(([, p]) => casilla(p)));

// ---- Variantes -----------------------------------------------------------------

const tamano = { titulo: 'Tamaño', min: 8, max: 24, inicial: 16 };
const funciones = { titulo: 'Funciones', min: 1, max: 6, inicial: 3 };

const clasico = {
	titulo: 'Clásico',
	resumen: 'Un bit por posición. Se puede añadir y consultar, pero no quitar.',
	modelo: FiltroBloom,
	dibujar: dibujarBits,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'descartado', 'error'],
	parametros: { tamano, funciones },
	operaciones: {
		anadir: { titulo: 'Añadir', principal: true, campos: [nueva], ayuda: 'Pone un 1 en cada posición de la palabra' },
		consultar: { titulo: 'Consultar', campos: [estaOno], frecuencia: 7, ayuda: 'Dice «seguro que no» o «puede que sí»' },
		quitar: { titulo: 'Quitar', campos: [estaOno], ayuda: 'Por qué aquí no se puede' },
		cargar: { titulo: 'Añadir varias', campos: [varias], frecuencia: 1, ayuda: 'Una detrás de otra, a un paso por palabra.' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{ texto: 'Toda palabra añadida tiene todas sus posiciones a 1.', revisar: m => sinCulpables(negadas(m)) },
		{ texto: 'Cada 1 lo puso alguna palabra añadida.', revisar: m => sinCulpables(sinDueño(m)) }
	],
	costes: [
		{ operacion: 'Añadir o consultar', medio: '1', peor: '1', porque: 'Tantas posiciones como funciones hash, haya las palabras que haya.' },
		{ operacion: 'Prepararlo vacío', medio: 'n', peor: 'n', porque: 'Aquí n es el tamaño de la fila, que hay que poner a 0.' }
	],
	memoria: 'para fallar 1 vez de cada 100, unos 10 bits por palabra, sea corta o larga. Guardar las palabras ocuparía bastante más.',
	escenarios: [
		{ titulo: 'Añadir una palabra y preguntar por ella', texto: 'Cada palabra pone a 1 tres bits, aunque alguno ya lo estuviera.', preparar: anadir('gato', 'perro'), mostrar: [...anadir('llave'), ...consultar('llave')], muestra: ['calcular', 'poner.nueva', 'poner.compartida', 'anadir.fin', 'consultar.acierto'] },
		{ titulo: 'Seguro que no está', texto: 'Dos unos no dicen nada. Un solo 0 lo dice todo.', preparar: anadir('gato', 'perro', 'luna'), mostrar: consultar('coco'), muestra: ['mirar.bit.primera', 'mirar.bit.otra', 'mirar.bit.cero'] },
		{ titulo: 'El filtro se confunde', texto: 'Nadie ha añadido voz, pero entre otras tres palabras han puesto a 1 sus tres bits.', preparar: anadir('gato', 'perro', 'luna'), mostrar: consultar('voz'), muestra: ['consultar.quiza', 'consultar.falso'] },
		{ titulo: 'Por qué no se puede quitar', texto: 'Un bit no recuerda cuántas palabras lo necesitan.', preparar: anadir('gato', 'perro', 'llave'), mostrar: quitar('gato'), muestra: ['quitar.tentacion', 'quitar.compartida'] },
		{ titulo: 'Un filtro demasiado lleno', texto: 'Cuantas más palabras, más unos, y más fácil es que se confunda.', mostrar: [...cargar('gato perro luna pan llave flor mesa reloj'), ...consultar('rana')], muestra: ['cargar.palabra', 'cargar.saturado', 'consultar.falso'] },
		{ titulo: 'Más funciones no es siempre mejor', texto: 'Con tres funciones, estas cinco palabras dejan 5 posiciones a 0. Con seis no queda ninguna.', parametros: { funciones: 6 }, mostrar: cargar('gato perro luna lago mesa'), muestra: ['cargar.palabra', 'cargar.saturado'] }
	],
	retos: [
		{
			titulo: 'Engaña al filtro', texto: 'Este filtro tiene una sola función. Consulta una palabra que no esté en la lista y consigue un «puede que sí».', parametros: { funciones: 1 }, preparar: anadir('gato', 'perro', 'luna', 'casa', 'barco', 'tren'), limite: 5,
			pista: 'No hay truco: ve probando palabras cortas y fíjate en qué posiciones salen.', solucion: consultar('pan'), logrado: ({ claves }) => claves.includes('consultar.falso')
		},
		{
			titulo: 'Sin compartir nada', texto: 'Añade tres palabras que no compartan ni un solo bit.', limite: 3,
			pista: 'Consultar gasta una operación. Si una comparte bit, deshaz y prueba con otra.', solucion: anadir('gato', 'perro', 'luna'),
			logrado: ({ modelo }) => modelo.palabras.length === 3 && modelo.casillas.filter(Boolean).length === 3 * modelo.funciones
		}
	],
	casosLimite: [
		[...consultar('sol'), ...quitar('sol'), ...anadir('sol', 'sol'), ...quitar('sol'), ...cargar('sol'), ...cargar('sol mar sol')],
		[...cargar('gato perro luna sol mar casa pan queso mesa silla lobo pato'), ...anadir('rana', 'gato'), ...cargar('gato rana tren'), ...consultar('ñu')]
	]
};

const contadores = {
	titulo: 'Con contadores',
	leyenda: { borrar: 'Se va a quitar' },
	resumen: 'Un contador en vez de un bit. Así también se puede quitar, a cambio de ocupar unas cuatro veces más.',
	modelo: FiltroContadores,
	dibujar: dibujarContadores,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'descartado', 'error'],
	parametros: {
		tamano, funciones,
		tope: { titulo: 'Tope', opciones: [[3, '3 (2 bits)'], [15, '15 (4 bits)']], inicial: 15 }
	},
	operaciones: {
		anadir: { titulo: 'Añadir', principal: true, campos: [nueva], ayuda: 'Suma 1 en cada posición de la palabra' },
		quitar: { titulo: 'Quitar', campos: [estaOno], ayuda: 'Resta 1 en cada posición de la palabra' },
		consultar: { titulo: 'Consultar', campos: [estaOno], frecuencia: 7, ayuda: 'Mira si algún contador está a 0' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{ texto: 'Ninguna palabra añadida tiene un contador a 0, salvo que se haya quitado algo que no estaba.', revisar: m => m.indebidas > 0 || sinCulpables(negadas(m)) },
		{ texto: 'Cada contador dice cuántas palabras pasan por él, salvo que llegara al tope o se haya quitado algo que no estaba.', revisar: m => m.indebidas > 0 || dondeFalla(m, (valor, palabras) => valor !== palabras && valor !== m.tope) }
	],
	costes: [
		{ operacion: 'Añadir, quitar o consultar', medio: '1', peor: '1', porque: 'Tantas posiciones como funciones hash, haya las palabras que haya.' },
		{ operacion: 'Prepararlo vacío', medio: 'n', peor: 'n', porque: 'Aquí n es el tamaño de la fila, que hay que poner a 0.' }
	],
	memoria: 'lo normal son 4 bits por contador: cuatro veces lo que ocupa el clásico.',
	escenarios: [
		{ titulo: 'Quitar una sin estropear a otra', texto: 'Las dos comparten posición: su contador baja, pero no llega a 0.', preparar: anadir('perro', 'llave', 'gato'), mostrar: [...quitar('gato'), ...consultar('llave')], muestra: ['quitar.comprobada', 'restar.compartida', 'quitar.fin', 'consultar.acierto'] },
		{ titulo: 'Añadir es sumar', texto: 'Donde el clásico no cambiaba nada, aquí queda la cuenta.', preparar: anadir('gato', 'perro'), mostrar: anadir('llave'), muestra: ['sumar', 'sumar.compartida', 'anadir.finContadores'] },
		{ titulo: 'Quitar algo que nunca estuvo', texto: 'El filtro no se da cuenta, resta igual y empieza a mentir.', preparar: anadir('gato', 'perro', 'luna'), mostrar: [...quitar('voz'), ...consultar('gato')], muestra: ['quitar.indebida', 'restar.dano', 'quitar.negadas', 'mirar.falsoNegativo'] },
		{ titulo: 'Un contador en el tope', texto: 'Con 2 bits solo se cuenta hasta 3. La cuarta palabra ya no cabe en la cuenta.', parametros: { tope: 3 }, preparar: anadir('perro', 'pan'), mostrar: [...anadir('vino', 'voz'), ...quitar('voz')], muestra: ['sumar.llega', 'sumar.tope', 'restar.tope'] },
		{ titulo: 'Un contador que ya no baja', texto: 'Las palabras se fueron, pero el que llegó al tope se quedó ahí.', parametros: { tope: 3 }, preparar: [...anadir('perro', 'pan', 'vino', 'mango'), ...quitar('perro', 'pan', 'vino', 'mango'), ...anadir('gato', 'luna')], mostrar: consultar('piedra'), muestra: ['consultar.atascado'] }
	],
	retos: [
		{
			titulo: 'Fabrica un falso negativo', texto: 'Consigue que el filtro niegue una palabra que sí está.', preparar: anadir('sol', 'tren', 'pato', 'vino', 'lobo'), limite: 6,
			pista: 'Consulta hasta dar con una que no esté en la lista y a la que el filtro diga «puede que sí». Después, quítala.', solucion: quitar('perro'),
			logrado: ({ claves }) => claves.includes('quitar.negadas')
		}
	],
	casosLimite: [
		[...quitar('sol'), ...anadir('sol', 'sol'), ...quitar('sol', 'sol', 'sol')],
		// Con una función y el tope en 3: quitar algo que cae justo en un contador que ya no baja.
		{ parametros: { funciones: 1, tope: 3 }, acciones: [...anadir('sol', 'sol', 'sol'), ...quitar('sol', 'sol', 'sol', 'sol'), ...consultar('sol')] },
		[...anadir('luna', 'casa', 'gato', 'silla', 'perro', 'vino'), ...quitar('voz', 'luna')],
		anadir('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm')
	]
};

export default definir({
	id: 'filtro-bloom',
	textos,
	guia,
	leyenda: {
		activo: 'La posición que se mira ahora', comparando: 'Quién pasó antes por ahí', nuevo: 'Acaba de cambiar', encontrado: 'Se añadió de verdad',
		borrar: 'Habría que borrarlo', visitado: 'Ya se ha mirado', descartado: 'No está', error: 'Aquí el filtro falla'
	},
	variantes: { clasico, contadores }
});
