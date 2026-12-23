import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { FloydWarshall, casilla, mejoresPasandoPor } from './modelo.js';
import { dibujar, dibujarSoloGrafo, dibujarSoloTabla } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const CALCULAR = ['calcular', {}];
const consultar = (de, a) => ['consultar', { de, a }];
const unir = (de, a, peso) => ['conectar', { de, a, peso }];
const quitar = vertice => ['quitarVertice', { vertice }];
const cumplen = mal => mal.length === 0 || mal;

const conLasProbadas = {
	texto: 'Cada casilla es al menos tan buena como cualquier camino que solo pare en escalas ya probadas.',
	revisar: m => cumplen(!m.filas ? [] : m.vertices.flatMap(v => {
		const mejor = mejoresPasandoPor(m, v.id, m.probadas);
		return Object.keys(mejor).filter(a => a !== v.id && m.distancia(v.id, a) > mejor[a]).map(a => casilla(v.id, a));
	}))
};
const ultimoPaso = {
	texto: 'De la letra pequeña de una casilla sale una flecha hacia el vértice de su columna.',
	revisar: m => cumplen(!m.filas ? [] : m.vertices.flatMap(v => Object.entries(m.filas[v.id])
		.filter(([a, { previo }]) => previo !== null && !m.aristaEntre(previo, a)).map(([a]) => casilla(v.id, a))))
};

export default definir({
	id: 'floyd-warshall',
	textos,
	guia,
	variantes: {
		distancias: {
			titulo: 'Distancias y caminos',
			resumen: 'Se prueba cada vértice como escala y se apunta el viaje cuando sale más corto.',
			modelo: FloydWarshall,
			dibujar,
			arrastrar,
			vistas: {
				juntos: { titulo: 'Grafo y tabla', dibujar },
				grafo: { titulo: 'Solo el grafo', dibujar: dibujarSoloGrafo },
				tabla: { titulo: 'Solo la tabla', dibujar: dibujarSoloTabla }
			},
			// Lo que hay que seguir es la tabla, y con el grafo encima queda pequeña.
			vistaMovil: 'tabla',
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'solucion', 'borrar', 'error'],
			leyenda: { activo: 'La escala, o la casilla que se lee', comparando: 'El viaje que se compara', nuevo: 'Número nuevo', solucion: 'El camino', error: 'Una vuelta que resta' },
			parametros: parametrosGrafo({ ejemplos: GRAFOS }),
			operaciones: {
				calcular: { titulo: 'Calcular', principal: true, ayuda: 'Rellena la tabla entera, escala a escala.' },
				consultar: { titulo: 'Ver un camino', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta')], ayuda: 'Con la tabla ya calculada, dice cuánto mide el viaje y por dónde va.' },
				...operacionesEditar({ conPeso: true, minimo: -9 })
			},
			reglas: [conLasProbadas, ultimoPaso],
			escenarios: [
				{ titulo: 'Todas las distancias', texto: 'Cuatro vértices, cuatro escalas. Fíjate en el viaje de A a D: empieza en 10 y acaba en 6.', mostrar: [CALCULAR], muestra: ['inicio', 'inicio.resto', 'escala', 'mejora', 'mejora.primera', 'igual', 'fin'] },
				{ titulo: 'Recuperar un camino', texto: 'La tabla solo guarda la parada anterior a la llegada. Con eso se reconstruye el camino entero.', preparar: [CALCULAR], mostrar: [consultar('A', 'D')], muestra: ['consulta.distancia', 'consulta.previo', 'consulta.camino'] },
				{ titulo: 'Un camino con tres escalas', texto: 'El mejor viaje de A a E para en D, B y C. Sale uniendo dos mitades que ya estaban en la tabla.', parametros: { ejemplo: 'escalas' }, mostrar: [CALCULAR, consultar('A', 'E')], muestra: ['mejora', 'mejora.primera', 'consulta.previo', 'consulta.camino'] },
				{ titulo: 'Sitios a los que no se llega', texto: 'Aquí las flechas solo van hacia delante. Donde no hay camino, el ∞ aguanta hasta el final.', parametros: { ejemplo: 'sentido' }, mostrar: [CALCULAR, consultar('D', 'A')], muestra: ['escala.sinEntrada', 'escala.sinSalida', 'fin.sinCamino', 'consulta.no'] },
				{ titulo: 'Un peso negativo', texto: 'La flecha de B a C resta 2. No da problemas mientras ninguna vuelta completa reste.', parametros: { ejemplo: 'negativo' }, mostrar: [CALCULAR], muestra: ['mejora', 'diagonal', 'fin.sinCamino'] },
				{ titulo: 'Una vuelta que resta', texto: 'De B a C, a D y otra vez a B se resta 2. La diagonal lo delata.', parametros: { ejemplo: 'resta' }, mostrar: [CALCULAR], muestra: ['vuelta.resta', 'vuelta.fin'] }
			],
			retos: [
				{
					titulo: 'De A a D, en 3', texto: 'Cambia el peso de una sola flecha, que no sea la que va de A a D, para que la distancia de A a D sea 3. Después calcula.', limite: 2,
					pista: 'La última flecha del mejor camino va de C a D y pesa 1. ¿Cuánto debería haber de A a C?', solucion: [unir('A', 'C', 2), CALCULAR],
					logrado: ({ modelo }) => modelo.completa && modelo.vertices.length === 4 && modelo.aristas.length === 6 && modelo.aristaEntre('A', 'D')?.peso === 10 && modelo.distancia('A', 'D') === 3
				},
				{
					titulo: 'Arreglar la vuelta', texto: 'Cambia el peso de una sola flecha para que la tabla llegue a completarse, dejando algún peso negativo. Después calcula.', parametros: { ejemplo: 'resta' }, limite: 2,
					pista: 'Suma los pesos de la vuelta entre B, C y D. Basta con que no quede por debajo de 0.', solucion: [unir('D', 'B', 3), CALCULAR],
					logrado: ({ modelo }) => modelo.completa && modelo.vertices.length === 4 && modelo.aristas.length === 4 && modelo.aristas.some(e => e.peso < 0)
				}
			],
			casosLimite: [
				casosLimiteGrafo[0].map(([nombre, args]) => [nombre, nombre === 'conectar' ? { peso: 3, ...args } : args]),
				[...casosLimiteGrafo[1], CALCULAR],
				[consultar('A', 'B'), CALCULAR, consultar('A', 'Z'), consultar('B', 'B'), consultar('A', 'B'), unir('A', 'B', 3), unir('A', 'B', 7)],
				[...'CD'.split('').map(quitar), CALCULAR, unir('B', 'A', 2), CALCULAR, unir('B', 'A', -3), CALCULAR, unir('B', 'A', -4), CALCULAR, quitar('B'), CALCULAR, consultar('A', 'A'), quitar('A'), CALCULAR, ['agregarVertice', {}]],
				[unir('A', 'C', 5), CALCULAR],
				{ parametros: { ejemplo: 'resta' }, acciones: [CALCULAR, consultar('A', 'B')] }
			]
		}
	}
});
