import { definir, texto } from '../../../nucleo/definir.js';
import { FiltroCuckoo, cubeta } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Campos --------------------------------------------------------------------

const PALABRAS = 'gato perro luna sol mar casa pan queso mesa silla lobo pato rana tren barco nube flor piedra libro reloj llave vino sal uva pera coco kiwi mango tigre zorro oso foca pez red rey voz tarta hoja nido lago'.split(' ');
const ayuda = 'solo letras de la a a la z, sin tildes, y como mucho 8 por palabra.';
const unaPalabra = proponer => texto('valor', 'Palabra', { largo: 8, minusculas: true, patron: /^[a-zñ]+$/i, ayuda, proponer });
const nueva = unaPalabra((m, azar) => azar.elegir(PALABRAS));
/** A veces una que está y a veces cualquiera, para ver los dos casos. */
const estaOno = unaPalabra((m, azar) => (m.palabras.length > 0 && azar.real() < 0.5 ? azar.elegir(m.palabras).v : azar.elegir(PALABRAS)));
const varias = texto('palabras', 'Palabras', {
	largo: 107, minusculas: true, patron: /^[a-zñ]{1,8}([ ,]+[a-zñ]{1,8}){0,11}$/i, ayuda,
	proponer: (m, azar) => Array.from({ length: 4 }, () => azar.elegir(PALABRAS)).join(' ')
});

const hacer = operacion => (...palabras) => palabras.map(valor => [operacion, { valor }]);
const anadir = hacer('anadir');
const consultar = hacer('consultar');
const quitar = hacer('quitar');
const cargar = palabras => [['cargar', { palabras }]];

// ---- Reglas --------------------------------------------------------------------

const sinCulpables = culpables => culpables.length === 0 || culpables;

/** Huellas en una cubeta que no es de ninguna palabra. La que se está añadiendo también cuenta. */
function sinPalabra(m) {
	const suyas = [...m.palabras, m.palabra].filter(Boolean).map(d => m.situar(d.v));
	const esDe = (huella, c) => suyas.some(s => s.huella === huella && (s.primera === c || s.segunda === c));
	return m.cubetas.flatMap((ranuras, c) => ranuras.filter(d => d && !esDe(d.v, c)));
}

const sinHuella = m => m.palabras.filter(d => m.copias(d.v).length < m.gemelas(d.v).length);

// ---- Variante ------------------------------------------------------------------

const cuckoo = {
	titulo: 'Con dos cubetas',
	resumen: 'Guarda una huella corta de cada palabra en una de sus dos cubetas. Se puede añadir, consultar y quitar.',
	modelo: FiltroCuckoo,
	dibujar,
	contadores: { expulsiones: 'Expulsiones' },
	parametros: {
		cubetas: { titulo: 'Cubetas', opciones: [[4, '4'], [8, '8']], inicial: 8 },
		ranuras: { titulo: 'Sitios por cubeta', min: 2, max: 4, inicial: 2 },
		bits: { titulo: 'Huella', opciones: [[4, 'de 1 a 15 (4 bits)'], [6, 'de 1 a 63 (6 bits)'], [8, 'de 1 a 255 (8 bits)']], inicial: 6 },
		tope: { titulo: 'Expulsiones como mucho', min: 2, max: 10, inicial: 6 }
	},
	operaciones: {
		anadir: { titulo: 'Añadir', principal: true, campos: [nueva], ayuda: 'Guarda la huella de la palabra' },
		consultar: { titulo: 'Consultar', campos: [estaOno], frecuencia: 6, ayuda: 'Dice «no está» o «puede que sí»' },
		quitar: { titulo: 'Quitar', campos: [estaOno], ayuda: 'Borra una sola huella' },
		cargar: { titulo: 'Añadir varias', campos: [varias], frecuencia: 1, ayuda: 'Una detrás de otra, a un paso por palabra.' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{ texto: 'Cada huella está en una de las dos cubetas de su palabra.', revisar: m => sinCulpables(sinPalabra(m)) },
		{ texto: 'Cada palabra añadida tiene su huella guardada, salvo que se haya quitado algo que nunca se añadió.', revisar: m => m.indebidas > 0 || sinCulpables(sinHuella(m)) }
	],
	escenarios: [
		{ titulo: 'Añadir y preguntar', texto: 'Las dos cubetas de nido están llenas: hay que mudar una huella para hacerle sitio.', preparar: cargar('red sol pera mar foca vino sal'), mostrar: [...anadir('nido'), ...consultar('nido')], muestra: ['calcular.segunda', 'anadir.sinSitio', 'echar.primera', 'mudar.cabe', 'consultar.acierto'] },
		{ titulo: 'Tres expulsiones seguidas', texto: 'La huella que sale tampoco encuentra sitio, y echa a otra.', preparar: cargar('casa foca luna pan nido mesa mango'), mostrar: anadir('queso'), muestra: ['anadir.sinSitio', 'echar.primera', 'echar.otra', 'mudar.cabe'] },
		{ titulo: 'Quitar de verdad', texto: 'Lo que un filtro de Bloom no puede hacer: borrar una palabra sin tocar las demás.', preparar: cargar('gato perro luna casa'), mostrar: [...quitar('luna'), ...consultar('luna')], muestra: ['quitar.encontrada', 'quitar.fin', 'mirar.falta', 'mirar.noEsta'] },
		{ titulo: 'El filtro se confunde', texto: 'Nadie ha añadido red, pero su huella y sus cubetas son las mismas que las de piedra.', preparar: cargar('piedra gato casa pato'), mostrar: consultar('red'), muestra: ['mirar.esta', 'consultar.falso'] },
		{ titulo: 'Quitar algo que nunca se añadió', texto: 'El filtro no lo nota, borra la huella de otra palabra y empieza a negarla.', preparar: cargar('piedra gato casa pato'), mostrar: [...quitar('red'), ...consultar('piedra')], muestra: ['quitar.indebida', 'quitar.dano', 'mirar.falsoNegativo'] },
		{ titulo: 'La misma palabra demasiadas veces', texto: 'Dos cubetas de dos sitios admiten cuatro huellas iguales. La quinta no cabe, por muchas vueltas que se den.', parametros: { tope: 2 }, preparar: cargar('sol sol sol sol gato'), mostrar: anadir('sol'), muestra: ['anadir.sinSitio', 'echar.igual', 'mudar.tope', 'anadir.noCabe'] }
	],
	retos: [
		{
			titulo: 'Echa a una huella', texto: 'Añade una sola palabra que obligue a echar a alguna huella.', limite: 5,
			preparar: cargar('libro uva sol rey sal luna pez'),
			pista: 'Consultar una palabra enseña cuáles son sus dos cubetas. Busca una que tenga las dos llenas.', solucion: anadir('vino'),
			logrado: ({ claves }) => claves.includes('echar.primera') || claves.includes('echar.igual')
		},
		{
			titulo: 'Haz que olvide', texto: 'Consigue que el filtro niegue una palabra que está en la lista. Sus huellas son muy cortas.', parametros: { bits: 4 },
			preparar: cargar('perro silla piedra pez tarta'), limite: 6,
			pista: 'Consulta hasta encontrar un falso positivo. Después, quita esa palabra.', solucion: quitar('oso'),
			logrado: ({ claves }) => claves.includes('quitar.dano')
		}
	],
	casosLimite: [
		[...consultar('sol'), ...quitar('sol'), ...anadir('sol'), ...quitar('sol')],
		// Con huellas iguales: cada palabra necesita la suya, y quitar de más se paga después.
		[...anadir('sol', 'rana'), ...quitar('sol'), ...anadir('sol', 'sol'), ...quitar('sol')],
		cargar('casa foca luna pan nido mesa mango queso'),
		[...anadir('mesa', 'mesa'), ...quitar('voz', 'mesa', 'mesa'), ...consultar('mesa')],
		{ parametros: { cubetas: 8, ranuras: 4 }, acciones: [...cargar('gato perro luna sol mar casa pan queso mesa silla'), ...cargar('lobo pato rana tren barco nube flor piedra libro reloj'), ...anadir('uva'), ...cargar('uva')] },
		{ parametros: { cubetas: 4, ranuras: 2, tope: 2 }, acciones: [...cargar('gato perro luna sol mar casa pan queso mesa'), ...anadir('lobo', 'ñu')] }
	]
};

export default definir({
	id: 'filtro-cuckoo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'frontera', 'descartado', 'error'],
	leyenda: {
		activo: 'Lo que se mira ahora', comparando: 'Tienen la misma huella', nuevo: 'Acaba de llegar', encontrado: 'Encontrada',
		borrar: 'Se va a quitar', frontera: 'Huella sin sitio', descartado: 'No está', error: 'Aquí el filtro falla'
	},
	variantes: { cuckoo }
});
