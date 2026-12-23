import { definir, elemento, opcion, texto } from '../../../nucleo/definir.js';
import { ArbolBsp, malColocados, malPartidas } from './modelo.js';
import { dibujarAmbos, dibujarSoloArbol, dibujarSoloPlano } from './dibujo.js';
import { LADO, escribirPunto, separacion } from './plano.js';
import textos from './textos.js';
import guia from './guia.js';

/** Una pared al azar, a ser posible sin tocar a las que ya están. */
function paredLibre(m, azar) {
	let mejor = null;
	for (let intento = 0; intento < 20; intento++) {
		const angulo = azar.entre(0, 23) * Math.PI / 12;
		const medida = azar.entre(22, 45);
		const p = { x: azar.entre(6, 94), y: azar.entre(6, 94) };
		const q = { x: Math.round(p.x + medida * Math.cos(angulo)), y: Math.round(p.y + medida * Math.sin(angulo)) };
		if (Math.min(q.x, q.y) < 5 || Math.max(q.x, q.y) > 95) {
			continue;
		}
		const aire = Math.min(15, ...m.paredes.map(t => separacion(t, { p, q })));
		if (!mejor || aire > mejor.aire) {
			mejor = { p, q, aire };
		}
	}
	return mejor ? escribirPared(mejor) : '30, 20, 60, 50';
}

const escribirPared = ({ p, q }) => `${escribirPunto(p)}, ${escribirPunto(q)}`;

const poner = (...paredes) => paredes.map(extremos => ['anadir', { extremos: extremos.join(', ') }]);
const construir = eleccion => ['construir', { eleccion }];
const pintar = (x, y) => ['pintar', { valor: `${x}, ${y}` }];

const CASA = [[45, 20, 45, 58], [68, 30, 90, 52], [14, 70, 76, 80], [12, 22, 30, 48], [62, 12, 88, 18]];
const MAL_ORDEN = [[5, 50, 23, 50], [40, 30, 40, 72], [57, 36, 57, 66], [74, 28, 74, 74], [91, 34, 91, 64]];
const SALA = [[25, 15, 75, 15], [75, 15, 90, 55], [90, 55, 50, 88], [50, 88, 10, 55], [10, 55, 25, 15]];
const EN_RECTA = [[15, 50, 38, 50], [60, 50, 88, 50], [30, 72, 70, 78], [35, 18, 68, 26]];
const TRES = [[34, 60, 34, 90], [66, 60, 66, 90], [20, 12, 80, 12]];

export default definir({
	id: 'arbol-bsp',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'solucion'],
	variantes: {
		paredes: {
			titulo: 'De paredes',
			resumen: 'Cada nodo corta el plano con la recta de una pared. Sirve para pintar de atrás hacia delante.',
			modelo: ArbolBsp,
			dibujar: dibujarAmbos,
			vistas: {
				ambos: { titulo: 'Plano y árbol', dibujar: dibujarAmbos },
				plano: { titulo: 'Solo el plano', dibujar: dibujarSoloPlano },
				arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbol }
			},
			vistaMovil: 'plano',
			contadores: { pintadas: 'Trozos pintados', divisiones: 'Paredes partidas' },
			leyenda: { visitado: 'Ya pintado', solucion: 'A la vista' },
			operaciones: {
				pintar: {
					titulo: 'Pintar desde', principal: true, frecuencia: 5, ayuda: 'Coloca al observador y pinta de atrás hacia delante',
					campos: [texto('valor', 'Punto x, y', {
						largo: 9, patron: /^\d{1,2}[\s,;]+\d{1,2}$/, ayuda: 'escribe dos números de 0 a 99, como 35, 60.',
						proponer: (_, azar) => escribirPunto({ x: azar.entre(5, 95), y: azar.entre(5, 95) })
					})]
				},
				construir: {
					titulo: 'Construir', frecuencia: 5, ayuda: 'Hace el árbol con las paredes que hay',
					campos: [opcion('eleccion', 'Corta', [['primera', 'La primera por orden de letra'], ['menos', 'La que menos paredes parta']])]
				},
				anadir: {
					titulo: 'Añadir pared', frecuencia: 9,
					campos: [texto('extremos', 'De x, y a x, y', { largo: 18, patron: /^\d{1,2}([\s,;]+\d{1,2}){3}$/, proponer: paredLibre, ayuda: 'escribe cuatro números de 0 a 99, como 20, 30, 60, 70.' })]
				},
				quitar: { titulo: 'Quitar pared', frecuencia: 2, campos: [elemento('pared', 'Pared', m => m.paredes.map(t => t.id))] },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Todo lo que cuelga de la rama de delante está delante del corte; lo de la otra, detrás.',
					revisar: m => {
						const mal = malColocados(m);
						return mal.length === 0 || mal;
					}
				},
				{
					texto: 'Los trozos de cada pared, juntos, dan la pared entera.',
					revisar: m => {
						const mal = malPartidas(m);
						return mal.length === 0 || mal;
					}
				}
			],
			escenarios: [
				{
					titulo: 'Del plano al árbol', texto: 'Cada corte separa las paredes en dos grupos. Una de ellas queda a caballo y hay que partirla.',
					preparar: poner(...CASA), mostrar: [construir('primera')], muestra: ['elegir.primeraRaiz', 'colocar.delante', 'colocar.detras', 'colocar.cruza', 'hoja', 'construir.fin']
				},
				{
					titulo: 'Pintar de atrás hacia delante', texto: 'En cada nodo basta una pregunta: ¿a qué lado del corte está el observador?',
					preparar: [...poner(...CASA), construir('primera')], mostrar: [pintar(24, 55)], muestra: ['pintar.empieza', 'lado.ambos', 'pinta.libre', 'pinta.tapa']
				},
				{
					titulo: 'El observador se mueve', texto: 'Al otro lado de la raíz, el orden cambia. El árbol sigue siendo el mismo.',
					preparar: [...poner(...CASA), construir('primera'), pintar(24, 55)], mostrar: [pintar(60, 56)], muestra: ['lado.ambos', 'pinta.oculta']
				},
				{
					titulo: 'Un mal corte y uno bueno', texto: 'Las mismas paredes, dos veces. Cortando por la primera se parten todas las demás; eligiendo bien, ninguna.',
					preparar: poner(...MAL_ORDEN), mostrar: [construir('primera'), construir('menos')], muestra: ['colocar.cruza', 'elegir.menosRaiz', 'elegir.menos', 'construir.fin']
				},
				{
					titulo: 'Una sala cerrada', texto: 'Las paredes de una sala sin entrantes no se parten nunca, pero el árbol sale tan alto como una lista.',
					preparar: poner(...SALA), mostrar: [construir('primera')], muestra: ['colocar.delante', 'enteras.delante', 'construir.fin']
				},
				{
					titulo: 'Todo en la misma recta', texto: 'Dos paredes comparten recta y también el observador está en ella. Las ve de canto.',
					preparar: poner(...EN_RECTA), mostrar: [construir('primera'), pintar(50, 50)], muestra: ['colocar.recta', 'lado.recta', 'pinta.canto']
				}
			],
			retos: [
				{
					titulo: 'La última pincelada', texto: 'El árbol ya está hecho. Coloca al observador donde C1 sea lo último que se pinta.',
					preparar: [...poner(...CASA), construir('primera')], limite: 4, pista: 'Lo último es lo que nadie puede tapar. Busca un sitio desde el que D quede al otro lado de la recta de C1.',
					solucion: [pintar(25, 90)], logrado: ({ pasos }) => pasos.some(p => p.clave.startsWith('pintar.') && p.datos.orden && /(^| )C1$/.test(p.datos.orden.texto))
				},
				{
					titulo: 'En tres trozos', texto: 'Hay tres paredes. Añade una cuarta, D, que acabe partida en tres trozos al construir el árbol.',
					preparar: poner(...TRES), limite: 4, pista: 'Las rectas de A y B llegan hasta los bordes, aunque las paredes no.',
					solucion: [...poner([15, 40, 85, 44]), construir('primera')], logrado: ({ modelo }) => modelo.trozos().filter(t => t.pared === 'D').length >= 3
				}
			],
			casosLimite: [
				[construir('primera'), pintar(10, 10), ...poner([20, 20, 60, 20]), pintar(5, 5), construir('primera'), pintar(80, 80), pintar(5, 20), ['quitar', { pared: 'A' }], ['quitar', { pared: 'A' }]],
				[...poner([20, 20, 60, 20], [60, 20, 20, 20], [10, 10, 12, 12], [30, 20, 80, 20], [70, 20, 90, 20], [60, 20, 95, 20]), construir('menos'), pintar(50, 60), pintar(1, 20)],
				// Cruces en aspa, extremos compartidos y rejilla.
				[...poner([10, 10, 90, 90], [10, 90, 90, 10], [50, 5, 50, 95], [5, 50, 95, 50]), construir('primera'), pintar(50, 50), pintar(70, 60), construir('menos'), pintar(30, 5)],
				[...poner(...SALA), construir('menos'), pintar(50, 50), pintar(25, 15), pintar(2, 98)],
				[...poner(...CASA, [30, 60, 40, 70], [50, 90, 90, 90], [5, 5, 40, 8], [1, 1, 60, 60]), construir('primera'), ['quitar', { pared: 'C' }], ...poner([40, 95, 80, 95])],
				[...poner([40, 10, 40, 90], [60, 10, 60, 90], [80, 20, 80, 40]), construir('primera'), pintar(95, 50), pintar(10, 30)]
			]
		}
	}
});
