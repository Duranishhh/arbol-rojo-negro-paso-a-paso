import { definir, opcion } from '../../../nucleo/definir.js';
import { campoCasilla, elegirMapa, operacionGenerar, operacionMover } from '../../_comun/rejilla.js';
import { COLUMNAS, DIBUJOS, FILAS, MAPAS } from './mapas.js';
import { Anchura } from './modelo.js';
import { Profundidad } from './modelo-profundidad.js';
import { Relleno } from './modelo-relleno.js';
import { dibujarAnchura, dibujarAnchuraGrafo, dibujarPlano, dibujarProfundidad, dibujarProfundidadGrafo, dibujarRelleno, dibujarSoloRelleno } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const casilla = campoCasilla(FILAS, COLUMNAS);
const enPlano = (f, c) => `m[${f},${c}]`;
const muro = (f, c) => ['muro', { casilla: enPlano(f, c) }];
const mover = (que, f, c) => ['mover', { que, casilla: enPlano(f, c) }];
const rellenar = (f, c, color) => ['rellenar', { casilla: enPlano(f, c), color }];
const BUSCAR = ['buscar', {}];
const GENERAR = ['generar', {}];
const VACIAR = ['vaciar', {}];
const CONTAR = ['contarZonas', {}];

const ponerMuro = { titulo: 'Muro', campos: [casilla], frecuencia: 5, ayuda: 'Pone un muro o lo quita. Toca la casilla en el plano.' };

const vistas = (dibujar, titulo, dibujarGrafo) => ({
	todo: { titulo, dibujar },
	grafo: { titulo: 'El grafo que hay debajo', dibujar: dibujarGrafo },
	plano: { titulo: 'Solo el plano', dibujar: dibujarPlano }
});

const deBusqueda = {
	vistaMovil: 'plano',
	parametros: { mapa: elegirMapa(MAPAS, 'laberinto') },
	ajustes: { flechas: { titulo: 'Mostrar las flechas', inicial: true } },
	operaciones: {
		buscar: { titulo: 'Buscar camino', principal: true, ayuda: 'De la salida a la meta.' },
		muro: ponerMuro,
		mover: operacionMover(casilla),
		generar: operacionGenerar,
		vaciar: { titulo: 'Quitar muros' }
	},
	casosLimite: [
		// La meta al lado, al revés que en los planos y en las esquinas.
		[VACIAR, mover('meta', 0, 0), mover('salida', 1, 0), BUSCAR, mover('salida', 0, 0), mover('salida', 1, 0), mover('meta', 6, 10), BUSCAR],
		// Una salida sin nada libre alrededor.
		[VACIAR, mover('salida', 0, 0), muro(0, 1), muro(1, 0), BUSCAR, muro(0, 0), muro(0, 1), mover('meta', 1, 0), BUSCAR],
		[GENERAR, BUSCAR, GENERAR, BUSCAR]
	]
};

const contadores = { visitas: 'Casillas visitadas', aristas: 'Vecinas miradas', pintadas: 'Casillas pintadas' };

const sinRepetir = (texto, casillas) => ({ texto, revisar: m => new Set(casillas(m)).size === casillas(m).length });
const seTocan = (a, b) => Math.abs(a.f - b.f) + Math.abs(a.c - b.c) === 1;

const anchura = {
	...deBusqueda,
	titulo: 'En anchura', resumen: 'La búsqueda crece como una onda y encuentra el camino más corto.',
	modelo: Anchura, dibujar: dibujarAnchura, contadores,
	vistas: vistas(dibujarAnchura, 'El plano y la cola', dibujarAnchuraGrafo),
	estados: ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'descartado', 'encontrado', 'solucion'],
	leyenda: { comparando: 'Se mira, pero es un muro', frontera: 'En la cola', descartado: 'No se puede llegar', encontrado: 'La meta', solucion: 'El camino' },
	reglas: [
		{
			texto: 'En la cola, los números nunca bajan ni se separan en más de 1.',
			revisar: m => {
				const d = m.cola.map(c => m.numero[c.id]);
				return d.every((x, i) => i === 0 || (x >= d[i - 1] && x - d[0] <= 1)) || m.cola;
			}
		},
		{
			texto: 'Cada número es uno más que el de la casilla desde la que se llegó.',
			revisar: m => {
				const mal = Object.entries(m.previo).filter(([id, previa]) => m.numero[id] !== m.numero[previa] + 1);
				return mal.length === 0 || mal.map(([id]) => id);
			}
		},
		sinRepetir('Ninguna casilla pasa dos veces por la cola.', m => [...m.cola, ...m.visitadas])
	],
	escenarios: [
		{ titulo: 'La onda en un laberinto', texto: 'Va por todos los pasillos a la vez y llega a la meta por el camino más corto.', mostrar: [BUSCAR], muestra: ['mira.nueva', 'mira.muro', 'mira.fuera', 'onda', 'llega', 'camino.atras', 'camino.fin'] },
		{ titulo: 'En una sala vacía', texto: 'Sin muros, las casillas a la misma distancia forman un rombo.', parametros: { mapa: 'sala' }, mostrar: [BUSCAR], muestra: ['sale', 'onda', 'llega'] },
		{ titulo: 'El grafo que hay debajo', texto: 'El mismo laberinto, con un vértice por casilla libre y una arista entre las que se tocan.', ajustes: { vista: 'grafo' }, mostrar: [BUSCAR], muestra: ['inicio', 'camino.fin'] },
		{ titulo: 'Un muro con dos huecos', texto: 'La onda pasa por los dos y gana el que queda más cerca.', parametros: { mapa: 'huecos' }, mostrar: [BUSCAR], muestra: ['llega', 'camino.fin'] },
		{ titulo: 'Una meta encerrada', texto: 'La onda llena todo lo que puede alcanzar y se queda sin sitio.', parametros: { mapa: 'cerrada' }, mostrar: [BUSCAR], muestra: ['onda.varias', 'sinCamino'] }
	],
	retos: [
		{
			titulo: 'Tapar el atajo', texto: 'El camino más corto mide 10. Pon un solo muro para que pase a medir 14 y búscalo.', parametros: { mapa: 'huecos' }, limite: 2,
			pista: 'El muro del centro tiene dos huecos. ¿Por cuál pasa el camino corto?', solucion: [muro(2, 5), BUSCAR],
			logrado: ({ modelo, claves, operaciones }) => claves.includes('camino.fin') && modelo.camino.length === 15 && operaciones[0] === 'muro'
		},
		{
			titulo: 'Lo más lejos posible', texto: 'En el laberinto, lleva la meta a la casilla que quede más lejos de la salida y busca el camino.', limite: 2,
			pista: 'Cuentan los pasos por los pasillos, no la línea recta. Una casilla puede estar casi pegada a la salida y quedar lejísimos.', solucion: [mover('meta', 0, 0), BUSCAR],
			logrado: ({ modelo, claves, operaciones }) => claves.includes('camino.fin') && modelo.camino.length === 23 && modelo.salida.v === 'A3' && operaciones[0] === 'mover'
		}
	]
};

const profundidad = {
	...deBusqueda,
	titulo: 'En profundidad', resumen: 'Sigue un pasillo hasta el fondo y, si no lleva a la meta, vuelve atrás. El camino puede dar muchas vueltas.',
	modelo: Profundidad, dibujar: dibujarProfundidad, contadores,
	vistas: vistas(dibujarProfundidad, 'El plano y la pila', dibujarProfundidadGrafo),
	estados: ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'descartado', 'solucion'],
	leyenda: { frontera: 'En la pila: el pasillo por el que vamos', visitado: 'Agotada: ya no se vuelve', comparando: 'Un camino más corto', descartado: 'No se puede llegar', solucion: 'El camino encontrado' },
	reglas: [
		{
			texto: 'En la pila, cada casilla toca a la que tiene justo debajo.',
			revisar: m => {
				const mal = m.pila.filter((c, i) => i > 0 && !seTocan(c, m.pila[i - 1]));
				return mal.length === 0 || mal;
			}
		},
		sinRepetir('Ninguna casilla se pisa dos veces.', m => [...m.pila, ...m.agotadas])
	],
	escenarios: [
		{ titulo: 'Un pasillo hasta el fondo', texto: 'Se mete en dos callejones y acaba dando una vuelta mucho más larga de lo necesario.', mostrar: [BUSCAR], muestra: ['avanza', 'callejon', 'retrocede', 'prof.llega', 'prof.largo'] },
		{ titulo: 'En una sala vacía', texto: 'La meta está enfrente, a seis pasos, pero lo primero que se prueba es ir hacia arriba.', parametros: { mapa: 'sala' }, mostrar: [BUSCAR], muestra: ['avanza.arriba', 'prof.largo'] },
		{ titulo: 'Una meta encerrada', texto: 'Pisa todo lo que puede y vuelve hasta la salida con las manos vacías.', parametros: { mapa: 'cerrada' }, mostrar: [BUSCAR], muestra: ['prof.sinCamino'] },
		{ titulo: 'Así se hace un laberinto', texto: 'La misma idea, pero excavando y eligiendo el lado al azar.', mostrar: [GENERAR], muestra: ['generar.inicio', 'generar.excava', 'generar.vuelve', 'generar.fin'] },
		{ titulo: 'Buscar en un laberinto recién hecho', texto: 'Entre dos casillas solo hay un camino, así que el primero que se encuentra es también el más corto.', preparar: [GENERAR], mostrar: [BUSCAR], muestra: ['avanza', 'prof.corto'] }
	],
	retos: [
		{
			titulo: 'Sin rodeos', texto: 'En el laberinto, la profundidad da una vuelta de 26 pasos. Pon un solo muro para que llegue a la meta en 14 y busca.', limite: 2,
			pista: 'El rodeo empieza en E7, donde lo primero que se prueba es ir hacia arriba.', solucion: [muro(5, 4), BUSCAR],
			logrado: ({ modelo, claves, operaciones }) => claves.includes('prof.corto') && modelo.camino.length === 15 && operaciones[0] === 'muro'
		}
	]
};

const relleno = {
	titulo: 'Rellenar', resumen: 'El bote de pintura: sale de una casilla y pinta toda su zona.',
	modelo: Relleno, dibujar: dibujarRelleno, contadores,
	vistas: { todo: { titulo: 'El dibujo y las pendientes', dibujar: dibujarRelleno }, plano: { titulo: 'Solo el dibujo', dibujar: dibujarSoloRelleno } }, vistaMovil: 'plano',
	estados: ['activo', 'comparando', 'nuevo', 'frontera'],
	leyenda: { comparando: 'Se tocan solo por una esquina', nuevo: 'Recién pintada', frontera: 'Pintada, sin mirar alrededor' },
	parametros: {
		mapa: elegirMapa(DIBUJOS, 'casa'),
		vecinas: { titulo: 'Vecinas', opciones: [[4, 'Cuatro: por los lados'], [8, 'Ocho: también por las esquinas']], inicial: 4 }
	},
	operaciones: {
		rellenar: {
			titulo: 'Rellenar', principal: true, ayuda: 'Toca una casilla de la zona y elige el color.',
			campos: [casilla, opcion('color', 'Color', ['azul', 'amarillo', 'verde', 'morado'].map(c => [c, c]))]
		},
		contarZonas: { titulo: 'Contar zonas', frecuencia: 2, ayuda: 'Numera cada grupo de casillas conectadas y del mismo color.' },
		muro: ponerMuro,
		vaciar: { titulo: 'Borrar todo' }
	},
	reglas: [
		{
			texto: 'Una casilla pendiente ya está pintada.',
			revisar: m => {
				const mal = m.pendientes.filter(c => c.suelo !== m.nuevo);
				return mal.length === 0 || mal;
			}
		},
		{
			texto: 'La mancha no toca ninguna casilla del color antiguo.',
			revisar: m => {
				const faltan = m.nuevo ? [...m.miradas, ...m.pendientes].flatMap(c => m.vecinas(c)).filter(c => c.suelo === m.antiguo) : [];
				return faltan.length === 0 || faltan;
			}
		}
	],
	escenarios: [
		{ titulo: 'Pintar el interior de la casa', texto: 'El color se extiende hasta que solo encuentra líneas. El tejado, en diagonal, también lo detiene.', mostrar: [rellenar(3, 5, 'amarillo')], muestra: ['relleno.sale', 'relleno.crece', 'relleno.noPasa', 'relleno.fin'] },
		{ titulo: 'La misma casa, con ocho vecinas', texto: 'Si las esquinas también cuentan, el color se escapa por el tejado.', parametros: { vecinas: 8 }, mostrar: [rellenar(3, 5, 'amarillo')], muestra: ['relleno.cuela', 'relleno.fin'] },
		{ titulo: 'Contar islas', texto: 'Cada vez que hay que volver a empezar es una isla nueva. Aquí los muros son el agua.', parametros: { mapa: 'islas' }, mostrar: [CONTAR], muestra: ['zonas.nueva', 'zonas.rellena', 'zonas.fin', 'zonas.conEsquinas'] },
		{ titulo: 'Repintar solo una parte', texto: 'Con la casa ya amarilla y un tabique nuevo, el azul se queda en una habitación.', preparar: [rellenar(3, 5, 'amarillo'), muro(1, 5), muro(2, 5), muro(3, 5)], mostrar: [rellenar(5, 3, 'azul')], muestra: ['relleno.inicio', 'relleno.fin'] },
		{ titulo: 'El mismo color otra vez', texto: 'Parece que no hay nada que pensar, pero sin comprobarlo antes no se acabaría nunca.', preparar: [rellenar(3, 5, 'verde')], mostrar: [rellenar(4, 3, 'verde')], muestra: ['relleno.igual'] }
	],
	retos: [
		{
			titulo: 'Una pared sin terminar', texto: 'A la casa le falta un trozo de pared. Tápalo y pinta el interior de azul sin que el color salga fuera.', parametros: { mapa: 'gotera' }, limite: 2,
			pista: 'Compara la pared izquierda con la derecha.', solucion: [muro(4, 8), rellenar(3, 5, 'azul')],
			logrado: ({ modelo, claves }) => claves.includes('relleno.fin') && modelo.en(3, 5).suelo === 'azul' && !modelo.en(0, 0).suelo && !modelo.en(0, 10).suelo
		},
		{
			titulo: 'Una sola isla más', texto: 'Con un solo cambio en el plano, consigue que haya una isla más que ahora. Después, cuéntalas.', parametros: { mapa: 'islas' }, limite: 2,
			pista: 'Un muro puede partir en dos una isla larga, y quitarlo en mitad del agua crea una nueva.', solucion: [muro(2, 5), CONTAR],
			logrado: ({ pasos }) => pasos.some(p => p.clave === 'zonas.fin' && p.datos.zonas.texto === '6')
		}
	],
	casosLimite: [
		[rellenar(0, 5, 'azul'), rellenar(0, 0, 'azul'), rellenar(0, 0, 'verde'), CONTAR, VACIAR, CONTAR, rellenar(6, 10, 'morado')],
		// Una casilla sola, rodeada de muros.
		[VACIAR, muro(0, 1), muro(1, 0), rellenar(0, 0, 'azul'), CONTAR]
	]
};

export default definir({ id: 'laberinto', textos, guia, variantes: { anchura, profundidad, rellenar: relleno } });
