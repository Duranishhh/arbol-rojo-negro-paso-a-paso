import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { MudanzaDeGolpe, MudanzaPocoAPoco } from './modelo.js';
import { dibujar, dibujarSoloTablas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const buscar = (...claves) => claves.map(clave => ['buscar', { clave }]);
const eliminar = (...claves) => claves.map(clave => ['eliminar', { clave }]);
const cargar = (...claves) => ['cargar', { claves }];

const CLAVE = { min: 0, max: 999 };
const guardada = presente(m => m.claves(), { nombre: 'clave', titulo: 'Clave', ...CLAVE });
const DOCE = [13, 6, 9, 20, 35, 18, 27, 40, 7, 62, 17, 44];

const comun = {
	dibujar,
	vistas: { completa: { titulo: 'Tablas y gráfica', dibujar }, tablas: { titulo: 'Solo las tablas', dibujar: dibujarSoloTablas } },
	vistaMovil: 'tablas',
	parametros: { umbral: { titulo: 'Umbral del factor de carga', opciones: [[50, '0,5'], [75, '0,75'], [100, '1']], inicial: 75 } },
	operaciones: {
		insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', CLAVE)] },
		buscar: { titulo: 'Buscar', campos: [guardada] },
		eliminar: { titulo: 'Eliminar', campos: [guardada], frecuencia: 8 },
		cargar: { titulo: 'Insertar varias', campos: [lista('claves', 'Claves', CLAVE)], ayuda: 'Añade varias claves, con un solo paso por clave.', frecuencia: 1 },
		vaciar: { titulo: 'Vaciar' }
	}
};

/** Las claves que no están en la cubeta que les toca en su tabla. */
const descolocadas = m => m.tablas().flatMap(t => t.cubetas.flatMap((c, i) => c.filter(d => d.v % t.cubetas.length !== i)));
const reglas = [
	{ texto: 'Cada clave está en la cubeta que indica su resto.', revisar: m => descolocadas(m).length === 0 || descolocadas(m) },
	{
		texto: 'Ninguna clave se pierde ni se repite.',
		revisar: m => m.claves().length === m.tamano && new Set(m.claves()).size === m.tamano
	}
];

const vaciadas = m => (m.siguiente === null ? [] : m.vieja.cubetas.slice(0, m.siguiente).flat());

const casosLimite = [
	[...buscar(5), ...eliminar(5), ...insertar(5), ...eliminar(5), ...insertar(5, 5, 0, 999), ['vaciar', {}]],
	[...insertar(...DOCE), ...insertar(13, 100), ...buscar(100), cargar(13, 100), ...eliminar(...DOCE), ...eliminar(13)],
	[...insertar(1, 17, 33, 49, 65), ...buscar(1), ...insertar(81), cargar(97, 2), ...insertar(113, 129, 145, 161)],
	{ parametros: { umbral: 50 }, acciones: [...insertar(...DOCE), ...eliminar(...DOCE)] },
	{ parametros: { umbral: 100 }, acciones: [...insertar(...DOCE), cargar(1, 2, 3, 4, 5, 8), ...eliminar(...DOCE)] },
	{ parametros: { umbral: 50 }, acciones: [...insertar(13, 10, 20, 30, 7), ...buscar(1, 2), ...eliminar(13, 10, 20, 30, 7)] }
];

const ESTADOS = ['activo', 'nuevo', 'encontrado', 'borrar', 'descartado', 'error'];
const ACTIVO = 'Lo que se calcula o se coloca ahora';

export default definir({
	id: 'redispersion',
	textos,
	guia,
	estados: [...ESTADOS, 'frontera'],
	comun,
	variantes: {
		deGolpe: {
			titulo: 'De golpe',
			resumen: 'Al pasar del umbral, se mudan todas las claves en la misma operación.',
			modelo: MudanzaDeGolpe,
			reglas: [...reglas, { texto: 'Al terminar, el factor de carga no pasa del umbral.', revisar: m => m.carga() <= m.umbral }],
			estados: ESTADOS,
			leyenda: { activo: ACTIVO, error: 'Pasa del umbral' },
			costes: [
				{ operacion: 'Insertar', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'La que provoca la mudanza mueve todas las claves. Como la tabla se duplica, eso ocurre cada vez menos.' },
				{ operacion: 'Buscar', mejor: '1', medio: '1', peor: 'n', porque: 'El umbral mantiene cortas las cadenas, de media. En el peor caso, todas las claves dan el mismo resto.' },
				{ operacion: 'Eliminar', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'También puede provocar una mudanza, a una tabla más pequeña.' }
			],
			memoria: 'las cubetas, más un enlace por clave. Durante la mudanza hay dos tablas a la vez.',
			escenarios: [
				{
					titulo: 'La tabla se queda pequeña', texto: 'Con la cuarta clave se pasa del umbral. Unas claves conservan su número de cubeta y otras no.', preparar: insertar(13, 10, 9),
					mostrar: insertar(20), muestra: ['carga.pasa', 'nueva.grande', 'mover.sigue', 'mover.cambia', 'mudanza.fin']
				},
				{
					titulo: 'Doce altas seguidas', texto: 'En la gráfica se ven los picos: casi todas las altas son baratas, y dos lo pagan todo.',
					mostrar: [cargar(...DOCE)], muestra: ['cargar.entra', 'cargar.crece', 'cargar.fin']
				},
				{
					titulo: 'Se deshace un atasco', texto: '3, 11 y 19 comparten cubeta. Con el doble de cubetas, 11 se separa de las otras dos.', preparar: insertar(3, 11, 19, 8, 1, 12),
					mostrar: insertar(14), muestra: ['insertar.vacia', 'carga.pasa', 'mover.sigue', 'mover.cambia']
				},
				{
					titulo: 'Borrar hasta encoger', texto: 'La primera baja no cambia la tabla. Con la segunda ya sobra casi toda.', preparar: [...insertar(13, 10, 9, 20), ...eliminar(13)],
					mostrar: eliminar(10, 9), muestra: ['carga.aguanta', 'carga.baja', 'nueva.pequena', 'mover.junta', 'mudanza.fin']
				},
				{
					titulo: 'Justo en el umbral', texto: 'Con la tercera clave, el factor de carga vale exactamente lo mismo que el umbral.', preparar: insertar(5, 18),
					mostrar: insertar(11), muestra: ['carga.justa']
				},
				{
					titulo: 'Entrar y salir junto al umbral', texto: 'La cuarta clave hizo crecer la tabla. Si se quita y se vuelve a poner, no hay más mudanzas.', preparar: insertar(13, 10, 9, 20),
					mostrar: [...eliminar(20), ...insertar(20)], muestra: ['carga.aguanta', 'carga.bien']
				}
			],
			retos: [
				{
					titulo: 'Que cambien las cuatro', texto: 'Con cuatro inserciones, provoca una mudanza en la que ninguna clave conserve su número de cubeta.', limite: 4,
					pista: 'Al pasar de 4 a 8 cubetas cambian las que dan resto 4 o más al dividir entre 8.', solucion: insertar(4, 5, 14, 7),
					logrado: ({ claves }) => claves.filter(c => c === 'mover.cambia').length === 4 && !claves.includes('mover.sigue')
				},
				{
					titulo: 'De vuelta a cuatro cubetas', texto: 'Consigue que la tabla encoja.', preparar: insertar(13, 10, 9, 20), limite: 3,
					pista: 'Tiene que quedar una sola clave.', solucion: eliminar(13, 10, 9), logrado: ({ modelo }) => modelo.tabla.cubetas.length === 4
				}
			],
			casosLimite
		},
		incremental: {
			titulo: 'Poco a poco',
			resumen: 'Conviven dos tablas, y cada operación vacía una cubeta de la vieja.',
			modelo: MudanzaPocoAPoco,
			reglas: [
				...reglas,
				{ texto: 'Si no hay una mudanza a medias, el factor de carga no pasa del umbral.', revisar: m => Boolean(m.vieja) || m.carga() <= m.umbral },
				{ texto: 'En la vieja, las cubetas anteriores a «toca» están vacías.', revisar: m => vaciadas(m).length === 0 || vaciadas(m) }
			],
			leyenda: { activo: ACTIVO, frontera: 'Toca vaciarla', error: 'Pasa del umbral' },
			costes: [
				{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'n', porque: 'Ninguna operación muda más de una cubeta. El peor caso es que todas las claves hayan caído en la misma.' },
				{ operacion: 'Buscar', mejor: '1', medio: '1', peor: 'n', porque: 'Durante una mudanza se miran dos cubetas en vez de una.' },
				{ operacion: 'Eliminar', mejor: '1', medio: '1', peor: 'n' }
			],
			memoria: 'las cubetas, más un enlace por clave. Las dos tablas conviven durante muchas operaciones, no solo en una.',
			escenarios: [
				{
					titulo: 'Una cubeta por operación', texto: 'La cuarta clave abre una tabla nueva, pero aún no se muda ninguna. Empieza a pagar la operación siguiente.', preparar: insertar(13, 10, 9),
					mostrar: [...insertar(20), ...insertar(30)], muestra: ['nueva.poco', 'turno', 'mover.cambia', 'turno.fin', 'insertar.nueva']
				},
				{
					titulo: 'Buscar con dos tablas', texto: '9 aún está en la vieja; para encontrar 20 hay que mirar en las dos.', preparar: insertar(13, 10, 9, 20),
					mostrar: buscar(9, 20), muestra: ['buscar.siVieja', 'mirar.vieja', 'calculo.nueva', 'buscar.si']
				},
				{
					titulo: 'Doce altas seguidas', texto: 'Las mismas claves que en «De golpe», pero sin picos altos: el trabajo se reparte.',
					mostrar: [cargar(...DOCE)], muestra: ['cargar.empieza', 'cargar.mudando', 'cargar.fin']
				},
				{
					titulo: 'La última cubeta', texto: 'Cuando la vieja se queda sin claves, desaparece.', preparar: [...insertar(13, 10, 9, 20), ...buscar(9, 20)],
					mostrar: insertar(7), muestra: ['turno', 'mover.sigue', 'mudanza.fin']
				},
				{
					titulo: 'Demasiado llena a media mudanza', texto: 'Con el umbral en 0,5 se pasa antes de haber terminado. Toca esperar.', parametros: { umbral: 50 }, preparar: insertar(13, 10, 20, 30),
					mostrar: insertar(7), muestra: ['insertar.nueva', 'carga.mudando']
				},
				{
					titulo: 'Encoger poco a poco', texto: 'También sirve para hacerse más pequeña.', preparar: [...insertar(13, 10, 9, 20), ...buscar(9, 20, 10), ...eliminar(13, 10)],
					mostrar: [...eliminar(9), ...buscar(20)], muestra: ['carga.baja', 'nueva.pequena', 'turno', 'mover.junta', 'mudanza.fin']
				}
			],
			retos: [
				{
					titulo: 'Sin salir de la vieja', texto: 'Hay una mudanza recién empezada. Busca una clave que se encuentre en la tabla vieja.', preparar: insertar(13, 10, 9, 20), limite: 1,
					pista: 'Antes de buscar se vacía la primera cubeta que tenga claves.', solucion: buscar(13), logrado: ({ claves }) => claves.includes('buscar.siVieja')
				},
				{
					titulo: 'Acaba antes de tiempo', texto: 'Quedan tres cubetas por vaciar. Termina la mudanza con solo dos operaciones.', preparar: insertar(13, 10, 9, 20), limite: 2,
					pista: 'Una cubeta también se vacía si se borran sus claves.', solucion: [...eliminar(10), ...buscar(13)], logrado: ({ modelo }) => modelo.vieja === null
				}
			],
			casosLimite
		}
	}
});
