import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { SondeoLineal, SondeoCuadratico, DobleHash } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const cargar = (...claves) => [['cargar', { claves }]];
const buscar = clave => [['buscar', { clave }]];
const eliminar = clave => [['eliminar', { clave }]];

/** El mismo lote en las tres variantes, para comparar los intentos. */
const LOTE = [22, 33, 12, 44, 1, 23, 55];

const guardada = presente(m => m.claves.map(d => d.v), { nombre: 'clave', titulo: 'Clave', min: 0 });

const operaciones = {
	insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', { min: 0 })], ayuda: 'Busca una casilla libre para la clave' },
	buscar: { titulo: 'Buscar', campos: [guardada], ayuda: 'Repite el camino que se hizo al insertar' },
	eliminar: { titulo: 'Eliminar', campos: [guardada], frecuencia: 5, ayuda: 'Saca la clave sin estropear las búsquedas' },
	cargar: { titulo: 'Insertar varias', campos: [lista('claves', 'Claves', { min: 0, maximo: 10 })], frecuencia: 2, ayuda: 'Una detrás de otra, con un solo paso por clave' }
};
const vaciar = { titulo: 'Vaciar' };

const comun = {
	dibujar,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado', 'error'],
	leyenda: { comparando: 'La clave que está en medio', descartado: 'Se queda fuera', error: 'Hueco que corta el camino' },
	contadores: { sondeos: 'Intentos' },
	ajustes: { naturales: { titulo: 'Ver casillas naturales', inicial: false } },
	operaciones: { ...operaciones, vaciar },
	reglas: [
		{
			texto: 'Desde la casilla natural de cada clave se llega a ella sin cruzar ninguna casilla vacía.',
			revisar: m => {
				const perdidas = m.claves.filter(d => !m.seEncuentra(d));
				return perdidas.length === 0 || perdidas;
			}
		},
		{ texto: 'Una misma clave no aparece dos veces.', revisar: m => new Set(m.claves.map(d => d.v)).size === m.claves.length }
	]
};

const llenar = n => insertar(...Array.from({ length: n }, (_, i) => i * 7));

const lineal = {
	titulo: 'Lineal',
	resumen: 'Si la casilla está ocupada, se prueba la siguiente, y la siguiente, hasta encontrar una libre.',
	modelo: SondeoLineal,
	parametros: {
		casillas: { titulo: 'Casillas', min: 7, max: 13, inicial: 11 },
		borrado: { titulo: 'Al eliminar', opciones: [['lapida', 'dejar lápida'], ['atras', 'cerrar el hueco']], inicial: 'lapida' }
	},
	operaciones: {
		...operaciones,
		limpiar: { titulo: 'Quitar lápidas', frecuencia: 1, ayuda: 'Vuelve a insertar todas las claves en una tabla limpia' },
		vaciar
	},
	escenarios: [
		{ titulo: 'Un racimo que crece', texto: 'La clave cae en la primera de tres casillas ocupadas seguidas y tiene que recorrerlas todas.', preparar: insertar(22, 33, 12), mostrar: insertar(44), muestra: ['sondeo.choca', 'lineal.ocupada', 'insertar.libre', 'lineal.racimo'] },
		{ titulo: 'Eliminar una y buscar otra', texto: 'La lápida evita que la segunda parezca perdida.', preparar: insertar(22, 33, 44), mostrar: [...eliminar(33), ...buscar(44)], muestra: ['eliminar.hueco', 'eliminar.lapida', 'buscar.lapida', 'buscar.si'] },
		{ titulo: 'Aprovechar una lápida', texto: 'Primero se comprueba que la clave no esté y después se ocupa su sitio.', preparar: [...insertar(22, 33, 44), ...eliminar(33)], mostrar: insertar(55), muestra: ['insertar.lapida', 'insertar.noEstaba', 'insertar.reutiliza'] },
		{ titulo: 'Al final, vuelta al principio', texto: 'Tres claves que quieren la última casilla.', preparar: insertar(21, 43), mostrar: insertar(32), muestra: ['lineal.vuelta', 'sondeo.ocupada'] },
		{ titulo: 'Eliminar sin lápidas', texto: 'Las claves que pasaron por el hueco retroceden. Las demás se quedan.', parametros: { borrado: 'atras' }, preparar: insertar(22, 33, 13, 44), mostrar: eliminar(22), muestra: ['atras.hueco', 'atras.mueve', 'atras.queda', 'atras.fin'] },
		{ titulo: 'Siete claves de una vez', texto: 'Prueba el mismo lote con los otros sondeos y compara los intentos.', mostrar: cargar(...LOTE), muestra: ['cargar.entra', 'cargar.fin'] }
	],
	retos: [
		{
			titulo: 'Cinco intentos', texto: 'Inserta una clave que tenga que mirar cinco casillas.', preparar: insertar(22, 1, 13, 14), limite: 2,
			pista: 'Tiene que caer en la primera casilla del racimo.', solucion: insertar(33),
			logrado: ({ pasos }) => pasos.some(p => p.clave === 'insertar.libre' && p.cuenta.sondeos === 5)
		},
		{
			titulo: 'Une dos racimos', texto: 'Con una sola clave, deja un racimo de 7 casillas: siete ocupadas seguidas.', preparar: insertar(0, 1, 2, 4, 5, 6), limite: 1,
			pista: 'El hueco que los separa es la casilla 3. No hace falta que la clave caiga justo ahí.', solucion: insertar(25),
			logrado: ({ modelo }) => modelo.casillas.slice(0, 7).every(Boolean)
		}
	],
	casosLimite: [
		[...buscar(3), ...eliminar(3), ['limpiar', {}], ['vaciar', {}]],
		[...llenar(11), ...insertar(999, 7), ...buscar(998), ...eliminar(7), ...insertar(7), ...eliminar(14), ...insertar(500)],
		[...insertar(5), ...eliminar(5), ['limpiar', {}], ...insertar(5, 16, 27, 38), ...eliminar(5), ...eliminar(16), ...insertar(49), ['limpiar', {}]],
		[...cargar(1, 1, 12, 23, 2, 3, 4, 5, 6, 7), ...cargar(8, 9, 10, 11, 12)],
		[...insertar(1, 12), ...eliminar(1), ...cargar(23, 34), ...eliminar(34), ...eliminar(12), ['limpiar', {}]]
	]
};

const cuadratica = {
	titulo: 'Cuadrático',
	resumen: 'Los intentos se alejan cada vez más: 1, 4, 9, 16… casillas desde la natural.',
	modelo: SondeoCuadratico,
	parametros: { casillas: { titulo: 'Casillas', opciones: [[7, '7'], [11, '11'], [13, '13']], inicial: 11 } },
	escenarios: [
		{ titulo: 'Saltos cada vez más largos', texto: 'Cuatro claves con la misma casilla natural.', preparar: insertar(22, 33, 44), mostrar: insertar(55), muestra: ['cuadratica.ocupada', 'insertar.libre', 'cuadratica.senda'] },
		{ titulo: 'Sin sitio, con casillas libres', texto: 'Los saltos empiezan a repetirse antes de haber mirado toda la tabla.', parametros: { casillas: 7 }, preparar: insertar(7, 14, 21, 28), mostrar: insertar(35), muestra: ['cuadratica.vuelta', 'cuadratica.sinSitio'] },
		{ titulo: 'Buscar una que no está', texto: 'Se siguen los mismos saltos hasta dar con una casilla vacía.', preparar: insertar(14, 25, 47, 8), mostrar: buscar(36), muestra: ['cuadratica.ocupada', 'buscar.vacia'] },
		{ titulo: 'Eliminar también deja lápida', texto: 'El camino de otra clave pasa por ahí, aunque no sean vecinas.', preparar: insertar(22, 33, 44), mostrar: eliminar(33), muestra: ['eliminar.hueco', 'eliminar.lapida'] },
		{ titulo: 'Siete claves de una vez', texto: 'El mismo lote que en los otros sondeos, para comparar los intentos.', mostrar: cargar(...LOTE), muestra: ['cargar.entra', 'cargar.fin'] }
	],
	retos: [
		{
			titulo: 'Que no quepa', texto: 'Consigue que una clave se quede fuera aunque haya casillas libres.', parametros: { casillas: 7 }, preparar: insertar(3, 10, 17), limite: 3,
			pista: 'Todas tienen que dar el mismo resto entre 7.', solucion: insertar(24, 31), logrado: ({ claves }) => claves.includes('cuadratica.sinSitio')
		}
	],
	casosLimite: [
		[...insertar(22, 33, 44, 55), ...eliminar(33), ...eliminar(44), ...insertar(66), ...buscar(77), ...insertar(33)],
		{ parametros: { casillas: 7 }, acciones: cargar(6, 13, 0, 7, 14, 20, 13, 21, 28, 3) },
		[...llenar(11), ...insertar(999), ...buscar(998), ...buscar(0)],
		[...insertar(0, 11, 22, 33, 44, 55), ...eliminar(11), ...insertar(66), ...buscar(77), ...insertar(77)]
	]
};

const doble = {
	titulo: 'Doble hash',
	resumen: 'Una segunda cuenta decide de cuánto en cuánto salta cada clave.',
	modelo: DobleHash,
	parametros: { casillas: { titulo: 'Casillas', opciones: [[7, '7'], [10, '10 (no es primo)'], [11, '11'], [13, '13']], inicial: 11 } },
	escenarios: [
		{ titulo: 'Misma casilla, caminos distintos', texto: 'Cada clave salta a su manera y no se estorban dos veces.', preparar: insertar(22, 33), mostrar: insertar(44), muestra: ['doble.salto', 'insertar.libre', 'doble.caminos'] },
		{ titulo: 'Varios saltos y una vuelta', texto: 'Cada salto mide lo mismo, y al final se sigue por el principio.', preparar: insertar(14, 20, 26), mostrar: insertar(25), muestra: ['doble.ocupada', 'doble.vuelta'] },
		{ titulo: 'Un tamaño que no es primo', texto: 'Con 10 casillas y saltos de 5 solo se miran dos.', parametros: { casillas: 10 }, preparar: insertar(14, 29), mostrar: insertar(94), muestra: ['doble.sinSitio'] },
		{ titulo: 'Buscar pasando por una lápida', texto: 'La casilla natural tiene una lápida, así que la búsqueda no se para ahí.', preparar: [...insertar(22, 33, 4), ...eliminar(22)], mostrar: buscar(33), muestra: ['buscar.lapida', 'buscar.si'] },
		{ titulo: 'Siete claves de una vez', texto: 'El mismo lote que en los otros sondeos, para comparar los intentos.', mostrar: cargar(...LOTE), muestra: ['cargar.entra', 'cargar.fin'] }
	],
	retos: [
		{
			titulo: 'Un salto de uno en uno', texto: 'Inserta una clave que choque y tenga un salto de 1, como en el sondeo lineal.', preparar: insertar(8), limite: 2,
			pista: 'El salto es 1 cuando la clave es múltiplo de 10.', solucion: insertar(30),
			logrado: ({ pasos }) => pasos.some(p => p.clave === 'doble.salto' && p.datos.salto.texto === '1')
		}
	],
	casosLimite: [
		[...llenar(11), ...insertar(999), ...buscar(998), ...eliminar(7), ...insertar(500), ...buscar(0)],
		[...insertar(22, 33, 44, 55), ...eliminar(22), ...eliminar(33), ...insertar(66), ...buscar(77)]
	]
};

export default definir({ id: 'hash-abierto', textos, guia, comun, variantes: { lineal, cuadratica, doble } });
