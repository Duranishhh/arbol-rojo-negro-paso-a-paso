import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { HashPorElPrincipio, HashOrdenado } from './modelo.js';
import { HashConArboles, LIMITE, altura } from './modelo-arbol.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const cargar = (...claves) => ['cargar', { claves }];
const buscar = clave => ['buscar', { clave }];
const eliminar = clave => ['eliminar', { clave }];

const CLAVE = { min: 0, max: 999 };
const guardada = presente(m => m.claves(), { nombre: 'clave', titulo: 'Clave', ...CLAVE });

const operaciones = {
	insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', CLAVE)] },
	buscar: { titulo: 'Buscar', campos: [guardada] },
	eliminar: { titulo: 'Eliminar', campos: [guardada], frecuencia: 6 },
	cargar: { titulo: 'Insertar varias', campos: [lista('claves', 'Claves', CLAVE)], ayuda: 'Añade varias claves de una vez, con un solo paso por clave.', frecuencia: 1 },
	vaciar: { titulo: 'Vaciar' }
};

const parametros = inicial => ({ cubetas: { titulo: 'Cubetas', min: 3, max: 11, inicial } });

/** Los nodos que no cumplen algo, mirando cubeta a cubeta. */
const culpables = (m, mal) => {
	const nodos = m.cubetas.flatMap((_, i) => mal(m.nodosDe(i), i));
	return nodos.length === 0 || nodos;
};

const reglaCubeta = {
	texto: 'Cada clave está en la cubeta que indica su resto.',
	revisar: m => culpables(m, (nodos, i) => nodos.filter(n => m.indiceDe(n.v) !== i))
};
const reglaUnicas = {
	texto: 'Ninguna clave está repetida.',
	revisar: m => culpables(m, nodos => nodos.filter((n, k) => nodos.some((otro, j) => j < k && otro.v === n.v)))
};
const reglaOrden = {
	texto: 'Cada cadena va de menor a mayor.',
	revisar: m => culpables(m, nodos => nodos.filter((n, k) => k > 0 && nodos[k - 1].v > n.v))
};

/** Nodos con un lado dos niveles más hondo que el otro. */
const torcidos = n => (n ? [...torcidos(n.izq), ...(Math.abs(altura(n.izq) - altura(n.der)) > 1 ? [n] : []), ...torcidos(n.der)] : []);

const costes = (peor, porque) => [
	{ operacion: 'Insertar', mejor: '1', medio: '1', peor, porque: 'Enganchar el nodo es inmediato. Lo que cuesta es comprobar antes que la clave no esté.' },
	{ operacion: 'Buscar', mejor: '1', medio: '1', peor, porque },
	{ operacion: 'Eliminar', mejor: '1', medio: '1', peor }
];

/** Todas en la misma cubeta, hasta que el dibujo no admite más. */
const juntas = [1, 8, 15, 22, 29, 36, 43, 50];
const casosLimite = [
	[buscar(5), eliminar(5), ...insertar(5), eliminar(5), eliminar(5), ['vaciar', {}]],
	[...insertar(0, 0, 999, 7), buscar(0), eliminar(999)],
	[cargar(4), cargar(4, 4, 11)],
	insertar(...juntas),
	[cargar(...juntas)]
];

export default definir({
	id: 'hash-encadenado',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado', 'error'],
	comun: { dibujar, operaciones },
	variantes: {
		cabeza: {
			titulo: 'Entran por delante',
			resumen: 'Cada clave nueva se pone la primera de su cadena.',
			modelo: HashPorElPrincipio,
			parametros: parametros(7),
			reglas: [reglaCubeta, reglaUnicas],
			costes: costes('n', 'Si el reparto es bueno y la tabla no se llena demasiado, en cada cubeta hay muy pocas claves. En el peor caso están todas en la misma.'),
			escenarios: [
				{
					titulo: 'Una colisión', texto: 'A 31 le toca una cubeta que ya tiene claves: se comprueba que no esté y entra la primera.', preparar: insertar(10, 20, 15, 7, 32, 17),
					mostrar: insertar(31), muestra: ['insertar.mirar', 'insertar.colision', 'insertar.apunta', 'insertar.primera']
				},
				{
					titulo: 'Buscar mirando casi nada', texto: 'Hay nueve claves, pero solo se compara con las de una cubeta. La segunda búsqueda, ni eso.', preparar: insertar(10, 20, 15, 7, 32, 17, 31, 49, 8),
					mostrar: [buscar(17), buscar(26), buscar(28)], muestra: ['buscar.si', 'buscar.vacia', 'buscar.no']
				},
				{
					titulo: 'Las cuatro formas de borrar', texto: 'En medio, la última, la primera y la única: cambia quién tiene que soltar el enlace.', preparar: insertar(38, 10, 17, 31, 20, 8),
					mostrar: [eliminar(10), eliminar(38), eliminar(31), eliminar(17)], muestra: ['eliminar.intermedia', 'eliminar.ultima', 'eliminar.primera', 'eliminar.unica']
				},
				{
					titulo: 'El peor reparto posible', texto: 'Todas dan resto 1. La tabla se ha convertido en una lista y las demás cubetas no sirven de nada.', preparar: insertar(15, 8, 22, 1, 29),
					mostrar: [buscar(15)], muestra: ['comparar.distinta', 'buscar.si']
				},
				{
					titulo: 'Más claves que cubetas', texto: 'Nada se desborda, pero cada búsqueda cuesta más.', preparar: [cargar(12, 5, 16, 27, 38, 41, 58)],
					mostrar: [...insertar(9), cargar(63, 70, 81, 90, 101, 33, 46, 74, 88), buscar(23)], muestra: ['carga.pasaDeUno', 'cargar.nueva', 'cargar.fin', 'buscar.no']
				},
				{
					titulo: 'Una clave que ya estaba', texto: 'Por eso se mira antes de añadir.', preparar: insertar(10, 20, 3, 17),
					mostrar: insertar(3), muestra: ['insertar.repetida']
				}
			],
			retos: [
				{
					titulo: 'Una cadena de tres', texto: 'Con tres inserciones, haz que las tres claves acaben en la misma cubeta.', limite: 3,
					pista: 'Con 7 cubetas, sumar 7 a una clave no cambia su resto.', solucion: insertar(4, 11, 18), logrado: ({ modelo }) => modelo.tamano === 3 && modelo.peor() === 3
				},
				{
					titulo: 'Un «no» sin comparar', texto: 'Busca una clave que no esté, sin que haga falta ninguna comparación.', preparar: insertar(10, 20, 15, 7, 32, 3), limite: 1,
					pista: 'Hay dos cubetas vacías. ¿Qué claves irían a parar ahí?', solucion: [buscar(12)], logrado: ({ claves }) => claves.includes('buscar.vacia')
				}
			],
			casosLimite
		},
		ordenada: {
			titulo: 'Cadenas en orden',
			resumen: 'Cada cadena va de menor a mayor, y así algunas búsquedas paran antes.',
			modelo: HashOrdenado,
			parametros: parametros(7),
			reglas: [reglaCubeta, reglaUnicas, reglaOrden],
			costes: costes('n', 'Si la clave no está, de media basta con mirar media cadena. El peor caso no mejora: puede hacer falta llegar al final.'),
			escenarios: [
				{
					titulo: 'Insertar en su sitio', texto: 'La misma pasada que comprueba si 17 está repetida dice también dónde va.', preparar: insertar(10, 31, 3, 20, 15, 8),
					mostrar: insertar(17), muestra: ['orden.menor', 'orden.mayor', 'insertar.antesDe', 'insertar.engancha']
				},
				{
					titulo: 'Parar antes de tiempo', texto: 'Al ver una clave mayor ya se sabe que 15 no está.', preparar: insertar(36, 8, 29, 22, 5, 18),
					mostrar: [buscar(15)], muestra: ['orden.mayor', 'buscar.no']
				},
				{
					titulo: 'Cuando el orden no ayuda', texto: '99 es mayor que todas las de su cadena: hay que llegar al final.', preparar: insertar(36, 8, 29, 22, 5, 18),
					mostrar: [buscar(99)], muestra: ['orden.ultima', 'buscar.no']
				},
				{
					titulo: 'La menor y la mayor', texto: 'Una entra por delante y la otra se engancha al final.', preparar: insertar(12, 19, 26, 6),
					mostrar: insertar(5, 33), muestra: ['insertar.primera', 'insertar.alFinal']
				}
			],
			retos: [
				{
					titulo: 'Un «no» con una sola comparación', texto: 'Busca una clave que no esté, en una cubeta con tres claves, y averígualo mirando solo una.', preparar: insertar(10, 17, 31, 6), limite: 1,
					pista: 'Tiene que ser menor que todas las de su cadena y dar el mismo resto.', solucion: [buscar(3)],
					logrado: ({ claves, pasos }) => claves.includes('orden.mayor') && claves.includes('buscar.no') && pasos.at(-1).cuenta.comparaciones === 1
				}
			],
			casosLimite
		},
		arbol: {
			titulo: 'De cadena a árbol',
			resumen: 'Si una cadena crece demasiado, sus claves se reorganizan en un árbol.',
			modelo: HashConArboles,
			parametros: parametros(5),
			reglas: [
				reglaCubeta,
				{
					texto: `Ninguna cadena llega a ${LIMITE} claves.`,
					revisar: m => culpables(m, (nodos, i) => (!m.cubetas[i].raiz && nodos.length >= LIMITE ? nodos : []))
				},
				{
					texto: 'En los árboles, las menores van a la izquierda y las mayores a la derecha.',
					revisar: m => culpables(m, (nodos, i) => (m.cubetas[i].raiz ? nodos.filter((n, k) => k > 0 && nodos[k - 1].v >= n.v) : []))
				},
				{
					texto: 'En los árboles, ningún lado tiene dos niveles más que el otro.',
					revisar: m => culpables(m, (_, i) => torcidos(m.cubetas[i].raiz))
				}
			],
			costes: costes('log n', 'Aunque todas las claves caigan juntas, bajar por un árbol descarta la mitad en cada comparación.'),
			escenarios: [
				{
					titulo: 'La quinta de la cadena', texto: 'Con 28 la cadena llega al límite y se convierte en un árbol.', preparar: insertar(13, 3, 23, 8, 10, 21),
					mostrar: insertar(28), muestra: ['arbol.alFinal', 'arbol.limite', 'arbol.convertir']
				},
				{
					titulo: 'Siete claves, tres comparaciones', texto: 'Todas están en la misma cubeta y, aun así, se encuentra enseguida.', preparar: [cargar(3, 8, 18, 23, 28, 13, 33, 10)],
					mostrar: [buscar(33), buscar(38)], muestra: ['arbol.derecha', 'buscar.si', 'arbol.no']
				},
				{
					titulo: 'Giros para no torcerse', texto: 'Al colgar 3, un lado queda dos niveles más hondo. Con 73 pasa lo mismo, pero hacen falta dos giros.', preparar: [cargar(13, 23, 43, 63, 83, 21)],
					mostrar: insertar(3, 73), muestra: ['arbol.torcido', 'arbol.giro', 'arbol.giroPrevio']
				},
				{
					titulo: 'Borrar la raíz', texto: 'Tiene claves a los dos lados, así que la sustituye la siguiente en orden.', preparar: [cargar(3, 8, 13, 23, 28, 33, 18, 11)],
					mostrar: [eliminar(13)], muestra: ['arbol.sucesora', 'arbol.quitaDosHijos']
				},
				{
					titulo: 'De vuelta a cadena', texto: 'Cuando quedan pocas claves, el árbol deja de merecer la pena.', preparar: [cargar(3, 8, 13, 18, 23, 7)],
					mostrar: [eliminar(3), eliminar(23)], muestra: ['arbol.volver']
				}
			],
			retos: [
				{
					titulo: 'Provoca dos giros', texto: 'Inserta una sola clave que obligue a girar dos veces.', preparar: [cargar(10, 20, 30, 40, 50)], limite: 1,
					pista: 'La rama larga tiene que quedar por dentro: busca un hueco entre 10 y 20, o entre 40 y 50.', solucion: insertar(45), logrado: ({ claves }) => claves.includes('arbol.giroPrevio')
				},
				{
					titulo: 'Deshaz el árbol', texto: 'Consigue que la cubeta vuelva a ser una cadena en dos operaciones.', preparar: insertar(2, 7, 12, 17, 22), limite: 2,
					pista: 'Vuelve a ser una cadena cuando quedan tres claves.', solucion: [eliminar(2), eliminar(12)], logrado: ({ modelo }) => modelo.cubetas.every(c => !c.raiz) && modelo.tamano === 3
				}
			],
			casosLimite: [
				...casosLimite,
				[cargar(0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50), ...insertar(55), buscar(100), eliminar(100), ...[0, 5, 10, 15, 20, 25].map(eliminar)],
				[cargar(0, 25, 50, 75, 100, 85, 60, 65, 5, 90), ...insertar(25), eliminar(75), eliminar(50), eliminar(0), eliminar(100)],
				[cargar(10, 20, 50, 80, 90, 30), eliminar(80), ...insertar(5)],
				[cargar(10, 20, 50, 80, 90, 40, 30), eliminar(80)],
				[cargar(10, 20, 50, 80, 90, 95, 40, 45, 85), ...[50, 85, 95].map(eliminar)]
			]
		}
	}
});
