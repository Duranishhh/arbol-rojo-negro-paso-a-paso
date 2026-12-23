import { definir, lista, opcion } from '../../../nucleo/definir.js';
import { MAXIMO } from './modelo.js';
import { Conteo, MAYOR as MAYOR_CONTEO } from './modelo-conteo.js';
import { Radix, MAYOR as MAYOR_RADIX } from './modelo-radix.js';
import { Cubetas } from './modelo-cubetas.js';
import { dibujarConteo } from './dibujo-conteo.js';
import { dibujarRadix, dibujarCubetas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const cargar = (...valores) => ['cargar', { valores }];
const ORDENAR = ['ordenar', {}];
const FASE = ['fase', {}];

const operaciones = ({ max, fase, ayudaFase, tipos }) => ({
	ordenar: { titulo: 'Ordenar', principal: true, ayuda: 'De menor a mayor, hasta el final', frecuencia: 5 },
	fase: { titulo: fase, ayuda: ayudaFase, frecuencia: 6 },
	cargar: {
		titulo: 'Cargar valores', campos: [lista('valores', 'Valores', { maximo: MAXIMO, min: 0, max })],
		ayuda: `Escribe hasta ${MAXIMO} números entre 0 y ${max}, separados por comas.`
	},
	generar: { titulo: 'Otros datos', campos: [opcion('tipo', 'Tipo', tipos)], ayuda: 'Prepara unos valores de un tipo concreto.' }
});

// ---- Reglas ---------------------------------------------------------------------

const cumplen = mal => mal.length === 0 || mal;

/** Los que tienen delante a uno mayor, saltando los huecos. */
function malColocados(datos, clave = d => d.v) {
	const presentes = datos.filter(Boolean);
	return presentes.filter((d, i) => i > 0 && clave(presentes[i - 1]) > clave(d));
}

const cuantosValen = (m, v) => [...m.fila, ...(m.salida ?? [])].filter(d => d?.v === v).length;

const reglasConteo = [
	{
		texto: 'Cuando se han contado todos, cada cuenta dice cuántas veces sale ese valor.',
		revisar: m => !m.cuentas || m.contados < m.fila.length || cumplen(m.cuentas.flatMap((c, v) => (c === cuantosValen(m, v) ? [] : [`cuenta[${v}]`])))
	},
	{ texto: 'En la salida, nadie tiene delante a uno mayor.', revisar: m => !m.salida || cumplen(malColocados(m.salida)) }
];

const reglasRadix = [
	{
		texto: 'En cada cubeta, todos tienen la misma cifra: la del cartel.',
		revisar: m => cumplen(m.cubetas.flatMap((datos, c) => datos.filter(d => Math.floor(d.v / 10 ** m.cifra) % 10 !== c)))
	},
	{
		texto: 'Mirando solo las cifras de las pasadas terminadas, el arreglo va de menor a mayor.',
		revisar: m => cumplen(malColocados(m.fila, d => d.v % 10 ** m.hechas))
	}
];

const reglasCubetas = [
	{
		texto: 'Cada valor está en la cubeta de su tramo.',
		revisar: m => cumplen(m.cubetas.flatMap((datos, c) => datos.filter(d => d.v < c * m.ancho || d.v >= (c + 1) * m.ancho)))
	},
	{
		texto: 'Todo lo de una cubeta es menor que lo de las siguientes.',
		revisar: m => cumplen(m.cubetas.flatMap((datos, c) => datos.filter(d => m.cubetas.slice(c + 1).flat().some(x => x.v <= d.v))))
	}
];

// ---- Retos ----------------------------------------------------------------------

const cuantas = (claves, clave) => claves.filter(c => c === clave).length;
const estaOrdenado = datos => malColocados(datos).length === 0;
/** Los ids se dan por orden, así que el más bajo es el primero que se cargó. */
const numeroDe = d => Number(d.id.slice(1));
const elPrimero = datos => datos.reduce((a, b) => (numeroDe(a) < numeroDe(b) ? a : b));
const seHaMovido = datos => datos.some((d, i) => i > 0 && numeroDe(datos[i - 1]) > numeroDe(d));

const DELANTE = { recorrido: 'delante' };

export default definir({
	id: 'ordenacion-reparto',
	textos,
	guia,
	variantes: {
		conteo: {
			titulo: 'Conteo',
			resumen: 'Se cuenta cuántos hay de cada valor y con eso se calcula dónde va cada uno.',
			modelo: Conteo,
			dibujar: dibujarConteo,
			estados: ['activo'],
			parametros: { recorrido: { titulo: 'Colocar', opciones: [['delante', 'Del primero al último'], ['atras', 'Del último al primero']], inicial: 'delante' } },
			operaciones: operaciones({
				max: MAYOR_CONTEO, fase: 'Una fase', ayudaFase: 'Contar, calcular los sitios o colocar',
				tipos: [['azar', 'Al azar'], ['repetidos', 'Muchos repetidos'], ['ancho', 'Uno muy lejos']]
			}),
			reglas: reglasConteo,
			costes: [
				{ operacion: 'Contar y colocar los valores', medio: 'n', peor: 'n', porque: 'Los valores se recorren tres veces: para buscar el mayor, para contar y para colocar.' },
				{ operacion: 'Calcular los sitios', medio: 'n', peor: 'n', porque: 'Aquí n no es cuántos valores hay, sino lo grande que es el mayor: se recorren todas las cuentas, también las vacías.' }
			],
			escenarios: [
				{
					titulo: 'Contar y colocar', texto: 'Tres fases: contar, calcular los sitios y colocar. Los tres 3 no se adelantan.', parametros: DELANTE, preparar: [cargar(3, 1, 4, 1, 0, 3, 5, 3)],
					mostrar: [ORDENAR], muestra: ['contar.uno', 'sitios.hay', 'sitios.nadie', 'colocar.delante', 'colocar.pone', 'repetidos.conservan']
				},
				{
					titulo: 'Uno muy lejos', texto: 'Solo hay cuatro valores, pero el 11 obliga a preparar doce cuentas.', parametros: DELANTE, preparar: [cargar(2, 11, 0, 2)],
					mostrar: [ORDENAR], muestra: ['sitios.nadieVarios', 'conteo.fin']
				},
				{
					titulo: 'Colocar en el otro sentido', texto: 'Se recorre la entrada desde el final. Sale ordenado, pero los iguales se dan la vuelta.', parametros: { recorrido: 'atras' }, preparar: [cargar(2, 0, 2, 1, 0)],
					mostrar: [ORDENAR], muestra: ['colocar.atras', 'repetidos.alReves']
				}
			],
			retos: [
				{
					titulo: 'Doce cuentas para tres valores', texto: 'Carga solo tres valores que obliguen a preparar doce cuentas, y ordénalos.', limite: 2,
					pista: 'Lo que manda no es cuántos hay, sino lo grande que es el mayor.', solucion: [cargar(11, 0, 5), ORDENAR],
					logrado: ({ modelo }) => modelo.terminado && modelo.salida?.length === 3 && modelo.cuentas.length === 12
				},
				{
					titulo: 'Directo a la posición 2', texto: 'Carga cuatro valores. El primero tiene que estar repetido y acabar en la posición 2 al ordenar.', parametros: DELANTE, limite: 2,
					pista: 'Los iguales no se adelantan. ¿Cuántos menores tiene que haber?', solucion: [cargar(5, 5, 1, 0), ORDENAR],
					logrado: ({ modelo }) => modelo.terminado && modelo.salida?.length === 4 && Boolean(modelo.salida[2].letra) && modelo.salida[2] === elPrimero(modelo.salida)
				}
			],
			casosLimite: [
				[cargar(5), ORDENAR, FASE],
				[cargar(0, 0), ORDENAR, ORDENAR],
				[cargar(11, 10, 9, 8, 7, 6, 5, 4, 3, 2), FASE, FASE, FASE, FASE],
				[cargar(4, 4, 4, 4, 4, 4, 4, 4, 4, 4), FASE, ORDENAR]
			]
		},
		radix: {
			titulo: 'Radix',
			resumen: 'Se reparte en diez cubetas mirando una sola cifra, y se repite con la siguiente.',
			modelo: Radix,
			dibujar: dibujarRadix,
			estados: ['activo'],
			operaciones: operaciones({
				max: MAYOR_RADIX, fase: 'Una pasada', ayudaFase: 'Reparte y recoge mirando solo la cifra que toca',
				tipos: [['dos', 'De dos cifras'], ['tres', 'De tres cifras'], ['mezcla', 'De largos distintos']]
			}),
			reglas: reglasRadix,
			costes: [
				{ operacion: 'Una pasada', medio: 'n', peor: 'n', porque: 'Cada número entra en una cubeta y sale de ella una sola vez.' },
				{ operacion: 'Ordenar', medio: 'n', peor: 'n', porque: 'Hay una pasada por cifra. Con un número fijo de cifras, el doble de números es el doble de trabajo.' }
			],
			escenarios: [
				{
					titulo: 'Dos cifras, dos pasadas', texto: 'Primero las unidades y después las decenas.', preparar: [cargar(75, 42, 38, 45, 12, 71, 35)],
					mostrar: [ORDENAR], muestra: ['pasada.primera', 'reparte.vacia', 'reparte.detras', 'recoge', 'pasada.queda', 'radix.fin']
				},
				{
					titulo: 'Largos distintos', texto: 'A los cortos les faltan cifras: cuentan como ceros y van delante.', preparar: [cargar(170, 45, 90, 802, 24, 2)],
					mostrar: [ORDENAR], muestra: ['reparte.sinCifra', 'pasada.otra', 'radix.fin']
				},
				{
					titulo: 'Por qué no se puede colar nadie', texto: 'En la segunda pasada todos caen en la misma cubeta. Si no se respetara el orden de llegada, se perdería el de las unidades.', preparar: [cargar(57, 53, 59, 53, 51)],
					mostrar: [ORDENAR], muestra: ['reparte.detras', 'repetidos.conservan']
				}
			],
			retos: [
				{
					titulo: 'Con una pasada basta', texto: 'Carga cinco números de dos cifras, desordenados, que ya queden ordenados tras la primera pasada. Haz solo esa pasada.', limite: 2,
					pista: 'El orden de las unidades tiene que ser el mismo que el de los números enteros.', solucion: [cargar(44, 11, 55, 33, 22), FASE],
					logrado: ({ modelo: m }) => m.hechas === 1 && m.pasadas === 2 && m.fila.length === 5 && m.fila.every(d => d.v > 9) && estaOrdenado(m.fila) && seHaMovido(m.fila)
				},
				{
					titulo: 'Juntos dos veces', texto: 'Carga cuatro números distintos de tres cifras que caigan todos en la misma cubeta en las dos primeras pasadas, y ordénalos.', limite: 2,
					pista: 'Solo se pueden diferenciar en una cifra.', solucion: [cargar(405, 105, 305, 205), ORDENAR],
					logrado: ({ modelo: m }) => m.terminado && m.fila.length === 4 && m.fila.every(d => d.v > 99) && new Set(m.fila.map(d => d.v)).size === 4 && new Set(m.fila.map(d => d.v % 100)).size === 1
				}
			],
			casosLimite: [
				[cargar(7), ORDENAR],
				[cargar(0, 0, 0), ORDENAR],
				[cargar(999, 0), ORDENAR, FASE],
				[cargar(100, 100, 100, 100, 100, 100, 100, 100, 100, 100), ORDENAR],
				[cargar(9, 8, 7, 6, 5, 4, 3, 2, 1, 0), FASE, FASE]
			]
		},
		cubetas: {
			titulo: 'Cubetas',
			resumen: 'Cada cubeta guarda un tramo de valores. Se ordenan por separado y se juntan.',
			modelo: Cubetas,
			dibujar: dibujarCubetas,
			estados: ['activo', 'comparando'],
			parametros: { cubetas: { titulo: 'Cubetas', opciones: [[4, '4'], [5, '5'], [10, '10']], inicial: 5 } },
			operaciones: operaciones({
				max: 99, fase: 'Una fase', ayudaFase: 'Repartir, ordenar cada cubeta o juntar',
				tipos: [['repartidos', 'Al azar'], ['juntos', 'Todos parecidos'], ['repetidos', 'Con repetidos']]
			}),
			reglas: reglasCubetas,
			costes: [
				{ operacion: 'Repartir y juntar', medio: 'n', peor: 'n', porque: 'La cubeta de cada valor se calcula, no se busca.' },
				{ operacion: 'Ordenar', mejor: 'n', medio: 'n', peor: 'n²', porque: 'Con los valores bien repartidos y más o menos tantas cubetas como valores, hay uno o dos en cada una. Si caen todos en la misma, es como no tener cubetas.' }
			],
			escenarios: [
				{
					titulo: 'Bien repartidos', texto: 'Hay pocos valores por cubeta, así que por dentro casi no hay que comparar.', parametros: { cubetas: 5 }, preparar: [cargar(52, 17, 94, 23, 40, 68, 35, 81)],
					mostrar: [ORDENAR], muestra: ['reparto.cae', 'reparto.borde', 'dentro.pasa', 'dentro.queda', 'juntar', 'cubetas.fin']
				},
				{
					titulo: 'Uno por cubeta', texto: 'Con diez cubetas y los valores bien separados, no se compara ni una vez.', parametros: { cubetas: 10 }, preparar: [cargar(63, 8, 47, 95, 21, 70)],
					mostrar: [ORDENAR], muestra: ['dentro.nadie', 'cubetas.fin']
				},
				{
					titulo: 'Todos en la misma', texto: 'El peor caso: los valores se parecen tanto que las cubetas no sirven de nada.', parametros: { cubetas: 5 }, preparar: [cargar(57, 52, 49, 45, 41)],
					mostrar: [ORDENAR], muestra: ['dentro.pasa', 'cubetas.fin']
				},
				{
					titulo: 'Con repetidos', texto: 'Dos iguales caen siempre en la misma cubeta, y dentro no se adelantan.', parametros: { cubetas: 4 }, preparar: [cargar(30, 62, 30, 26, 62)],
					mostrar: [ORDENAR], muestra: ['dentro.igual', 'repetidos.conservan']
				}
			],
			retos: [
				{
					titulo: 'Sin comparar', texto: 'Carga cinco valores desordenados que se ordenen sin hacer ni una comparación.', parametros: { cubetas: 5 }, limite: 2,
					pista: 'Hay cinco cubetas, y ninguna puede tener dos valores.', solucion: [cargar(90, 10, 50, 30, 70), ORDENAR],
					logrado: ({ modelo: m, claves }) => m.terminado && m.fila.length === 5 && claves.includes('dentro.nadie') && seHaMovido(m.fila)
				},
				{
					titulo: 'Cubetas inútiles', texto: 'Carga cinco valores que obliguen a hacer diez comparaciones, y ordénalos.', parametros: { cubetas: 5 }, limite: 2,
					pista: 'Tienen que caer todos en la misma cubeta, y en el peor orden posible.', solucion: [cargar(38, 35, 31, 26, 20), ORDENAR],
					logrado: ({ modelo: m, claves }) => m.fila.length === 5 && m.comparaciones === 10 && cuantas(claves, 'cubetas.fin') === 1
				}
			],
			casosLimite: [
				[cargar(0), ORDENAR],
				[cargar(99, 0), ORDENAR, ORDENAR],
				[cargar(19, 18, 17, 16, 15, 14, 13, 12, 11, 10), ORDENAR],
				[cargar(20, 20, 20), FASE, FASE, FASE, FASE],
				[cargar(20, 40, 60, 80), ORDENAR]
			]
		}
	}
});
