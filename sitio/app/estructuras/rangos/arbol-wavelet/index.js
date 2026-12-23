import { definir, numero, posicion, presente, lista } from '../../../nucleo/definir.js';
import { ArbolWavelet, corteDe, esHoja } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const MAXIMO = 10;
const ultima = m => m.valores().length - 1;

/** Las propuestas de los dos bordes caen cada una en su mitad, para que el tramo no salga corto. */
const mitad = m => Math.ceil(m.valores().length / 2);
const proponerDesde = (m, azar) => azar.entero(mitad(m));
const proponerHasta = (m, azar) => ultima(m) - azar.entero(mitad(m));
const tramo = [
	{ ...posicion(ultima, 'Desde la posición', 'desde'), proponer: proponerDesde },
	{ ...posicion(ultima, 'Hasta la posición', 'hasta'), proponer: proponerHasta }
];

function proponerLugar(m, azar) {
	const [desde, hasta] = [proponerDesde(m, azar), proponerHasta(m, azar)];
	return { desde, hasta, k: azar.entre(1, Math.abs(hasta - desde) + 1) };
}

const kesimo = (desde, hasta, k) => ['kesimo', { desde, hasta, k }];
const menores = (desde, hasta, valor) => ['menores', { desde, hasta, valor }];
const leer = donde => ['leer', { posicion: donde }];
const construir = (...valores) => ['construir', { valores }];

/** Los nodos ya repartidos que no cumplen algo, o verdadero si no hay ninguno. */
function revisarRepartidos(m, cumple) {
	const mal = m.nodos().filter(n => !esHoja(n) && n.izq.visible && !cumple(n));
	return mal.length === 0 || mal;
}

const losDeBit = (n, bit) => n.datos.filter((_, i) => n.bits[i] === bit).map(d => d.v).join();
const valoresDe = n => n.datos.map(d => d.v);

const basica = {
	titulo: 'Con ceros y unos',
	resumen: 'Cada nodo parte sus valores por la mitad y apunta un bit por cada uno.',
	modelo: ArbolWavelet,
	dibujar,
	parametros: { posiciones: { titulo: 'Posiciones', min: 4, max: MAXIMO, inicial: 8 } },
	ajustes: { ceros: { titulo: 'Mostrar cuántos ceros hay antes de cada posición', inicial: false } },
	estados: ['activo', 'nuevo', 'encontrado', 'visitado', 'descartado', 'frontera'],
	leyenda: { activo: 'El tramo, aquí', visitado: 'El tramo, más arriba', frontera: 'Siguen bajando', descartado: 'Se descartan', encontrado: 'Respuesta o contados' },
	operaciones: {
		kesimo: {
			titulo: 'El que ocupa un lugar', principal: true, proponer: proponerLugar,
			campos: [...tramo, numero('k', 'Lugar, de menor a mayor', { min: 1, max: MAXIMO })],
			ayuda: 'Qué valor quedaría en ese lugar si se ordenara el tramo.'
		},
		menores: { titulo: 'Contar los menores', campos: [presente(m => m.valores(), { titulo: 'Menores que', min: -99, max: 99 }), ...tramo], ayuda: 'Cuántos valores del tramo son menores que uno dado.' },
		leer: { titulo: 'Leer una posición', campos: [posicion(ultima)], ayuda: 'Recupera un valor usando solo los bits.' },
		construir: {
			titulo: 'Construir', frecuencia: 2, ayuda: 'Pon tus valores y se reparten nivel a nivel.',
			campos: [{ ...lista('valores', 'Valores', { maximo: MAXIMO, min: -99, max: 99 }), proponer: (m, azar) => Array.from({ length: azar.entre(6, MAXIMO) }, () => azar.entre(1, 9)) }]
		}
	},
	reglas: [
		{ texto: 'Los ceros están a la izquierda y los unos a la derecha, en el mismo orden que arriba.', revisar: m => revisarRepartidos(m, n => losDeBit(n, 0) === valoresDe(n.izq).join() && losDeBit(n, 1) === valoresDe(n.der).join()) },
		{ texto: 'A la izquierda nadie pasa del corte; a la derecha, todos.', revisar: m => revisarRepartidos(m, n => valoresDe(n.izq).every(v => v <= corteDe(n)) && valoresDe(n.der).every(v => v > corteDe(n))) }
	],
	escenarios: [
		{ titulo: 'El tercero más pequeño de un tramo', texto: 'Se encuentra sin ordenar, contando ceros en cada nivel.', mostrar: [kesimo(3, 7, 3)], muestra: ['kesimo.izq', 'kesimo.der', 'bajar.izq', 'bajar.der', 'kesimo.hoja'] },
		{ titulo: 'Construirlo', texto: 'Los pequeños a un lado y los grandes al otro, hasta que no quede nada que separar.', mostrar: [construir(5, 2, 7, 1, 4, 8, 3, 6)], muestra: ['construir.bits', 'construir.reparte', 'construir.nivelBits', 'construir.fin'] },
		{ titulo: '¿Cuántos menores que 7?', texto: 'Los grupos enteros se cuentan o se descartan de golpe.', mostrar: [menores(2, 7, 7)], muestra: ['menores.izq', 'menores.der', 'menores.hojaNo'] },
		{ titulo: 'Leer sin los valores', texto: 'Solo con los bits se recupera lo que había en cada posición.', mostrar: [leer(7)], muestra: ['leer.izq', 'leer.der', 'leer.hoja'] },
		{ titulo: 'Muchos repetidos', texto: 'Cinco valores distintos no se parten en mitades iguales, y unas hojas quedan más arriba que otras.', mostrar: [construir(4, 9, 4, 2, 9, 9, 6, 1), kesimo(0, 5, 4)], muestra: ['construir.fin', 'kesimo.der', 'kesimo.hoja'] }
	],
	retos: [
		{
			titulo: 'El del medio', texto: 'Averigua qué valor quedaría justo en el centro al ordenar un tramo de siete posiciones.', limite: 1,
			pista: 'Con siete valores, el del centro deja tres a cada lado.', solucion: [kesimo(0, 6, 4)],
			logrado: ({ pasos, claves }) => claves.at(-1) === 'kesimo.hoja' && pasos.at(-1).datos.largo.texto === '7' && pasos.at(-1).datos.k.texto === '4'
		},
		{
			titulo: 'Un solo corte', texto: 'Construye un árbol con ocho valores o más que solo tenga que partirse una vez.', limite: 1,
			pista: 'Lo que cuenta no es cuántos valores hay, sino cuántos distintos.', solucion: [construir(3, 8, 3, 3, 8, 8, 3, 8)],
			logrado: ({ modelo }) => modelo.valores().length >= 8 && modelo.nodos().length === 3
		}
	],
	casosLimite: [
		[construir(5), kesimo(0, 0, 1), kesimo(0, 0, 2), menores(0, 0, 5), menores(0, 0, 6), leer(0)],
		[construir(7, 7, 7), kesimo(2, 0, 3), menores(0, 2, 8), menores(0, 2, 7), leer(1)],
		[construir(1, 2, 3, 4, 5, 6, 7, 8, 9, 10), kesimo(5, 9, 1), kesimo(9, 0, 10), menores(0, 9, 99), menores(0, 3, 9), menores(7, 9, 2), leer(9)],
		[construir(-99, 99, -98, 98, -97, 97, -96, 96, -95, 95), kesimo(0, 9, 5), kesimo(0, 3, 9), menores(1, 1, 0), menores(0, 9, -99)]
	]
};

export default definir({ id: 'arbol-wavelet', textos, guia, variantes: { basica } });
