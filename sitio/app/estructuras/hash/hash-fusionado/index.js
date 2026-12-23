import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { HashFusionado } from './modelo.js';
import { dibujar } from './dibujo.js';
import { dibujarVertical } from './dibujo-vertical.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const cargar = (...claves) => ['cargar', { claves }];
const buscar = clave => ['buscar', { clave }];
const eliminar = clave => ['eliminar', { clave }];

const CLAVE = { min: 0, max: 999 };
const guardada = presente(m => m.claves.map(d => d.v), { nombre: 'clave', titulo: 'Clave', ...CLAVE });

/** El mismo lote en las dos variantes: sin sótano hay una fusión y con él, ninguna. */
const LOTE = [33, 32, 71, 40, 60, 84, 89, 19];

const operaciones = {
	insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', CLAVE)], ayuda: 'Si su casilla está ocupada, se engancha al final de la cadena' },
	buscar: { titulo: 'Buscar', campos: [guardada], ayuda: 'Sigue los enlaces desde la casilla natural' },
	eliminar: { titulo: 'Eliminar', campos: [guardada], ayuda: 'Saca la clave y rehace el resto de su cadena' },
	cargar: { titulo: 'Insertar varias', campos: [lista('claves', 'Claves', { ...CLAVE, maximo: 10 })], frecuencia: 2, ayuda: 'Una detrás de otra. Al final se compara con el sondeo lineal' },
	vaciar: { titulo: 'Vaciar' }
};

const reglas = [
	{
		texto: 'Desde la casilla natural de cada clave, siguiendo los enlaces, se llega a ella.',
		revisar: m => {
			const perdidas = m.claves.filter(dato => m.caminoDe(dato) === null);
			return perdidas.length === 0 || perdidas;
		}
	},
	{
		texto: 'Todas las cadenas acaban en nulo: ninguna da vueltas.',
		revisar: m => {
			const sinFin = m.casillas.flatMap(({ clave }, i) => (clave && m.casillas[m.cadenaDesde(i).at(-1)].sig !== null ? [`sig[${i}]`] : []));
			return sinFin.length === 0 || sinFin;
		}
	},
	{
		texto: 'Después del puntero libre, todas las casillas están ocupadas.',
		revisar: m => {
			const vacias = m.casillas.flatMap(({ clave }, i) => (i > m.libre && !clave ? [`t[${i}]`] : []));
			return vacias.length === 0 || vacias;
		}
	}
];

const comun = {
	modelo: HashFusionado,
	dibujar,
	vistas: { tumbada: { titulo: 'Tumbada', dibujar }, vertical: { titulo: 'De pie', dibujar: dibujarVertical } },
	vistaMovil: 'vertical',
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado', 'error'],
	leyenda: { comparando: 'La clave que se mira', descartado: 'Se queda fuera', error: 'Hueco que corta la cadena' },
	contadores: { sondeos: 'Casillas miradas' },
	ajustes: { naturales: { titulo: 'Ver casillas naturales', inicial: false } },
	operaciones,
	reglas
};

const costes = porque => [
	{ operacion: 'Buscar', mejor: '1', medio: '1', peor: 'n', porque },
	{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'n', porque: 'Hay que recorrer la cadena para comprobar que la clave no esté. Mientras no se borre, el puntero libre recorre la tabla una sola vez, así que su trabajo se reparte entre todas las claves.' },
	{ operacion: 'Eliminar', mejor: '1', medio: '1', peor: 'n²', porque: 'Las que van detrás vuelven a entrar, y cada una recorre la cadena. Si todas están en la misma, el trabajo se multiplica.' }
];

const casosLimite = [
	[buscar(3), eliminar(3), ...insertar(3, 3), eliminar(3), ['vaciar', {}]],
	[...insertar(...Array.from({ length: 14 }, (_, i) => i * 10 + 7)), buscar(998), eliminar(7), ...insertar(500, 501), eliminar(47), ['vaciar', {}]],
	[cargar(1, 1, 11, 21, 9, 8, 7, 5, 4, 3), cargar(15, 25, 35, 45, 55, 65), eliminar(11), eliminar(9)],
	[...insertar(13, 23, 33, 43, 53, 49, 49, 59, 48), eliminar(49), cargar(48)]
];

const sinSotano = {
	titulo: 'Sin sótano',
	resumen: 'Todas las casillas entran en la cuenta. Las cadenas pueden mezclarse.',
	parametros: { casillas: { titulo: 'Casillas', min: 7, max: 13, inicial: 10 } },
	costes: costes('Con la tabla medio llena bastan una o dos casillas. En el peor caso todas las claves están en la misma cadena.'),
	escenarios: [
		{
			titulo: 'Dos cadenas que se funden', texto: '23 choca y se lleva la 9. Cuando llega 49, que es de la 9, se la encuentra ocupada.', preparar: insertar(13, 41, 65),
			mostrar: insertar(23, 49), muestra: ['choque.fin', 'libre.retrocede', 'insertar.enlaza', 'fusion', 'fundida']
		},
		{
			titulo: 'Buscar por los enlaces', texto: 'La primera aparece siguiendo los enlaces. La segunda no está, y la tercera se descarta al momento.', preparar: insertar(13, 41, 65, 23, 33, 14),
			mostrar: [buscar(33), buscar(49), buscar(70)], muestra: ['buscar.sigue', 'buscar.si', 'buscar.ajena', 'buscar.no', 'buscar.vacia']
		},
		{
			titulo: 'Eliminar rompe la cadena', texto: 'Detrás de 23 van dos claves más. Una de ellas acaba por fin en su casilla natural.', preparar: insertar(13, 41, 23, 49, 33),
			mostrar: [eliminar(23)], muestra: ['eliminar.corta', 'eliminar.salen', 'eliminar.libre', 'entra.directa', 'entra.enlazada']
		},
		{
			titulo: 'La última y una que está sola', texto: 'Los dos borrados fáciles: nadie más tiene que moverse.', preparar: insertar(13, 41, 23, 33),
			mostrar: [eliminar(33), eliminar(41)], muestra: ['eliminar.ultima', 'eliminar.sola']
		},
		{
			titulo: 'Ocho claves de una vez', texto: 'Al final se compara con lo que costaría encontrarlas con sondeo lineal.',
			mostrar: [cargar(...LOTE)], muestra: ['entra.directa', 'entra.enlazada', 'entra.fundida', 'cargar.fin']
		}
	],
	retos: [
		{
			titulo: 'Provoca una fusión', texto: 'Con dos claves, haz que se unan dos cadenas de casillas naturales distintas.', preparar: insertar(12, 34), limite: 2,
			pista: 'Primero hace falta una colisión. Fíjate en qué casilla acaba la clave que choca: esa es la casilla natural de otras.', solucion: insertar(22, 19),
			logrado: ({ claves }) => claves.some(c => c === 'fundida' || c === 'entra.fundida')
		},
		{
			titulo: 'Una cadena de cuatro', texto: 'Con dos claves más, consigue que haya que mirar cuatro casillas para encontrar una de ellas.', preparar: insertar(12, 22), limite: 2,
			pista: 'No hace falta que las cuatro tengan la misma casilla natural, pero así es más fácil.', solucion: insertar(32, 42),
			logrado: ({ modelo }) => modelo.claves.length <= 4 && modelo.claves.some(dato => modelo.caminoDe(dato).length === 4)
		}
	],
	casosLimite
};

const conSotano = {
	titulo: 'Con sótano',
	resumen: 'Unas casillas del final se reservan para las claves que chocan.',
	parametros: {
		casillas: { titulo: 'Zona principal', min: 7, max: 11, inicial: 10 },
		sotano: { titulo: 'Sótano', min: 1, max: 4, inicial: 3 }
	},
	costes: costes('Mientras quede sitio en el sótano, las cadenas no se mezclan y son más cortas. En el peor caso todas las claves están en la misma.'),
	escenarios: [
		{
			titulo: 'Las mismas claves, sin fusión', texto: '23 vuelve a chocar, pero se va al sótano. La 9 queda libre para 49.', preparar: insertar(13, 41, 65),
			mostrar: insertar(23, 49), muestra: ['choque.fin', 'libre.sotano', 'insertar.enlaza', 'insertar.directa']
		},
		{
			titulo: 'Cuando el sótano se llena', texto: 'La cuarta colisión ya no cabe abajo. A partir de ahí vuelve a haber fusiones.', preparar: insertar(13, 23, 41, 51, 33),
			mostrar: insertar(61, 49), muestra: ['choque.sigue', 'libre.sale', 'fusion', 'fundida']
		},
		{
			titulo: 'Buscar bajando al sótano', texto: 'Primero la casilla natural y después, siguiendo los enlaces, las del sótano.', preparar: insertar(13, 41, 23, 51, 33, 65),
			mostrar: [buscar(33), buscar(43)], muestra: ['buscar.sigue', 'buscar.si', 'buscar.no']
		},
		{
			titulo: 'Eliminar la primera de la cadena', texto: 'Una de las dos del sótano sube a la casilla natural, y la otra vuelve a engancharse.', preparar: insertar(13, 41, 23, 33),
			mostrar: [eliminar(13)], muestra: ['eliminar.corta', 'eliminar.salen', 'entra.directa', 'entra.enlazada']
		},
		{
			titulo: 'Ocho claves de una vez', texto: 'El mismo lote que sin sótano. Compara las casillas que habría que mirar.',
			mostrar: [cargar(...LOTE)], muestra: ['entra.directa', 'entra.enlazada', 'cargar.fin']
		}
	],
	retos: [
		{
			titulo: 'Llena el sótano', texto: 'Haz que el puntero libre salga del sótano.', preparar: insertar(12, 34, 56), limite: 4,
			pista: 'En el sótano caben tres claves. Hacen falta cuatro colisiones.', solucion: insertar(22, 32, 44, 54), logrado: ({ modelo }) => modelo.libre < modelo.principal
		}
	],
	casosLimite: [...casosLimite, { parametros: { casillas: 7, sotano: 1 }, acciones: [cargar(7, 14, 21, 6, 5), ...insertar(13, 0, 28, 35), eliminar(7), eliminar(0)] }]
};

export default definir({ id: 'hash-fusionado', textos, guia, comun, variantes: { sinSotano, conSotano } });
