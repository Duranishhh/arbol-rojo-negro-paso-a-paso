import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { HashExtensible, finalDe } from './modelo.js';
import { dibujar, dibujarVertical } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const eliminar = (...claves) => claves.map(clave => ['eliminar', { clave }]);
const buscar = clave => ['buscar', { clave }];
const cargar = (...claves) => ['cargar', { claves }];

/** El ejemplo de siempre en los libros de bases de datos: dos bits y dos cubetas llenas. */
const CLASICO = cargar(4, 12, 32, 16, 1, 5, 21, 13, 10, 15, 7, 19);

const CLAVE = { min: 0, max: 127 };
const guardada = presente(m => m.valores(), { nombre: 'clave', titulo: 'Clave', ...CLAVE });

/** true, o la lista de los que incumplen. */
const ninguno = mal => mal.length === 0 || mal;

/** Entradas que señalan a una cubeta con un final distinto del suyo. */
const malSenaladas = m => m.directorio.flatMap((c, i) => (finalDe(i, c.local) === c.final ? [] : [`dir[${i}]`]));

export default definir({
	id: 'hash-extensible',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'borrar', 'descartado', 'error'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Un directorio que se duplica y cubetas que se dividen de una en una.',
			modelo: HashExtensible,
			dibujar,
			vistas: { arriba: { titulo: 'Directorio arriba', dibujar }, izquierda: { titulo: 'Directorio a la izquierda', dibujar: dibujarVertical } },
			vistaMovil: 'izquierda',
			parametros: { capacidad: { titulo: 'Claves por cubeta', min: 2, max: 4, inicial: 4 } },
			contadores: { lecturas: 'Cubetas leídas', duplicaciones: 'Veces que se duplica', movimientos: 'Claves movidas', fusiones: 'Cubetas juntadas' },
			leyenda: { activo: 'Lo que se usa o cambia', descartado: 'No está aquí', error: 'No admite más' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', CLAVE)] },
				buscar: { titulo: 'Buscar', campos: [guardada] },
				eliminar: { titulo: 'Eliminar', campos: [guardada], frecuencia: 8 },
				cargar: { titulo: 'Insertar varias', campos: [lista('claves', 'Claves', { ...CLAVE, maximo: 24 })], frecuencia: 1, ayuda: 'Una detrás de otra, con un solo paso por clave.' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: 'Todas las claves de una cubeta acaban en los mismos bits, los que dice su nombre.', revisar: m => ninguno(m.cubetas().flatMap(c => c.claves.filter(d => finalDe(d.v, c.local) !== c.final))) },
				{ texto: 'A cada cubeta la señalan todas las entradas que acaban como ella, y ninguna más.', revisar: m => ninguno(malSenaladas(m)) },
				{ texto: 'La profundidad global es la de la cubeta más profunda.', revisar: m => m.global === Math.max(...m.cubetas().map(c => c.local)) }
			],
			escenarios: [
				{
					titulo: 'La cubeta llena que duplica el directorio', texto: '20 va a una cubeta llena y a esa cubeta solo la señala una entrada. Es el ejemplo clásico de los libros.',
					preparar: [CLASICO], mostrar: insertar(20), muestra: ['llena.duplicar', 'duplicar', 'dividir.crear', 'repartir', 'redirigir.una', 'insertar.ahoraSi']
				},
				{
					titulo: 'Dividir sin duplicar', texto: 'La cubeta de 9 también está llena, pero a ella ya la señalan dos entradas.',
					preparar: [CLASICO, ...insertar(20)], mostrar: insertar(9), muestra: ['llena.dividir', 'redirigir.una', 'insertar.ahoraSi']
				},
				{
					titulo: 'Una sola lectura', texto: 'Esté o no la clave, basta con leer una cubeta. Si 8 no aparece en la suya, no hace falta mirar las demás.',
					preparar: [CLASICO, ...insertar(20, 9)], mostrar: [buscar(21), buscar(8)], muestra: ['buscar.si', 'buscar.no']
				},
				{
					titulo: 'Una división que no basta', texto: 'Al dividir, las claves caen todas en el mismo lado. Hay que mirar un bit más.', parametros: { capacidad: 2 },
					preparar: insertar(4, 8, 5), mostrar: insertar(16), muestra: ['repartir.ninguna', 'llena.otraVez', 'repartir', 'insertar.ahoraSi']
				},
				{
					titulo: 'Tres claves y 16 entradas', texto: 'Todas acaban en 100, y para separarlas el directorio se duplica tres veces. 36 coincide además en el cuarto bit con 4 y 20, y ya no cabe.', parametros: { capacidad: 2 },
					mostrar: [cargar(4, 12, 20), ...insertar(36)], muestra: ['cargar.duplica', 'cargar.fin', 'insertar.tope']
				},
				{
					titulo: 'Juntar y encoger', texto: 'Al salir 10, su cubeta se queda vacía, pero no se puede juntar con nadie. Al salir 20 sí, y el directorio vuelve a la mitad.',
					preparar: [CLASICO, ...insertar(20), ...eliminar(4, 12)], mostrar: eliminar(10, 20), muestra: ['juntar.no', 'juntar.senala', 'juntar.libera', 'reducir.sobra', 'reducir']
				}
			],
			retos: [
				{
					titulo: 'Divide sin duplicar', texto: 'Con una sola clave, haz que una cubeta se divida y que el directorio se quede como está.', parametros: { capacidad: 3 }, preparar: insertar(2, 6, 10, 14, 1, 3, 5), limite: 1,
					pista: 'Busca una cubeta llena a la que señale más de una entrada.', solucion: insertar(7), logrado: ({ claves }) => claves.includes('llena.dividir') && !claves.includes('duplicar')
				},
				{
					titulo: 'El directorio más grande con menos claves', texto: 'Consigue un directorio de 16 entradas con solo tres inserciones.', parametros: { capacidad: 2 }, limite: 3,
					pista: 'Las tres claves tienen que acabar en los mismos tres bits. Sumar 8 no los cambia.', solucion: insertar(3, 11, 19), logrado: ({ modelo }) => modelo.global === 4
				}
			],
			casosLimite: [
				[buscar(0), ...eliminar(0), ...insertar(0, 0, 127), ...eliminar(0, 127), ['vaciar', {}]],
				{ parametros: { capacidad: 2 }, acciones: [cargar(0, 16, 16, 32, 48, 8, 7), ...insertar(64), ...eliminar(0, 16, 8, 7)] },
				{ parametros: { capacidad: 2 }, acciones: [...insertar(6, 14, 2, 10, 30), ...eliminar(2, 10), ...insertar(1, 3, 5, 7), ...eliminar(6, 14, 30, 1, 3, 5, 7)] },
				{ parametros: { capacidad: 2 }, acciones: [...insertar(4, 12, 20), ...eliminar(4, 20, 12)] },
				[cargar(32, 44, 36, 9, 25, 5, 14, 18, 10, 30, 31, 35, 7, 11, 43, 37, 29, 22, 66, 34, 50), ...insertar(2), ...eliminar(32, 9, 14, 31)],
				{ parametros: { capacidad: 3 }, acciones: [cargar(1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23), ...insertar(0, 2, 4, 6, 8)] }
			]
		}
	}
});
