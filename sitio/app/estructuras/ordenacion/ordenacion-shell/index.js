import { definir, lista, opcion } from '../../../nucleo/definir.js';
import { MAXIMO } from '../ordenacion-simple/modelo.js';
import { Shell } from './modelo.js';
import { dibujarFila, dibujarColumnas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const cargar = (...valores) => ['cargar', { valores }];
const ORDENAR = ['ordenar', {}];
const MITADES = { secuencia: 'mitades' };
const KNUTH = { secuencia: 'knuth' };

/** Los que rompen el orden entre valores separados «salto» casillas. */
function malColocados(casillas, salto) {
	return casillas.filter((d, i) => {
		const anteriores = casillas.filter((x, j) => j < i && (i - j) % salto === 0 && x);
		return d && anteriores.length > 0 && anteriores.at(-1).v > d.v;
	});
}

const cumplen = mal => mal.length === 0 || mal;

/** Los pasos en que se levanta un valor, separados por el salto en que ocurren. */
function movidosPorSalto(claves) {
	const cuentas = [];
	for (const clave of claves) {
		if (clave === 'salto.grupos' || clave === 'salto.uno') {
			cuentas.push(0);
		}
		if (clave === 'grupo.saca') {
			cuentas[cuentas.length - 1]++;
		}
	}
	return cuentas;
}

const ochoDistintos = m => m.terminado && new Set(m.casillas.map(d => d.v)).size === 8;
const total = cuentas => cuentas.reduce((a, b) => a + b, 0);

export default definir({
	id: 'ordenacion-shell',
	textos,
	guia,
	variantes: {
		saltos: {
			titulo: 'Por saltos',
			resumen: 'Se ordena por inserción cada grupo de valores separados por el mismo salto, y se repite con saltos más cortos.',
			modelo: Shell,
			dibujar: dibujarFila,
			estados: ['activo', 'comparando'],
			parametros: { secuencia: { titulo: 'Saltos', opciones: [['mitades', 'Mitades'], ['knuth', 'Serie de Knuth']], inicial: 'mitades' } },
			vistas: { fila: { titulo: 'En fila', dibujar: dibujarFila }, columnas: { titulo: 'Grupos en columnas', dibujar: dibujarColumnas } },
			operaciones: {
				ordenar: { titulo: 'Ordenar', principal: true, ayuda: 'De menor a mayor, hasta el final' },
				vuelta: { titulo: 'Un salto', ayuda: 'Hace solo el siguiente salto' },
				cargar: {
					titulo: 'Cargar valores', campos: [lista('valores', 'Valores', { maximo: MAXIMO, min: 1, max: 99 })],
					ayuda: `Escribe hasta ${MAXIMO} números entre 1 y 99, separados por comas.`
				},
				generar: {
					titulo: 'Otros datos', ayuda: 'Prepara siete valores de un tipo concreto.',
					campos: [opcion('tipo', 'Tipo', [['azar', 'Al azar'], ['casi', 'Casi ordenados'], ['reves', 'Al revés'], ['ordenados', 'Ya ordenados'], ['repetidos', 'Con repetidos']])]
				}
			},
			reglas: [
				{
					texto: 'Dentro de cada grupo, los que ya hemos recorrido están ordenados.',
					revisar: m => m.salto === null || cumplen(malColocados(m.casillas.slice(0, m.recorridos), m.salto))
				},
				{
					texto: 'Al acabar un salto, los grupos de los saltos anteriores siguen ordenados.',
					revisar: m => m.salto !== m.hechos.at(-1) || cumplen(m.hechos.flatMap(salto => malColocados(m.casillas, salto)))
				}
			],
			escenarios: [
				{ titulo: 'Saltos de 4, 2 y 1', texto: 'El 17 y el 10 cruzan medio arreglo de una sola vez.', parametros: MITADES, preparar: [cargar(62, 38, 55, 21, 17, 44, 10, 29)], mostrar: [ORDENAR], muestra: ['salto.grupos', 'grupo.saca', 'grupo.corre', 'salto.fin', 'fin'] },
				{ titulo: 'Los mismos con la serie de Knuth', texto: 'Solo dos saltos, de 4 y de 1.', parametros: KNUTH, preparar: [cargar(62, 38, 55, 21, 17, 44, 10, 29)], mostrar: [ORDENAR], muestra: ['empieza.knuth', 'grupo.coloca'] },
				{ titulo: 'Justo al revés', texto: 'Es lo que más le cuesta a la inserción normal. Aquí, cada salto largo arregla varias parejas de golpe.', parametros: MITADES, preparar: [cargar(80, 70, 60, 50, 40, 30, 20, 10)], mostrar: [ORDENAR], muestra: ['grupo.saca', 'fin'] },
				{ titulo: 'El punto ciego de las mitades', texto: 'Los saltos de 4 y de 2 no encuentran nada que mover, y el último hace todo el trabajo.', parametros: MITADES, preparar: [cargar(10, 50, 20, 60, 30, 70, 40, 80)], mostrar: [ORDENAR], muestra: ['grupo.quieto', 'salto.uno', 'grupo.corre'] },
				{ titulo: 'Un repetido se cuela', texto: 'Dos iguales caen en grupos distintos y uno adelanta al otro.', parametros: MITADES, preparar: [cargar(30, 30, 12, 45)], mostrar: [ORDENAR], muestra: ['repetidos.cambian'] }
			],
			retos: [
				{
					titulo: 'Un salto y listo', texto: 'Carga ocho valores distintos y desordenados que queden del todo ordenados con el primer salto. Después, ordénalos.', parametros: MITADES, limite: 2,
					pista: 'El primer salto es de 4: cada valor puede cambiarse con el que tiene 4 casillas más allá.', solucion: [cargar(5, 6, 7, 8, 1, 2, 3, 4), ORDENAR],
					logrado: ({ modelo, claves }) => {
						const movidos = movidosPorSalto(claves);
						return ochoDistintos(modelo) && movidos[0] > 0 && total(movidos) === movidos[0];
					}
				},
				{
					titulo: 'Engaña a las mitades', texto: 'Carga ocho valores distintos y desordenados con los que los saltos de 4 y de 2 no muevan a nadie. Después, ordénalos.', parametros: MITADES, limite: 2,
					pista: 'Los de las posiciones pares tienen que ir ya en orden entre ellos, y los de las impares también.', solucion: [cargar(1, 5, 2, 6, 3, 7, 4, 8), ORDENAR],
					logrado: ({ modelo, claves }) => {
						const movidos = movidosPorSalto(claves);
						return ochoDistintos(modelo) && movidos.length === 3 && movidos[2] > 0 && total(movidos) === movidos[2];
					}
				}
			],
			casosLimite: [
				[cargar(5), ORDENAR, ['vuelta', {}]],
				[cargar(2, 1), ORDENAR, ORDENAR, ['vuelta', {}]],
				[cargar(3, 1, 2), ['vuelta', {}]],
				[cargar(4, 4, 1), ORDENAR],
				[cargar(7, 7, 7, 7), ORDENAR],
				[cargar(10, 9, 8, 7, 6, 5, 4, 3, 2, 1), ['vuelta', {}], ['vuelta', {}], ORDENAR]
			]
		}
	}
});
