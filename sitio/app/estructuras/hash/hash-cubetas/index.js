import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { ZonaComun, PaginasEncadenadas } from './modelo.js';
import { dibujarZona, dibujarPaginas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const cargar = (...claves) => [['cargar', { claves }]];
const buscar = clave => [['buscar', { clave }]];
const eliminar = clave => [['eliminar', { clave }]];

/** Ocho claves para ocho plazas: cambia cómo se reparten, no cuántas hay. */
const LOTE = [5, 12, 20, 9, 31, 17, 26, 13];

const guardada = presente(m => m.claves.map(d => d.v), { nombre: 'clave', titulo: 'Clave', min: 0 });

const comun = {
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado'],
	leyenda: { comparando: 'Se está mirando', descartado: 'Se queda fuera' },
	operaciones: {
		insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', { min: 0 })], ayuda: 'Guarda la clave en su cubeta o, si no cabe, en el desbordamiento' },
		buscar: { titulo: 'Buscar', campos: [guardada], ayuda: 'Mira en su cubeta y, si hace falta, en el desbordamiento' },
		eliminar: { titulo: 'Eliminar', campos: [guardada], frecuencia: 5, ayuda: 'Saca la clave y cierra el hueco' },
		cargar: { titulo: 'Insertar varias', campos: [lista('claves', 'Claves', { min: 0, maximo: 10 })], frecuencia: 2, ayuda: 'Una detrás de otra, con un solo paso por clave' },
		vaciar: { titulo: 'Vaciar' }
	}
};

const sinRepetidas = { texto: 'Una misma clave no aparece dos veces.', revisar: m => new Set(m.claves.map(d => d.v)).size === m.claves.length };
const culpables = lista => lista.length === 0 || lista;

/** Claves que están en las páginas de una cubeta que no es la suya. */
const enCubetaAjena = (m, paginasDe) => m.cubetas.flatMap((_, i) => paginasDe(i).flatMap(p => p.claves).filter(d => d && m.cubetaDe(d.v) !== i));

/** Dos cubetas llenas, la 3 y la 1, cada una con una clave en la zona. */
const CON_ZONA = insertar(1, 6, 11, 13, 28, 3, 16, 38, 7);

const zona = {
	titulo: 'Zona común',
	resumen: 'Las claves que no caben en su cubeta van a una zona que comparten todas.',
	modelo: ZonaComun,
	dibujar: dibujarZona,
	parametros: {
		cubetas: { titulo: 'Cubetas', min: 2, max: 8, inicial: 5 },
		plazas: { titulo: 'Plazas por cubeta', min: 1, max: 4, inicial: 3 },
		sobra: { titulo: 'Plazas en la zona', min: 3, max: 8, inicial: 6 }
	},
	reglas: [
		{ texto: 'En cada cubeta solo hay claves suyas.', revisar: m => culpables(enCubetaAjena(m, i => [m.cubetas[i]])) },
		{
			texto: 'Si a una cubeta le queda sitio, ninguna de sus claves está en la zona.',
			revisar: m => culpables(m.desbordadas.filter(d => m.cubetas[m.cubetaDe(d.v)].claves.includes(null)))
		},
		sinRepetidas
	],
	escenarios: [
		{ titulo: 'Una cubeta que se llena', texto: 'La clave no cabe en su cubeta y acaba en la zona común.', preparar: insertar(1, 6, 11, 13, 28, 3, 16, 7), mostrar: insertar(38), muestra: ['insertar.llena', 'zona.ajena', 'insertar.desborda'] },
		{ titulo: 'Cuándo basta con la cubeta', texto: 'Dos claves que no están. Con una se acaba enseguida; con la otra hay que mirar toda la zona.', preparar: CON_ZONA, mostrar: [...buscar(22), ...buscar(48)], muestra: ['buscar.conSitio', 'buscar.llena', 'zona.hermana', 'buscar.zonaFin'] },
		{ titulo: 'Eliminar en una cubeta llena', texto: 'La plaza que queda libre le toca a una clave que estaba en la zona.', preparar: CON_ZONA, mostrar: eliminar(6), muestra: ['eliminar.sale', 'eliminar.vuelve', 'hueco.cierra'] },
		{ titulo: 'Ocho cubetas de una plaza', texto: 'Ocho claves para ocho plazas, y aun así varias se desbordan.', parametros: { cubetas: 8, plazas: 1 }, mostrar: cargar(...LOTE), muestra: ['cargar.desborda', 'cargar.fin'] },
		{ titulo: 'Dos cubetas de cuatro plazas', texto: 'Las mismas ocho claves y también ocho plazas. Compara cuántas se desbordan.', parametros: { cubetas: 2, plazas: 4 }, mostrar: cargar(...LOTE), muestra: ['cargar.cabe', 'cargar.fin'] },
		{ titulo: 'Sin sitio, con cubetas vacías', texto: 'Se llenan la cubeta y la zona, y las demás cubetas no sirven.', parametros: { plazas: 2, sobra: 3 }, preparar: insertar(4, 9, 14, 19, 24), mostrar: insertar(29), muestra: ['insertar.llena', 'insertar.fuera'] }
	],
	retos: [
		{
			titulo: 'Una búsqueda cara', texto: 'Busca una clave que no esté y que obligue a recorrer la cubeta y la zona enteras.', preparar: CON_ZONA, limite: 1,
			pista: 'Solo se mira la zona cuando la cubeta está llena.', solucion: buscar(21), logrado: ({ claves }) => claves.includes('buscar.zonaFin')
		},
		{
			titulo: 'Vaciar la zona', texto: 'Deja la zona vacía sin eliminar ninguna de las claves que están en ella.', preparar: CON_ZONA, limite: 2,
			pista: 'Las claves de la zona vuelven a su cubeta cuando queda sitio.', solucion: [...eliminar(1), ...eliminar(13)],
			// Las siete que quedan descartan el atajo de vaciar la tabla y volver a meter esas dos.
			logrado: ({ modelo }) => modelo.desbordadas.length === 0 && modelo.claves.length === 7 && [16, 38].every(v => modelo.claves.some(d => d.v === v))
		}
	],
	casosLimite: [
		[...buscar(3), ...eliminar(3), ['vaciar', {}], ...insertar(3), ...eliminar(3)],
		[...insertar(0, 5, 10, 15, 15), ...buscar(15), ...eliminar(15), ...eliminar(5), ...buscar(20)],
		[...insertar(0, 5, 10), ...buscar(20), ...eliminar(0), ...insertar(0, 15, 1, 6, 11), ...eliminar(6)],
		{ parametros: { cubetas: 2, plazas: 1, sobra: 3 }, acciones: [...cargar(0, 2, 4, 6, 8, 8, 0, 1, 3), ...eliminar(0), ...eliminar(6), ...insertar(6, 10)] },
		{ parametros: { cubetas: 8, plazas: 4, sobra: 8 }, acciones: [...cargar(...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => k * 8)), ...cargar(80, 88, 96, 104, 112), ...eliminar(16)] }
	]
};

const paginas = {
	titulo: 'Páginas encadenadas',
	resumen: 'Cada cubeta es una página de disco. Si se llena, se le enlaza otra solo para ella.',
	modelo: PaginasEncadenadas,
	dibujar: dibujarPaginas,
	contadores: { lecturas: 'Páginas leídas' },
	parametros: {
		cubetas: { titulo: 'Cubetas', min: 2, max: 8, inicial: 5 },
		plazas: { titulo: 'Plazas por página', min: 1, max: 3, inicial: 2 }
	},
	reglas: [
		{ texto: 'En las páginas de cada cubeta solo hay claves suyas.', revisar: m => culpables(enCubetaAjena(m, i => m.cadena(i))) },
		{
			texto: 'En cada cubeta, solo la última página puede tener plazas libres.',
			revisar: m => m.cubetas.every((_, i) => m.cadena(i).slice(0, -1).every(p => !p.claves.includes(null)))
		},
		sinRepetidas
	],
	escenarios: [
		{ titulo: 'Una página más', texto: 'La cubeta está llena, así que se le enlaza una página de desbordamiento.', preparar: insertar(12, 7, 3, 18, 23, 5), mostrar: insertar(22), muestra: ['pagina.llena', 'pagina.nueva', 'insertar.entra'] },
		{ titulo: 'Cada enlace, otra lectura', texto: 'La clave está en la tercera página de su cubeta.', preparar: insertar(12, 7, 3, 22, 17, 47, 5), mostrar: buscar(47), muestra: ['pagina.sigue', 'buscar.enPagina'] },
		{ titulo: 'Eliminar y quitar una página', texto: 'La última clave tapa el hueco, y su página se queda vacía.', preparar: insertar(12, 7, 3, 22, 17, 47, 5), mostrar: eliminar(12), muestra: ['eliminar.sale', 'hueco.cierra', 'pagina.suelta'] },
		{ titulo: 'Dos claves que no están', texto: 'Una cubeta corta se descarta con una lectura. Una larga hay que leerla entera.', preparar: insertar(12, 7, 3, 22, 5), mostrar: [...buscar(13), ...buscar(32)], muestra: ['pagina.fin', 'pagina.sigue'] },
		{ titulo: 'Casi todas a la misma cubeta', texto: 'Cinco de las seis claves dan el mismo resto: su cubeta se alarga página a página.', mostrar: cargar(4, 14, 9, 24, 29, 2), muestra: ['cargar.desborda', 'cargar.fin'] }
	],
	retos: [
		{
			titulo: 'Una página de menos', texto: 'Consigue que desaparezca la página 2 de la cubeta 2, pero sin eliminar la clave 17.', preparar: insertar(2, 7, 17, 4), limite: 1,
			pista: 'La última clave de la cubeta es la que tapa los huecos.', solucion: eliminar(7),
			logrado: ({ modelo, claves }) => claves.includes('pagina.suelta') && modelo.claves.some(d => d.v === 17)
		},
		{
			titulo: 'Tres lecturas', texto: 'Inserta las claves que necesites y busca una que cueste leer tres páginas.', preparar: insertar(1, 6, 8), limite: 5,
			pista: 'Cinco claves de la misma cubeta ya ocupan tres páginas.', solucion: [...insertar(11, 16, 21), ...buscar(21)],
			logrado: ({ pasos }) => pasos.some(p => p.clave === 'buscar.enPagina' && p.datos.n.texto === '3')
		}
	],
	casosLimite: [
		[...buscar(3), ...eliminar(3), ['vaciar', {}], ...insertar(3), ...eliminar(3)],
		[...insertar(0, 5, 10, 15, 20, 25, 30, 25), ...eliminar(25), ...eliminar(0), ...buscar(30), ...eliminar(5)],
		{ parametros: { cubetas: 2, plazas: 1 }, acciones: [...cargar(0, 2, 4, 6, 8, 8, 0, 1, 3), ...eliminar(0), ...eliminar(6), ...eliminar(1)] },
		{ parametros: { cubetas: 8, plazas: 3 }, acciones: [...cargar(...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => k * 8)), ...eliminar(0), ...eliminar(56)] }
	]
};

export default definir({ id: 'hash-cubetas', textos, guia, comun, variantes: { zona, paginas } });
