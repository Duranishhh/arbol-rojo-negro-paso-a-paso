import { definir, opcion } from '../../../nucleo/definir.js';
import { campoCasilla, elegirMapa, operacionGenerar, operacionMover } from '../../_comun/rejilla.js';
import { COLUMNAS, FILAS, MAPAS } from './mapas.js';
import { AEstrella, Dijkstra, Exagerada, VECES, Voraz } from './modelo.js';
import { dibujarSoloSumas, dibujarSoloUnNumero, dibujarSumas, dibujarUnNumero } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const casilla = campoCasilla(FILAS, COLUMNAS);
const enPlano = (f, c) => `m[${f},${c}]`;
const poner = (suelo, f, c) => ['terreno', { casilla: enPlano(f, c), suelo }];
const mover = (que, f, c) => ['mover', { que, casilla: enPlano(f, c) }];
const BUSCAR = ['buscar', {}];
const VACIAR = ['vaciar', {}];

const noBajan = {
	texto: 'El número de las que van saliendo nunca baja.',
	revisar: m => {
		const mal = m.salidas.filter((s, i) => i > 0 && s.numero < m.salidas[i - 1].numero);
		return mal.length === 0 || mal.map(s => s.casilla);
	}
};
const unaVez = {
	texto: 'Ninguna casilla sale dos veces.',
	revisar: m => new Set(m.salidas.map(s => s.casilla)).size === m.salidas.length
};
const noSePasa = {
	texto: 'La estimación nunca supera lo que falta de verdad hasta la meta.',
	revisar: m => {
		const falta = m.loQueFalta();
		const mal = m.libres().filter(c => m.estimar(c) > falta[c.id]);
		return mal.length === 0 || mal;
	}
};

const vistas = (todo, plano) => ({ todo: { titulo: 'El plano y la espera', dibujar: todo }, plano: { titulo: 'Solo el plano', dibujar: plano } });

const comun = {
	vistaMovil: 'plano',
	parametros: { mapa: elegirMapa(MAPAS, 'muro') },
	ajustes: { flechas: { titulo: 'Mostrar las flechas', inicial: true } },
	operaciones: {
		buscar: { titulo: 'Buscar camino', principal: true, ayuda: 'De la salida a la meta.' },
		terreno: {
			titulo: 'Cambiar casilla', campos: [casilla, opcion('suelo', 'Qué poner', [['muro', 'Un muro'], ['arena', 'Arena: entrar cuesta 3'], ['libre', 'Nada: queda libre']])], frecuencia: 6,
			ayuda: 'Toca una casilla del plano y elige qué poner.'
		},
		mover: operacionMover(casilla),
		generar: operacionGenerar,
		vaciar: { titulo: 'Vaciar' }
	},
	contadores: { salidas: 'Casillas que han salido', aristas: 'Vecinas miradas', mejoras: 'Caminos mejorados' },
	casosLimite: [
		// La meta al lado de la salida, en una esquina y con la salida tapiada.
		[VACIAR, mover('meta', 2, 1), BUSCAR, mover('meta', 0, 0), BUSCAR, mover('salida', 0, 0), poner('muro', 0, 0), poner('muro', 0, 1), poner('muro', 1, 0), BUSCAR],
		// Un pasillo: la meta es la única que espera.
		[VACIAR, mover('salida', 0, 0), mover('meta', 0, 2), poner('muro', 1, 0), poner('muro', 1, 1), BUSCAR],
		[poner('arena', 3, 1), poner('arena', 3, 7), BUSCAR, poner('libre', 3, 1), poner('muro', 3, 1), mover('meta', 3, 5), BUSCAR],
		[['generar', {}], BUSCAR, ['generar', {}], BUSCAR]
	]
};

const estrella = {
	titulo: 'Con estimación', resumen: 'Es A*: suma lo recorrido y lo que parece faltar. Encuentra siempre el camino más barato y suele mirar pocas casillas.',
	modelo: AEstrella, dibujar: dibujarSumas, vistas: vistas(dibujarSumas, dibujarSoloSumas),
	reglas: [noBajan, noSePasa, unaVez],
	escenarios: [
		{ titulo: 'Un muro en medio', texto: 'Se va derecho a la meta, choca con el muro y la suma obliga a buscar un rodeo.', mostrar: [BUSCAR], muestra: ['estimar', 'nueva.estrella', 'sale', 'grupo.sube', 'llega', 'balance.estrella'] },
		{ titulo: 'Sin nada en medio', texto: 'La estimación acierta de lleno: solo salen las casillas del camino.', parametros: { mapa: 'vacio' }, mostrar: [BUSCAR], muestra: ['llega', 'balance.estrella'] },
		{ titulo: 'Rodear la arena', texto: 'El camino recto son menos pasos, pero hundirse en la arena sale más caro.', parametros: { mapa: 'arena' }, mostrar: [BUSCAR], muestra: ['sale.empate', 'mejora', 'balance.estrella'] },
		{ titulo: 'Un caracol', texto: 'La meta parece estar cerca, pero solo se llega dando toda la vuelta. La estimación ayuda poco.', parametros: { mapa: 'caracol' }, mostrar: [BUSCAR], muestra: ['grupo.sube', 'balance.estrella'] },
		{ titulo: 'Una meta encerrada', texto: 'Si no hay camino, no queda más remedio que mirarlo todo.', parametros: { mapa: 'cerrada' }, mostrar: [BUSCAR], muestra: ['sinCamino'] }
	],
	retos: [
		{
			titulo: 'Engañar a la estimación', texto: 'Sin muros, A* solo saca 7 casillas. Con tres muros como mucho, consigue que saque 20 o más. Después, busca.', parametros: { mapa: 'vacio' }, limite: 4,
			pista: '¿Y si solo se pudiera entrar en la meta por detrás?', solucion: [poner('muro', 2, 7), poner('muro', 3, 6), poner('muro', 4, 7), BUSCAR],
			logrado: ({ modelo, claves, operaciones }) => claves.includes('camino') && modelo.salidas.length >= 20 && operaciones.slice(0, -1).every(o => o === 'terreno') && modelo.libres().every(c => c.suelo !== 'arena')
		}
	]
};

const dijkstra = {
	titulo: 'Sin estimación', resumen: 'Es Dijkstra: solo cuenta lo recorrido. Da el camino más barato, pero crece en todas direcciones.',
	modelo: Dijkstra, dibujar: dibujarUnNumero, vistas: vistas(dibujarUnNumero, dibujarSoloUnNumero),
	reglas: [noBajan, unaVez],
	escenarios: [
		{ titulo: 'El mismo muro, sin estimar', texto: 'Llega a la meta por un camino igual de barato, después de mirar casi todo el plano.', mostrar: [BUSCAR], muestra: ['inicio.dijkstra', 'nueva.dijkstra', 'grupo.anillo', 'llega', 'balance.dijkstra'] },
		{ titulo: 'Sin nada en medio', texto: 'La meta está enfrente, pero se explora igual hacia atrás que hacia delante.', parametros: { mapa: 'vacio' }, mostrar: [BUSCAR], muestra: ['grupo.anillo', 'balance.dijkstra'] },
		{ titulo: 'Rodear la arena', texto: 'La arena frena la onda por el centro, así que llega antes por los lados.', parametros: { mapa: 'arena' }, mostrar: [BUSCAR], muestra: ['grupo.anillo', 'balance.dijkstra'] }
	],
	retos: [
		{
			titulo: 'Arrinconarlo', texto: 'Sin muros, Dijkstra saca 41 casillas para un camino que cuesta 6. Cambia de sitio la salida y la meta para que cueste lo mismo sacando menos de 30.', parametros: { mapa: 'vacio' }, limite: 3,
			pista: 'La búsqueda crece en todas direcciones. ¿Dónde tendría menos sitio para crecer?', solucion: [mover('salida', 0, 0), mover('meta', 0, 6), BUSCAR],
			logrado: ({ modelo, claves }) => claves.includes('camino') && modelo.recorrido[modelo.meta.id] === 6 && modelo.salidas.length < 30 && modelo.libres().length === FILAS * COLUMNAS
		}
	]
};

const voraz = {
	titulo: 'Solo estimación', resumen: 'Es la búsqueda voraz: solo cuenta lo que parece faltar. Va directa hacia la meta, pero el camino puede salir caro.',
	modelo: Voraz, dibujar: dibujarUnNumero, vistas: vistas(dibujarUnNumero, dibujarSoloUnNumero),
	reglas: [
		{ texto: 'La primera en espera es la que parece estar más cerca de la meta.', revisar: m => m.espera.every(c => m.estimar(c) >= m.estimar(m.espera[0])) || [m.espera[0]] },
		unaVez
	],
	escenarios: [
		{ titulo: 'Un rincón sin salida', texto: 'Se lanza hacia la meta, se mete en el rincón y acaba dando un rodeo que no hacía falta.', parametros: { mapa: 'rincon' }, mostrar: [BUSCAR], muestra: ['inicio.voraz', 'nueva.voraz', 'grupo.atasco', 'llega.sinMas', 'balance.largo'] },
		{ titulo: 'Cruzar la arena sin mirar', texto: 'La arena no se nota en la estimación, así que la cruza entera.', parametros: { mapa: 'arena' }, mostrar: [BUSCAR], muestra: ['grupo.acerca', 'balance.largo'] },
		{ titulo: 'A veces sale bien', texto: 'Con el muro en medio mira menos casillas que A* y encuentra un camino igual de barato.', mostrar: [BUSCAR], muestra: ['grupo.atasco', 'balance.suerte'] }
	],
	retos: [
		{
			titulo: 'Sacarla del rincón', texto: 'Con un solo cambio en el plano, consigue que la búsqueda voraz encuentre el camino más barato.', parametros: { mapa: 'rincon' }, limite: 2,
			pista: 'Se tuerce al llegar a F3. Puedes abrir por ahí o impedir que llegue.', solucion: [poner('libre', 2, 6), BUSCAR],
			logrado: ({ claves, operaciones }) => claves.includes('balance.suerte') && operaciones[0] === 'terreno'
		}
	]
};

const exagerada = {
	titulo: 'Estimación exagerada', resumen: 'A* con la estimación multiplicada por 3. Tiene más prisa y ya no asegura el camino más barato.',
	modelo: Exagerada, dibujar: dibujarSumas, vistas: vistas(dibujarSumas, dibujarSoloSumas),
	reglas: [
		{ texto: 'El camino no cuesta más del triple que el más barato.', revisar: m => m.camino.length === 0 || m.recorrido[m.meta.id] <= VECES * m.loQueFalta()[m.salida.id] },
		{
			texto: 'Lo recorrido hasta una casilla siempre es más que lo recorrido hasta aquella a la que lleva su flecha.',
			revisar: m => {
				const mal = Object.entries(m.previo).filter(([id, previa]) => previa && m.recorrido[id] <= m.recorrido[previa]);
				return mal.length === 0 || mal.map(([id]) => id);
			}
		}
	],
	escenarios: [
		{ titulo: 'Un rincón sin salida', texto: 'Con tanta prisa por acercarse se mete en el rincón, y el camino sale más caro de lo necesario.', parametros: { mapa: 'rincon' }, mostrar: [BUSCAR], muestra: ['inicio.exagerada', 'nueva.exagerada', 'grupo.atasco', 'balance.largo'] },
		{ titulo: 'Rectificar tarde', texto: 'Algunas casillas salen antes de tiempo y tienen que volver a la espera.', parametros: { mapa: 'esquina' }, mostrar: [BUSCAR], muestra: ['reabre', 'balance.largo'] },
		{ titulo: 'Un muro en medio', texto: 'Mira menos casillas que A* y esta vez el camino sale igual de barato.', mostrar: [BUSCAR], muestra: ['grupo.atasco', 'balance.suerte'] },
		{ titulo: 'Por mitad de la arena', texto: 'Cinco casillas de arena seguidas no asustan cuando acercarse vale tanto.', parametros: { mapa: 'arena' }, mostrar: [BUSCAR], muestra: ['balance.largo'] }
	],
	retos: [
		{
			titulo: 'Quitarle la prisa', texto: 'En el plano de la esquina el camino sale por 12, y el mejor cuesta 10. Con un solo muro, consigue que encuentre el de 10.', parametros: { mapa: 'esquina' }, limite: 2,
			pista: 'Se equivoca porque sube antes de tiempo y se topa con el muro.', solucion: [poner('muro', 2, 2), BUSCAR],
			logrado: ({ modelo, claves, operaciones }) => claves.includes('balance.suerte') && modelo.recorrido[modelo.meta.id] === 10 && operaciones[0] === 'terreno'
		}
	]
};

export default definir({
	id: 'a-estrella', textos, guia,
	estados: ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'descartado', 'encontrado', 'solucion'],
	leyenda: { comparando: 'Se mide, o es un camino mejor', frontera: 'En espera', visitado: 'Ya ha salido', descartado: 'No se puede llegar', encontrado: 'La meta', solucion: 'El camino encontrado' },
	comun,
	variantes: { estrella, dijkstra, voraz, exagerada }
});
