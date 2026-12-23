import { definir, numero, texto } from '../../../nucleo/definir.js';
import { ArbolRangos, PLANO, TOPE } from './modelo.js';
import { dibujarAlLado, dibujarSoloArbol, dibujarSoloPlano } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const enX = (nombre, titulo) => numero(nombre, titulo, { min: 0, max: PLANO.ancho });
const enY = (nombre, titulo) => numero(nombre, titulo, { min: 0, max: PLANO.alto });

const PUNTO = '(\\d|1\\d|20),(\\d|1[0-4])';
const PUNTOS = new RegExp(`^${PUNTO}([\\s;]+${PUNTO}){0,${TOPE - 1}}$`);

/** Entre seis puntos y los que caben, un poco separados para que se distingan. */
function proponerPuntos(m, azar) {
	const puntos = [];
	const cuantos = azar.entre(6, TOPE);
	for (let intento = 0; intento < 80 && puntos.length < cuantos; intento++) {
		const [x, y] = [azar.entre(1, PLANO.ancho - 1), azar.entre(1, PLANO.alto - 2)];
		if (puntos.every(([a, b]) => Math.abs(a - x) + Math.abs(b - y) > 2)) {
			puntos.push([x, y]);
		}
	}
	return puntos.map(p => p.join()).join(' ');
}

function proponerRectangulo(m, azar) {
	const [x, y] = [azar.entre(0, PLANO.ancho - 4), azar.entre(0, PLANO.alto - 4)];
	return { izquierda: x, derecha: Math.min(PLANO.ancho, x + azar.entre(3, 12)), abajo: y, arriba: Math.min(PLANO.alto, y + azar.entre(3, 8)) };
}

const consultar = (izquierda, derecha, abajo, arriba) => ['consultar', { izquierda, derecha, abajo, arriba }];
const construir = puntos => ['construir', { puntos }];

const ninguno = mal => mal.length === 0 || mal;
const separaMal = (m, n) => m.deNodo(n.izq).some(p => p.x > n.x) || m.deNodo(n.der).some(p => p.x < n.x);

function listaMal(m, n) {
	const debidos = new Set(m.deNodo(n));
	return !n.lista || n.lista.length !== debidos.size || n.lista.some((p, i) => !debidos.has(p) || (i > 0 && n.lista[i - 1].y > p.y));
}

export default definir({
	id: 'arbol-rangos',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'comparando', 'encontrado', 'visitado', 'descartado'],
	variantes: {
		dosDimensiones: {
			titulo: 'En dos dimensiones',
			resumen: 'El árbol resuelve la x; la lista de cada nodo, la y.',
			modelo: ArbolRangos,
			dibujar: dibujarAlLado,
			vistas: {
				alLado: { titulo: 'Plano y árbol', dibujar: dibujarAlLado }, arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbol }, plano: { titulo: 'Solo el plano', dibujar: dibujarSoloPlano }
			},
			vistaMovil: 'arbol',
			leyenda: { comparando: 'Lo que se pide o se junta', encontrado: 'Dentro del rectángulo', descartado: 'Fuera', visitado: 'Ya hemos pasado' },
			operaciones: {
				consultar: {
					titulo: 'Consultar un rectángulo', principal: true, proponer: proponerRectangulo, ayuda: 'Los puntos que caen dentro, contando los bordes. El plano mide 20 de ancho y 14 de alto.',
					campos: [enX('izquierda', 'Izquierda'), enX('derecha', 'Derecha'), enY('abajo', 'Abajo'), enY('arriba', 'Arriba')]
				},
				construir: {
					titulo: 'Construir', ayuda: `Hasta ${TOPE} puntos, cada uno con su x y su y. Los repetidos cuentan una vez.`,
					campos: [texto('puntos', 'Puntos', {
						largo: 80, patron: PUNTOS, proponer: proponerPuntos,
						ayuda: `escríbelos así: 3,7 12,5. La x va de 0 a ${PLANO.ancho} y la y, de 0 a ${PLANO.alto}. Caben ${TOPE}.`
					})]
				}
			},
			reglas: [
				{
					texto: 'Cada nodo separa bien: a su izquierda no hay ninguna x mayor, ni a su derecha ninguna menor.',
					revisar: m => ninguno(m.nodos().filter(n => n.izq && separaMal(m, n)))
				},
				{
					texto: 'La lista de cada nodo tiene justo los puntos que cuelgan de él, ordenados por y.',
					revisar: m => ninguno(m.nodos().filter(n => listaMal(m, n)))
				}
			],
			escenarios: [
				{
					titulo: 'Un rectángulo en medio', texto: 'La x se resuelve bajando por el árbol. La y, buscando en unas pocas listas.',
					mostrar: [consultar(3, 16, 3, 11)], muestra: ['juntos.separan', 'izq.toma', 'der.toma', 'franja.lista', 'lista.salen', 'fin.salen']
				},
				{
					titulo: 'Construirlo', texto: 'Primero se reparte por x. Después se juntan las listas, de abajo arriba.',
					mostrar: [construir('9,2 3,3 14,9 6,11 17,4 12,7 1,6 8,8')], muestra: ['construir.ordenar', 'construir.partir', 'construir.juntar', 'construir.sube', 'construir.raiz']
				},
				{
					titulo: 'Los dos bordes por el mismo lado', texto: 'Con una franja estrecha, medio árbol se descarta de golpe.',
					mostrar: [consultar(10, 13, 2, 9)], muestra: ['juntos.der', 'juntos.izq', 'juntos.separan', 'fin.salen']
				},
				{
					titulo: 'La franja llena y el rectángulo vacío', texto: 'Hay ocho puntos con la x buena y ninguno con la y buena. Las listas lo dicen enseguida.',
					mostrar: [consultar(3, 16, 10, 11)], muestra: ['lista.ninguno', 'lista.pasa', 'punto.fuera', 'fin.nada']
				},
				{
					titulo: 'Tres puntos con la misma x', texto: 'Caen en las dos mitades, y aun así no se escapa ninguno.',
					preparar: [construir('2,5 4,9 6,3 6,8 6,12 13,2 18,6')], mostrar: [consultar(5, 8, 2, 13)], muestra: ['juntos.separan', 'izq.toma', 'der.toma', 'fin.salen']
				}
			],
			retos: [
				{
					titulo: 'Tres de una vez', texto: 'Pide un rectángulo en el que una sola lista dé tres puntos.', limite: 1,
					pista: 'Un nodo de tres solo se toma entero si el borde pasa por la otra mitad de su padre. Estira la franja hasta el punto C.', solucion: [consultar(4, 9, 0, 10)],
					logrado: ({ pasos }) => pasos.some(p => p.clave === 'lista.salen' && p.datos.salen.texto.split(/, | y /).length === 3)
				},
				{
					titulo: 'Entre dos puntos', texto: 'Pide un rectángulo con la franja vacía: que ni siquiera haga falta mirar una lista.', limite: 1,
					pista: 'Busca una x en la que no haya ningún punto, ni arriba ni abajo.', solucion: [consultar(10, 10, 0, 14)], logrado: ({ claves }) => claves.includes('franja.vacia')
				}
			],
			casosLimite: [
				[construir('5,5'), consultar(0, 20, 0, 14), consultar(6, 9, 0, 14), consultar(5, 5, 6, 9)],
				[construir('3,3 3,3 8,2'), consultar(3, 8, 3, 3), consultar(8, 3, 14, 0)],
				// Todos en la misma vertical y todos en la misma horizontal.
				[construir('7,0 7,1 7,2 7,3 7,4 7,5 7,6 7,7 7,8 7,9 7,10 7,14'), consultar(7, 7, 4, 9), consultar(0, 6, 0, 14), consultar(8, 20, 0, 14)],
				[construir('0,7 20,7 4,7 2,7 9,7;14,7'), consultar(0, 20, 7, 7), consultar(20, 20, 0, 6)],
				[consultar(0, 20, 0, 14), consultar(0, 0, 0, 0), consultar(20, 20, 14, 14)]
			]
		}
	}
});
