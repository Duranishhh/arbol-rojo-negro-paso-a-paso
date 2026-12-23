import { definir } from '../../../nucleo/definir.js';
import { parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { SIN_FLECHAS, CON_FLECHAS } from './grafos.js';
import { NoDirigido, Dirigido } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const buscar = ['buscar', {}];
const unir = (de, a) => ['conectar', { de, a }];
const cortar = (de, a) => ['desconectar', { de, a }];
const quitar = v => ['quitarVertice', { vertice: v }];
const cumplen = mal => mal.length === 0 || mal;

const operaciones = {
	buscar: { titulo: 'Buscar un ciclo', principal: true, ayuda: 'Empieza por el primer vértice y sigue hasta encontrar un ciclo o terminar con todos.' },
	...operacionesEditar()
};

// ---- Reglas ---------------------------------------------------------------------

const unePor = (m, arista, u, v) => {
	const e = m.aristas.find(x => x.id === arista);
	return Boolean(e) && ((e.de === u && e.a === v) || (!m.dirigido && e.de === v && e.a === u));
};
const enCursoEsUnCamino = {
	texto: 'Los vértices en curso forman un camino: una arista une cada uno con el siguiente.',
	revisar: m => cumplen(m.camino.slice(1).filter((c, i) => !unePor(m, c.por, m.camino[i].v, c.v)).map(c => c.v))
};
const elCicloEsUnCiclo = {
	texto: 'Un ciclo vuelve a su punto de partida y no repite vértices ni aristas.',
	revisar: m => {
		if (!m.ciclo) {
			return true;
		}
		const { vertices, aristas } = m.ciclo;
		const distintos = new Set(vertices).size === vertices.length && new Set(aristas).size === aristas.length;
		return distintos && cumplen(vertices.filter((v, i) => !unePor(m, aristas[i], v, vertices[(i + 1) % vertices.length])));
	}
};
const terminadosCerrados = {
	texto: 'Las flechas de un vértice terminado solo llevan a otros terminados.',
	revisar: m => cumplen(m.terminados.filter(v => m.vecinos(v).some(n => !m.terminados.includes(n.vertice.id))))
};
const cuentaDeAristas = {
	texto: 'Si no hay ciclos, hay tantas aristas como vértices menos partes separadas.',
	revisar: m => !m.acabado || m.ciclo !== null || m.aristas.length === m.vertices.length - m.salidas
};

// ---- Variantes ------------------------------------------------------------------

export default definir({
	id: 'ciclos',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'solucion', 'error', 'borrar'],
	comun: { arrastrar, dibujar, operaciones, contadores: { visitas: 'Vértices visitados' } },
	variantes: {
		noDirigido: {
			titulo: 'No dirigido',
			resumen: 'Hay un ciclo si se llega a un vértice ya visitado por una arista distinta de la que nos trajo.',
			modelo: NoDirigido,
			leyenda: { comparando: 'Se mira, y no cierra', frontera: 'En curso', visitado: 'Terminado', solucion: 'El ciclo', error: 'La que cierra el ciclo' },
			parametros: parametrosGrafo({ ejemplos: SIN_FLECHAS }),
			reglas: [enCursoEsUnCamino, elCicloEsUnCiclo, cuentaDeAristas],
			escenarios: [
				{ titulo: 'Un ciclo al final del camino', texto: 'Se avanza, se vuelve de C, que no lleva a ninguna parte, y al final una arista cierra el ciclo.', mostrar: [buscar], muestra: ['aristas.inicio', 'aristas.avanza', 'aristas.llegada', 'aristas.vuelve', 'aristas.cierra', 'ciclo.conCola'] },
				{ titulo: 'Un árbol no tiene ciclos', texto: 'Se termina con todos los vértices y ninguna arista cierra nada.', parametros: { ejemplo: 'arbol' }, mostrar: [buscar], muestra: ['aristas.vuelve', 'aristas.fin'] },
				{ titulo: 'Un árbol y una arista más', texto: 'A un árbol no se le puede añadir ninguna arista sin que aparezca un ciclo.', parametros: { ejemplo: 'arbol' }, mostrar: [unir('E', 'F'), buscar], muestra: ['aristas.nueva', 'aristas.cierra', 'ciclo.entero'] },
				{ titulo: 'El ciclo está en la otra parte', texto: 'Desde A no se llega a él: hay que volver a empezar.', parametros: { ejemplo: 'dosPartes' }, mostrar: [buscar], muestra: ['ultimo', 'otro', 'ciclo.entero'] },
				{ titulo: 'Dos aristas entre dos vértices', texto: 'Con dos vértices ya puede haber un ciclo, si están unidos por dos aristas.', parametros: { ejemplo: 'pareja' }, mostrar: [buscar], muestra: ['aristas.cierraPareja', 'ciclo.conCola'] }
			],
			retos: [
				{
					titulo: 'Quitar lo que sobra', texto: 'Quita las aristas justas para que no quede ningún ciclo, sin quitar vértices ni separar el grafo en partes. Después, búscalo.', parametros: { ejemplo: 'barrio' }, limite: 4,
					pista: 'Son siete vértices. ¿Cuántas aristas tiene un árbol de siete vértices?', solucion: [cortar('B', 'C'), cortar('D', 'E'), cortar('E', 'F'), buscar],
					logrado: ({ modelo, claves }) => claves.includes('aristas.fin') && modelo.vertices.length === 7 && modelo.salidas === 1
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				{ parametros: { ejemplo: 'pareja' }, acciones: [cortar('B', 'C'), buscar, unir('A', 'B'), buscar, unir('B', 'A'), unir('D', 'D'), unir('D', 'D'), cortar('A', 'B'), buscar] },
				{ parametros: { ejemplo: 'pareja' }, acciones: [quitar('A'), quitar('B'), quitar('C'), buscar, unir('D', 'D'), buscar, quitar('D'), buscar] }
			]
		},
		dirigido: {
			titulo: 'Dirigido',
			resumen: 'Cada vértice está sin ver, en curso o terminado. Solo hay un ciclo si una flecha vuelve a uno en curso.',
			modelo: Dirigido,
			leyenda: { comparando: 'Se mira, y no cierra', frontera: 'En curso', visitado: 'Terminado', solucion: 'El ciclo', error: 'La que cierra el ciclo' },
			parametros: parametrosGrafo({ ejemplos: CON_FLECHAS }),
			reglas: [enCursoEsUnCamino, elCicloEsUnCiclo, terminadosCerrados],
			escenarios: [
				{ titulo: 'En curso o terminado', texto: 'Dos flechas llevan a vértices ya vistos. Una da igual y la otra cierra un ciclo.', mostrar: [buscar], muestra: ['flechas.inicio', 'flechas.avanza', 'flechas.vuelve', 'flechas.terminado', 'flechas.cierra', 'ciclo.conCola'] },
				{ titulo: 'Volver a verlo no es un ciclo', texto: 'A D se llega por tres caminos, pero desde D no se puede volver a ninguno de los anteriores.', parametros: { ejemplo: 'rombo' }, mostrar: [buscar], muestra: ['flechas.terminado', 'flechas.fin'] },
				{ titulo: 'Una sola flecha del revés', texto: 'En el mismo grafo, damos la vuelta a la flecha entre A y D.', parametros: { ejemplo: 'rombo' }, mostrar: [cortar('A', 'D'), unir('D', 'A'), buscar], muestra: ['flechas.nueva', 'flechas.cierra', 'ciclo.entero'] },
				{ titulo: 'Dos que se esperan', texto: 'B necesita a C, y C necesita a B: con flechas, ir y volver ya es un ciclo.', parametros: { ejemplo: 'pareja' }, mostrar: [buscar], muestra: ['flechas.cierra', 'ciclo.conCola'] },
				{ titulo: 'Depender de uno mismo', texto: 'Un bucle es el ciclo más corto.', parametros: { ejemplo: 'rombo' }, mostrar: [unir('B', 'B'), buscar], muestra: ['bucle.nuevo', 'ciclo.bucle'] },
				{ titulo: 'Empezar más de una vez', texto: 'A la tarea B no llega ninguna flecha, así que hay que volver a empezar por ella.', parametros: { ejemplo: 'tareas' }, mostrar: [buscar], muestra: ['otro', 'flechas.terminado', 'flechas.fin'] }
			],
			retos: [
				{
					titulo: 'Dos ciclos de un golpe', texto: 'Hay dos ciclos. Quita una sola flecha para que no quede ninguno, y búscalo.', parametros: { ejemplo: 'compartida' }, limite: 2,
					pista: 'Recorre los dos ciclos con el dedo y fíjate en qué flecha pasan los dos.', solucion: [cortar('B', 'C'), buscar],
					logrado: ({ modelo, claves }) => claves.includes('flechas.fin') && modelo.vertices.length === 6 && modelo.aristas.length === 6
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				{ parametros: { ejemplo: 'pareja' }, acciones: [unir('B', 'C'), cortar('C', 'A'), cortar('B', 'C'), buscar, unir('A', 'A'), unir('A', 'A'), cortar('A', 'A'), buscar] },
				{ parametros: { ejemplo: 'pareja' }, acciones: [quitar('A'), quitar('B'), quitar('C'), buscar, quitar('D'), buscar] }
			]
		}
	}
});
