import { definir, posicion, numero } from '../../../nucleo/definir.js';
import { Cuerda, MAX_LETRAS, nodosDe, letrasDe } from './modelo.js';
import { dibujar, dibujarEstrecho } from './dibujo.js';
import { campoTrozo, campoFrase, leer } from './letras.js';
import textos from './textos.js';
import guia from './guia.js';

// En los ejemplos, «_» es un espacio.
const nueva = frase => ['nueva', { frase }];
const insertar = (sitio, valor) => ['insertar', { posicion: sitio, valor }];
const borrar = (sitio, cuantas) => ['borrar', { posicion: sitio, cuantas }];
const leerLa = sitio => ['leer', { posicion: sitio }];
const partir = sitio => ['partir', { corte: sitio }];
const [unir, equilibrar] = [['unir', {}], ['equilibrar', {}]];

/** Escrito a trozos, siempre al final: el árbol sale como una escalera. */
const ESCALERA = [nueva('paso'), insertar(4, '_a'), insertar(6, '_paso'), insertar(11, '_y'), insertar(13, '_sin'), insertar(17, '_prisa')];

const pesosJustos = {
	texto: 'El peso de cada nodo es el número de letras de su lado izquierdo.',
	revisar: m => {
		const mal = m.trozos.flatMap(nodosDe).filter(n => n.peso !== letrasDe(n.izq).length);
		return mal.length === 0 || mal;
	}
};

const sinHojasVacias = {
	texto: 'Ninguna hoja está vacía.',
	revisar: m => {
		const mal = m.hojas.filter(hoja => hoja.letras.length === 0);
		return mal.length === 0 || mal;
	}
};

const dice = (m, texto) => leer(m.letras) === texto;

export default definir({
	id: 'rope',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'borrar'],
	leyenda: {
		activo: 'Lo que se ha quedado suelto, o por dónde se baja', comparando: 'Donde se decide, y la línea del corte', nuevo: 'Recién creado',
		encontrado: 'La letra buscada', visitado: 'Camino ya recorrido', borrar: 'Se va a borrar'
	},
	variantes: {
		cuerda: {
			titulo: 'Con pesos',
			resumen: 'Las hojas guardan el texto y cada nodo, cuántas letras hay a su izquierda.',
			modelo: Cuerda,
			dibujar,
			vistas: { ancha: { titulo: 'Letras separadas', dibujar }, estrecha: { titulo: 'Letras juntas', dibujar: dibujarEstrecho } },
			vistaMovil: 'estrecha',
			contadores: { comparaciones: 'Nodos visitados', creados: 'Nodos creados', copias: 'Letras copiadas' },
			operaciones: {
				insertar: {
					titulo: 'Insertar', principal: true, campos: [posicion(m => m.largo), campoTrozo],
					ayuda: 'La posición es el número de letras que quedan antes. Para un espacio al principio o al final, pon _'
				},
				borrar: {
					titulo: 'Borrar', frecuencia: 7, campos: [posicion(m => m.largo - 1, 'Desde la posición'), numero('cuantas', 'Cuántas letras', { min: 1, max: MAX_LETRAS, proponer: (m, azar) => azar.entre(1, 6) })],
					ayuda: 'Quita un trozo del texto'
				},
				leer: { titulo: 'Leer una posición', campos: [posicion(m => m.largo - 1)], ayuda: 'Busca qué letra hay en esa posición' },
				partir: { titulo: 'Partir', campos: [posicion(m => m.largo, 'Posición', 'corte')], ayuda: 'Hace dos cuerdas: lo de antes de la posición y el resto', frecuencia: 3 },
				unir: { titulo: 'Unir', ayuda: 'Junta las dos cuerdas que quedaron al partir', frecuencia: 3 },
				equilibrar: { titulo: 'Reequilibrar', ayuda: 'Rehace los nodos para que el árbol sea lo más bajo posible', frecuencia: 2 },
				nueva: { titulo: 'Otro texto', campos: [campoFrase(MAX_LETRAS)], ayuda: 'Empieza de cero con otro texto', frecuencia: 1 }
			},
			reglas: [pesosJustos, sinHojasVacias],
			escenarios: [
				{
					titulo: 'Leer la posición 11', texto: 'La letra está en una sola hoja. Los pesos dicen en cuál, sin mirar las demás.',
					preparar: [nueva('Hola_me_llamo_Simón')], mostrar: [leerLa(11)], muestra: ['leer.derecha', 'leer.izquierda', 'leer.hoja']
				},
				{
					titulo: 'Insertar en medio', texto: 'Un corte y dos uniones. Las letras de después no se mueven de su hoja.',
					preparar: [nueva('Hola_me_llamo_Simón')], mostrar: [insertar(5, 'yo_')], muestra: ['insertar.marca', 'corte.desmonta', 'insertar.hoja', 'insertar.fin']
				},
				{
					titulo: 'Partir por dentro de una hoja', texto: 'El corte baja desde la raíz y va dejando trozos sueltos a los dos lados.',
					preparar: [nueva('nadie_lo_sabe_aún,_ni_lo_sabrá')], mostrar: [partir(16), unir], muestra: ['corte.izquierda', 'corte.derecha', 'corte.hoja', 'corte.une', 'partir.fin', 'unir']
				},
				{
					titulo: 'Borrar un trozo', texto: 'De «Hola, me llamo Simón» a «Hola Simón»: dos cortes, y lo del medio se suelta.',
					preparar: [nueva('Hola,_me_llamo_Simón')], mostrar: [borrar(4, 10)], muestra: ['borrar.marca', 'corte.hoja', 'borrar.suelta', 'borrar.fin']
				},
				{
					titulo: 'Una escalera', texto: 'Escribiendo siempre al final, el árbol crece torcido: para leer la primera letra hay que pasar por cinco nodos. Después de arreglarlo, por tres.',
					preparar: ESCALERA, mostrar: [equilibrar, leerLa(0)], muestra: ['equilibrar.mira', 'equilibrar.recoge', 'equilibrar.parejas', 'equilibrar.impar', 'equilibrar.raiz']
				}
			],
			retos: [
				{
					titulo: 'Corta sin romper', texto: 'Consigue dos cuerdas sin partir ninguna hoja y sin crear ningún nodo.', preparar: [nueva('Hola_me_llamo_Simón')], limite: 1,
					pista: 'Hay un corte que solo quita la raíz. Mira su peso.', solucion: [partir(8)],
					logrado: ({ claves, modelo }) => modelo.trozos.length === 2 && claves.includes('corte.justo') && !claves.some(c => ['corte.hoja', 'corte.une'].includes(c))
				},
				{
					titulo: 'Cambia de nombre', texto: 'Haz que ponga «Hola me llamo Ana».', preparar: [nueva('Hola_me_llamo_Simón')], limite: 2,
					pista: '«Simón» empieza en la posición 14.', solucion: [borrar(14, 5), insertar(14, 'Ana')],
					logrado: ({ modelo }) => dice(modelo, 'Hola me llamo Ana')
				}
			],
			casosLimite: [
				[nueva('sol'), leerLa(1), equilibrar, unir, partir(0), partir(3), partir(1), partir(2), unir, borrar(0, 32), leerLa(0), borrar(0, 1), equilibrar, partir(0), insertar(0, 'a'), insertar(9, 'b')],
				[nueva('Hola_me_llamo_Simón'), borrar(0, 5), borrar(9, 5), partir(30), borrar(0, 32)],
				[partir(8), leerLa(8), partir(9), insertar(2, 'x'), partir(12), borrar(3, 4), partir(6), equilibrar],
				[nueva('a_b_c_d_e_f_g_h_i_j_k_l_m_n_o_p_'), insertar(3, 'z'), borrar(30, 2), borrar(0, 2), insertar(0, 'zz')],
				[nueva('MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM'), partir(15), leerLa(31)],
				[nueva('mmmmm'), ...[1, 3, 5, 7].map(i => insertar(i, 'W')), partir(2), borrar(1, 1), equilibrar]
			]
		}
	}
});
