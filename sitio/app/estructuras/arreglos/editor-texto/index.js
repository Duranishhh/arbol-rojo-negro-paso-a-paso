import { definir, numero, posicion } from '../../../nucleo/definir.js';
import { BuferDeHueco } from './modelo-hueco.js';
import { TablaDePiezas, MAX_ANADIDO } from './modelo-piezas.js';
import { dibujarHueco, dibujarHuecoEstrecho } from './dibujo-hueco.js';
import { dibujarPiezas, dibujarPiezasEstrecho } from './dibujo-piezas.js';
import { campoTexto, campoDocumento, leer } from './escritura.js';
import textos from './textos.js';
import guia from './guia.js';

// En los ejemplos, «_» es un espacio.
const escribir = valor => ['escribir', { valor }];
const mover = hasta => ['mover', { posicion: hasta }];
const leerLa = letra => ['leer', { posicion: letra }];
const abrir = documento => ['abrir', { documento }];
const borrar = cuantas => ['borrar', { cuantas }];
const [atras, suprimir, vaciar, deshacer] = [['borrar', {}], ['suprimir', {}], ['vaciar', {}], ['deshacer', {}]];
const teclear = (...teclas) => teclas.map(escribir);

const AYUDA_ESCRIBIR = 'Escribe donde está el cursor. Para un espacio al principio o al final, pon _';
const moverYLeer = {
	mover: { titulo: 'Mover el cursor', campos: [posicion(m => m.largo)], ayuda: 'La posición es el número de letras que quedan antes del cursor' },
	leer: { titulo: 'Leer una posición', campos: [posicion(m => m.largo - 1)], ayuda: 'Busca en qué casilla está la letra de esa posición', frecuencia: 3 }
};
const dice = (m, texto) => leer(m.letras) === texto;

// ---- Búfer de hueco ---------------------------------------------------------------

const hueco = {
	titulo: 'Búfer de hueco',
	resumen: 'Un arreglo con las casillas libres justo donde se escribe.',
	modelo: BuferDeHueco,
	dibujar: dibujarHueco,
	vistas: { ancha: { titulo: 'En una fila', dibujar: dibujarHueco }, estrecha: { titulo: 'En varias filas', dibujar: dibujarHuecoEstrecho } },
	vistaMovil: 'estrecha',
	parametros: { capacidad: { titulo: 'Casillas al empezar', opciones: [[6, '6'], [12, '12'], [24, '24']], inicial: 12 } },
	ajustes: { restos: { titulo: 'Ver los restos del hueco', inicial: false } },
	contadores: { copias: 'Cambios de casilla' },
	estados: ['activo', 'nuevo', 'borrar', 'frontera', 'encontrado'],
	leyenda: { activo: 'El cursor y las letras que cambian de casilla', nuevo: 'Recién escrita', borrar: 'Casilla que pasa al hueco', frontera: 'Por escribir', encontrado: 'La letra buscada' },
	operaciones: {
		escribir: { titulo: 'Escribir', principal: true, campos: [campoTexto], ayuda: AYUDA_ESCRIBIR },
		borrar: { titulo: 'Borrar', frecuencia: 5, ayuda: 'Borra la letra de antes del cursor' },
		suprimir: { titulo: 'Suprimir', ayuda: 'Borra la letra de después del cursor' },
		...moverYLeer,
		vaciar: { titulo: 'Vaciar', ayuda: 'Empieza un documento en blanco' }
	},
	reglas: [
		{ texto: 'El hueco empieza justo donde está el cursor.', revisar: m => m.inicio === m.cursor || ['cursor'] },
		{
			texto: 'Todas las casillas libres están juntas: fuera del hueco no hay ninguna.',
			revisar: m => {
				const mal = m.arreglo.casillas.flatMap((letra, i) => (letra || (i >= m.inicio && i < m.fin) ? [] : [`${m.arreglo.id}[${i}]`]));
				return mal.length === 0 || mal;
			}
		}
	],
	costes: [
		{ operacion: 'Escribir una letra en el cursor', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Casi siempre es llenar una casilla. Si el hueco se ha agotado, hay que copiar todo en un arreglo mayor.' },
		{ operacion: 'Borrar una letra junto al cursor', medio: '1', peor: '1', porque: 'Su casilla pasa a ser del hueco.' },
		{ operacion: 'Mover el cursor', mejor: '1', medio: 'n', peor: 'n', porque: 'Una copia por cada letra que se salta. Un paso con la flecha cuesta 1; ir del final al principio, todo el texto.' },
		{ operacion: 'Leer una posición', medio: '1', peor: '1', porque: 'Como mucho, hay que sumar el tamaño del hueco.' }
	],
	memoria: 'una casilla por letra, más las del hueco. Al agrandarlo hay por un momento dos arreglos.',
	escenarios: [
		{
			titulo: 'Escribir en mitad de una frase', texto: 'Las casillas libres forman un hueco que acompaña al cursor. Llevarlo cuesta; después, escribir ya no mueve nada.', parametros: { capacidad: 24 },
			preparar: [escribir('el_gato_duerme')], mostrar: [mover(7), escribir('_no')], muestra: ['hueco.mover.cursor', 'hueco.mover.alFinal', 'hueco.mover.resto', 'hueco.escribir.medio', 'hueco.escribir.resto']
		},
		{
			titulo: 'El hueco se acaba', texto: 'Quedan dos casillas libres y hay que escribir siete letras: la coma y el espacio también cuentan.',
			preparar: [escribir('hola_mundo'), mover(4)], mostrar: [escribir(',_lindo')], muestra: ['hueco.crecer.lleno', 'hueco.crecer.antes', 'hueco.crecer.despues', 'hueco.crecer.cambia', 'hueco.escribir.sigue']
		},
		{
			titulo: 'Corregir una errata', texto: 'Borrar no limpia la casilla: la «m» sigue escrita hasta que la «n» la pisa.', ajustes: { restos: true },
			preparar: [escribir('hola_mumdo')], mostrar: [mover(8), atras, escribir('n')], muestra: ['hueco.borrar.atras', 'hueco.escribir.medio']
		},
		{
			titulo: 'Una sola letra carísima', texto: 'Falta un signo al principio y el cursor está al final: el peor viaje posible.', parametros: { capacidad: 24 },
			preparar: [escribir('feliz_cumpleaños!')], mostrar: [mover(0), escribir('¡')], muestra: ['hueco.mover.resto', 'hueco.escribir.medio']
		},
		{
			titulo: 'La posición y la casilla', texto: 'Dos letras, una a cada lado del hueco. Solo para una coinciden los números.', parametros: { capacidad: 24 },
			preparar: [escribir('el_gato_duerme'), mover(7)], mostrar: [leerLa(3), leerLa(8)], muestra: ['hueco.leer.antes', 'hueco.leer.despues']
		}
	],
	retos: [
		{
			titulo: 'Dos correcciones', texto: 'Cambia «gata blanca» por «gato blanco» moviendo 7 letras como mucho.', preparar: [escribir('gata_blanca')], limite: 5,
			pista: 'El cursor está al final. ¿Qué «a» te pilla más cerca?', solucion: [atras, escribir('o'), mover(4), atras, escribir('o')],
			logrado: ({ modelo }) => dice(modelo, 'gato blanco') && modelo.copias <= 7
		},
		{
			titulo: 'Un hueco enorme', texto: 'Consigue un hueco de 10 casillas o más sin vaciar el documento.', preparar: [escribir('sol_y_luna')], limite: 2,
			pista: 'Borrando de una en una no llegas. ¿Cuándo aparecen de golpe muchas casillas libres?', solucion: [escribir('_y'), escribir('_a')],
			logrado: ({ modelo, operaciones }) => modelo.libres >= 10 && !operaciones.includes('vaciar')
		}
	],
	casosLimite: [
		[atras, suprimir, mover(0), leerLa(0), escribir('a'), suprimir, atras, atras, vaciar],
		[escribir('abcdefghijkl'), mover(6), mover(6), leerLa(3), leerLa(9), leerLa(12), suprimir, escribir('xy'), mover(0), atras],
		[escribir('abcdefghijkl'), mover(0), escribir('MMMMMMMMMMMM'), mover(24), escribir('z'), suprimir],
		[escribir('_'), escribir('_a_'), mover(2), mover(1), atras]
	]
};

// ---- Tabla de piezas -----------------------------------------------------------------

const enSuBufer = {
	texto: 'Cada pieza tiene al menos una letra y no se sale de su búfer.',
	revisar: m => {
		const mal = m.piezas.filter(p => p.largo < 1 || p.inicio < 0 || p.inicio + p.largo > m.buferes[p.bufer].length);
		return mal.length === 0 || mal;
	}
};

const sinRepetir = {
	texto: 'Ninguna letra de los búferes la leen dos piezas.',
	revisar: m => {
		const mal = m.piezas.filter(p => m.piezas.some(q => q !== p && q.bufer === p.bufer && q.inicio < p.inicio + p.largo && p.inicio < q.inicio + q.largo));
		return mal.length === 0 || mal;
	}
};

const piezas = {
	titulo: 'Tabla de piezas',
	resumen: 'Las letras no se mueven nunca: solo cambia la lista de trozos que hay que leer.',
	modelo: TablaDePiezas,
	dibujar: dibujarPiezas,
	vistas: { ancha: { titulo: 'Tabla al lado', dibujar: dibujarPiezas }, estrecha: { titulo: 'Tabla debajo', dibujar: dibujarPiezasEstrecho } },
	vistaMovil: 'estrecha',
	contadores: { escrituras: 'Letras escritas', piezas: 'Filas de la tabla cambiadas', visitas: 'Piezas miradas' },
	estados: ['activo', 'nuevo', 'borrar', 'comparando', 'encontrado'],
	leyenda: { activo: 'El cursor y las piezas que cambian', nuevo: 'Recién añadido', borrar: 'Se va a borrar', comparando: 'La pieza que miramos', encontrado: 'La letra buscada' },
	operaciones: {
		escribir: { titulo: 'Escribir', principal: true, campos: [campoTexto], ayuda: AYUDA_ESCRIBIR },
		borrar: { titulo: 'Borrar', frecuencia: 7, campos: [numero('cuantas', 'Cuántas letras', { min: 1, max: m => m.cursor, proponer: (m, azar) => azar.entre(1, Math.max(1, Math.min(6, m.cursor))) })], ayuda: 'Borra letras hacia atrás, desde el cursor' },
		deshacer: { titulo: 'Deshacer', ayuda: 'Vuelve a la tabla de antes del último cambio' },
		...moverYLeer,
		abrir: { titulo: 'Abrir otro', campos: [campoDocumento], ayuda: 'Empieza con otro documento, o con uno en blanco', frecuencia: 1 }
	},
	reglas: [
		enSuBufer,
		sinRepetir,
		{ texto: 'El búfer original sigue tal y como se abrió.', revisar: m => leer(m.buferes.original) === m.abierto }
	],
	costes: [
		{ operacion: 'Escribir o borrar, con n piezas', mejor: '1', medio: 'n', peor: 'n', porque: 'Hay que encontrar la pieza donde está el cursor. Con las piezas en un árbol baja a logarítmico. Lo largo que sea el texto da igual.' },
		{ operacion: 'Mover el cursor', medio: '1', peor: '1', porque: 'Solo cambia un número.' },
		{ operacion: 'Leer una posición, con n piezas', mejor: '1', medio: 'n', peor: 'n', porque: 'Se suman los tamaños de las piezas hasta llegar a ella.' },
		{ operacion: 'Deshacer', medio: '1', peor: '1', porque: 'Se cambia una tabla por otra. A cambio, hay que guardar una copia de la tabla antes de cada cambio.' }
	],
	memoria: 'el texto original, todo lo que se ha escrito alguna vez, aunque se borrara, y una fila por cada pieza. Para deshacer, también las tablas anteriores.',
	escenarios: [
		{
			titulo: 'De una pieza a tres', texto: 'Se escribe en mitad de una frase y no se mueve ni una letra.',
			preparar: [abrir('el_gato_duerme'), mover(7)], mostrar: [escribir('_no')], muestra: ['piezas.escribir.guarda', 'piezas.escribir.parte', 'piezas.escribir.enMedio']
		},
		{
			titulo: 'Cambiar «gato negro» por «perro»', texto: 'Lo que se borra está repartido entre dos piezas.',
			preparar: [abrir('el_gato_duerme'), mover(7), escribir('_negro')], mostrar: [borrar(10), escribir('perro')], muestra: ['piezas.borrar.marca', 'piezas.borrar.entera', 'piezas.borrar.final', 'piezas.escribir.entre']
		},
		{
			titulo: 'Teclear letra a letra', texto: 'Cuatro teclas y una sola pieza nueva, que se va alargando.',
			preparar: [abrir('llueve'), mover(6)], mostrar: teclear('_', 'h', 'o', 'y'), muestra: ['piezas.escribir.entre', 'piezas.escribir.alarga']
		},
		{
			titulo: 'Borrar en medio y arrepentirse', texto: 'Al borrar aparece una pieza de más. Al deshacer, vuelve la tabla de antes.',
			preparar: [abrir('el_gato_duerme'), mover(7)], mostrar: [borrar(5), deshacer], muestra: ['piezas.borrar.medio', 'piezas.deshacer']
		},
		{
			titulo: 'Buscar una letra', texto: 'La de la posición 13. El texto está repartido en cuatro piezas y hay que ir contando.',
			preparar: [abrir('ipsum_sit_amet'), escribir('Lorem_'), mover(11), escribir('_dolor')], mostrar: [leerLa(13)], muestra: ['piezas.leer.salta', 'piezas.leer.aqui']
		},
		{
			titulo: 'Se lee igual, pero no es igual', texto: 'Al quitar «negro » el texto vuelve a ser el que se abrió. La tabla, no.',
			preparar: [abrir('el_gato_duerme'), mover(7), escribir('_negro'), mover(14)], mostrar: [borrar(6), mover(0), escribir('hoy_')], muestra: ['piezas.borrar.principio', 'piezas.borrar.final', 'piezas.escribir.primera']
		}
	],
	retos: [
		{
			titulo: 'Borrar para tener más', texto: 'Consigue más piezas de las que hay ahora sin escribir nada.', preparar: [abrir('buenos_días')], limite: 2,
			pista: 'Una pieza solo puede leer letras seguidas. ¿Qué pasa si quitas una de en medio?', solucion: [mover(5), borrar(1)],
			logrado: ({ modelo, operaciones }) => modelo.piezas.length > 1 && !operaciones.includes('escribir') && !operaciones.includes('abrir')
		},
		{
			titulo: 'Cinco piezas en cuatro pasos', texto: 'Parte de un documento con una sola pieza y llega a cinco.', preparar: [abrir('pan_y_queso')], limite: 4,
			pista: 'Escribir en mitad de una pieza la convierte en tres.', solucion: [mover(3), escribir('ecillo'), mover(11), escribir('_más')],
			logrado: ({ modelo }) => modelo.piezas.length === 5
		}
	],
	casosLimite: [
		[abrir('abcdefgh'), ...[1, 3, 5].flatMap(i => [mover(i), escribir('x')]), mover(11), escribir('y'), escribir('z')],
		[deshacer, borrar(1), abrir(''), leerLa(0), mover(0), escribir('a'), mover(1), borrar(1), escribir('b'), deshacer, deshacer, deshacer, deshacer],
		[abrir('abcdefgh'), ...[1, 3, 5].flatMap(i => [mover(i), escribir('x')]), mover(8), escribir('zz'), borrar(1), mover(5), borrar(5)],
		[escribir('x'.repeat(MAX_ANADIDO)), escribir('y'), deshacer, escribir('y'), leerLa(40)],
		[abrir('abcdefghij'), mover(2), escribir('x'), mover(5), escribir('x'), mover(8), escribir('x'), mover(11), borrar(9), deshacer, mover(12), borrar(1), mover(12), escribir('q'), mover(13), borrar(12)]
	]
};

export default definir({ id: 'editor-texto', textos, guia, variantes: { hueco, piezas } });
