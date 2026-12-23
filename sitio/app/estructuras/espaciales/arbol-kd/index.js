import { definir, elemento, numero, texto } from '../../../nucleo/definir.js';
import { ArbolKd, MAXIMO, malColocados } from './modelo.js';
import { LADO, escribirPunto } from './plano.js';
import { dibujarAmbos, dibujarSoloArbol, dibujarSoloPlano } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

/** Un sitio al azar, a ser posible sin pisar a los puntos que ya están. */
function sitioLibre(m, azar) {
	let mejor = null;
	for (let intento = 0; intento < 12; intento++) {
		const p = { x: azar.entre(5, 95), y: azar.entre(5, 95) };
		const cerca = Math.min(40, ...m.puntos().map(q => Math.hypot(p.x - q.x, p.y - q.y)));
		if (!mejor || cerca > mejor.cerca) {
			mejor = { p, cerca };
		}
	}
	return escribirPunto(mejor.p);
}

const enElPlano = (proponer = sitioLibre) => texto('valor', 'Punto (x, y)', {
	largo: 9, patron: /^\d{1,2}[\s,;]+\d{1,2}$/, proponer, ayuda: 'escribe dos números de 0 a 99, como 35, 60.'
});

const lado = (nombre, titulo, cual) => numero(nombre, titulo, { min: 0, max: LADO, proponer: (_, azar) => cual(azar) });

const insertar = (...puntos) => puntos.map(([x, y]) => ['insertar', { valor: escribirPunto({ x, y }) }]);
const cercano = (x, y) => ['cercano', { valor: escribirPunto({ x, y }) }];

const DIEZ = [[50, 45], [25, 65], [75, 38], [15, 30], [35, 85], [64, 16], [82, 62], [38, 40], [60, 75], [12, 78]];
const EN_FILA = [[10, 14], [23, 25], [36, 37], [49, 50], [62, 61], [75, 74], [88, 87]];
const CON_SUSTITUTOS = [[45, 50], [22, 62], [56, 66], [80, 32], [70, 14], [90, 48], [14, 30], [34, 84]];

export default definir({
	id: 'arbol-kd',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'borrar', 'solucion'],
	variantes: {
		puntos: {
			titulo: 'De puntos',
			resumen: 'Cada punto corta el trozo de plano donde cae: un nivel por x, el siguiente por y.',
			modelo: ArbolKd,
			dibujar: dibujarAmbos,
			vistas: {
				ambos: { titulo: 'Plano y árbol', dibujar: dibujarAmbos },
				plano: { titulo: 'Solo el plano', dibujar: dibujarSoloPlano },
				arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbol }
			},
			vistaMovil: 'plano',
			contadores: { distancias: 'Distancias medidas', mirados: 'Puntos mirados' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [enElPlano()] },
				cercano: { titulo: 'El más cercano', ayuda: 'Pone una marca y busca el punto que tiene más cerca', campos: [enElPlano((_, azar) => escribirPunto({ x: azar.entre(5, 95), y: azar.entre(5, 95) }))], frecuencia: 5 },
				rectangulo: {
					titulo: 'Rectángulo', ayuda: 'Los puntos que caen dentro de un rectángulo',
					campos: [
						lado('x1', 'x desde', azar => azar.entre(0, 45)), lado('x2', 'x hasta', azar => azar.entre(55, LADO)),
						lado('y1', 'y desde', azar => azar.entre(0, 45)), lado('y2', 'y hasta', azar => azar.entre(55, LADO))
					]
				},
				eliminar: { titulo: 'Eliminar', frecuencia: 6, campos: [elemento('punto', 'Punto', m => m.puntos().map(p => [p.id, `${p.v} (${escribirPunto(p)})`]).sort())] },
				equilibrar: { titulo: 'Equilibrar', ayuda: 'Rehace el árbol cortando siempre por el punto del medio', frecuencia: 2 },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'A la izquierda de cada corte (o debajo) están los menores; a la derecha (o encima), los demás.',
					revisar: m => {
						const mal = malColocados(m);
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'Cada nodo del árbol tiene su punto.',
					revisar: m => {
						const huecos = m.nodos().filter(n => !n.p);
						return huecos.length === 0 || huecos;
					}
				}
			],
			escenarios: [
				{
					titulo: 'Un punto busca su sitio', texto: 'En cada nivel se compara una sola coordenada: primero la x, luego la y, y vuelta a empezar.',
					preparar: insertar(...DIEZ.slice(0, 7)), mostrar: insertar(DIEZ[7]), muestra: ['bajar.xMenor', 'bajar.yMenor', 'bajar.xMayor', 'insertar.cuelga']
				},
				{
					titulo: 'El más cercano está al otro lado', texto: 'La marca cae en un trozo, pero su punto más cercano está cruzando un corte. Y aun así no hay que medirlos todos.',
					preparar: insertar(...DIEZ), mostrar: [cercano(47, 14)], muestra: ['cerca.lado', 'cerca.poda', 'cerca.entra', 'cerca.fin']
				},
				{
					titulo: 'Los puntos de un rectángulo', texto: 'Hay trozos que se descartan de golpe, otros que valen enteros y otros que hay que mirar con calma.',
					preparar: insertar(...DIEZ), mostrar: [['rectangulo', { x1: 0, x2: 70, y1: 55, y2: 100 }]], muestra: ['rango.fuera', 'rango.entero', 'rango.medioNo', 'rango.hojaSi']
				},
				{
					titulo: 'Eliminar la raíz', texto: 'El hueco lo ocupa otro punto, que deja otro hueco más abajo, y así hasta el final.',
					preparar: insertar(...CON_SUSTITUTOS), mostrar: [['eliminar', { punto: 'A' }]], muestra: ['eliminar.hueco', 'eliminar.busca', 'eliminar.sube', 'eliminar.pasa', 'eliminar.fin']
				},
				{
					titulo: 'Coordenadas repetidas', texto: 'Si un punto cae justo encima de un corte, hace falta una norma: siempre a la derecha, o hacia arriba.',
					preparar: insertar([40, 50], [18, 30], [72, 65]), mostrar: insertar([40, 65]), muestra: ['bajar.empate']
				},
				{
					titulo: 'Puntos que llegan en orden', texto: 'El árbol sale tan alto como una lista. Repartiéndolos de nuevo, baja a menos de la mitad.',
					preparar: insertar(...EN_FILA), mostrar: [['equilibrar', {}]], muestra: ['equilibrar.raiz', 'equilibrar.nivel', 'equilibrar.fin']
				}
			],
			retos: [
				{
					titulo: 'Tres medidas y basta', texto: 'Hay diez puntos. Pon la marca en un sitio donde baste con medir tres distancias, o menos, para saber cuál es el más cercano.',
					preparar: insertar(...DIEZ), limite: 5, pista: 'Cuanto más pequeño sea el círculo, menos cortes cruza. Prueba al lado de un punto, lejos de las rayas de los demás.',
					solucion: [cercano(68, 19)], logrado: ({ pasos }) => pasos.some(p => p.clave === 'cerca.fin' && p.cuenta.distancias <= 3)
				},
				{
					titulo: 'Un árbol que es una lista', texto: 'Inserta cuatro puntos de forma que cada uno cuelgue del anterior.', limite: 4,
					pista: 'Haz que cada punto quede más a la derecha y más arriba que todos los que ya están.',
					solucion: insertar(...EN_FILA.slice(0, 4)), logrado: ({ modelo }) => modelo.altura() === 4 && modelo.puntos().length === 4
				}
			],
			casosLimite: [
				[cercano(10, 10), ['rectangulo', { x1: 0, x2: 9, y1: 0, y2: 9 }], ['equilibrar', {}], ...insertar([50, 50]), cercano(50, 50), cercano(3, 90), ['equilibrar', {}], ['eliminar', { punto: 'A' }], ['eliminar', { punto: 'A' }]],
				// El mismo sitio dos veces y todos en la misma vertical.
				[...insertar([30, 20], [30, 80], [30, 50], [30, 20], [30, 65], [30, 35]), ['equilibrar', {}], ['eliminar', { punto: 'A' }], cercano(30, 60), ['rectangulo', { x1: 30, x2: 30, y1: 80, y2: 35 }]],
				[...insertar(...DIEZ), ['rectangulo', { x1: 0, x2: LADO, y1: 0, y2: LADO }], ['rectangulo', { x1: 1, x2: 3, y1: 1, y2: 3 }]],
				// Empates al equilibrar, un árbol que ya es lo más bajo posible y un trozo entero con un solo punto.
				[...insertar([20, 10], [20, 30], [20, 50], [20, 70], [60, 20], [80, 40]), ['equilibrar', {}], ['equilibrar', {}]],
				[...insertar([50, 50], [20, 20], [80, 80]), ['equilibrar', {}], ['rectangulo', { x1: 40, x2: LADO, y1: 0, y2: LADO }], ['eliminar', { punto: 'A' }]],
				insertar(...Array.from({ length: MAXIMO + 1 }, (_, i) => [(i * 37) % 97, (i * 53) % 91]))
			]
		}
	}
});
