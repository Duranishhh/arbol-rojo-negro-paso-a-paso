import { definir, texto } from '../../../nucleo/definir.js';
import { ConteoClasico, ConteoConservador, casilla } from './modelo.js';
import { dibujar, dibujarCompacta } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Campos --------------------------------------------------------------------

const PALABRAS = 'gato perro luna sol mar casa pan queso mesa silla lobo pato rana tren barco nube flor piedra libro reloj llave vino sal uva pera coco'.split(' ');
// Con una o dos letras, las cuentas de las filas salen casi iguales y chocarían todas a la vez.
const ayuda = 'solo letras de la a a la z, sin tildes, y entre 3 y 8 por palabra.';
/** Casi siempre una que ya ha pasado, para que las cuentas crezcan. */
const conocida = (m, azar) => (m.llegadas.length > 0 && azar.real() < 0.6 ? azar.elegir(m.llegadas).v : azar.elegir(PALABRAS));
const palabra = texto('valor', 'Palabra', { largo: 8, minusculas: true, patron: /^[a-zñ]{3,8}$/i, ayuda, proponer: conocida });
const flujo = texto('palabras', 'Llegadas', {
	largo: 120, minusculas: true, patron: /^[a-zñ]{3,8}([ ,]+[1-9]\d?)?([ ,]+[a-zñ]{3,8}([ ,]+[1-9]\d?)?){0,11}$/i,
	ayuda: 'escribe palabras de 3 a 8 letras y, detrás de cada una, cuántas veces pasa. Por ejemplo: gato 5 perro 3 luna.',
	proponer: (m, azar) => Array.from({ length: 3 }, () => `${conocida(m, azar)} ${azar.entre(1, 5)}`).join(' ')
});

const anadir = (...palabras) => palabras.map(valor => ['anadir', { valor }]);
const estimar = (...palabras) => palabras.map(valor => ['estimar', { valor }]);
const cargar = palabras => [['cargar', { palabras }]];
const comparar = [['comparar', {}]];

// ---- Reglas --------------------------------------------------------------------

const sinCulpables = culpables => culpables.length === 0 || culpables;
const nuncaCorta = { texto: 'La tabla nunca responde menos veces de las que ha pasado una palabra.', revisar: m => sinCulpables(m.llegadas.filter(d => m.estimacion(d.v) < d.veces)) };
const filasCompletas = {
	texto: 'Los contadores de cada fila suman todas las llegadas.',
	revisar: m => sinCulpables(m.tabla.flatMap((fila, f) => (fila.reduce((s, n) => s + n, 0) === m.total ? [] : [`f${f}`])))
};
const nuncaPeor = {
	texto: 'Ningún contador marca más de lo que marcaría en el clásico.',
	revisar: m => sinCulpables(m.tabla.flatMap((fila, f) => fila.flatMap((n, c) => (n > m.contadorClasico(f, c) ? [casilla(f, c)] : []))))
};

// ---- Variantes -----------------------------------------------------------------

const columnas = { titulo: 'Columnas', min: 4, max: 12, inicial: 8 };
const vistas = { completa: { titulo: 'Tabla y verdad', dibujar }, compacta: { titulo: 'Compacta', dibujar: dibujarCompacta } };

const operaciones = {
	anadir: { titulo: 'Contar', principal: true, campos: [palabra], ayuda: 'La palabra pasa una vez más' },
	estimar: { titulo: 'Preguntar', campos: [palabra], frecuencia: 6, ayuda: 'Cuántas veces ha pasado, según la tabla' },
	cargar: { titulo: 'Contar varias', campos: [flujo], ayuda: 'Palabras y cuántas veces pasa cada una: gato 5 perro 3 luna.' },
	comparar: { titulo: 'Preguntar todas', ayuda: 'Cuánto se equivoca la tabla con cada palabra' }
};

const costes = [
	{ operacion: 'Contar o preguntar', medio: '1', peor: '1', porque: 'Una casilla por fila, haya pasado lo que haya pasado.' },
	{ operacion: 'Juntar dos tablas', medio: 'n', peor: 'n', porque: 'Aquí n es el número de contadores, no el de palabras.' }
];

const clasico = {
	titulo: 'Clásico',
	resumen: 'Cada llegada suma 1 en una casilla de cada fila.',
	modelo: ConteoClasico, dibujar, vistas, vistaMovil: 'compacta', costes,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado'],
	parametros: { columnas, filas: { titulo: 'Filas', min: 1, max: 4, inicial: 3 } },
	operaciones: {
		...operaciones,
		juntar: { titulo: 'Juntar', campos: [flujo], frecuencia: 3, ayuda: 'Lo que ha contado otro ordenador: gato 5 perro 3 luna.' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [nuncaCorta, filasCompletas],
	memoria: 'solo la tabla. Con 272 columnas y 5 filas, la respuesta se pasa como mucho en 1 de cada 100 llegadas del total, y esa promesa falla menos de 1 vez de cada 100.',
	escenarios: [
		{ titulo: 'Una fila limpia basta', texto: 'Dos de sus casillas están mezcladas con otras palabras. La tercera no, y salva la respuesta.', preparar: cargar('gato 3 sol 2 perro 4 barco 1'), mostrar: [...anadir('gato'), ...estimar('gato')], muestra: ['llega', 'sumar', 'sumar.compartida', 'leer', 'menor', 'verdad.exacta'] },
		{ titulo: 'Mezclada en todas las filas', texto: 'En cada fila choca con una palabra distinta. La respuesta se pasa.', preparar: cargar('gato 2 silla 4 coco 3 piedra 1'), mostrar: estimar('gato'), muestra: ['verdad.exceso'] },
		{ titulo: 'Preguntar por algo que no ha pasado', texto: 'Un 0 es seguro. Cualquier otro número puede ser de otras palabras.', preparar: cargar('gato 3 uva 2 perro 4 luna'), mostrar: estimar('mar', 'silla'), muestra: ['menor.cero', 'verdad.cero', 'verdad.fantasma'] },
		{ titulo: 'Con una sola fila', texto: 'Si dos palabras coinciden, no hay otra fila que las salve.', parametros: { filas: 1 }, preparar: cargar('gato 4 perro 3 luna 2 pan 1 sol 5'), mostrar: [...comparar, ...estimar('pan')], muestra: ['comparar.exceso', 'comparar.peor', 'leer.una', 'verdad.exceso.una'] },
		{ titulo: 'Las que más pasan salen casi bien', texto: 'El mismo exceso no pesa igual en una palabra frecuente que en una rara.', preparar: cargar('pera 40 vino 20 barco 6 piedra 3 reloj 2 rana pato'), mostrar: comparar, muestra: ['comparar.exceso', 'comparar.peor', 'comparar.frecuente'] },
		{ titulo: 'Juntar lo que han contado dos ordenadores', texto: 'Cada uno ha contado su parte. Basta con sumar las dos tablas.', preparar: cargar('gato 3 perro 2 mar 4'), mostrar: [['juntar', { palabras: 'gato 2 luna 5 perro 1' }]], muestra: ['juntar.otra', 'juntar.suma', 'juntar.fin'] }
	],
	retos: [
		{
			titulo: 'Haz que se pase', texto: 'Consigue que la tabla responda de más cuando preguntes por gato.', preparar: cargar('gato 3 sol 2 perro 4'), limite: 7,
			pista: 'Preguntar por una palabra enseña sus casillas sin cambiar nada. Busca alguna que coincida con las de gato: 5, 3 y 3.', solucion: [...anadir('queso'), ...estimar('gato')],
			logrado: ({ pasos }) => pasos.some(p => p.clave.startsWith('verdad.exceso') && p.datos.palabra.texto === 'gato')
		},
		{
			titulo: 'Cada una en su casilla', texto: 'Con una sola fila, cuenta cuatro palabras distintas y pregunta por todas. Tienen que salir exactas.', parametros: { filas: 1 }, limite: 7,
			pista: 'Si una cae en una casilla ocupada, deshaz y prueba con otra.', solucion: [...anadir('gato', 'perro', 'mar', 'casa'), ...comparar],
			logrado: ({ modelo, claves }) => modelo.llegadas.length >= 4 && claves.includes('comparar.exactas')
		}
	],
	casosLimite: [
		[...comparar, ...estimar('gato'), ...anadir('gato'), ...comparar, ...cargar('gato 97 sol'), ...anadir('gato'), ['juntar', { palabras: 'sol 2' }], ['vaciar', {}]],
		[...cargar('gato perro luna sol mar casa pan queso'), ...anadir('mesa'), ['juntar', { palabras: 'mesa' }], ...cargar('gato 2 mesa 3 perro')],
		{ parametros: { filas: 1 }, acciones: [...anadir('gato', 'gato'), ...estimar('gato', 'sol', 'mar')] },
		{ parametros: { filas: 4, columnas: 12 }, acciones: [...cargar('calabaza 9 calabazo queso 3'), ...estimar('calabaza'), ['juntar', { palabras: 'gato 5' }]] }
	]
};

const conservador = {
	titulo: 'Conservador',
	resumen: 'Mira antes de sumar, y solo sube los contadores que se quedarían cortos.',
	modelo: ConteoConservador, dibujar, vistas, vistaMovil: 'compacta',
	costes: [costes[0]],
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado'],
	leyenda: { descartado: 'No se usa o no se toca' },
	parametros: { columnas, filas: { titulo: 'Filas', min: 2, max: 4, inicial: 3 } },
	operaciones: { ...operaciones, vaciar: { titulo: 'Vaciar' } },
	reglas: [nuncaCorta, nuncaPeor],
	memoria: 'la misma tabla que el clásico, y con ella se equivoca menos.',
	escenarios: [
		{ titulo: 'Sumar solo donde hace falta', texto: 'Dos contadores ya iban sobrados: subirlos solo serviría para mezclar más.', preparar: cargar('sol 5 barco 4 perro 3 gato 2'), mostrar: anadir('gato'), muestra: ['conservador.leer', 'conservador.sube', 'conservador.deja', 'conservador.fin'] },
		{ titulo: 'Acierta donde el clásico falla', texto: 'La palabra comparte casilla en todas las filas y, aun así, la respuesta es exacta.', preparar: cargar('gato 2 silla 4 coco 3 piedra 1'), mostrar: estimar('gato'), muestra: ['leer', 'menor', 'verdad.mejor'] },
		{ titulo: 'Las mismas llegadas en las dos variantes', texto: 'La raya discontinua llega hasta donde se habría pasado el clásico.', preparar: cargar('gato 5 perro tren 5 casa queso 5 barco 5 piedra 3 silla 5 gato perro'), mostrar: comparar, muestra: ['comparar.exceso', 'comparar.clasico'] },
		{ titulo: 'También se puede pasar', texto: 'Se equivoca menos, pero no deja de ser una respuesta aproximada.', preparar: cargar('mar 4 silla 2 tren barco piedra 2'), mostrar: estimar('barco'), muestra: ['verdad.menosExceso'] }
	],
	retos: [
		{
			titulo: 'Mover un solo contador', texto: 'Cuenta una palabra de forma que solo suba uno de sus tres contadores.', preparar: cargar('pan 3 gato 2 sol 4 luna 3 pato 3'), limite: 6,
			pista: 'Dos de sus casillas tienen que ir ya sobradas. Preguntar por una palabra enseña cuáles son sin cambiar nada.', solucion: anadir('barco'),
			logrado: ({ pasos }) => pasos.some(p => p.clave === 'conservador.fin' && p.datos.quietos.texto === '2')
		},
		{
			titulo: 'La que salva esta tabla', texto: 'Una de estas palabras saldría mal en el clásico y aquí sale exacta. Pregunta por ella.', preparar: cargar('pan 3 gato 2 sol 4 luna 3 pato 3'), limite: 2,
			pista: 'Tiene que compartir casilla en todas las filas. Repasa por dónde han pasado las demás.', solucion: estimar('pan'),
			logrado: ({ claves }) => claves.includes('verdad.mejor')
		}
	],
	casosLimite: [
		[...comparar, ...anadir('gato', 'gato', 'sol'), ...comparar, ...cargar('gato 96'), ...anadir('gato'), ['vaciar', {}]],
		[...cargar('gato perro luna sol mar casa pan queso'), ...anadir('mesa'), ...estimar('mesa', 'gato', 'coco')],
		{ parametros: { filas: 4, columnas: 4 }, acciones: [...cargar('gato 9 perro 3 luna 2 sol'), ...estimar('gato', 'uva')] }
	]
};

export default definir({
	id: 'conteo-minimo',
	textos,
	guia,
	leyenda: { activo: 'Lo que se está sumando', comparando: 'Contadores que se miran, o quién se ha mezclado', nuevo: 'Acaba de pasar', encontrado: 'De aquí sale la respuesta', descartado: 'Marca de más' },
	variantes: { clasico, conservador }
});
