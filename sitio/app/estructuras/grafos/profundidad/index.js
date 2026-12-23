import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { Recursivo } from './modelo.js';
import { ConPila } from './modelo-pila.js';
import { Clasificador } from './modelo-aristas.js';
import { dibujarLlamadas, dibujarTiempos, dibujarClases, dibujarPila } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const recorrer = origen => ['recorrer', { origen }];
const clasificar = origen => ['clasificar', { origen }];
const cortar = (de, a) => ['desconectar', { de, a }];
const quitarTodos = [...'ABCDEFG'].map(v => ['quitarVertice', { vertice: v }]);
const cumplen = mal => mal.length === 0 || mal;

const RECORRER = { titulo: 'Recorrer', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Elige por dónde empezar. También puedes tocar un vértice.' };

// ---- Reglas ---------------------------------------------------------------------

const enLaPilaLosAbiertos = {
	texto: 'En la pila están justo los vértices en los que se ha entrado y de los que aún no se ha salido.',
	revisar: m => cumplen(m.vertices.filter(v => m.abierto(v) !== m.pila.some(marco => marco.v === v.id)))
};
const laPilaEsUnCamino = {
	texto: 'La pila, de la base a la cima, es un camino: de cada vértice hay una arista al que tiene encima.',
	revisar: m => cumplen(m.pila.slice(1).filter((marco, i) => !m.pila[i].vecinos.includes(marco.v)).map(marco => marco.v))
};
const unosDentroDeOtros = {
	texto: 'Entre la entrada y la salida de un vértice, los demás o caben enteros o no entran: ninguno queda a medias.',
	revisar: m => {
		const [entrada, salida] = [v => m.entrada[v], v => m.salida[v] ?? Infinity];
		return cumplen(m.entran.filter(v => m.entran.some(u => entrada(u) < entrada(v) && entrada(v) < salida(u) && salida(u) < salida(v))));
	}
};
const unaSolaVisita = {
	texto: 'Ningún vértice se visita dos veces.',
	revisar: m => cumplen(m.orden.map(p => p.v).filter((v, i, todos) => todos.indexOf(v) !== i))
};
const nadieSePierde = {
	texto: 'Los vecinos de un vértice visitado están visitados o esperan en la pila.',
	revisar: m => cumplen(m.orden.flatMap(p => m.vecinos(p.v)).map(n => n.vertice.id).filter(v => !m.visitado(v) && !m.pila.some(p => p.v === v)))
};
const sinSentidosSoloDos = {
	texto: 'Si el grafo no es dirigido, solo hay aristas de árbol y hacia atrás.',
	revisar: m => m.dirigido || cumplen(Object.keys(m.clase).filter(id => m.clase[id] === 'delante' || m.clase[id] === 'cruzada'))
};

// ---- Variantes ------------------------------------------------------------------

export default definir({
	id: 'profundidad',
	textos,
	guia,
	comun: { arrastrar, casosLimite: casosLimiteGrafo, contadores: { visitas: 'Vértices visitados' } },
	variantes: {
		recursivo: {
			titulo: 'Recursivo',
			resumen: 'Recorrer un vértice es recorrer, uno tras otro, sus vecinos nuevos. La pila de llamadas recuerda a dónde hay que volver.',
			modelo: Recursivo,
			dibujar: dibujarLlamadas,
			vistas: { pila: { titulo: 'Con la pila', dibujar: dibujarLlamadas }, tiempos: { titulo: 'Con los tiempos', dibujar: dibujarTiempos } },
			estados: ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'descartado', 'solucion', 'borrar'],
			leyenda: { comparando: 'Vecino ya conocido', frontera: 'En la pila, a medias', visitado: 'Terminado', descartado: 'Ya mirado, o sin camino', solucion: 'Por aquí se entró' },
			parametros: parametrosGrafo({ ejemplos: GRAFOS, dirigido: false }),
			operaciones: {
				recorrer: RECORRER,
				recorrerTodo: { titulo: 'Recorrer todo', frecuencia: 3, ayuda: 'Empieza por el primer vértice y vuelve a empezar mientras quede alguno sin visitar.' },
				...operacionesEditar()
			},
			memoria: 'los dos momentos de cada vértice y la pila de llamadas, que en una cadena llega a tenerlos a todos.',
			reglas: [enLaPilaLosAbiertos, laPilaEsUnCamino, unosDentroDeOtros],
			escenarios: [
				{ titulo: 'Desde A, hasta el fondo', texto: 'Es el grafo del recorrido en anchura, pero aquí se avanza mientras haya alguien nuevo y después se vuelve, de uno en uno, por donde se vino.', mostrar: [recorrer('A')], muestra: ['inicio', 'baja', 'conocidos', 'sale', 'fin.todos'] },
				{ titulo: 'Ramas: ir y volver', texto: 'Al terminar una rama se vuelve al cruce y se prueba la siguiente.', parametros: { ejemplo: 'arbol' }, mostrar: [recorrer('A')], muestra: ['sale', 'baja', 'fin.todos'] },
				{ titulo: 'La pila más alta', texto: 'En una cadena nadie puede salir hasta que se llega a la otra punta.', parametros: { ejemplo: 'cadena', dirigido: true }, mostrar: [recorrer('A')], muestra: ['baja', 'sale.ultimo'] },
				{ titulo: 'Con flechas', texto: 'Solo se avanza en el sentido de cada flecha, y a B no llega ninguna.', parametros: { ejemplo: 'tareas', dirigido: true }, mostrar: [recorrer('A')], muestra: ['conocidos', 'fin.faltan'] },
				{ titulo: 'Un grafo en dos partes', texto: 'Para pasar por todos hay que volver a empezar en la otra parte.', parametros: { ejemplo: 'dosPartes' }, mostrar: [['recorrerTodo', {}]], muestra: ['otro', 'fin.bosque'] }
			],
			retos: [
				{
					titulo: 'Cinco en la pila', texto: 'En el grafo sin ciclos, elige bien la salida para que la pila llegue a tener cinco vértices.', parametros: { ejemplo: 'arbol' }, limite: 1,
					pista: 'Desde A solo llega a tres. Busca el camino más largo que haya en el dibujo.', solucion: [recorrer('D')],
					logrado: ({ modelo }) => modelo.masAlta === 5
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				[...quitarTodos.slice(0, 6), ['recorrerTodo', {}], recorrer('G'), quitarTodos[6], ['recorrerTodo', {}], recorrer('G')]
			]
		},
		pila: {
			titulo: 'Con una pila',
			resumen: 'Sin llamadas: una pila de vértices por visitar. Un mismo vértice puede esperar en ella varias veces.',
			modelo: ConPila,
			dibujar: dibujarPila,
			estados: ['activo', 'nuevo', 'frontera', 'visitado', 'descartado', 'solucion', 'borrar'],
			leyenda: { nuevo: 'Recién apilado', frontera: 'Espera en la pila', visitado: 'Visitado', descartado: 'Sin camino', solucion: 'Por aquí se llegó', borrar: 'Sobra' },
			parametros: {
				...parametrosGrafo({ ejemplos: GRAFOS, dirigido: false }),
				apilar: { titulo: 'Al apilar vecinos', opciones: [['alfabetico', 'De la A a la Z'], ['inverso', 'De la Z a la A']], inicial: 'alfabetico' }
			},
			operaciones: { recorrer: RECORRER, ...operacionesEditar() },
			contadores: { visitas: 'Vértices visitados', apilados: 'Vecinos apilados' },
			memoria: 'una marca por vértice y la pila, que puede tener tantas entradas como aristas.',
			reglas: [unaSolaVisita, nadieSePierde],
			escenarios: [
				{ titulo: 'Desde A, con una pila', texto: 'El último en entrar sale primero: por eso de A se pasa a C, y no a B.', mostrar: [recorrer('A')], muestra: ['pila.apila', 'pila.visita', 'pila.otraVez', 'pila.nada', 'fin.todos'] },
				{ titulo: 'El mismo orden que el recursivo', texto: 'Apilando a los vecinos de la Z a la A, el primero queda arriba. Sale A, B, C, E, D, F, G, igual que con llamadas.', parametros: { apilar: 'inverso' }, mostrar: [recorrer('A')], muestra: ['pila.otraVez', 'pila.sobran', 'fin.todos'] },
				{ titulo: 'Muchos repetidos', texto: 'Cuando todos son vecinos de todos, más de la mitad de lo que se apila acaba descartado.', parametros: { ejemplo: 'completo' }, mostrar: [recorrer('A')], muestra: ['pila.otraVez', 'pila.sobran'] },
				{ titulo: 'Sin ciclos no hay repetidos', texto: 'A cada vértice se llega por un solo camino, así que se apila una sola vez.', parametros: { ejemplo: 'arbol' }, mostrar: [recorrer('A')], muestra: ['pila.apila', 'pila.nada', 'fin.todos'] },
				{ titulo: 'Un grafo en dos partes', texto: 'La pila se vacía sin haber pasado por la otra parte.', parametros: { ejemplo: 'dosPartes' }, mostrar: [recorrer('A')], muestra: ['pila.sobra', 'fin.faltan'] }
			],
			retos: [
				{
					titulo: 'Nada que descartar', texto: 'Quita tres aristas del grafo de siete vértices para que al recorrerlo se visiten todos y no sobre nada en la pila.', limite: 4,
					pista: 'Si un vértice se apila dos veces es porque hay dos formas de llegar a él.', solucion: [cortar('B', 'C'), cortar('D', 'E'), cortar('E', 'F'), recorrer('A')],
					logrado: ({ modelo, claves }) => modelo.vertices.length === 7 && claves.includes('fin.todos') && !claves.some(c => c === 'pila.sobra' || c === 'pila.sobran')
				}
			]
		},
		aristas: {
			titulo: 'Tipos de arista',
			resumen: 'El recorrido da nombre a cada arista: de árbol, hacia atrás, hacia delante o cruzada. Así se descubren los ciclos.',
			modelo: Clasificador,
			dibujar: dibujarClases,
			estados: ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'solucion', 'borrar'],
			leyenda: { comparando: 'A donde lleva la arista', frontera: 'Abierto', visitado: 'Terminado', solucion: 'De árbol' },
			parametros: parametrosGrafo({ ejemplos: GRAFOS, inicial: 'clases', dirigido: true }),
			operaciones: {
				clasificar: { titulo: 'Clasificar aristas', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Recorre el grafo entero empezando por el vértice que elijas.' },
				...operacionesEditar()
			},
			memoria: 'los dos momentos de cada vértice, la pila y el nombre de cada arista.',
			reglas: [unosDentroDeOtros, sinSentidosSoloDos],
			escenarios: [
				{ titulo: 'Las cuatro clases', texto: 'Siete flechas y un ejemplo de cada clase. Fíjate en las barras: dicen quién estaba abierto en cada momento.', mostrar: [clasificar('A')], muestra: ['clase.arbol', 'clase.atras', 'clase.delante', 'clase.cruzada', 'clase.otro', 'clase.finCiclo'] },
				{ titulo: 'El mismo dibujo, sin flechas', texto: 'Si se puede ir y volver, solo quedan dos clases: de árbol y hacia atrás.', parametros: { dirigido: false }, mostrar: [clasificar('A')], muestra: ['clase.arbol', 'clase.atras', 'clase.finCiclo'] },
				{ titulo: 'Los nombres dependen de la salida', texto: 'Es el primer grafo, pero saliendo de C. Las mismas flechas cambian de clase.', mostrar: [clasificar('C')], muestra: ['clase.arbol', 'clase.atras', 'clase.cruzada'] },
				{ titulo: 'Sin ciclos', texto: 'En una lista de tareas bien hecha ninguna arista va hacia atrás.', parametros: { ejemplo: 'tareas' }, mostrar: [clasificar('A')], muestra: ['clase.cruzada', 'clase.otro', 'clase.finLimpio'] }
			],
			retos: [
				{
					titulo: 'Romper el ciclo', texto: 'Quita una sola flecha para que no quede ninguna hacia atrás, y vuelve a clasificar.', limite: 2,
					pista: 'Sigue las flechas desde B y mira por dónde se vuelve.', solucion: [cortar('D', 'B'), clasificar('A')],
					logrado: ({ modelo, claves }) => modelo.aristas.length === 6 && modelo.vertices.length === 6 && claves.includes('clase.finLimpio')
				},
				{
					titulo: 'Sin aristas cruzadas', texto: 'Saliendo de A, la flecha de C a E queda cruzada. Añade otra flecha para que no salga ninguna cruzada, y vuelve a clasificar desde A.', limite: 2,
					pista: 'Es cruzada porque se llega a C cuando ya se ha salido de E. Hay que llegar a C antes.', solucion: [['conectar', { de: 'B', a: 'C' }], clasificar('A')],
					logrado: ({ modelo }) => modelo.entran[0] === 'A' && modelo.vertices.length === 6 && modelo.aristas.length === 8 && modelo.cuantas().cruzada === 0
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				{ parametros: { ejemplo: 'cadena' }, acciones: [clasificar('Z'), ...quitarTodos.slice(0, 6), clasificar('G'), quitarTodos[6]] }
			]
		}
	}
});
