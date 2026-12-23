import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { Warshall, WarshallReflexivo, CierrePorRecorridos, alcanzables } from './modelo.js';
import { dibujar, dibujarSoloGrafo, dibujarSoloTabla } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const calcular = ['calcular', {}];
const consultar = (de, a) => ['consultar', { de, a }];
const unir = (de, a) => ['conectar', { de, a }];
const separar = (de, a) => ['desconectar', { de, a }];
const cumplen = mal => mal.length === 0 || mal;

const hayCamino = {
	texto: 'Detrás de cada sí hay un camino de flechas en el grafo.',
	revisar: m => cumplen(m.vertices.filter(v => m.filas && m.destinos(v.id).some(w => !(m.reflexivo && v === w) && !alcanzables(m, v.id).has(w.id))))
};
const conLasProbadas = {
	texto: 'Ya tienen su sí todos los caminos que solo hacen escala en vértices probados.',
	revisar: m => cumplen(m.vertices.filter(v => m.filas && [...alcanzables(m, v.id, m.probadas)].some(w => !m.llega(v.id, w))))
};
const filasEnteras = {
	texto: 'A una fila terminada no le falta ningún destino.',
	revisar: m => cumplen(m.hechas.filter(v => [...alcanzables(m, v)].some(w => !m.llega(v, w))))
};

const COSTE_CONSULTA = { operacion: 'Preguntar por una pareja', medio: '1', peor: '1', porque: 'Con la tabla hecha, es mirar una casilla.' };

const comun = {
	dibujar,
	arrastrar,
	vistas: {
		juntos: { titulo: 'Grafo y tabla', dibujar },
		grafo: { titulo: 'Solo el grafo', dibujar: dibujarSoloGrafo },
		tabla: { titulo: 'Solo la tabla', dibujar: dibujarSoloTabla }
	},
	vistaMovil: 'grafo',
	ajustes: { deducidas: { titulo: 'Dibujar las flechas deducidas', inicial: true } },
	parametros: parametrosGrafo({ ejemplos: GRAFOS }),
	contadores: { casillas: 'Casillas miradas' },
	operaciones: {
		calcular: { titulo: 'Calcular', principal: true, ayuda: 'Rellena la tabla entera a partir de las flechas.' },
		consultar: { titulo: '¿Se llega?', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta')], ayuda: 'Con la tabla ya calculada, contesta y enseña un camino.' },
		...operacionesEditar()
	},
	casosLimite: [
		...casosLimiteGrafo,
		[consultar('A', 'B'), calcular, consultar('A', 'Z'), consultar('Z', 'A'), consultar('A', 'A'), consultar('B', 'B'), consultar('A', 'B')],
		[...'ABCD'.split('').map(v => ['quitarVertice', { vertice: v }]), calcular, consultar('E', 'E'), ['quitarVertice', { vertice: 'E' }], calcular, ['agregarVertice', {}]]
	]
};

const siempre = {
	ciclo: { titulo: 'Un ciclo en medio', texto: 'De B, C y D se puede salir y volver. A la salida, A, no se vuelve, y de E no se sale.', mostrar: [calcular] },
	cadena: { titulo: 'Una cadena', texto: 'Con tres flechas seguidas, cada uno llega a todos los que tiene delante: se llena la tabla por encima de la diagonal.', parametros: { ejemplo: 'cadena' }, mostrar: [calcular] },
	circulo: { titulo: 'En círculo', texto: 'Cuatro flechas bastan para que todos lleguen a todos.', parametros: { ejemplo: 'circulo' }, mostrar: [calcular] },
	partes: { titulo: 'Dos partes separadas', texto: 'Entre una parte y la otra la tabla no tiene ningún sí.', parametros: { ejemplo: 'dosPartes' }, mostrar: [calcular] }
};

export default definir({
	id: 'cierre-transitivo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'visitado', 'descartado', 'solucion', 'borrar'],
	comun,
	variantes: {
		warshall: {
			titulo: 'Warshall',
			resumen: 'Se prueba cada vértice como escala y se apunta qué viajes hace posibles.',
			modelo: Warshall,
			leyenda: { activo: 'La escala, con su fila y su columna', comparando: 'Las dos mitades del viaje', nuevo: 'Un sí nuevo', visitado: 'Escala ya probada', solucion: 'Un camino' },
			reglas: [hayCamino, conLasProbadas],
			costes: [
				{ operacion: 'Calcular la tabla', medio: 'V³', peor: 'V³', porque: 'V es el número de vértices. Una vuelta por cada escala y, en cada una, hasta una fila entera por cada vértice que llega a ella.' },
				COSTE_CONSULTA
			],
			escenarios: [
				{ ...siempre.ciclo, muestra: ['escala.sinEntrada', 'atajo', 'atajo.vuelta', 'escala.sinSalida', 'diagonal.ciclos', 'fin'] },
				{ ...siempre.cadena, muestra: ['atajo', 'diagonal.limpia', 'fin'] },
				{ titulo: 'Dos caminos al mismo sitio', texto: 'De A a D se va por B y por C. El segundo camino ya no aporta nada.', parametros: { ejemplo: 'rombo' }, mostrar: [calcular], muestra: ['atajo', 'fila.igual', 'diagonal.limpia'] },
				{ ...siempre.circulo, muestra: ['atajo.vuelta', 'fin.todos'] },
				{ ...siempre.partes, muestra: ['diagonal.ciclos', 'fin'] },
				{ titulo: 'Preguntar a la tabla', texto: 'Una casilla contesta si se llega, y lo apuntado por el camino dice cómo.', preparar: [calcular], mostrar: [consultar('A', 'E'), consultar('E', 'A')], muestra: ['consulta.si', 'consulta.camino', 'consulta.no'] }
			],
			retos: [
				{
					titulo: 'Una flecha para unirlos a todos', texto: 'En la cadena de cuatro vértices, añade una sola flecha para que todos lleguen a todos. Después calcula.', parametros: { ejemplo: 'cadena' }, limite: 2,
					pista: 'Al último le falta poder volver.', solucion: [unir('D', 'A'), calcular],
					logrado: ({ modelo, claves }) => claves.includes('fin.todos') && modelo.vertices.length === 4 && modelo.aristas.length === 4
				},
				{
					titulo: 'Romper el ciclo sin aislar a nadie', texto: 'En el grafo del ciclo, quita una sola flecha: que no quede ningún ciclo, pero que A siga llegando a todos los demás. Después calcula.', limite: 2,
					pista: 'Hay tres flechas en el ciclo, pero dos de ellas son el único paso hacia alguien.', solucion: [separar('D', 'B'), calcular],
					logrado: ({ modelo, claves }) => claves.includes('diagonal.limpia') && modelo.vertices.length === 5 && modelo.aristas.length === 4 && modelo.destinos('A').length === 4
				}
			]
		},
		reflexivo: {
			titulo: 'Contándose a sí mismo',
			resumen: 'Igual que Warshall, pero cada vértice empieza con su propio sí: llega a sí mismo sin moverse.',
			modelo: WarshallReflexivo,
			// Lo que distingue a esta variante es la diagonal, y en el grafo no se ve.
			vistaMovil: 'tabla',
			leyenda: { activo: 'La escala, con su fila y su columna', comparando: 'Las dos mitades del viaje', nuevo: 'Un sí nuevo', visitado: 'Escala ya probada', solucion: 'Un camino' },
			reglas: [hayCamino, conLasProbadas],
			costes: [
				{ operacion: 'Calcular la tabla', medio: 'V³', peor: 'V³', porque: 'V es el número de vértices. El mismo trabajo que sin la diagonal: rellenarla de antemano apenas cuesta.' },
				COSTE_CONSULTA
			],
			escenarios: [
				{ titulo: 'La diagonal, desde el principio', texto: 'Los cuatro sí de la diagonal se ponen antes de probar ninguna escala. Lo demás sale igual.', parametros: { ejemplo: 'cadena' }, mostrar: [calcular], muestra: ['diagonal.propia', 'atajo', 'fin.reflexivo'] },
				{ titulo: 'La diagonal ya no delata ciclos', texto: 'Hay un ciclo entre B, C y D, pero todos tienen su sí en la diagonal, estén o no en él.', mostrar: [calcular], muestra: ['diagonal.propia', 'fila.igual', 'fin.reflexivo'] },
				{ titulo: 'Ir a donde ya estás', texto: 'De A a A se llega sin seguir ninguna flecha.', parametros: { ejemplo: 'cadena' }, preparar: [calcular], mostrar: [consultar('A', 'A'), consultar('A', 'C')], muestra: ['consulta.propio', 'consulta.camino'] }
			]
		},
		recorridos: {
			titulo: 'Un recorrido por vértice',
			resumen: 'Desde cada vértice se siguen las flechas hasta el final. Con pocas flechas sale más barato que Warshall.',
			modelo: CierrePorRecorridos,
			leyenda: { activo: 'De quién se miran las flechas', comparando: 'Flecha que se sigue', nuevo: 'Un sí nuevo', frontera: 'En espera', visitado: 'Flechas ya miradas', solucion: 'Un camino' },
			reglas: [hayCamino, filasEnteras],
			costes: [
				{ operacion: 'Calcular la tabla', mejor: 'V²', medio: 'V·A', peor: 'V³', porque: 'V es el número de vértices y A, el de flechas. Un recorrido entero por cada vértice. Si hay pocas flechas, cada uno es corto; si casi todos están unidos con todos, cuesta lo mismo que Warshall.' },
				COSTE_CONSULTA
			],
			escenarios: [
				{ ...siempre.ciclo, texto: 'La tabla se llena fila a fila. B, C y D descubren que pueden volver a sí mismos.', muestra: ['rec.sale', 'rec.nuevos', 'rec.vuelta', 'rec.filaCompleta', 'rec.filaVacia', 'fin'] },
				{ ...siempre.cadena, texto: 'Pocas flechas: cada fila se termina en unos pocos pasos.', muestra: ['rec.nuevos', 'rec.sinFlechas', 'diagonal.limpia'] },
				{ titulo: 'Dos caminos al mismo sitio', texto: 'A llega a D por B. Cuando lo intenta por C, D ya tiene su sí.', parametros: { ejemplo: 'rombo' }, mostrar: [calcular], muestra: ['rec.conocidos', 'fin'] },
				{ titulo: 'Con todos los atajos puestos', texto: 'Donde hay camino ya hay flecha: no se deduce nada.', parametros: { ejemplo: 'cerrado' }, mostrar: [calcular], muestra: ['fin.nada'] }
			]
		}
	}
});
