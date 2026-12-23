import { definir, numero, elemento } from '../../../nucleo/definir.js';
import { ArbolR, MAXIMO, MINIMO, PLANO, TOPE, cajasDe, iguales, seTocan, unir } from './modelo.js';
import { dibujarAlLado, dibujarSoloArbol, dibujarSoloPlano } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const enX = (nombre, titulo) => numero(nombre, titulo, { min: 0, max: PLANO.ancho });
const enY = (nombre, titulo) => numero(nombre, titulo, { min: 0, max: PLANO.alto });

/** Un rectángulo pequeño que, si puede ser, no pisa a ninguno. */
function proponerRectangulo(m, azar) {
	let lados;
	for (let intento = 0; intento < 12; intento++) {
		const [x1, y1] = [azar.entre(0, PLANO.ancho - 2), azar.entre(0, PLANO.alto - 2)];
		lados = { x1, y1, x2: Math.min(PLANO.ancho, x1 + azar.entre(2, 4)), y2: Math.min(PLANO.alto, y1 + azar.entre(2, 3)) };
		if (!m.rectangulos().some(r => seTocan(r, lados))) {
			break;
		}
	}
	return { izquierda: lados.x1, derecha: lados.x2, abajo: lados.y1, arriba: lados.y2 };
}

function proponerZona(m, azar) {
	const [x, y] = [azar.entre(0, PLANO.ancho - 4), azar.entre(0, PLANO.alto - 3)];
	return { desdeX: x, hastaX: Math.min(PLANO.ancho, x + azar.entre(2, 8)), desdeY: y, hastaY: Math.min(PLANO.alto, y + azar.entre(2, 6)) };
}

// Cada rectángulo, como [izquierda, derecha, abajo, arriba].
const insertar = (...rectangulos) => rectangulos.map(([izquierda, derecha, abajo, arriba]) => ['insertar', { izquierda, derecha, abajo, arriba }]);
const buscar = (desdeX, hastaX, desdeY, hastaY) => ['buscar', { desdeX, hastaX, desdeY, hastaY }];
const eliminar = (...letras) => [...letras].map(cual => ['eliminar', { cual }]);

const ninguno = mal => mal.length === 0 || mal;

/** Hojas que no están al nivel de la primera. */
function hojasDesniveladas(m) {
	const hojas = [];
	const bajar = (n, nivel) => (n.altura === 0 ? hojas.push([n, nivel]) : n.entradas.forEach(h => bajar(h, nivel + 1)));
	bajar(m.raiz, 0);
	return hojas.filter(([, nivel]) => nivel !== hojas[0][1]).map(([n]) => n);
}

// Tres barrios: abajo a la izquierda, arriba a la izquierda y a la derecha.
const BARRIOS = [[1, 4, 1, 3], [2, 4, 10, 13], [14, 17, 2, 4], [5, 7, 2, 5], [6, 9, 11, 13], [17, 19, 6, 9], [12, 14, 6, 8], [1, 3, 5, 7], [8, 11, 1, 3]];
const MAS = [[9, 11, 5, 7], [15, 17, 10, 12]];
const ULTIMOS = [[18, 20, 1, 4], [13, 15, 11, 13]];

export default definir({
	id: 'arbol-r',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'comparando', 'encontrado', 'frontera', 'visitado', 'descartado', 'borrar', 'error'],
	variantes: {
		guttman: {
			titulo: 'De Guttman',
			resumen: 'Entra donde la caja menos crece; al llenarse, el nodo se reparte.',
			modelo: ArbolR,
			dibujar: dibujarAlLado,
			vistas: {
				alLado: { titulo: 'Plano y árbol', dibujar: dibujarAlLado }, plano: { titulo: 'Solo el plano', dibujar: dibujarSoloPlano }, arbol: { titulo: 'Solo el árbol', dibujar: dibujarSoloArbol }
			},
			vistaMovil: 'plano',
			leyenda: { frontera: 'Pendiente', descartado: 'Fuera de la zona', visitado: 'Nodo ya abierto', comparando: 'La zona que se busca', error: 'Lleva demasiados' },
			contadores: { deshechos: 'Nodos deshechos', reinserciones: 'Vueltas a entrar' },
			operaciones: {
				insertar: {
					titulo: 'Insertar', principal: true, proponer: proponerRectangulo, ayuda: 'Un rectángulo, por sus cuatro lados. El plano mide 20 de ancho y 14 de alto.',
					campos: [enX('izquierda', 'Izquierda'), enX('derecha', 'Derecha'), enY('abajo', 'Abajo'), enY('arriba', 'Arriba')]
				},
				buscar: {
					titulo: 'Buscar en una zona', proponer: proponerZona, ayuda: 'Todos los rectángulos que toquen esta zona.',
					campos: [enX('desdeX', 'Izquierda'), enX('hastaX', 'Derecha'), enY('desdeY', 'Abajo'), enY('hastaY', 'Arriba')]
				},
				eliminar: { titulo: 'Eliminar', frecuencia: 5, campos: [elemento('cual', 'Rectángulo', m => m.rectangulos().map(r => [r.id, r.v]).sort())] },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Cada caja es la más pequeña que abarca lo que lleva dentro.',
					revisar: m => ninguno(m.nodos().filter(n => n.caja && !iguales(n.caja, unir(...cajasDe(n)))).map(n => n.caja))
				},
				{
					texto: `Cada nodo lleva entre ${MINIMO} y ${MAXIMO} rectángulos o cajas. A la raíz se le permiten menos.`,
					revisar: m => ninguno(m.nodos().filter(n => n.entradas.length > MAXIMO || (n !== m.raiz && n.entradas.length < MINIMO)))
				},
				{ texto: 'Todas las hojas están al mismo nivel.', revisar: m => ninguno(hojasDesniveladas(m)) }
			],
			escenarios: [
				{
					titulo: 'Elegir caja y dividir', texto: 'Se baja a la caja que menos crece. Como ya está llena, su contenido se reparte en dos.',
					preparar: insertar(...BARRIOS), mostrar: insertar([9, 11, 5, 7]), muestra: ['elegir.menos', 'colocar.noCabe', 'dividir.semillas', 'dividir.siguiente', 'dividir.minimo', 'dividir.hecho']
				},
				{
					titulo: 'La división llega a la raíz', texto: 'Se parte una hoja, su padre se queda sin sitio y el árbol gana un nivel.',
					preparar: insertar(...BARRIOS, ...MAS), mostrar: insertar([18, 20, 1, 4]), muestra: ['dividir.rebosa', 'dividir.raiz']
				},
				{
					titulo: 'Buscar en una zona', texto: 'De ocho nodos solo se abren cuatro, aunque hay que bajar por más de un camino.',
					preparar: insertar(...BARRIOS, ...MAS, ...ULTIMOS), mostrar: [buscar(10, 13, 2, 7)], muestra: ['buscar.una', 'buscar.varias', 'buscar.salen', 'buscar.fin']
				},
				{
					titulo: 'Cajas con huecos', texto: 'La zona toca dos cajas, pero dentro no hay nada que toque.',
					preparar: insertar(...BARRIOS, ...MAS), mostrar: [buscar(6, 8, 6, 8)], muestra: ['buscar.varias', 'buscar.hueco', 'buscar.nada']
				},
				{
					titulo: 'Eliminar y volver a entrar', texto: 'Un nodo se queda con uno solo. En vez de rellenarlo, se deshace.',
					preparar: insertar(...BARRIOS, ...MAS), mostrar: eliminar('K'), muestra: ['quitar.corto', 'deshacer', 'reinsertar.rect', 'ajustar.crece']
				},
				{
					titulo: 'Se deshace una rama entera', texto: 'Un nodo con todo lo suyo vuelve a colgar a su altura, y el árbol pierde un nivel.',
					preparar: insertar(...BARRIOS, ...MAS, ...ULTIMOS), mostrar: eliminar('B'), muestra: ['deshacer.sigue', 'reinsertar.nodo', 'reinsertar.rect', 'eliminar.bajaNivel']
				}
			],
			retos: [
				{
					titulo: 'Un viaje en balde', texto: 'Busca en una zona que toque alguna caja, pero ningún rectángulo.', preparar: insertar(...BARRIOS), limite: 1,
					pista: 'Dentro de las cajas hay sitio vacío. Pon ahí la zona.', solucion: [buscar(8, 10, 5, 6)], logrado: ({ claves }) => claves.includes('buscar.hueco') && claves.includes('buscar.nada')
				},
				{
					titulo: 'Que nadie crezca', texto: 'Inserta un rectángulo sin que ninguna caja tenga que crecer ni dividirse.', preparar: insertar(...BARRIOS, ...MAS), limite: 1,
					pista: 'Busca una caja con hueco de sobra y con menos de cuatro dentro.', solucion: insertar([5, 7, 10, 11]), logrado: ({ claves }) => claves.includes('ajustar.nada')
				}
			],
			casosLimite: [
				[buscar(0, 20, 0, 14), ['eliminar', { cual: 'A' }], ['vaciar', {}], ...insertar([3, 3, 1, 5], [5, 1, 4, 2], [1, 5, 2, 4]), buscar(8, 9, 8, 9), ...eliminar('ZA')],
				// Quince, uno más de los que caben, y después fuera todos.
				[...insertar(...Array.from({ length: TOPE + 1 }, (_, i) => [i % 5 * 4, i % 5 * 4 + 2, Math.floor(i / 5) * 5, Math.floor(i / 5) * 5 + 2])), buscar(20, 0, 14, 0), ...eliminar('ABCDEFGHJKLMNP')],
				// Dos cajas que crecen lo mismo y miden lo mismo; al repartir, otro empate.
				insertar([6, 9, 4, 5], [8, 10, 1, 2], [8, 9, 7, 9], [8, 12, 4, 5], [4, 6, 4, 6], [9, 11, 6, 7]),
				insertar([7, 8, 8, 10], [9, 10, 6, 8], [0, 1, 4, 5], [1, 5, 7, 9], [6, 7, 2, 3]),
				// Todos muy encimados: ninguna pareja deja sitio vacío, y varias cajas abarcan al que se busca.
				[...insertar([6, 13, 2, 7], [1, 4, 5, 11], [4, 10, 7, 12], [7, 12, 4, 9], [5, 13, 2, 8], [7, 11, 4, 6], [6, 12, 4, 7]), ...eliminar('EA')],
				[...insertar([6, 10, 0, 2], [8, 9, 6, 8], [6, 7, 7, 9], [6, 10, 8, 9], [8, 11, 7, 8]), ...eliminar('C')],
				[...insertar([6, 10, 1, 3], [3, 7, 0, 1], [0, 1, 4, 5], [6, 8, 3, 4], [3, 4, 2, 3], [9, 12, 8, 9], [7, 8, 6, 7], [0, 4, 3, 5], [3, 7, 1, 2], [3, 6, 3, 5], [1, 3, 2, 4], [2, 6, 0, 2]), ...eliminar('K')],
				// Para encontrar a C se baja primero por una rama en la que no está.
				[...insertar([5, 6, 2, 3], [6, 14, 8, 14], [4, 5, 3, 4], [2, 3, 3, 4], [4, 5, 0, 1], [2, 3, 4, 5], [0, 1, 4, 5], [7, 15, 4, 10], [8, 16, 7, 13], [8, 9, 5, 6], [4, 12, 3, 9], [8, 16, 3, 9]), ...eliminar('C')]
			]
		}
	}
});
