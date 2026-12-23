import { definir, opcion, texto } from '../../../nucleo/definir.js';
import { MinHash, casillaFirma } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Campos --------------------------------------------------------------------

const PALABRAS = 'gato perro luna sol mar casa pan queso mesa silla lobo pato rana tren barco nube flor libro reloj llave'.split(' ');
const ayuda = 'solo letras de la a a la z, sin tildes, y como mucho 8 por palabra.';
const unaPalabra = proponer => texto('valor', 'Palabra', { largo: 8, minusculas: true, patron: /^[a-zñ]+$/i, ayuda, proponer });
const nueva = unaPalabra((m, azar) => azar.elegir(PALABRAS));
const deDentro = unaPalabra((m, azar) => azar.elegir(m.palabras.length > 0 && azar.real() < 0.85 ? m.palabras.map(d => d.v) : PALABRAS));
const donde = opcion('donde', 'Dónde', [['a', 'En A'], ['b', 'En B'], ['ambos', 'En los dos']]);
const conjunto = (nombre, titulo) => texto(nombre, titulo, { largo: 71, minusculas: true, patron: /^[a-zñ]{1,8}([ ,]+[a-zñ]{1,8}){0,7}$/i, ayuda: `${ayuda} Hasta 8 palabras.` });

/** Dos conjuntos con algunas palabras en común. */
function proponerConjuntos(m, azar) {
	const bolsa = PALABRAS.slice();
	const sacar = n => Array.from({ length: n }, () => bolsa.splice(azar.entero(bolsa.length), 1)[0]);
	const comunes = sacar(azar.entre(0, 4));
	return { a: [...sacar(azar.entre(1, 4)), ...comunes].join(' '), b: [...comunes, ...sacar(azar.entre(1, 4))].join(' ') };
}

// ---- Reglas --------------------------------------------------------------------

const sinCulpables = culpables => culpables.length === 0 || culpables;

/** Las casillas de firma que no son el puesto más bajo de su conjunto. */
function malApuntadas(m) {
	return ['a', 'b'].flatMap(cual => m.firmas[cual].flatMap((puesto, i) => {
		const puestos = m.conjunto(cual).map(d => m.puesto(d, i));
		return puesto === Math.min(...puestos) ? [] : [casillaFirma(cual, i)];
	}));
}

/** Barajas en las que coincidir no equivale a que la primera de todas sea común. */
function malCoinciden(m) {
	return m.firmas.b.flatMap((puesto, i) => {
		const primera = m.primera(m.palabras, i);
		const comun = Boolean(primera?.a && primera?.b);
		return (puesto === m.firmas.a[i]) === comun ? [] : [casillaFirma('b', i)];
	});
}

// ---- Ejemplos ------------------------------------------------------------------

const escribir = (a, b) => [['escribir', { a, b }]];
const anadir = (valor, sitio) => ['anadir', { valor, donde: sitio }];
const quitar = (valor, sitio) => ['quitar', { valor, donde: sitio }];
const FIRMAR = ['firmar', {}];
const COMPARAR = ['comparar', {}];
const PRECISION = ['precision', {}];
const MITAD = escribir('gato luna sol mar pan', 'sol mar pan luna tren flor');

const minhash = {
	titulo: 'MinHash',
	resumen: 'Se baraja varias veces y cada conjunto apunta qué puesto ocupa la primera de sus palabras.',
	modelo: MinHash,
	dibujar,
	estados: ['activo', 'nuevo', 'encontrado', 'borrar', 'comparando', 'solucion'],
	parametros: { barajas: { titulo: 'Barajas', min: 2, max: 8, inicial: 6 } },
	operaciones: {
		firmar: { titulo: 'Construir firmas', principal: true, ayuda: 'Baraja y apunta el puesto más bajo de cada conjunto' },
		comparar: { titulo: 'Comparar firmas', ayuda: 'Cuenta en cuántas barajas coinciden' },
		precision: { titulo: 'Probar con más barajas', frecuencia: 2, ayuda: 'Estimaciones con 4, 16, 64 y 256 barajas' },
		rebarajar: { titulo: 'Barajar de nuevo', ayuda: 'Los mismos conjuntos, con otra suerte' },
		anadir: { titulo: 'Añadir', campos: [nueva, donde], frecuencia: 7 },
		quitar: { titulo: 'Quitar', campos: [deDentro, donde], frecuencia: 5 },
		escribir: { titulo: 'Cambiar los conjuntos', campos: [conjunto('a', 'Conjunto A'), conjunto('b', 'Conjunto B')], proponer: proponerConjuntos, frecuencia: 3, ayuda: 'Hasta 8 palabras cada uno, separadas por espacios' }
	},
	reglas: [
		{ texto: 'Cada número de una firma es el puesto más bajo de su conjunto en esa baraja.', revisar: m => sinCulpables(malApuntadas(m)) },
		{ texto: 'Las firmas coinciden en una baraja solo si la primera de todas las palabras está en los dos conjuntos.', revisar: m => sinCulpables(malCoinciden(m)) }
	],
	escenarios: [
		{ titulo: 'Construir las firmas', texto: 'En cada baraja, cada conjunto apunta el puesto de la palabra que le sale antes.', preparar: MITAD, mostrar: [FIRMAR], muestra: ['firmar.barajar', 'firmar.a', 'firmar.b.igual', 'firmar.otra.distinta', 'firmar.fin'] },
		{ titulo: 'Comparar dos firmas', texto: 'La parte de barajas que coinciden estima la parte de palabras comunes.', preparar: [...MITAD, FIRMAR], mostrar: [COMPARAR], muestra: ['comparar.igual', 'comparar.distinta', 'comparar.estima', 'comparar.real.desvia'] },
		{ titulo: 'Más barajas, menos error', texto: 'Los mismos conjuntos con firmas de 4, 16, 64 y 256 números.', preparar: MITAD, mostrar: [PRECISION], muestra: ['precision.real', 'precision.desvia', 'precision.fin'] },
		{ titulo: 'Conjuntos iguales', texto: 'Si las palabras son las mismas, la firma también.', parametros: { barajas: 4 }, preparar: escribir('sol mar luna pan', 'pan luna mar sol'), mostrar: [COMPARAR], muestra: ['comparar.igual', 'comparar.real.identicos'] },
		{ titulo: 'Nada en común', texto: 'Sin palabras compartidas, ninguna baraja puede coincidir.', parametros: { barajas: 4 }, preparar: escribir('gato perro lobo', 'tren barco nube'), mostrar: [COMPARAR], muestra: ['comparar.distinta', 'comparar.real.disjuntos'] },
		{ titulo: 'Añadir es fácil, quitar no tanto', texto: 'Con las firmas hechas, llega una palabra y se va otra.', preparar: [...MITAD, FIRMAR], mostrar: [anadir('casa', 'a'), quitar('sol', 'ambos')], muestra: ['anadir.entra', 'anadir.baja', 'quitar.sale', 'quitar.rehace'] }
	],
	retos: [
		{
			titulo: 'La misma firma, medio distintos', texto: 'Los dos conjuntos son iguales. Baja su parecido de verdad al 50 % sin que las firmas dejen de coincidir.', parametros: { barajas: 4 }, preparar: [...escribir('sol mar luna pan', 'sol mar luna pan'), FIRMAR], limite: 8,
			pista: 'Puedes añadir palabras a uno de los dos o quitárselas. Si la que pruebas cambia la firma, deshaz y busca otra.', solucion: ['tren', 'rana', 'perro', 'queso'].map(v => anadir(v, 'a')),
			logrado: ({ modelo: m }) => m.firmado && 2 * m.comunes === m.palabras.length && m.firmas.a.every((n, i) => n === m.firmas.b[i])
		},
		{
			titulo: 'Justo un 75 %', texto: 'Consigue que el parecido de verdad sea exactamente del 75 % con una sola operación.', parametros: { barajas: 4 }, preparar: escribir('sol mar luna gato', 'sol mar luna pez'), limite: 1,
			pista: 'Hay 3 comunes de 5 distintas. ¿Tres de cuántas serían el 75 %?', solucion: [quitar('pez', 'b')],
			logrado: ({ modelo: m }) => m.palabras.length > 0 && 4 * m.comunes === 3 * m.palabras.length
		}
	],
	casosLimite: [
		[FIRMAR, COMPARAR, PRECISION, ['rebarajar', {}], anadir('sol', 'ambos'), FIRMAR, COMPARAR, PRECISION, anadir('sol', 'a'), quitar('mar', 'a'), quitar('sol', 'a'), FIRMAR],
		[...escribir('a b c d e f g h', 'i j k l m n'), ...escribir('a b c d e f g h', 'g h i j k l'), anadir('m', 'a'), FIRMAR, COMPARAR, anadir('a', 'b'), quitar('a', 'ambos')],
		[...escribir('sol', 'mar'), FIRMAR, COMPARAR, PRECISION, ['rebarajar', {}]],
		[...escribir('sol mar', 'sol luna'), FIRMAR, quitar('pez', 'ambos'), quitar('sol', 'ambos'), quitar('mar', 'b')]
	]
};

export default definir({
	id: 'parecido-conjuntos',
	textos,
	guia,
	leyenda: {
		activo: 'Lo que se acaba de apuntar', nuevo: 'Recién llegada', encontrado: 'Las firmas coinciden',
		borrar: 'Su palabra se ha ido', comparando: 'Las firmas no coinciden', solucion: 'Las firmas completas'
	},
	variantes: { minhash }
});
