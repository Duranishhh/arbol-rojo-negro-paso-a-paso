import { definir } from '../../../nucleo/definir.js';
import { vertice, operacionesEditar, arrastrar, casosLimiteGrafo, parametrosGrafo } from '../../_comun/grafo.js';
import { BellmanFord } from './modelo.js';
import { GRAFOS } from './grafos.js';
import { dibujar, dibujarSinTabla } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const recorrer = origen => ['recorrer', { origen }];
const leer = destino => ['leerCamino', { destino }];
const unir = (de, a, peso) => ['conectar', { de, a, peso }];
const quitar = vertices => vertices.map(vertice => ['quitarVertice', { vertice }]);
const OTRO = ['agregarVertice', {}];

const nadaPorBajar = {
	texto: 'Al terminar, ninguna arista puede bajar una distancia, salvo que haya un ciclo que resta.',
	revisar: m => {
		const mal = m.sinFin.length > 0 ? [] : m.aristas.filter(e => m.mejora(e));
		return mal.length === 0 || mal;
	}
};
const vieneDeVerdad = {
	texto: 'Ninguna distancia es menor que la del vértice del que viene más el peso de la arista.',
	revisar: m => {
		const mal = Object.entries(m.previo).filter(([v, previo]) => m.distancia[v].v < m.distancia[previo].v + m.aristaEntre(previo, v).peso);
		return mal.length === 0 || mal.map(([v]) => v);
	}
};
const pocasPasadas = {
	texto: 'Nunca se dan más pasadas que vértices hay, contando la de comprobación.',
	revisar: m => m.pasada <= m.vertices.length
};

export default definir({
	id: 'bellman-ford',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'visitado', 'descartado', 'solucion', 'borrar', 'error'],
	leyenda: { activo: 'Lo que se mira', nuevo: 'Distancia que baja', visitado: 'Ya recorrido', descartado: 'No aporta nada', solucion: 'Camino más corto', error: 'Ciclo que resta' },
	variantes: {
		clasico: {
			titulo: 'Por pasadas',
			resumen: 'Repasa todas las aristas hasta que nada cambia. Admite pesos negativos y descubre los ciclos que restan.',
			modelo: BellmanFord,
			dibujar,
			arrastrar,
			vistas: { tabla: { titulo: 'Grafo y tabla', dibujar }, grafo: { titulo: 'Sin la tabla', dibujar: dibujarSinTabla } },
			parametros: {
				...parametrosGrafo({ ejemplos: GRAFOS }),
				orden: { titulo: 'Orden de la lista', opciones: [['normal', 'El normal'], ['reves', 'Al revés']], inicial: 'normal' }
			},
			contadores: { pasadas: 'Pasadas', mejoras: 'Distancias que bajan' },
			operaciones: {
				recorrer: { titulo: 'Calcular', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Calcula la distancia del origen a todos los demás. También puedes tocar un vértice.' },
				leerCamino: { titulo: 'Leer tabla', campos: [vertice('destino', 'Camino hasta')], ayuda: 'Después de calcular, saca el camino a un vértice sin volver a repasar nada.' },
				...operacionesEditar({ conPeso: true, minimo: -9 })
			},
			reglas: [nadaPorBajar, vieneDeVerdad, pocasPasadas],
			escenarios: [
				{ titulo: 'Un peso negativo', texto: 'Dijkstra daría B por definitivo con distancia 4. Aquí la arista de C a B, que resta 3, aún puede corregirlo, y la segunda pasada arregla lo que dependía de B.', mostrar: [recorrer('A')], muestra: ['saltar', 'descubrir', 'mejora', 'peor', 'pasada.otra', 'pasada.quieta', 'fin.todos'] },
				{ titulo: 'Un ciclo que resta', texto: 'Dar vueltas por B, C y D sale cada vez más barato. La comprobación lo descubre y la tabla dice dónde está.', parametros: { ejemplo: 'ciclo' }, mostrar: [recorrer('A')], muestra: ['comprobar.baja', 'ciclo.atras', 'ciclo.cerrado', 'ciclo.fuera', 'ciclo.sinFin'] },
				{ titulo: 'El mejor orden', texto: 'La lista sigue el camino: una sola pasada resuelve la cadena entera, y la segunda lo confirma.', parametros: { ejemplo: 'cadena' }, mostrar: [recorrer('A')], muestra: ['pasada.quieta', 'fin.todos'] },
				{ titulo: 'El peor orden', texto: 'La misma cadena con la lista al revés: cada pasada solo avanza una arista, y hacen falta todas.', parametros: { ejemplo: 'cadena', orden: 'reves' }, mostrar: [recorrer('A')], muestra: ['saltar', 'pasada.deUnaVez', 'comprobar', 'comprobar.bien'] },
				{ titulo: 'Un ciclo al que no se llega', texto: 'D, E y F forman un ciclo que resta, pero desde A no se puede entrar en él.', parametros: { ejemplo: 'aparte' }, mostrar: [recorrer('A')], muestra: ['fin.faltan', 'fin.cicloAparte'] },
				{ titulo: 'Leer un camino en la tabla', texto: 'Con la tabla terminada, se va hacia atrás desde el destino.', preparar: [recorrer('A')], mostrar: [leer('E')], muestra: ['camino.empieza', 'camino.atras', 'camino.fin'] }
			],
			retos: [
				{
					titulo: 'Estropéalo', texto: 'En el grafo inicial, añade una sola arista de peso positivo para que las distancias bajen sin fin. Después calcula desde A.', limite: 2,
					pista: 'Ya hay una arista que resta 3. Falta un camino de vuelta que cueste menos de 3.', solucion: [unir('B', 'C', 2), recorrer('A')],
					logrado: ({ modelo, claves }) => claves.includes('ciclo.sinFin') && modelo.origen === 'A' && modelo.aristas.length === 8 && modelo.aristas.at(-1).peso > 0 && modelo.aristas.filter(e => e.peso < 0).length === 1
				}
			],
			casosLimite: [
				...casosLimiteGrafo.map(acciones => acciones.map(([nombre, args]) => [nombre, nombre === 'conectar' ? { peso: 3, ...args } : args])),
				[leer('B'), recorrer('A'), leer('A'), leer('E'), leer('Z'), recorrer('Z'), recorrer('E'), leer('A')],
				[unir('A', 'B', 4), unir('A', 'B', -2), recorrer('A')],
				[unir('B', 'C', 2), recorrer('A'), leer('B'), leer('A'), unir('B', 'A', -5), recorrer('A')],
				[...quitar(['C', 'D', 'E']), recorrer('A'), unir('B', 'A', -5), recorrer('A'), ...quitar(['B']), recorrer('A'), ...quitar(['A']), OTRO, OTRO, recorrer('A')],
				{ parametros: { ejemplo: 'ciclo' }, acciones: [recorrer('A'), leer('F'), leer('D')] },
				// Dos ciclos que restan, y del primero no se llega al segundo.
				{ parametros: { ejemplo: 'ciclo' }, acciones: [OTRO, unir('F', 'G', 1), unir('G', 'F', -4), recorrer('A')] },
				{ parametros: { ejemplo: 'aparte' }, acciones: [recorrer('D'), leer('C'), leer('A')] }
			]
		}
	}
});
