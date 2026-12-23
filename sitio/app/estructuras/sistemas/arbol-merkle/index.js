import { definir, texto, posicion } from '../../../nucleo/definir.js';
import { ArbolMerkle, PALABRAS, resumirBloque, resumirPareja } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const OTRAS = ['pato', 'sal', 'mal', 'paz', 'tres', 'nube', 'té', 'casa', 'árbol', 'día'];
const MAXIMO = 8;

const palabra = texto('palabra', 'Palabra', {
	largo: 5, minusculas: true, patron: /^[\p{L}\d]+$/u, ayuda: 'una sola palabra, con letras o cifras.',
	proponer: (m, azar) => azar.elegir([...OTRAS, ...PALABRAS])
});
const enPosicion = posicion(m => m.bloques.length - 1, 'Bloque');
const palabras = texto('palabras', 'Palabras', {
	largo: 60, minusculas: true, patron: /^[\p{L}\d]{1,5}([\s,]+[\p{L}\d]{1,5}){0,7}$/u, ayuda: 'de una a ocho palabras de hasta cinco letras, separadas por espacios.',
	proponer: (m, azar) => Array.from({ length: azar.entre(1, MAXIMO) }, () => azar.elegir([...OTRAS, ...PALABRAS])).join(' ')
});

/** Las más de las veces se propone el bloque de verdad, para que haya de las dos cosas. */
function proponerPrueba(m, azar) {
	const donde = azar.entero(m.bloques.length);
	return { posicion: donde, palabra: azar.real() < 0.6 ? m.bloques[donde].v : azar.elegir(OTRAS) };
}

const construir = lista => ['construir', { palabras: lista }];
const cambiar = (donde, nueva) => ['cambiar', { posicion: donde, palabra: nueva }];
const probar = (donde, recibida) => ['probar', { posicion: donde, palabra: recibida }];
const sincronizar = ['sincronizar', {}];

const OCHO = PALABRAS.join(' ');
const SIETE = PALABRAS.slice(0, 7).join(' ');
const CINCO = PALABRAS.slice(0, 5).join(' ');

const culpables = nodos => nodos.length === 0 || nodos;

const resumenes = {
	titulo: 'Con resúmenes cortos',
	resumen: 'Una palabra por bloque y resúmenes de cuatro cifras.',
	modelo: ArbolMerkle,
	dibujar,
	parametros: { bloques: { titulo: 'Bloques', min: 1, max: MAXIMO, inicial: MAXIMO } },
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'visitado', 'descartado', 'solucion', 'error'],
	leyenda: { comparando: 'Con esto se calcula', frontera: 'Pendiente', solucion: 'La prueba', visitado: 'Distinto', descartado: 'Igual: no se baja', error: 'No coincide' },
	contadores: { calculos: 'Resúmenes calculados', lecturas: 'Resúmenes pedidos', copias: 'Bloques enviados' },
	operaciones: {
		cambiar: { titulo: 'Cambiar un bloque', principal: true, campos: [enPosicion, palabra], ayuda: 'Se rehacen solo los resúmenes que dependen de él.' },
		probar: { titulo: 'Comprobar un bloque', campos: [enPosicion, palabra], proponer: proponerPrueba, ayuda: '¿Es de verdad esa palabra? Se comprueba teniendo solo la raíz.' },
		sincronizar: { titulo: 'Sincronizar la otra copia', ayuda: 'La otra copia está como la última vez que se sincronizó. Se buscan las diferencias.' },
		construir: { titulo: 'Construir', frecuencia: 2, campos: [palabras], ayuda: 'De una a ocho palabras separadas por espacios.' }
	},
	reglas: [
		{ texto: 'Cada hoja es el resumen de su bloque.', revisar: m => culpables(m.nodos().filter(n => !n.izq && n.resumen !== resumirBloque(m.bloques[n.desde].v))) },
		{ texto: 'Cada padre es el resumen de sus dos hijos.', revisar: m => culpables(m.nodos().filter(n => n.izq && n.resumen !== resumirPareja(n.izq.resumen, n.der.resumen))) }
	],
	escenarios: [
		{ titulo: 'Una letra cambia la raíz', texto: 'Se construye de abajo arriba. Después, el gato se convierte en pato.', mostrar: [construir(OCHO), cambiar(6, 'pato')], muestra: ['construir.hoja', 'construir.pareja', 'construir.raiz', 'cambiar.bloque', 'cambiar.fin'] },
		{ titulo: 'Un bloque auténtico', texto: 'Se comprueba con la raíz y tres resúmenes, sin ver los otros siete bloques.', mostrar: [probar(5, 'flor')], muestra: ['probar.pide', 'probar.derecha', 'probar.izquierda', 'probar.vale'] },
		{ titulo: 'Un bloque falso', texto: 'Alguien ha cambiado «pan» por «paz», y la cuenta lo delata.', mostrar: [probar(2, 'paz')], muestra: ['probar.falla'] },
		{ titulo: 'Poner al día otra copia', texto: 'Solo se baja por donde los resúmenes no coinciden.', preparar: [cambiar(6, 'pato')], mostrar: [sincronizar, sincronizar], muestra: ['sincronizar.baja', 'sincronizar.salta', 'sincronizar.manda', 'sincronizar.fin', 'sincronizar.iguales'] },
		{ titulo: 'Siete bloques', texto: 'Cuando son impares, el último espera a la ronda siguiente.', parametros: { bloques: 7 }, mostrar: [construir(SIETE), probar(6, 'gato')], muestra: ['construir.impar', 'probar.vale'] }
	],
	retos: [
		{
			titulo: 'La prueba más corta', texto: 'Hay cinco bloques. Da por bueno uno de ellos usando un solo resumen ajeno.', preparar: [construir(CINCO)], limite: 1,
			pista: 'Uno de los bloques está mucho más cerca de la raíz.', solucion: [probar(4, 'río')],
			logrado: ({ claves, pasos }) => claves.at(-1) === 'probar.vale' && pasos.at(-1).datos.usados.texto === '1'
		},
		{
			titulo: 'Dos cambios por el mismo camino', texto: 'Cambia dos bloques y sincroniza pidiendo solo siete resúmenes.', limite: 3,
			pista: 'Si los dos cambios comparten casi todo el camino, solo se baja una vez.', solucion: [cambiar(0, 'sal'), cambiar(1, 'mal'), sincronizar],
			logrado: ({ claves, pasos }) => claves.at(-1) === 'sincronizar.fin' && pasos.at(-1).datos.mandados.texto === '2' && pasos.at(-1).datos.pedidos.texto === '7'
		}
	],
	casosLimite: [
		[construir('sol'), probar(0, 'sol'), probar(0, 'sal'), cambiar(0, 'sal'), sincronizar, sincronizar],
		[construir('sol sol'), probar(1, 'sol'), cambiar(1, 'sol'), cambiar(1, 'mar'), sincronizar],
		[construir('té té té té té té té té'), probar(3, 'té'), ...PALABRAS.map((p, i) => cambiar(i, p)), sincronizar],
		[construir('a b c'), probar(2, 'c'), cambiar(2, 'd'), sincronizar]
	]
};

export default definir({ id: 'arbol-merkle', textos, guia, variantes: { resumenes } });
