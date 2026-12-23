import { definir, elemento, texto } from '../../../nucleo/definir.js';
import { ArbolOctantes, MAXIMO } from './modelo.js';
import { LADO, escribirPunto, estaDentro } from './espacio.js';
import { dibujarAmbos, dibujarSoloArbol, dibujarSoloCubo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const sinCulpables = lista => lista.length === 0 || lista;

const alAzar = azar => ({ x: azar.entero(LADO), y: azar.entero(LADO), z: azar.entero(LADO) });

/** Un sitio al azar, a ser posible lejos de los puntos que ya están. */
function sitioLibre(m, azar) {
	const sitios = Array.from({ length: 4 }, () => alAzar(azar));
	const holgura = p => Math.min(LADO, ...m.puntos().map(q => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)));
	return escribirPunto(sitios.reduce((a, b) => (holgura(b) > holgura(a) ? b : a)));
}

/** Para buscar, casi siempre el sitio de un punto que está. */
function sitioBuscado(m, azar) {
	const puntos = m.puntos();
	return { valor: escribirPunto(puntos.length > 0 && azar.entero(3) > 0 ? azar.elegir(puntos) : alAzar(azar)) };
}

const punto = texto('valor', 'Punto (x, y, z)', {
	largo: 9, patron: /^[0-7][\s,;]+[0-7][\s,;]+[0-7]$/, proponer: sitioLibre, ayuda: `escribe tres números de 0 a ${LADO - 1}, como 5, 2, 6.`
});

const insertar = (...puntos) => puntos.map(([x, y, z]) => ['insertar', { valor: escribirPunto({ x, y, z }) }]);
const buscar = (x, y, z) => ['buscar', { valor: escribirPunto({ x, y, z }) }];
const eliminar = letra => ['eliminar', { punto: letra }];

const REPARTIDOS = [[1, 1, 6], [6, 1, 1], [2, 6, 1], [6, 6, 6], [5, 2, 6]];
const PEGADOS = [[1, 1, 6], [6, 6, 1], [5, 2, 6]];
const UNO_POR_OCTANTE = [[2, 2, 1], [6, 1, 2], [1, 6, 2], [5, 5, 1], [1, 2, 6], [6, 2, 5], [2, 5, 6]];

const puntos = {
	titulo: 'De puntos',
	resumen: 'En cada cubo cabe un punto. Si llega otro, el cubo se parte en ocho.',
	modelo: ArbolOctantes,
	dibujar: dibujarAmbos,
	vistas: {
		ambos: { titulo: 'Cubo y árbol', dibujar: dibujarAmbos },
		cubo: { titulo: 'Solo el cubo', dibujar: dibujarSoloCubo },
		arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbol }
	},
	vistaMovil: 'cubo',
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar'],
	contadores: { mirados: 'Puntos mirados' },
	memoria: 'un nodo por cubo. Cada vez que se parte uno aparecen ocho, y muchos quedan vacíos.',
	costes: [
		{ operacion: 'Insertar o buscar', medio: 'log n', peor: 'n', porque: 'Con los puntos repartidos, cada nivel descarta siete octavas partes del espacio. Si están cada vez más pegados, cada división separa solo uno. Dos puntos casi juntos también alargan el camino, aunque no haya más. Aquí nunca pasa de tres niveles, porque las casillas no se parten.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'n', porque: 'Es bajar hasta el punto y volver a subir deshaciendo las divisiones que sobren.' }
	],
	operaciones: {
		insertar: { titulo: 'Insertar', principal: true, campos: [punto] },
		buscar: { titulo: 'Buscar', ayuda: 'Dice si hay un punto en ese sitio', campos: [punto], proponer: sitioBuscado },
		eliminar: { titulo: 'Eliminar', frecuencia: 5, campos: [elemento('punto', 'Punto', m => m.puntos().map(p => [p.id, `${p.v} (${escribirPunto(p)})`]).sort())] },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{ texto: 'Solo guardan puntos los cubos sin partir, y como mucho uno cada uno.', revisar: m => sinCulpables(m.nodos().filter(n => n.hijos && n.punto)) },
		{ texto: 'Cada punto está dentro del cubo que lo guarda.', revisar: m => sinCulpables(m.nodos().filter(n => n.punto && !estaDentro(n, n.punto))) },
		{ texto: 'Un cubo solo está partido si tiene dos puntos o más.', revisar: m => sinCulpables(m.nodos().filter(n => n.hijos && m.puntos(n).length < 2)) }
	],
	escenarios: [
		{
			titulo: 'Un cubo ya ocupado', texto: 'Al punto nuevo le toca un octante que ya tiene dueño: hay que partirlo en ocho.',
			preparar: insertar(...REPARTIDOS), mostrar: insertar([7, 1, 4]), muestra: ['bajar.ocupado', 'partir', 'bajar', 'entra']
		},
		{
			titulo: 'Dos puntos muy juntos', texto: 'Una división no basta para separarlos, y el árbol se hace hondo solo en esa zona.',
			preparar: insertar(...PEGADOS), mostrar: insertar([4, 3, 7]), muestra: ['bajar.ocupado', 'partir', 'entra']
		},
		{
			titulo: 'Uno en cada octante', texto: 'Ocho puntos bien repartidos: con una sola división tienen sitio todos.',
			preparar: insertar(...UNO_POR_OCTANTE), mostrar: insertar([6, 6, 6]), muestra: ['insertar.empieza', 'bajar', 'entra']
		},
		{
			titulo: 'Buscar un punto', texto: 'En cada nivel se elige un octante y se descartan los otros siete.',
			preparar: insertar(...REPARTIDOS, [7, 1, 4]), mostrar: [buscar(5, 2, 6)], muestra: ['buscar.baja', 'buscar.esta']
		},
		{
			titulo: 'Buscar donde no hay nada', texto: 'El camino lleva a un cubo con un punto, pero no es el que se busca.',
			preparar: insertar(...REPARTIDOS, [7, 1, 4]), mostrar: [buscar(7, 0, 5)], muestra: ['buscar.otro']
		},
		{
			titulo: 'Quitar un punto y fundir', texto: 'Sin uno de los dos vecinos, las divisiones que los separaban sobran y se deshacen una detrás de otra.',
			preparar: insertar(...PEGADOS, [4, 3, 7]), mostrar: [eliminar('D')], muestra: ['eliminar.sale', 'fundir', 'fundir.otra', 'fundir.no']
		}
	],
	retos: [
		{
			titulo: 'Tres divisiones de golpe', texto: 'Con un solo punto, provoca tres divisiones seguidas.', preparar: insertar([3, 5, 6]), limite: 1,
			pista: 'Tiene que quedar pegado al que ya está, y que ningún corte los separe hasta el final: ni el de 4, ni el de 2, ni el de 6.',
			solucion: insertar([2, 4, 7]), logrado: ({ claves }) => claves.filter(c => c === 'partir').length === 3
		},
		{
			titulo: 'Vecinos en octantes distintos', texto: 'Añade un punto en una casilla que toque cara con cara la de A, y que baste con una sola división.', preparar: insertar([3, 1, 5]), limite: 1,
			pista: 'El primer corte pasa entre la casilla 3 y la 4 de cada eje.',
			solucion: insertar([4, 1, 5]), logrado: ({ modelo }) => separadosDeUnCorte(modelo)
		}
	],
	casosLimite: [
		[buscar(3, 3, 3), ...insertar([3, 3, 3], [3, 3, 3]), buscar(3, 3, 3), buscar(0, 0, 0), eliminar('A'), eliminar('A')],
		// Las ocho casillas de una esquina, y el repetido ya con el cubo partido.
		[...insertar([0, 0, 0], [1, 1, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [7, 7, 7], [1, 1, 1]), eliminar('A'), eliminar('G'), ['vaciar', {}]],
		insertar(...Array.from({ length: MAXIMO + 1 }, (_, i) => [i % 8, (i * 3) % 8, (i * 5 + (i >> 3)) % 8]))
	]
};

function separadosDeUnCorte(m) {
	const [a, b] = m.puntos();
	return Boolean(b) && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) === 1 && m.nodos().length === 9;
}

export default definir({ id: 'arbol-octantes', textos, guia, variantes: { puntos } });
