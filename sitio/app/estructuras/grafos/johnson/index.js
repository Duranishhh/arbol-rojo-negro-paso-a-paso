import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { Johnson, enTabla } from './modelo.js';
import { dibujar, dibujarConFila } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const CALCULAR = ['calcular', {}];
const SUMAR = ['sumarConstante', {}];
const consultar = (de, a) => ['consultar', { de, a }];
const unir = (de, a, peso) => ['conectar', { de, a, peso }];
const quitar = vertice => ['quitarVertice', { vertice }];
const cumplen = mal => mal.length === 0 || mal;

// ---- Reglas ---------------------------------------------------------------------

const nuncaNegativas = {
	texto: 'Una flecha con el peso ya cambiado nunca pesa menos de 0.',
	revisar: m => cumplen(m.aristas.filter(e => m.nuevos[e.id] < 0))
};
const nadaQueBajar = {
	texto: 'Ninguna flecha puede bajar un potencial: el de donde llega no supera al de donde sale más el peso.',
	revisar: m => cumplen(m.potencial ? m.aristas.filter(e => m.potencial[e.a] > m.potencial[e.de] + e.peso) : [])
};
const filasBuenas = {
	texto: 'En una fila terminada, ninguna flecha del grafo mejora una distancia.',
	revisar: m => cumplen(m.corregidas.flatMap(o => m.aristas.filter(e => m.distancia(o, e.a) > m.distancia(o, e.de) + e.peso).map(e => enTabla(o, e.a))))
};

// ---- La única variante ----------------------------------------------------------

export default definir({
	id: 'johnson',
	textos,
	guia,
	variantes: {
		potenciales: {
			titulo: 'Con potenciales',
			resumen: 'Todas las distancias aunque haya pesos negativos: se cambian los pesos y después se hace un Dijkstra desde cada vértice.',
			modelo: Johnson,
			dibujar,
			arrastrar,
			vistas: { todo: { titulo: 'Grafo y tablas', dibujar }, fila: { titulo: 'Grafo y fila actual', dibujar: dibujarConFila } },
			vistaMovil: 'fila',
			ajustes: { originales: { titulo: 'Ver los pesos de verdad en las flechas', inicial: false } },
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'visitado', 'descartado', 'solucion', 'borrar', 'error'],
			leyenda: { comparando: 'Otro camino', encontrado: 'No es negativa', frontera: 'Espera en Dijkstra', visitado: 'Distancia definitiva', descartado: 'Se anula', solucion: 'Mejor camino', error: 'Da problemas' },
			parametros: parametrosGrafo({ ejemplos: GRAFOS }),
			contadores: { vueltas: 'Vueltas a las flechas' },
			operaciones: {
				calcular: { titulo: 'Calcular', principal: true, ayuda: 'Busca los potenciales, cambia los pesos y llena la tabla de distancias.' },
				consultar: { titulo: 'Ver un camino', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta')], ayuda: 'Con la tabla ya calculada, mide un camino con los pesos de verdad y con los nuevos.' },
				sumarConstante: { titulo: 'Sumar a todas', frecuencia: 3, ayuda: '¿Y si se suma lo mismo a todas las flechas para quitar los negativos? Mira por qué no vale.' },
				...operacionesEditar({ conPeso: true, minimo: -9 })
			},
			reglas: [nuncaNegativas, nadaQueBajar, filasBuenas],
			escenarios: [
				{ titulo: 'Todas las distancias, con descuentos', texto: 'Dos flechas restan. Se cambian los pesos, se llena la tabla con Dijkstra y se deshace el cambio.', mostrar: [CALCULAR], muestra: ['auxiliar', 'potencial.baja', 'repesar.flecha', 'dijkstra.sale', 'deshacer', 'fila.entera', 'fin'] },
				{ titulo: 'Por qué no cambia el mejor camino', texto: 'El mismo camino medido con los dos pesos: los potenciales de en medio se anulan.', preparar: [CALCULAR], mostrar: [consultar('A', 'E')], muestra: ['consulta.camino', 'consulta.anula', 'consulta.otro'] },
				{ titulo: 'El atajo que no funciona', texto: 'Sumar lo mismo a todas las flechas también quita los negativos, pero cambia quién gana.', mostrar: [SUMAR], muestra: ['truco.suma', 'truco.antes', 'truco.falla'] },
				{ titulo: 'Nadie llega a todos', texto: 'Ni A ni B sirven de punto de partida: hace falta el vértice auxiliar.', parametros: { ejemplo: 'partes' }, mostrar: [CALCULAR], muestra: ['auxiliar.necesario', 'fila.sola', 'fin'] },
				{ titulo: 'Un ciclo que resta', texto: 'Los potenciales no dejan de bajar. Johnson lo nota y se detiene.', parametros: { ejemplo: 'resta' }, mostrar: [CALCULAR], muestra: ['potencial.vuelta', 'ciclo', 'ciclo.fin'] },
				{ titulo: 'Sin pesos negativos', texto: 'Todos los potenciales se quedan en 0 y no hay nada que cambiar ni que deshacer.', parametros: { ejemplo: 'positivos' }, mostrar: [CALCULAR], muestra: ['potencial.ceros', 'fila.directa', 'fin'] }
			],
			retos: [
				{
					titulo: 'Arreglar el ciclo', texto: 'Cambia el peso de una sola flecha para que Johnson llegue hasta el final, dejando algún peso negativo. Después calcula.', parametros: { ejemplo: 'resta' }, limite: 2,
					pista: 'Suma los pesos del ciclo. Le falta poco para no restar.', solucion: [unir('D', 'B', 3), CALCULAR],
					logrado: ({ modelo, claves }) => claves.includes('fin') && modelo.vertices.length === 4 && modelo.aristas.length === 4 && modelo.aristas.some(e => e.peso < 0)
				},
				{
					titulo: 'Un potencial de −5', texto: 'En el grafo de los dos pesos negativos, añade una sola flecha para que el potencial de E sea −5. Después calcula.', limite: 2,
					pista: 'Si restas dentro de un ciclo, puede que Johnson se detenga. A no está en ninguno.', solucion: [unir('A', 'E', -5), CALCULAR],
					logrado: ({ modelo, claves }) => claves.includes('fin') && modelo.vertices.length === 5 && modelo.aristas.length === 8 && modelo.potencial.E === -5
				}
			],
			casosLimite: [
				casosLimiteGrafo[0].map(([nombre, args]) => [nombre, nombre === 'conectar' ? { peso: 3, ...args } : args]),
				[...casosLimiteGrafo[1], CALCULAR],
				[consultar('A', 'B'), CALCULAR, consultar('A', 'Z'), consultar('B', 'B'), consultar('B', 'A'), consultar('D', 'E'), unir('A', 'B', 2), unir('A', 'B', 7)],
				[...'BCDE'.split('').map(quitar), CALCULAR, consultar('A', 'A'), SUMAR, quitar('A'), CALCULAR, SUMAR, ['agregarVertice', {}]],
				{ parametros: { ejemplo: 'resta' }, acciones: [SUMAR, CALCULAR, consultar('A', 'B')] },
				{ parametros: { ejemplo: 'partes' }, acciones: [SUMAR] },
				{ parametros: { ejemplo: 'positivos' }, acciones: [SUMAR, CALCULAR, consultar('A', 'D')] }
			]
		}
	}
});
