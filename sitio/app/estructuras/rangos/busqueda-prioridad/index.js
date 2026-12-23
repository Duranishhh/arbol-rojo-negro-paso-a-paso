import { definir, numero, texto } from '../../../nucleo/definir.js';
import { BusquedaPrioridad, PLANO, TOPE } from './modelo.js';
import { dibujarAlLado, dibujarSoloArbol, dibujarSoloPlano } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const PUNTO = '(\\d|1\\d|20),(\\d|1[0-4])';
const PUNTOS = new RegExp(`^${PUNTO}([\\s;]+${PUNTO}){0,${TOPE - 1}}$`);

/** Entre siete puntos y los que caben, un poco separados para que se distingan. */
function proponerPuntos(m, azar) {
	const puntos = [];
	const cuantos = azar.entre(7, TOPE);
	for (let intento = 0; intento < 80 && puntos.length < cuantos; intento++) {
		const [x, y] = [azar.entre(1, PLANO.ancho - 1), azar.entre(1, PLANO.alto - 1)];
		if (puntos.every(([a, b]) => Math.abs(a - x) + Math.abs(b - y) > 2)) {
			puntos.push([x, y]);
		}
	}
	return puntos.map(p => p.join()).join(' ');
}

function proponerZona(m, azar) {
	const x = azar.entre(0, PLANO.ancho - 4);
	return { izquierda: x, derecha: Math.min(PLANO.ancho, x + azar.entre(3, 14)), techo: azar.entre(2, PLANO.alto - 2) };
}

const consultar = (izquierda, derecha, techo) => ['consultar', { izquierda, derecha, techo }];
const construir = puntos => ['construir', { puntos }];

const ninguno = mal => mal.length === 0 || mal;
const reparteMal = (m, n) => m.nodos(n.izq).some(p => p.x > n.sep) || m.nodos(n.der).some(p => p.x < n.sep);

export default definir({
	id: 'busqueda-prioridad',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'comparando', 'frontera', 'encontrado', 'visitado', 'descartado'],
	variantes: {
		minimos: {
			titulo: 'El más bajo, arriba',
			resumen: 'La raíz es el punto de menor y; los demás se reparten por su x.',
			modelo: BusquedaPrioridad,
			dibujar: dibujarAlLado,
			vistas: {
				alLado: { titulo: 'Plano y árbol', dibujar: dibujarAlLado }, arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbol }, plano: { titulo: 'Solo el plano', dibujar: dibujarSoloPlano }
			},
			vistaMovil: 'arbol',
			leyenda: { comparando: 'Lo que se pide y la x que reparte', frontera: 'Espera su turno', encontrado: 'Sale', visitado: 'Mirado, no sale', descartado: 'Descartado' },
			operaciones: {
				consultar: {
					titulo: 'Consultar una zona', principal: true, proponer: proponerZona,
					ayuda: 'Los puntos con la x entre los dos lados y la y sin pasar del techo, contando los bordes.',
					campos: [
						numero('izquierda', 'Izquierda', { min: 0, max: PLANO.ancho }), numero('derecha', 'Derecha', { min: 0, max: PLANO.ancho }), numero('techo', 'Techo', { min: 0, max: PLANO.alto })
					]
				},
				construir: {
					titulo: 'Construir', ayuda: `Hasta ${TOPE} puntos, cada uno con su x y su y. Los repetidos cuentan una vez.`,
					campos: [texto('puntos', 'Puntos', {
						largo: 100, patron: PUNTOS, proponer: proponerPuntos,
						ayuda: `escríbelos así: 3,7 12,5. La x va de 0 a ${PLANO.ancho} y la y, de 0 a ${PLANO.alto}. Caben ${TOPE}.`
					})]
				}
			},
			reglas: [
				{
					texto: 'Ningún punto está más bajo que el punto del que cuelga.',
					revisar: m => ninguno(m.nodos().flatMap(n => [n.izq, n.der].filter(h => h && h.y < n.y)))
				},
				{
					texto: 'Cada nodo reparte bien: a su izquierda ninguna x pasa de la del reparto, y a su derecha ninguna es menor.',
					revisar: m => ninguno(m.nodos().filter(n => n.der && reparteMal(m, n)))
				}
			],
			escenarios: [
				{
					titulo: 'Una zona en medio', texto: 'La x que reparte descarta por los lados. La altura descarta por arriba.',
					mostrar: [consultar(6, 17, 8)], muestra: ['mira.sale', 'baja.ambos', 'baja.der', 'mira.enteraSale', 'mira.altoHoja', 'mira.fuera', 'fin.salen']
				},
				{
					titulo: 'Construirlo', texto: 'Sube el más bajo y los demás se reparten por la mitad. Y otra vez en cada mitad.',
					mostrar: [construir('9,3 3,5 14,9 6,11 17,4 12,7 1,8 8,8 19,12 5,2')], muestra: ['construir.sube', 'construir.parte', 'construir.grupo', 'construir.parejas', 'construir.hojas', 'construir.fin']
				},
				{
					titulo: 'Muy ancha y muy baja', texto: 'Caben todas las x, pero casi ninguna altura: las ramas se descartan enteras.',
					mostrar: [consultar(0, 20, 3)], muestra: ['mira.enteraSale', 'mira.alto', 'fin.salen']
				},
				{
					titulo: 'Muy estrecha y muy alta', texto: 'Casi todas las alturas valen. Quien descarta ahora es la x, un lado en cada nivel.',
					mostrar: [consultar(13, 14, 13)], muestra: ['mira.fuera', 'baja.der', 'baja.izq', 'fin.salen']
				},
				{
					titulo: 'Nada tan bajo', texto: 'La raíz es el punto más bajo. Si ni ella cabe, no hay más que mirar.',
					mostrar: [consultar(3, 16, 0)], muestra: ['mira.alto', 'fin.nada']
				},
				{
					titulo: 'Varios con la misma x', texto: 'Quedan repartidos entre los dos lados, y aun así salen todos los que caben en la zona.',
					preparar: [construir('2,5 5,9 8,2 8,6 8,8 8,12 13,3 18,7')], mostrar: [consultar(8, 10, 9)], muestra: ['baja.ambos', 'fin.salen']
				}
			],
			retos: [
				{
					titulo: 'Los tres más bajos', texto: 'Pide una zona de lado a lado, de 0 a 20, en la que salgan justo tres puntos.', limite: 1,
					pista: 'Con todo el ancho solo decide la altura. Busca el tercer punto más bajo del plano.', solucion: [consultar(0, 20, 3)],
					logrado: ({ pasos }) => {
						const pide = pasos.find(p => p.clave === 'consultar.pide');
						const fin = pasos.find(p => p.clave === 'fin.salen');
						return Boolean(pide && fin) && pide.datos.x1.texto === '0' && pide.datos.x2.texto === '20' && fin.datos.cuantos.texto === '3';
					}
				},
				{
					titulo: 'De una sola mirada', texto: 'Pide una zona que se conteste mirando solo la raíz.', limite: 1,
					pista: 'La raíz es el punto más bajo. ¿Qué techo la deja fuera?', solucion: [consultar(0, 20, 0)],
					logrado: ({ pasos }) => pasos.some(p => p.clave === 'fin.nada' && p.datos.mirados.texto === '1')
				}
			],
			casosLimite: [
				[construir('5,5'), consultar(0, 20, 14), consultar(6, 9, 14), consultar(5, 5, 4)],
				[construir('3,3 3,3 8,2'), consultar(3, 8, 3), consultar(8, 3, 2), consultar(3, 3, 3)],
				[construir('9,1 3,4 12,6'), consultar(10, 12, 9)],
				[construir('9,1 3,4 12,6 15,3'), consultar(4, 11, 9)],
				// Todos en la misma vertical y todos en la misma horizontal.
				[construir('7,0 7,1 7,2 7,3 7,4 7,5 7,6 7,7 7,8 7,9 7,10 7,11 7,12 7,13 7,14'), consultar(7, 7, 9), consultar(0, 6, 14), consultar(8, 20, 14)],
				[construir('0,7 20,7 4,7 2,7 9,7;14,7'), consultar(0, 20, 7), consultar(20, 20, 6), consultar(20, 20, 7)],
				[consultar(0, 20, 14), consultar(0, 0, 0), consultar(20, 20, 14)]
			]
		}
	}
});
