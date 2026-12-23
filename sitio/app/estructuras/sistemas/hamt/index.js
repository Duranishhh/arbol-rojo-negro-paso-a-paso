import { definir, numero, presente } from '../../../nucleo/definir.js';
import { RESTO, TrieDeHash, esNodo } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const MAX_CLAVE = 199;
const con = operacion => (...claves) => claves.map(clave => [operacion, { clave }]);
const insertar = con('insertar');
const buscar = con('buscar');
const eliminar = con('eliminar');

/** A menudo propone una clave que choca con otra, que es lo interesante. */
function proponerNueva(m, azar) {
	const dentro = m.valores();
	if (dentro.length === 0 || azar.real() < 0.5) {
		return azar.entre(0, 99);
	}
	const salto = azar.elegir([RESTO, 1, 2, 4]);
	return (azar.elegir(dentro) + salto) % (MAX_CLAVE + 1);
}

const limites = { min: 0, max: MAX_CLAVE };
const nueva = numero('clave', 'Clave', { ...limites, proponer: proponerNueva });
const guardada = presente(m => m.valores(), { nombre: 'clave', titulo: 'Clave', ...limites });

const oTodoBien = culpables => culpables.length === 0 || culpables;

export default definir({
	id: 'hamt',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado'],
	leyenda: { comparando: 'Se cuentan o se comparan' },
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Trozos de dos bits: hasta cuatro caminos por nodo.',
			modelo: TrieDeHash,
			dibujar,
			contadores: { mirados: 'Nodos mirados', creados: 'Nodos creados' },
			ajustes: { uniones: { titulo: 'Unir cada bit con su casilla', inicial: false } },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [nueva] },
				buscar: { titulo: 'Buscar', campos: [guardada] },
				eliminar: { titulo: 'Eliminar', campos: [guardada], frecuencia: 5 },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Cada nodo tiene tantas casillas como unos hay en su mapa.',
					revisar: m => oTodoBien(m.nodos().filter(n => n.casillas.length !== n.mapa.filter(Boolean).length))
				},
				{ texto: 'Cada clave está en el camino que marca su hash.', revisar: m => oTodoBien(m.fueraDeSuCamino()) },
				{
					texto: 'Salvo la raíz, ningún nodo existe para una sola clave o una sola cubeta.',
					revisar: m => oTodoBien(m.nodos().filter(n => n !== m.raiz && n.casillas.length === 1 && !esNodo(n.casillas[0])))
				}
			],
			escenarios: [
				{
					titulo: 'Dos claves chocan', texto: 'Las claves 40 y 42 coinciden en los dos primeros trozos. Hay que bajar hasta el tercero.',
					preparar: insertar(5, 40, 58, 45, 60), mostrar: insertar(42), muestra: ['mirar', 'bajar', 'insertar.ocupada', 'insertar.nodo', 'insertar.entra']
				},
				{
					titulo: 'Buscar', texto: 'Una que está, una que se corta en un bit a 0 y otra que encuentra su sitio ocupado.',
					preparar: insertar(5, 40, 58, 45, 60, 42), mostrar: buscar(42, 20, 47), muestra: ['buscar.si', 'buscar.sinBit', 'buscar.otra']
				},
				{
					titulo: 'El mismo hash entero', texto: 'Las claves 12, 76 y 140 dejan el mismo resto al dividir entre 64. Ningún trozo las separa.',
					preparar: insertar(12, 30, 50), mostrar: insertar(76, 140), muestra: ['insertar.cubeta', 'insertar.aCubeta']
				},
				{
					titulo: 'Eliminar y recoger', texto: 'Al quitar 42, los nodos que la separaban de 40 dejan de hacer falta.',
					preparar: insertar(5, 40, 58, 42), mostrar: eliminar(42), muestra: ['eliminar.quita', 'eliminar.sube', 'eliminar.raiz']
				},
				{
					titulo: 'Una cubeta baja', texto: 'Llega una clave que comparte dos trozos con la cubeta, pero no el tercero.',
					preparar: insertar(12, 76, 30, 50), mostrar: insertar(13), muestra: ['insertar.nodo', 'insertar.otraVez', 'insertar.entra']
				},
				{
					titulo: 'Vaciar una cubeta', texto: 'Al quedar una sola clave, la cubeta deja de tener sentido.',
					preparar: insertar(12, 76, 30, 50), mostrar: eliminar(76), muestra: ['eliminar.deCubeta', 'eliminar.cubetaSobra']
				}
			],
			retos: [
				{
					titulo: 'Hasta el último nivel', texto: 'Con solo dos claves, consigue que haya un nodo en el tercer nivel.', limite: 2,
					pista: 'Tienen que coincidir en los dos primeros trozos y no en el tercero. Prueba con un número par y el siguiente.', solucion: insertar(40, 41),
					logrado: ({ modelo: m }) => m.valores().length === 2 && m.nodos().length === 3
				},
				{
					titulo: 'Inseparables', texto: 'Inserta una clave que acabe en una cubeta.', preparar: insertar(20, 35, 51), limite: 1,
					pista: 'Busca una que deje el mismo resto que otra al dividir entre 64.', solucion: insertar(84),
					logrado: ({ claves }) => claves.includes('insertar.cubeta')
				}
			],
			casosLimite: [
				[...buscar(3), ...eliminar(3), ...insertar(0, 0), ...buscar(0, 64), ...eliminar(0)],
				[...insertar(40, 42, 45), ...eliminar(45), ...eliminar(42), ...insertar(40)],
				[...insertar(12, 76, 140), ...insertar(76), ...buscar(140, 12), ...insertar(13), ...eliminar(13), ...eliminar(12), ...eliminar(76), ...eliminar(140)],
				[...insertar(12, 76), ...buscar(140), ...eliminar(140)],
				// El dibujo más ancho y el tope de claves; repetir una sí se puede.
				[...insertar(0, 1, 16, 17, 32, 33, 48, 49, 4, 20, 36, 49), ...eliminar(0), ['vaciar', {}]]
			]
		}
	}
});
