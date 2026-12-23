import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { HashLineal, LIMITE } from './modelo.js';
import { dibujar, dibujarTumbada } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const eliminar = (...claves) => claves.map(clave => ['eliminar', { clave }]);
const buscar = clave => ['buscar', { clave }];
const cargar = (...claves) => ['cargar', { claves }];

const seguidas = (desde, cuantas) => Array.from({ length: cuantas }, (_, i) => desde + i);

/** El ejemplo de siempre en los libros de bases de datos: cuatro cubetas y dos llenas. */
const CLASICO = cargar(32, 44, 36, 9, 25, 5, 14, 18, 10, 30, 31, 35, 7, 11);

const CLAVE = { min: 0, max: 999 };
const guardada = presente(m => m.valores(), { nombre: 'clave', titulo: 'Clave', ...CLAVE });

/** true, o la lista de los que incumplen. */
const ninguno = mal => mal.length === 0 || mal;

export default definir({
	id: 'hash-lineal',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'borrar', 'descartado', 'error'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Las cubetas se dividen por turno, y las que se llenan antes esperan con páginas colgadas.',
			modelo: HashLineal,
			dibujar,
			vistas: { columnas: { titulo: 'Cubetas en columnas', dibujar }, filas: { titulo: 'Cubetas en filas', dibujar: dibujarTumbada } },
			vistaMovil: 'filas',
			parametros: {
				cubetas: { titulo: 'Cubetas', min: 2, max: 4, inicial: 4 },
				capacidad: { titulo: 'Claves por cubeta', min: 2, max: 4, inicial: 4 },
				disparo: { titulo: 'Crece', opciones: [['desborda', 'al colgar una página'], ['ocupacion', `al pasar del ${LIMITE} %`]], inicial: 'desborda' }
			},
			contadores: { lecturas: 'Páginas leídas', movimientos: 'Claves movidas', reservas: 'Páginas colgadas', fusiones: 'Cubetas quitadas' },
			leyenda: { activo: 'Lo que se usa o cambia', descartado: 'No está aquí', error: 'No admite más' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', CLAVE)] },
				buscar: { titulo: 'Buscar', campos: [guardada] },
				eliminar: { titulo: 'Eliminar', campos: [guardada], frecuencia: 6 },
				cargar: { titulo: 'Insertar varias', campos: [lista('claves', 'Claves', { ...CLAVE, maximo: 24 })], frecuencia: 1, ayuda: 'Una detrás de otra, con un solo paso por clave.' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: 'Cada clave está en la cubeta a la que lleva su cuenta.', revisar: m => ninguno(m.cubetas.flatMap((_, i) => m.clavesDe(i).filter(d => m.cubetaDe(d.v) !== i))) },
				{ texto: 'Hay tantas cubetas como al empezar la ronda, más una por cada una ya dividida.', revisar: m => m.cubetas.length === m.inicio + m.turno },
				{ texto: 'De una cubeta solo cuelgan páginas si ella está llena.', revisar: m => ninguno(m.cubetas.filter(p => p.sig && p.claves.length < m.capacidad)) }
			],
			escenarios: [
				{
					titulo: 'Se llena una y se divide otra', texto: '43 desborda la cubeta 3, pero el turno lo tiene la 0. Es el ejemplo clásico de los libros.',
					preparar: [CLASICO], mostrar: insertar(43), muestra: ['insertar.cuelga', 'turno.desborda', 'dividir.crear', 'repartir', 'turno.avanza']
				},
				{
					titulo: 'Una cuenta o dos', texto: '44 cae en una cubeta ya dividida, así que hay que repetir la cuenta. A 43 le basta con una, pero está en una página colgada.',
					preparar: [CLASICO, ...insertar(43)], mostrar: [buscar(44), buscar(43)], muestra: ['cuenta.noBasta', 'cuenta.doble', 'buscar.si', 'cuenta.basta', 'buscar.sigue']
				},
				{
					titulo: 'El final de la ronda', texto: 'Al dividir la última que faltaba, la 3 reparte también lo que le cuelga y el turno vuelve a empezar.',
					preparar: [CLASICO, cargar(43, 37, 29, 22, 66, 34)], mostrar: insertar(50), muestra: ['cuenta.doble', 'dividir.crearColgadas', 'liberar.una', 'ronda.nueva']
				},
				{
					titulo: 'Esperar el turno desbordada', texto: 'Todas las claves nuevas caen en la cubeta 3. Las divisiones pasan primero por las demás, que no tienen casi nada.', parametros: { capacidad: 2 },
					preparar: insertar(8, 5, 3, 7, 11, 15), mostrar: insertar(19), muestra: ['insertar.cuelga', 'turno.desborda', 'repartir.todas']
				},
				{
					titulo: 'Crecer antes de desbordarse', texto: `Aquí no hace falta que se desborde ninguna: se divide en cuanto la ocupación pasa del ${LIMITE} %. Es lo que suelen hacer las bases de datos.`, parametros: { capacidad: 3, disparo: 'ocupacion' },
					preparar: insertar(4, 8, 13, 21, 2, 10, 7, 15, 9), mostrar: insertar(6), muestra: ['turno.ocupacion', 'dividir.crear', 'turno.avanza']
				},
				{
					titulo: 'La tabla encoge', texto: 'Si la última cubeta se queda vacía, se quita. Es una división al revés: el turno retrocede.',
					preparar: [CLASICO, ...insertar(43), ...eliminar(36)], mostrar: eliminar(7, 44), muestra: ['eliminar.tapaColgada', 'liberar.una', 'encoger.sobra', 'encoger']
				}
			],
			retos: [
				{
					titulo: 'Que se divida la que se desborda', texto: 'Con una sola clave, haz que la cubeta que se desborda sea justo la que tiene el turno.', parametros: { capacidad: 2 }, preparar: insertar(4, 8, 1, 5, 2, 10, 3), limite: 1,
					pista: 'Mira qué cubeta tiene el turno y qué resto hace falta para caer en ella.', solucion: insertar(12), logrado: ({ claves }) => claves.includes('turno.desborda.misma')
				},
				{
					titulo: 'Una ronda entera', texto: 'Empezando con dos cubetas vacías, llega a la segunda ronda con seis claves o menos.', parametros: { cubetas: 2, capacidad: 2 }, limite: 6,
					pista: 'Hacen falta dos divisiones, y cada una se dispara al colgar una página. Procura que todas caigan en la misma cubeta.', solucion: insertar(1, 3, 5, 7, 9), logrado: ({ modelo }) => modelo.ronda === 2
				}
			],
			casosLimite: [
				[buscar(0), ...eliminar(0), ...insertar(0, 0, 999), ...eliminar(0, 999), ...insertar(1, 5, 9), ...eliminar(1), ['vaciar', {}]],
				{ parametros: { cubetas: 2, capacidad: 2 }, acciones: [...insertar(...seguidas(0, 30).map(k => 3 * k)), cargar(1, 2, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17)] },
				{ parametros: { cubetas: 4, capacidad: 2 }, acciones: [...insertar(3, 7, 11, 15, 19, 23, 27, 31), cargar(64, 128, 192, 256, 320, 384, 448, 512, 576), ...insertar(640, 704), buscar(320), buscar(1), ...eliminar(3, 7, 11, 15, 19, 23, 27, 31)] },
				{ parametros: { cubetas: 2, capacidad: 2 }, acciones: [cargar(64, 128, 192, 256, 320, 384, 448, 512), ...insertar(576), buscar(960), cargar(640, 704, 64)] },
				{ parametros: { cubetas: 2, capacidad: 2, disparo: 'ocupacion' }, acciones: insertar(0, 1, 3, 2) },
				{ parametros: { cubetas: 2, capacidad: 2 }, acciones: insertar(1, 3, 7, 11, 15) },
				{ parametros: { capacidad: 2, disparo: 'ocupacion' }, acciones: [cargar(...seguidas(0, 24)), ...insertar(...seguidas(24, 6)), ...eliminar(...seguidas(0, 12))] },
				{ parametros: { cubetas: 3, capacidad: 2, disparo: 'ocupacion' }, acciones: [cargar(3, 6, 9, 12, 1, 2, 4, 5, 7, 8), ...insertar(15, 18, 21), ...eliminar(1, 2, 4, 5, 7, 8, 9, 12, 3, 6)] }
			]
		}
	}
});
