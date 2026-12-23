import { definir, lista, opcion } from '../../../nucleo/definir.js';
import { Externa, MAXIMO } from './modelo.js';
import { ExternaPorReemplazo } from './modelo-reemplazo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const cargar = (...valores) => ['cargar', { valores }];
const ORDENAR = ['ordenar', {}];
const VUELTA = ['vuelta', {}];

// ---- Reglas ---------------------------------------------------------------------

const cumplen = mal => mal.length === 0 || mal;
const presentes = tramos => tramos.flatMap(t => t.datos).filter(Boolean);

/** Los valores de un tramo que tienen delante a uno mayor. */
function malColocados({ datos }) {
	const quedan = datos.filter(Boolean);
	return quedan.filter((d, i) => i > 0 && quedan[i - 1].v > d.v);
}

const reglas = [
	{ texto: 'Dentro de cada tramo, los valores van de menor a mayor.', revisar: m => cumplen([...m.origen, ...m.destino].filter(t => t.nombre).flatMap(malColocados)) },
	{
		texto: 'Nadie se pierde: cada valor está en el disco o en la memoria, y en un solo sitio.',
		revisar: m => {
			const todos = [...presentes(m.origen), ...m.memoria.filter(Boolean), ...presentes(m.destino)];
			return todos.length === m.cuantos && new Set(todos.map(d => d.id)).size === m.cuantos;
		}
	},
	{
		texto: 'Al mezclar, nadie en la memoria es menor que el último que se ha escrito.',
		revisar: m => {
			const ultimo = m.fuentes && m.destino.at(-1)?.datos.at(-1);
			return !ultimo || !m.memoria.some(Boolean) || m.memoria.at(-1) !== null || cumplen(m.memoria.filter(d => d && d.v < ultimo.v));
		}
	}
];

// ---- Retos ----------------------------------------------------------------------

/** Los ids se dan por orden de llegada: si no van seguidos, alguien ha cambiado de sitio. */
const numeroDe = d => Number(d.id.slice(1));
const estabaDesordenado = m => m.destino[0].datos.some((d, i, datos) => i > 0 && numeroDe(datos[i - 1]) > numeroDe(d));

const memoria = inicial => ({ memoria: { titulo: 'Memoria', opciones: [[3, '3 valores'], [4, '4 valores']], inicial } });
const CON_3 = { memoria: 3 };
const CON_4 = { memoria: 4 };

const comun = {
	dibujar,
	contadores: { lecturas: 'Lecturas del disco', escrituras: 'Escrituras en el disco' },
	operaciones: {
		ordenar: { titulo: 'Ordenar', principal: true, ayuda: 'Hasta que quede un solo tramo', frecuencia: 5 },
		vuelta: { titulo: 'Una vuelta', ayuda: 'Crear los tramos, o mezclarlos una vez' },
		cargar: {
			titulo: 'Cargar valores', ayuda: `Escribe hasta ${MAXIMO} números entre 1 y 99, separados por comas.`,
			campos: [lista('valores', 'Valores', {
				maximo: MAXIMO, min: 1, max: 99, proponer: (m, azar) => Array.from({ length: azar.entre(5, MAXIMO) }, () => azar.entre(1, 99))
			})]
		},
		generar: { titulo: 'Otros datos', ayuda: 'Prepara un archivo de doce valores.', campos: [opcion('tipo', 'Tipo', [['azar', 'Al azar'], ['casi', 'Casi ordenados'], ['reves', 'Al revés']])] }
	},
	reglas,
	casosLimite: [
		[cargar(5), ORDENAR, VUELTA],
		[cargar(2, 1), ORDENAR],
		[cargar(5, 6, 7, 8, 9, 3), ORDENAR],
		[cargar(5, 6, 7, 1), ORDENAR],
		[cargar(5, 6, 7, 8, 1), ORDENAR],
		[cargar(7, 7, 7, 7, 7, 7, 7, 7, 7), ORDENAR],
		[cargar(16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1), VUELTA, VUELTA, ORDENAR, ORDENAR],
		[cargar(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16), ORDENAR]
	]
};

export default definir({
	id: 'ordenacion-externa',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'frontera'],
	leyenda: { activo: 'Acaba de elegirse o de pasar al disco de abajo', nuevo: 'Recién leído del disco', frontera: 'Espera al tramo siguiente' },
	comun,
	variantes: {
		tramos: {
			titulo: 'Tramos iguales',
			resumen: 'Se llena la memoria, se ordena y se escribe. Los tramos miden lo que cabe en la memoria.',
			modelo: Externa,
			parametros: memoria(4),
			escenarios: [
				{
					titulo: 'Diez valores y sitio para cuatro', texto: 'Tres tramos ordenados y una sola vuelta para mezclarlos.', parametros: CON_4, preparar: [cargar(31, 8, 54, 17, 42, 3, 66, 25, 12, 49)],
					mostrar: [ORDENAR], muestra: ['tramo.lee', 'tramo.ordena', 'tramo.escribe', 'tramo.ultimos', 'vuelta.reparto', 'mezcla.elige', 'mezcla.repone', 'mezcla.sigue', 'mezcla.agota', 'mezcla.resto', 'fin']
				},
				{
					titulo: 'Con menos memoria', texto: 'Solo caben tres, así que se mezclan de dos en dos. Un tramo se queda sin pareja y hace falta otra vuelta.', parametros: CON_3, preparar: [cargar(40, 12, 27, 35, 9, 51, 20, 18), VUELTA],
					mostrar: [ORDENAR], muestra: ['mezcla.sola', 'vuelta.otra', 'fin']
				},
				{
					titulo: 'Valores repetidos', texto: 'Cuando hay empate, sale el del tramo que va antes.', parametros: CON_4, preparar: [cargar(20, 35, 7, 20, 7, 48, 20, 31, 7), VUELTA],
					mostrar: [ORDENAR], muestra: ['mezcla.eligeEmpate', 'mezcla.empate']
				},
				{
					titulo: 'Si cabe todo', texto: 'Con un solo tramo no hay nada que mezclar.', parametros: CON_4, preparar: [cargar(23, 9, 41, 16)],
					mostrar: [ORDENAR], muestra: ['tramo.cabe', 'fin.unTramo']
				}
			],
			retos: [
				{
					titulo: 'Todo lo que se pueda en una vuelta', texto: 'Con sitio para cuatro valores, carga el archivo más largo que se ordene con una sola vuelta de mezcla, y ordénalo.', parametros: CON_4, limite: 2,
					pista: '¿Cuántos tramos se pueden mezclar a la vez? ¿Y cuánto mide cada uno?', solucion: [cargar(12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1), ORDENAR],
					logrado: ({ modelo: m }) => m.terminado && m.capacidad === 4 && m.cuantos === 12 && m.vueltas === 1
				},
				{
					titulo: 'Una vuelta de más', texto: 'Con sitio para tres valores, carga el archivo más corto que necesite dos vueltas de mezcla, y ordénalo.', parametros: CON_3, limite: 2,
					pista: 'Con sitio para tres se mezclan los tramos de dos en dos. ¿Cuántos tramos hacen falta para que no baste una vuelta?', solucion: [cargar(7, 6, 5, 4, 3, 2, 1), ORDENAR],
					logrado: ({ modelo: m }) => m.terminado && m.capacidad === 3 && m.cuantos === 7 && m.vueltas === 2
				}
			]
		},
		reemplazo: {
			titulo: 'Tramos por reemplazo',
			resumen: 'Cada valor que sale de la memoria deja sitio a otro. Los tramos salen más largos.',
			modelo: ExternaPorReemplazo,
			parametros: memoria(3),
			escenarios: [
				{
					titulo: 'Tramos más largos que la memoria', texto: 'Sale uno, entra otro. Solo esperan los que llegan tarde.', parametros: CON_3, preparar: [cargar(14, 33, 21, 40, 8, 27, 52, 36, 17, 5)],
					mostrar: [VUELTA], muestra: ['reemplazo.carga', 'reemplazo.cabe', 'reemplazo.espera', 'reemplazo.cierra', 'reemplazo.resto', 'reemplazo.ultimo']
				},
				{
					titulo: 'Casi ordenados', texto: 'Nadie llega tarde: sale un solo tramo y no hay que mezclar nada.', parametros: CON_3, preparar: [cargar(6, 2, 11, 9, 20, 15, 31, 28)],
					mostrar: [ORDENAR], muestra: ['reemplazo.cabe', 'fin.unTramo']
				},
				{
					titulo: 'Justo al revés', texto: 'El peor caso: todos llegan tarde y los tramos no son más largos que la memoria.', parametros: CON_3, preparar: [cargar(45, 40, 36, 30, 24, 19, 11)],
					mostrar: [ORDENAR], muestra: ['reemplazo.espera', 'vuelta.otra', 'fin']
				}
			],
			retos: [
				{
					titulo: 'Un solo tramo', texto: 'Carga ocho valores o más, que no estén ya ordenados, y consigue que salga un único tramo.', limite: 2,
					pista: 'Nadie puede llegar después de que se haya escrito uno mayor. Basta con que cada uno esté cerca de su sitio.', solucion: [cargar(2, 1, 4, 3, 6, 5, 8, 7), ORDENAR],
					logrado: ({ modelo: m }) => m.terminado && m.cuantos >= 8 && m.iniciales === 1 && estabaDesordenado(m)
				}
			]
		}
	}
});
