import { definir, numero } from '../../../nucleo/definir.js';
import { vertice, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { Dijkstra, DijkstraConRepetidas, DijkstraConNegativos, GRAFOS } from './modelo.js';
import { dibujar, dibujarSinTabla } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const recorrer = origen => ['recorrer', { origen }];
const irA = (origen, destino) => ['irA', { origen, destino }];
const unir = (de, a, peso) => ['conectar', { de, a, peso }];
const quitar = vertices => vertices.map(vertice => ['quitarVertice', { vertice }]);
const OTRO = ['agregarVertice', {}];

const elegirGrafo = (inicial, ...ids) => ({ titulo: 'Grafo', opciones: ids.map(id => [id, GRAFOS[id].titulo]), inicial });
const PARAMETROS = {
	ejemplo: elegirGrafo('barrio', 'barrio', 'desvio', 'rombo', 'completo', 'dosPartes'),
	dirigido: { titulo: 'Tipo', opciones: [[false, 'No dirigido'], [true, 'Dirigido']], inicial: false }
};

const recorrido = { titulo: 'Recorrer', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Calcula la distancia del origen a todos los demás. También puedes tocar un vértice.' };
const operaciones = {
	recorrer: recorrido,
	irA: { titulo: 'Camino', campos: [vertice('origen', 'Desde'), vertice('destino', 'Hasta', { proponer: (m, azar) => azar.elegir(m.vertices)?.id })], ayuda: 'Busca el más corto entre dos vértices y se detiene en cuanto lo tiene.' },
	leerCamino: { titulo: 'Leer tabla', campos: [vertice('destino', 'Camino hasta')], ayuda: 'Después de recorrer, saca el camino a un vértice sin volver a calcular.' },
	...operacionesEditar({ conPeso: true })
};

const porDistancia = {
	texto: 'Los vértices salen de la cola de menor a mayor distancia.',
	revisar: m => {
		const mal = m.definitivos.filter((v, i) => i > 0 && m.distancia[v].v < m.distancia[m.definitivos[i - 1]].v);
		return mal.length === 0 || mal;
	}
};
const cuentaExacta = {
	texto: 'Cada distancia es la del vértice del que viene más el peso de la arista que los une.',
	revisar: m => {
		const mal = Object.entries(m.previo).filter(([v, previo]) => m.distancia[v].v !== m.distancia[previo].v + m.aristaEntre(previo, v).peso);
		return mal.length === 0 || mal.map(([v]) => v);
	}
};
const sinAtajos = {
	texto: 'Las aristas de los vértices ya mirados no mejoran ninguna distancia.',
	revisar: m => {
		const mirados = m.definitivos.filter(v => v !== m.actual);
		const mal = mirados.flatMap(v => m.vecinos(v).filter(n => m.distancia[n.vertice.id].v > m.distancia[v].v + n.arista.peso));
		return mal.length === 0 || mal.map(n => n.arista);
	}
};
const colaOrdenada = {
	texto: 'En la cola, el más cercano va primero y nadie definitivo sigue esperando.',
	revisar: m => m.cola.every((f, i) => (i === 0 || f.d >= m.cola[i - 1].d) && !m.definitivos.includes(f.v)) || m.cola
};

const comun = {
	dibujar,
	arrastrar,
	vistaMovil: 'grafo',
	vistas: { tabla: { titulo: 'Grafo y tabla', dibujar }, grafo: { titulo: 'Solo el grafo', dibujar: dibujarSinTabla } },
	parametros: PARAMETROS,
	operaciones,
	contadores: { mejoras: 'Caminos mejorados', viejas: 'Fichas viejas' },
	casosLimite: [
		...casosLimiteGrafo.map(acciones => acciones.map(([nombre, args]) => [nombre, nombre === 'conectar' ? { peso: 3, ...args } : args])),
		[irA('A', 'A'), ['leerCamino', { destino: 'B' }], recorrer('A'), ['leerCamino', { destino: 'A' }], ['leerCamino', { destino: 'Z' }], recorrer('Z'), irA('A', 'Z')],
		[unir('A', 'B', 4), unir('A', 'B', 99)],
		[OTRO, recorrer('H'), irA('H', 'A'), irA('A', 'H')],
		[...quitar(['A', 'B', 'C', 'D', 'E', 'F']), recorrer('G'), irA('G', 'G'), ...quitar(['G']), OTRO, recorrer('A')]
	]
};

export default definir({
	id: 'dijkstra',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'visitado', 'descartado', 'solucion', 'borrar', 'error'],
	leyenda: { visitado: 'Definitivo', descartado: 'No aporta nada', solucion: 'Camino más corto', encontrado: 'Hemos llegado', error: 'Distancia equivocada' },
	comun,
	variantes: {
		cola: {
			titulo: 'Una ficha por vértice',
			resumen: 'Cada vértice espera una sola vez. Si aparece un camino mejor, su ficha se adelanta en la cola.',
			modelo: Dijkstra,
			reglas: [porDistancia, cuentaExacta, sinAtajos],
			escenarios: [
				{ titulo: 'Desde A a todos los demás', texto: 'Siempre sale el más cercano, y por el camino B y F encuentran una ruta mejor.', mostrar: [recorrer('A')], muestra: ['descubrir', 'comparar', 'mejora', 'peor', 'fin.todos'] },
				{ titulo: 'El primer camino no es el bueno', texto: 'De A a E hay una arista directa, pero dando un rodeo cuesta menos.', parametros: { ejemplo: 'desvio' }, mostrar: [irA('A', 'E')], muestra: ['aunNo', 'mejora', 'llega', 'camino.atras', 'menosAristas'] },
				{ titulo: 'Leer los caminos en la tabla', texto: 'Una vez calculada, la tabla da el camino a cualquier vértice sin repetir el trabajo.', preparar: [recorrer('A')], mostrar: [['leerCamino', { destino: 'G' }]], muestra: ['camino.empieza', 'camino.atras', 'camino.fin'] },
				{ titulo: 'Dos caminos que empatan', texto: 'Por B y por C se llega a D con lo mismo: se queda el primero.', parametros: { ejemplo: 'rombo' }, mostrar: [recorrer('A')], muestra: ['sale.empate', 'empate'] },
				{ titulo: 'Un destino inalcanzable', texto: 'La cola se vacía sin que G haya aparecido.', parametros: { ejemplo: 'dosPartes' }, mostrar: [irA('A', 'G')], muestra: ['sinCamino'] },
				{ titulo: 'Calles de un solo sentido', texto: 'Con flechas, cada arista solo se recorre en su dirección. Ninguna entra en A, así que desde B no hay forma de volver a A.', parametros: { dirigido: true }, mostrar: [recorrer('B')], muestra: ['fin.faltan'] }
			],
			retos: [
				{
					titulo: 'A la primera', texto: 'En el grafo de siete vértices, busca un origen desde el que no haya que corregir ninguna distancia.', limite: 1,
					pista: 'Conviene un vértice que tenga vecinos muy cerca.', solucion: [recorrer('E')],
					logrado: ({ claves }) => claves.includes('fin.todos') && !claves.includes('mejora')
				},
				{
					titulo: 'Una calle nueva', texto: 'De A a G la distancia es 13. Añade una sola arista de peso 6, que no toque ni A ni G, para que baje a 10. Después recorre desde A.', limite: 2,
					pista: 'Hace falta alguien muy cercano a A y alguien muy cercano a G.', solucion: [unir('C', 'F', 6), recorrer('A')],
					logrado: ({ modelo, claves }) => {
						const nueva = modelo.aristas.at(-1);
						return claves.includes('fin.todos') && modelo.origen === 'A' && modelo.aristas.length === 10 && nueva.peso === 6 && ![nueva.de, nueva.a].some(v => 'AG'.includes(v)) && modelo.distancia.G?.v <= 10;
					}
				}
			]
		},
		repetidas: {
			titulo: 'Con fichas repetidas',
			resumen: 'Cada mejora añade otra ficha y las viejas se tiran al salir. Es lo habitual cuando la cola no permite mover lo que ya está dentro.',
			modelo: DijkstraConRepetidas,
			reglas: [porDistancia, cuentaExacta, sinAtajos],
			escenarios: [
				{ titulo: 'Tres fichas para el mismo vértice', texto: 'E entra con 10, con 9 y con 7. Solo cuenta la primera que sale.', parametros: { ejemplo: 'desvio' }, mostrar: [recorrer('A')], muestra: ['mejora.copia', 'sale.vieja'] },
				{ titulo: 'Desde A a todos los demás', texto: 'El mismo recorrido de siempre, con dos fichas viejas que hay que tirar.', mostrar: [recorrer('A')], muestra: ['mejora.copia', 'sale.vieja', 'fin.todos'] },
				{ titulo: 'Las viejas pueden quedarse dentro', texto: 'Si se para al llegar al destino, algunas fichas viejas ni siquiera salen.', parametros: { ejemplo: 'desvio' }, mostrar: [irA('A', 'E')], muestra: ['mejora.copia', 'llega'] }
			],
			retos: [
				{
					titulo: 'Tres fichas viejas', texto: 'En el grafo de siete vértices, elige un origen con el que haya que tirar tres fichas.', limite: 1,
					pista: 'Hay una ficha vieja por cada distancia que se corrige.', solucion: [recorrer('B')],
					logrado: ({ claves }) => claves.filter(c => c === 'sale.vieja').length === 3
				}
			]
		},
		negativos: {
			titulo: 'Con pesos negativos',
			resumen: 'Aquí no se debe usar: un peso negativo puede abaratar un camino que ya se daba por definitivo.',
			modelo: DijkstraConNegativos,
			parametros: { ejemplo: elegirGrafo('engano', 'engano', 'inofensivo', 'vuelta') },
			operaciones: {
				recorrer: recorrido,
				...operacionesEditar({ conPeso: true }),
				conectar: { titulo: 'Unir', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta'), numero('peso', 'Peso', { min: -99, max: 99, proponer: (m, azar) => azar.entre(-5, 9) })], frecuencia: 2 }
			},
			reglas: [cuentaExacta, colaOrdenada],
			escenarios: [
				{ titulo: 'Se equivoca y no lo sabe', texto: 'B sale con 2, pero más tarde aparece un camino que lo dejaría en 1.', mostrar: [recorrer('A')], muestra: ['tarde', 'negativo.falso'] },
				{ titulo: 'Acierta por suerte', texto: 'Hay un peso negativo, pero llega a un vértice que todavía esperaba.', parametros: { ejemplo: 'inofensivo' }, mostrar: [recorrer('A')], muestra: ['mejora', 'negativo.suerte'] },
				{ titulo: 'Una vuelta que resta', texto: 'Dar vueltas abarata el camino sin fin: ningún algoritmo puede dar la distancia.', parametros: { ejemplo: 'vuelta' }, mostrar: [recorrer('A')], muestra: ['tarde', 'negativo.sinFin'] }
			],
			retos: [
				{
					titulo: 'Que salga bien', texto: 'Cambia el peso de una sola arista para que el resultado sea correcto, dejando algún peso negativo. Recorre desde A.', limite: 2,
					pista: 'Una forma de arreglarlo es que C salga de la cola antes que B.', solucion: [unir('A', 'C', 1), recorrer('A')],
					logrado: ({ claves, modelo }) => claves.includes('negativo.suerte') && modelo.origen === 'A' && modelo.aristas.length === 4
				}
			],
			casosLimite: [
				casosLimiteGrafo[1],
				[...quitar(['A', 'B', 'C']), recorrer('D'), unir('A', 'C', 2)], [['desconectar', { de: 'C', a: 'B' }], recorrer('A')],
				// Además del error de siempre, una vuelta que resta en otra parte del grafo.
				[OTRO, OTRO, unir('A', 'E', 1), unir('E', 'F', -3), unir('F', 'E', 1), unir('C', 'A', 3), recorrer('A')]
			]
		}
	}
});
