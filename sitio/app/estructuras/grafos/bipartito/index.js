import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { Bipartito, GRAFOS } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const comprobar = (origen = 'A') => ['comprobar', { origen }];
const unir = (de, a) => ['conectar', { de, a }];
const separar = (de, a) => ['desconectar', { de, a }];

const bucles = [comprobar(), unir('B', 'B'), unir('B', 'B'), comprobar(), comprobar('B'), separar('B', 'B'), separar('B', 'B'), comprobar('B')];
// Un ciclo de siete: hay que volver atrás tres veces.
const heptagono = {
	parametros: { ejemplo: 'pentagono' },
	acciones: [separar('C', 'D'), ['agregarVertice', {}], ['agregarVertice', {}], unir('C', 'F'), unir('F', 'G'), unir('G', 'D'), comprobar()]
};
const hastaVaciarlo = [...'FEDCBA'].flatMap(v => [['quitarVertice', { vertice: v }], comprobar()]);
const sinAristas = [separar('A', 'B'), separar('B', 'C'), separar('C', 'D'), separar('D', 'E'), separar('E', 'F'), comprobar(), separar('A', 'F'), comprobar()];

export default definir({
	id: 'bipartito',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'frontera', 'visitado', 'encontrado', 'solucion', 'error', 'borrar'],
	variantes: {
		anchura: {
			titulo: 'En anchura',
			resumen: 'El color pasa de cada vértice a sus vecinos, siempre alternando.',
			modelo: Bipartito,
			dibujar,
			// En columnas el sitio de cada vértice lo decide su color.
			arrastrar: (m, id) => !m.columnas && arrastrar(m, id),
			parametros: parametrosGrafo({ ejemplos: GRAFOS }),
			contadores: { colores: 'Vértices pintados' },
			leyenda: {
				activo: 'A quién le toca', nuevo: 'Recién pintado o añadido', frontera: 'Pintado, en la cola', visitado: 'Arista ya comprobada',
				encontrado: 'Colores distintos: cumple', solucion: 'El ciclo impar', error: 'Une dos iguales'
			},
			operaciones: {
				comprobar: { titulo: 'Comprobar', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Elige el primer vértice que se pinta. El resultado será el mismo.' },
				...operacionesEditar()
			},
			reglas: [
				{
					// Si el grafo no es bipartito acaba rota: es la prueba de que no se puede.
					texto: 'Toda arista ya comprobada une dos colores distintos.', orientativa: true,
					revisar: m => {
						const malas = m.aristas.filter(e => m.comprobadas.includes(e.id) && m.color[e.de] === m.color[e.a]);
						return malas.length === 0 || malas.map(e => e.id);
					}
				},
				{
					texto: 'Cada vértice tiene el color contrario al de quien se lo pasó.',
					revisar: m => {
						const malos = Object.entries(m.padre).filter(([v, padre]) => padre && m.color[v] === m.color[padre.v]).map(([v]) => v);
						return malos.length === 0 || malos;
					}
				},
				{ texto: 'El ciclo que demuestra el fallo tiene un número impar de vértices.', revisar: m => m.ciclo.length === 0 || m.ciclo.length % 2 === 1 || m.ciclo }
			],
			escenarios: [
				{ titulo: 'Un hexágono: sí', texto: 'Los colores se alternan y al dar la vuelta encajan.', mostrar: [comprobar()], muestra: ['vecino.nuevo', 'vecino.bien', 'fin.si', 'columnas'] },
				{ titulo: 'Un pentágono: no', texto: 'No tiene triángulos, pero su ciclo de cinco vértices lo impide.', parametros: { ejemplo: 'pentagono' }, mostrar: [comprobar()], muestra: ['vecino.choca', 'ciclo.sube', 'ciclo.junta', 'ciclo.impar', 'fin.no'] },
				{ titulo: 'El fallo está en la otra parte', texto: 'La primera parte sale bien. Hay que seguir con la segunda.', parametros: { ejemplo: 'partes' }, mostrar: [comprobar()], muestra: ['otra.parte', 'vecino.choca', 'fin.no'] },
				{ titulo: 'Como un tablero de ajedrez', texto: 'En una rejilla, los colores quedan como las casillas de un tablero.', parametros: { ejemplo: 'rejilla' }, mostrar: [comprobar()], muestra: ['vecino.bien', 'columnas'] },
				{ titulo: 'Un árbol siempre lo es', texto: 'Sin ciclos no puede haber conflicto: los colores van por niveles.', parametros: { ejemplo: 'arbol' }, mostrar: [comprobar()], muestra: ['sale.nada', 'columnas'] },
				{ titulo: 'Tres con tres', texto: 'Parece un enredo, pero son dos grupos en los que cada uno se une con todos los del otro.', parametros: { ejemplo: 'tresConTres' }, mostrar: [comprobar()], muestra: ['vecino.bien', 'columnas'] }
			],
			retos: [
				{
					titulo: 'Estropea el hexágono', texto: 'Añade una arista entre dos vértices distintos para que dejen de bastar dos colores, y compruébalo.', limite: 2,
					pista: 'Une dos vértices que tengan el mismo color.', solucion: [unir('A', 'C'), comprobar()],
					logrado: ({ claves }) => claves.includes('grafo.arista') && claves.includes('fin.no')
				},
				{
					titulo: 'Arregla la parte que falla', texto: 'Corta una sola arista para que basten dos colores, y compruébalo.', parametros: { ejemplo: 'partes' }, limite: 2,
					pista: 'Hay que romper el ciclo impar. Cortar en el otro ciclo no sirve.', solucion: [separar('F', 'G'), comprobar()],
					logrado: ({ modelo, claves }) => claves.includes('columnas') && modelo.vertices.length === 7 && modelo.aristas.length === 6
				}
			],
			casosLimite: [...casosLimiteGrafo, bucles, heptagono, hastaVaciarlo, sinAristas]
		}
	}
});
