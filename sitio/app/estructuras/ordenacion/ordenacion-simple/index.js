import { definir, lista, opcion } from '../../../nucleo/definir.js';
import { MAXIMO } from '../../_comun/ordenacion.js';
import { Insercion, Seleccion, Burbuja } from './modelo.js';
import { dibujarInsercion, dibujarSeleccion, dibujarBurbuja } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const cargar = (...valores) => ['cargar', { valores }];
const ORDENAR = ['ordenar', {}];

const operaciones = (tituloVuelta, ayudaVuelta) => ({
	ordenar: { titulo: 'Ordenar', principal: true, ayuda: 'De menor a mayor, hasta el final' },
	vuelta: { titulo: tituloVuelta, ayuda: ayudaVuelta },
	cargar: {
		titulo: 'Cargar valores', campos: [lista('valores', 'Valores', { maximo: MAXIMO, min: 1, max: 99 })],
		ayuda: `Escribe hasta ${MAXIMO} números entre 1 y 99, separados por comas.`
	},
	generar: {
		titulo: 'Otros datos', ayuda: 'Prepara siete valores de un tipo concreto.',
		campos: [opcion('tipo', 'Tipo', [['azar', 'Al azar'], ['casi', 'Casi ordenados'], ['reves', 'Al revés'], ['ordenados', 'Ya ordenados'], ['repetidos', 'Con repetidos']])]
	}
});

const NADIE_SE_PIERDE = {
	texto: 'No se pierde ni se repite ningún valor: solo cambian de sitio.',
	revisar: m => {
		const todos = [...m.casillas, m.mano?.dato].filter(Boolean);
		return new Set(todos.map(d => d.id)).size === m.casillas.length;
	}
};

/** Los que rompen el orden dentro de un tramo, saltando el hueco. */
function malColocados(tramo) {
	const valores = tramo.filter(Boolean);
	return valores.filter((d, i) => i > 0 && valores[i - 1].v > d.v);
}

const cumplen = mal => mal.length === 0 || mal;
const casosLimite = [
	[cargar(5), ORDENAR, ['vuelta', {}]],
	[cargar(2, 1), ORDENAR, ORDENAR, ['vuelta', {}]],
	[cargar(1, 2), ['vuelta', {}]],
	[cargar(7, 7, 7, 7), ORDENAR],
	[cargar(10, 9, 8, 7, 6, 5, 4, 3, 2, 1), ORDENAR],
	[cargar(3, 1, 2), ['vuelta', {}], ORDENAR]
];
const cuenta = (claves, clave) => claves.filter(c => c === clave).length;
const distintos = m => new Set(m.casillas.map(d => d.v)).size;

export default definir({
	id: 'ordenacion-simple',
	textos,
	guia,
	variantes: {
		insercion: {
			titulo: 'Inserción',
			resumen: 'Se coge el siguiente valor y se mete en su sitio entre los que ya están ordenados.',
			modelo: Insercion,
			dibujar: dibujarInsercion,
			estados: ['activo', 'comparando'],
			operaciones: operaciones('Insertar uno', 'Mete solo el siguiente valor'),
			reglas: [{ texto: 'Los del tramo de la izquierda están ordenados entre sí.', revisar: m => cumplen(malColocados(m.casillas.slice(0, m.ordenados))) }, NADIE_SE_PIERDE],
			costes: [
				{ operacion: 'Comparaciones', mejor: 'n', medio: 'n²', peor: 'n²', porque: 'Si ya está ordenado, una por valor. Si está al revés, cada valor se compara con todos los anteriores.' },
				{ operacion: 'Movimientos', mejor: '1', medio: 'n²', peor: 'n²', porque: 'Cada pareja que está al revés obliga a correr un valor una casilla. Si no hay ninguna, nadie se mueve.' }
			],
			escenarios: [
				{ titulo: 'De principio a fin', texto: 'Cada valor busca su sitio entre los que ya están ordenados.', preparar: [cargar(6, 3, 8, 2, 7, 4)], mostrar: [ORDENAR], muestra: ['insercion.saca', 'insercion.corre', 'insercion.coloca', 'insercion.primero'] },
				{ titulo: 'Casi ordenados', texto: 'Su mejor momento: casi siempre basta con mirar al vecino.', preparar: [cargar(3, 8, 5, 11, 14, 19, 17)], mostrar: [ORDENAR], muestra: ['insercion.quieto', 'insercion.coloca'] },
				{ titulo: 'Justo al revés', texto: 'El peor caso: cada valor obliga a correrse a todos los anteriores.', preparar: [cargar(15, 12, 9, 6, 3)], mostrar: [ORDENAR], muestra: ['insercion.corre', 'insercion.primero'] },
				{ titulo: 'Con repetidos', texto: 'Dos valores iguales no se adelantan.', preparar: [cargar(5, 8, 5, 2)], mostrar: [ORDENAR], muestra: ['insercion.igual', 'repetidos.conservan'] }
			],
			retos: [
				{
					titulo: 'Que solo se corra uno', texto: 'Carga seis valores distintos y desordenados, y ordénalos de forma que solo haya que correr a uno.', limite: 2,
					pista: 'Parte de seis valores en orden y cambia lo mínimo.', solucion: [cargar(1, 2, 4, 3, 5, 6), ORDENAR],
					logrado: ({ modelo, claves }) => modelo.terminado && distintos(modelo) === 6 && cuenta(claves, 'insercion.corre') === 1
				},
				{
					titulo: 'El peor día', texto: 'Carga cinco valores que obliguen a correr a alguien diez veces, y ordénalos.', limite: 2,
					pista: 'Con cinco valores no se puede más. Todos tienen que estar mal colocados con todos.', solucion: [cargar(5, 4, 3, 2, 1), ORDENAR],
					logrado: ({ modelo, claves }) => modelo.casillas.length === 5 && cuenta(claves, 'insercion.corre') === 10
				}
			],
			casosLimite
		},
		seleccion: {
			titulo: 'Selección',
			resumen: 'Se busca el menor de los que quedan y se cambia por el que ocupa su sitio.',
			modelo: Seleccion,
			dibujar: dibujarSeleccion,
			estados: ['activo', 'comparando', 'encontrado'],
			leyenda: { encontrado: 'Llega a su sitio definitivo' },
			operaciones: operaciones('Colocar uno', 'Busca solo el siguiente menor'),
			reglas: [
				{ texto: 'Los del tramo de la izquierda están ordenados.', revisar: m => cumplen(malColocados(m.casillas.slice(0, m.ordenados))) },
				{
					texto: 'Ninguno de los que quedan por ordenar es menor que los del tramo.',
					revisar: m => m.ordenados === 0 || cumplen(m.casillas.slice(m.ordenados).filter(d => d.v < m.casillas[m.ordenados - 1].v))
				}
			],
			costes: [
				{ operacion: 'Comparaciones', mejor: 'n²', medio: 'n²', peor: 'n²', porque: 'En cada vuelta hay que mirar todos los que quedan. Da igual cómo lleguen.' },
				{ operacion: 'Intercambios', mejor: '1', medio: 'n', peor: 'n', porque: 'Como mucho uno por vuelta, por revueltos que estén. Si ya están ordenados, ninguno.' }
			],
			escenarios: [
				{ titulo: 'De principio a fin', texto: 'En cada vuelta, el menor de los que quedan va a su sitio.', preparar: [cargar(6, 3, 8, 2, 7, 4)], mostrar: [ORDENAR], muestra: ['seleccion.menor', 'seleccion.sigue', 'seleccion.cambia'] },
				{ titulo: 'Ya ordenados', texto: 'No mueve nada, pero compara lo mismo que si estuvieran revueltos.', preparar: [cargar(2, 5, 9, 12, 16)], mostrar: [ORDENAR], muestra: ['seleccion.quieto', 'seleccion.ultimo'] },
				{ titulo: 'Justo al revés', texto: 'Le bastan dos intercambios para darle la vuelta a cinco valores.', preparar: [cargar(15, 12, 9, 6, 3)], mostrar: [ORDENAR], muestra: ['seleccion.cambia', 'seleccion.quieto'] },
				{ titulo: 'Un repetido se cuela', texto: 'El intercambio hace que un valor salte por encima de su igual.', preparar: [cargar(5, 8, 5, 2)], mostrar: [ORDENAR], muestra: ['seleccion.cambia', 'repetidos.cambian'] }
			],
			retos: [
				{
					titulo: 'Sin mover a nadie', texto: 'Ordena cinco valores distintos sin hacer ni un intercambio.', limite: 2,
					pista: 'Solo hay una forma de que nadie tenga que moverse.', solucion: [cargar(1, 2, 3, 4, 5), ORDENAR],
					logrado: ({ modelo, claves }) => modelo.terminado && modelo.trabajo.intercambios === 0 && distintos(modelo) === 5 && cuenta(claves, 'seleccion.quieto') === 4
				},
				{
					titulo: 'Tres valores para colarse', texto: 'Carga solo tres valores, dos de ellos iguales, y ordénalos de forma que el segundo adelante al primero.', limite: 2,
					pista: 'El primer intercambio tiene que mandar a uno de los iguales al final.', solucion: [cargar(4, 4, 1), ORDENAR],
					logrado: ({ modelo, claves }) => modelo.casillas.length === 3 && claves.includes('repetidos.cambian')
				}
			],
			casosLimite
		},
		burbuja: {
			titulo: 'Burbuja',
			resumen: 'Se comparan vecinos una y otra vez, y se para cuando una pasada no cambia nada.',
			modelo: Burbuja,
			dibujar: dibujarBurbuja,
			estados: ['comparando', 'encontrado', 'activo'],
			leyenda: { encontrado: 'Llega a su sitio definitivo' },
			operaciones: operaciones('Una pasada', 'Recorre las parejas una sola vez'),
			reglas: [
				{ texto: 'Los del tramo de la derecha están ordenados.', revisar: m => cumplen(malColocados(m.casillas.slice(m.casillas.length - m.ordenados))) },
				{
					texto: 'Ninguno de los que quedan por ordenar es mayor que los del tramo.',
					revisar: m => {
						const frontera = m.casillas.length - m.ordenados;
						return m.ordenados === 0 || frontera === 0 || cumplen(m.casillas.slice(0, frontera).filter(d => d.v > m.casillas[frontera].v));
					}
				}
			],
			costes: [
				{ operacion: 'Comparaciones', mejor: 'n', medio: 'n²', peor: 'n²', porque: 'Si ya está ordenado, una pasada lo confirma. Si el menor está el último, hacen falta todas.' },
				{ operacion: 'Intercambios', mejor: '1', medio: 'n²', peor: 'n²', porque: 'Uno por cada pareja que está al revés. Cada intercambio mueve dos valores una sola casilla.' }
			],
			escenarios: [
				{ titulo: 'De principio a fin', texto: 'En cada pasada, el mayor de los que quedan llega al final.', preparar: [cargar(6, 3, 8, 2, 7, 4)], mostrar: [ORDENAR], muestra: ['burbuja.cambia', 'burbuja.queda', 'burbuja.vuelta'] },
				{ titulo: 'Casi ordenados', texto: 'Se da cuenta de que ya está y para sin hacer más pasadas.', preparar: [cargar(3, 8, 5, 11, 14, 19, 17)], mostrar: [ORDENAR], muestra: ['burbuja.sinCambios'] },
				{ titulo: 'La tortuga', texto: 'Solo el 1 está fuera de sitio, pero retrocede una casilla por pasada.', preparar: [cargar(4, 6, 9, 12, 1)], mostrar: [ORDENAR], muestra: ['burbuja.vuelta', 'burbuja.ultima'] },
				{ titulo: 'Justo al revés', texto: 'El peor caso: todas las comparaciones acaban en intercambio.', preparar: [cargar(15, 12, 9, 6, 3)], mostrar: [ORDENAR], muestra: ['burbuja.cambia', 'burbuja.ultima'] },
				{ titulo: 'Con repetidos', texto: 'Dos valores iguales no se cambian nunca entre sí.', preparar: [cargar(5, 5, 8, 2)], mostrar: [ORDENAR], muestra: ['burbuja.igual', 'repetidos.conservan'] }
			],
			retos: [
				{
					titulo: 'La liebre', texto: 'Carga seis valores distintos con el mayor el primero, y ordénalos en solo dos pasadas.', limite: 2,
					pista: 'La primera pasada tiene que arreglarlo todo; la segunda solo lo confirma.', solucion: [cargar(6, 1, 2, 3, 4, 5), ORDENAR],
					logrado: ({ modelo, claves }) => distintos(modelo) === 6 && cuenta(claves, 'burbuja.vuelta') === 1 && claves.includes('burbuja.sinCambios') && modelo.trabajo.intercambios >= 5
				},
				{
					titulo: 'Pocos cambios, muchas pasadas', texto: 'Carga cinco valores que necesiten las cuatro pasadas haciendo solo cuatro intercambios, y ordénalos.', limite: 2,
					pista: 'Los pequeños avanzan hacia la izquierda muy despacio.', solucion: [cargar(2, 3, 4, 5, 1), ORDENAR],
					logrado: ({ modelo, claves }) => modelo.terminado && modelo.casillas.length === 5 && cuenta(claves, 'burbuja.vuelta') === 3 && modelo.trabajo.intercambios === 4
				}
			],
			casosLimite
		}
	}
});
