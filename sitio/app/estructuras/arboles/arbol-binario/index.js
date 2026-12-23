import { definir, texto, opcion, elemento } from '../../../nucleo/definir.js';
import { Enlazado, EnArreglo, MAX_NODOS, MAX_NIVELES } from './modelo.js';
import { dibujarEnlazado, dibujarAmbos, dibujarEstrecho } from './dibujo.js';
import { EJEMPLOS } from './ejemplos.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Operaciones --------------------------------------------------------------

const LETRAS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const SIN_ARBOL = [['raíz', 'Nadie: será la raíz']];
const nodosDe = m => m.valores().map(v => [v, v]);

/** Un padre y un lado que estén libres, para que lo propuesto se pueda hacer. */
function sitioLibre(m, azar) {
	const huecos = m.sitios().filter(n => m.nivelDe(n) < MAX_NIVELES)
		.flatMap(n => ['izq', 'der'].filter(lado => m.hijo(n, lado) === null).map(lado => ({ padre: m.datoEn(n).id, lado })));
	return huecos.length > 0 ? azar.elegir(huecos) : {};
}

/** La primera letra sin usar. */
const letraLibre = m => LETRAS.find(v => !m.valores().includes(v));

const valor = texto('valor', 'Valor', { largo: 2, patron: /^[\p{L}\d]+$/u, ayuda: 'usa una o dos letras o números.', proponer: letraLibre });
const nodo = elemento('nodo', 'Nodo', nodosDe);

const operaciones = {
	colgar: {
		titulo: 'Añadir', principal: true,
		campos: [valor, elemento('padre', 'Hijo de', m => (m.raizActual() === null ? SIN_ARBOL : nodosDe(m))), opcion('lado', 'Lado', [['izq', 'izquierdo'], ['der', 'derecho']])],
		proponer: sitioLibre,
		ayuda: 'Tú eliges el sitio. También puedes tocar en el dibujo al que será su padre.'
	},
	rellenar: { titulo: 'Al primer hueco', campos: [valor], ayuda: 'Lo añade en el primer hueco, por niveles y de izquierda a derecha' },
	quitar: { titulo: 'Quitar', campos: [nodo], ayuda: 'Una hoja se quita sin más. Si tiene hijos, el último ocupa su sitio.' },
	clasificar: { titulo: 'Qué forma tiene', ayuda: 'Comprueba si es lleno, completo, perfecto o degenerado' },
	medirAltura: { titulo: 'Altura', ayuda: 'Cuántos niveles tiene' },
	verParientes: { titulo: 'Padre e hijos', campos: [nodo], ayuda: 'Cómo se llega desde un nodo a los que tiene al lado.' }
};

const colgar = (valor, padre, lado) => ['colgar', { valor, padre, lado }];
const rellenar = (...valores) => valores.map(valor => ['rellenar', { valor }]);
const quitar = nodo => ['quitar', { nodo }];
const verParientes = nodo => ['verParientes', { nodo }];
const CLASIFICAR = ['clasificar', {}];
const ALTURA = ['medirAltura', {}];

// ---- Reglas -------------------------------------------------------------------

const seLlegaATodos = {
	texto: 'Desde la raíz se puede llegar a todos los nodos.',
	revisar: m => !m.suelto || [m.suelto.nodo]
};

const enlacesNulos = {
	texto: 'Siempre hay un enlace nulo más que nodos.',
	revisar: m => {
		const nodos = m.enMemoria();
		const nulos = nodos.flatMap(n => [n.izq, n.der]).filter(h => h === null).length;
		return nodos.length === 0 || nulos === nodos.length + 1;
	}
};

const conPadre = {
	texto: 'Si una casilla está ocupada, la de su padre también.',
	revisar: m => {
		const mal = m.casillas.filter((d, i) => d && i > 0 && !m.casillas[(i - 1) >> 1]);
		return mal.length === 0 || mal;
	}
};

const nivelesEnteros = {
	texto: 'El arreglo tiene sitio para niveles enteros: 7, 15 o 31 casillas.',
	revisar: m => Number.isInteger(Math.log2(m.casillas.length + 1))
};

// ---- Variantes ----------------------------------------------------------------

const parametros = { ejemplo: { titulo: 'Árbol', opciones: Object.entries(EJEMPLOS).map(([id, e]) => [id, e.titulo]), inicial: 'completo' } };

const TODO = v => [verParientes(v), CLASIFICAR, ALTURA];
const casosLimite = [
	{ parametros: { ejemplo: 'vacio' }, acciones: [quitar('A'), ...TODO('A'), ...rellenar('a'), ...TODO('A'), quitar('A'), colgar('b', 'raíz', 'izq'), ...rellenar('B'), quitar('B')] },
	[colgar('X', 'A', 'izq'), colgar('A', 'C', 'der'), colgar('X', 'Q', 'der'), quitar('Q'), verParientes('Q')],
	{ parametros: { ejemplo: 'vacio' }, acciones: [...rellenar(...LETRAS.slice(0, MAX_NODOS + 1)), ...TODO('H'), ...LETRAS.slice(0, MAX_NODOS).map(quitar)] },
	{ parametros: { ejemplo: 'zigzag' }, acciones: [colgar('E', 'D', 'der'), colgar('F', 'E', 'der'), ...['A', 'B', 'E'].flatMap(TODO), quitar('B'), ...TODO('A')] },
	{ parametros: { ejemplo: 'cualquiera' }, acciones: [...['A', 'C', 'E', 'G'].flatMap(TODO), quitar('E'), ...rellenar('Z'), CLASIFICAR] }
];

export default definir({
	id: 'arbol-binario',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'borrar', 'visitado', 'encontrado', 'solucion', 'error', 'descartado'],
	comun: {
		parametros, operaciones, casosLimite,
		leyenda: { encontrado: 'Encontrado, o la respuesta es sí', descartado: 'La respuesta es no', error: 'Lo que impide esa forma', solucion: 'Lo que marca la altura' }
	},
	variantes: {
		enlazado: {
			titulo: 'Con enlaces',
			resumen: 'Cada nodo guarda dos enlaces: uno a su hijo izquierdo y otro al derecho.',
			modelo: Enlazado,
			dibujar: dibujarEnlazado,
			ajustes: { nulos: { titulo: 'Mostrar enlaces nulos', inicial: true } },
			reglas: [seLlegaATodos, enlacesNulos],
			costes: [
				{ operacion: 'Ir a un hijo', medio: '1', peor: '1', porque: 'Es seguir un enlace.' },
				{ operacion: 'Ir al padre', medio: 'n', peor: 'n', porque: 'Ningún enlace sube: hay que buscarlo desde la raíz. Con un enlace más por nodo costaría lo mismo que ir a un hijo.' },
				{ operacion: 'Añadir en un sitio elegido', medio: '1', peor: '1', porque: 'Se cambia un solo enlace, esté donde esté.' },
				{ operacion: 'Quitar un nodo', medio: 'n', peor: 'n', porque: 'Cambiar el enlace es inmediato, pero antes hay que encontrar a su padre y, si tiene hijos, al último del árbol.' },
				{ operacion: 'Encontrar el primer hueco', medio: 'n', peor: 'n', porque: 'Hay que recorrer el árbol por niveles hasta dar con él.' },
				{ operacion: 'Medir la altura o ver qué forma tiene', medio: 'n', peor: 'n', porque: 'Hay que pasar por todos los nodos.' }
			],
			memoria: 'dos enlaces por nodo, y más de la mitad son nulos. A cambio, da igual la forma que tenga el árbol.',
			escenarios: [
				{ titulo: '¿Qué forma tiene?', texto: 'Cuatro preguntas sobre el mismo árbol: si es lleno, completo, perfecto o degenerado. Cada una mira una cosa distinta.', mostrar: [CLASIFICAR], muestra: ['forma.lleno.no', 'enlazado.completo.si', 'forma.perfecto.no', 'forma.degenerado.no', 'forma.fin'] },
				{ titulo: 'Lleno, pero no completo', texto: 'Cada nodo tiene dos hijos o ninguno, y aun así hay huecos en medio de un nivel.', parametros: { ejemplo: 'lleno' }, mostrar: [CLASIFICAR], muestra: ['forma.lleno.si', 'enlazado.completo.no'] },
				{ titulo: 'De completo a perfecto', texto: 'Solo faltaba una hoja. Va al primer hueco, y con ella el árbol cumple tres de las cuatro formas.', mostrar: [...rellenar('G'), CLASIFICAR], muestra: ['enlazado.hueco', 'enlazado.engancha', 'forma.perfecto.si'] },
				{ titulo: 'Una lista disfrazada', texto: 'Tuerce a un lado y a otro, pero nunca se abre: tiene tantos niveles como nodos.', parametros: { ejemplo: 'zigzag' }, mostrar: [CLASIFICAR, ALTURA], muestra: ['forma.degenerado.si', 'altura.una', 'altura.lista'] },
				{ titulo: 'Cuánto mide', texto: 'Se calcula de abajo arriba: cada nodo le suma uno a su rama más alta.', parametros: { ejemplo: 'cualquiera' }, mostrar: [ALTURA], muestra: ['altura.hojas', 'altura.dos', 'altura.fin'] },
				{ titulo: 'Quitar', texto: 'F es una hoja y se va sin más. B tiene hijos, y otro valor ocupa su sitio.', mostrar: [quitar('F'), quitar('B')], muestra: ['enlazado.quitar.suelta', 'quitar.ultimo', 'enlazado.quitar.sube', 'enlazado.quitar.vacio'] }
			],
			retos: [
				{
					titulo: 'Lleno y completo, pero no perfecto', texto: 'Parte del árbol perfecto y consigue uno que sea lleno y completo sin ser perfecto. Compruébalo.', parametros: { ejemplo: 'perfecto' }, limite: 3,
					pista: 'Para seguir siendo lleno hay que quitar las hojas de dos en dos.', solucion: [quitar('G'), quitar('F'), CLASIFICAR],
					logrado: ({ modelo: { formas } }) => Boolean(formas?.lleno && formas.completo && !formas.perfecto)
				},
				{
					titulo: 'Las cuatro a la vez', texto: 'Hay un árbol que es lleno, completo, perfecto y degenerado. Encuéntralo y compruébalo.', parametros: { ejemplo: 'cadena' }, limite: 3,
					pista: 'Cuantos menos nodos haya, menos cosas pueden fallar.', solucion: [quitar('C'), quitar('B'), CLASIFICAR],
					logrado: ({ modelo: { formas } }) => Boolean(formas?.perfecto && formas.degenerado)
				}
			]
		},
		arreglo: {
			titulo: 'En un arreglo',
			resumen: 'Sin enlaces: la posición de cada valor dice quién es su padre y quiénes son sus hijos.',
			modelo: EnArreglo,
			// Sin una vista elegida, en un teléfono se usa la que cabe.
			dibujar: (l, m, ajustes) => (ajustes.estrecho ? dibujarEstrecho : dibujarAmbos)(l, m),
			vistas: { ambos: { titulo: 'Con los sitios vacíos', dibujar: dibujarAmbos }, estrecho: { titulo: 'Más junto', dibujar: dibujarEstrecho } },
			vistaMovil: 'estrecho',
			reglas: [conPadre, nivelesEnteros],
			costes: [
				{ operacion: 'Ir a un hijo o al padre', medio: '1', peor: '1', porque: 'Es una multiplicación o una división.' },
				{ operacion: 'Añadir en un sitio elegido', medio: '1', peor: '2ⁿ', porque: 'Si hace falta otro nivel, hay que pasar todo a un arreglo el doble de grande. En un árbol torcido son muchas más casillas que nodos.' },
				{ operacion: 'Añadir al final de un árbol completo', medio: '1 amortizado', peor: 'n', porque: 'Si se lleva la cuenta de cuántos hay, va justo detrás del último. Solo cuesta cuando el arreglo está lleno.' },
				{ operacion: 'Quitar una hoja', medio: '1', peor: '1', porque: 'Se vacía su casilla. Si el nodo tiene hijos, hay que buscar además la última ocupada.' },
				{ operacion: 'Medir la altura', medio: 'n', peor: '2ⁿ', porque: 'Se busca desde el final la última casilla ocupada. Si se lleva apuntada, basta con una cuenta.' },
				{ operacion: 'Memoria', medio: 'n', peor: '2ⁿ', porque: 'Si es completo, como mucho sobra el último nivel casi entero. Si es degenerado, cada nodo dobla el arreglo: con 20 harían falta más de un millón de casillas.' }
			],
			memoria: 'ningún enlace, pero hay que dejar sitio a los que no están.',
			escenarios: [
				{ titulo: 'Posiciones que se calculan', texto: 'De un nodo se llega a sus hijos y a su padre con una cuenta. No hay ningún enlace guardado.', mostrar: [verParientes('B'), verParientes('E')], muestra: ['arreglo.hijos', 'arreglo.hijos.dos', 'arreglo.hijos.fuera', 'arreglo.padre'] },
				{ titulo: 'Un árbol torcido gasta mucho', texto: 'Cada nivel dobla el arreglo. Para cinco nodos en cadena acaban haciendo falta 31 casillas.', parametros: { ejemplo: 'cadena' }, mostrar: [colgar('D', 'C', 'der'), colgar('E', 'D', 'der')], muestra: ['arreglo.calcula', 'arreglo.crece', 'arreglo.entra'] },
				{ titulo: 'Un árbol completo no deja huecos', texto: 'Los valores entran uno detrás de otro y solo sobra sitio al final. Así se guarda un montículo.', mostrar: rellenar('G', 'H'), muestra: ['arreglo.hueco', 'arreglo.hueco.fuera', 'arreglo.entra'] },
				{ titulo: 'Un hueco que se ve', texto: 'Este árbol es lleno, pero en el arreglo quedan casillas vacías en medio: no es completo.', parametros: { ejemplo: 'lleno' }, mostrar: [CLASIFICAR], muestra: ['forma.lleno.si', 'arreglo.completo.no'] },
				{ titulo: 'Quitar un nodo con hijos', texto: 'El último valor cambia de casilla y todo lo demás se queda donde estaba.', mostrar: [quitar('B')], muestra: ['quitar.interno', 'quitar.ultimo', 'arreglo.quitar.sube'] },
				{ titulo: 'La altura, de un vistazo', texto: 'La última casilla ocupada dice cuántos niveles hay, sin recorrer el árbol.', parametros: { ejemplo: 'cualquiera' }, mostrar: [ALTURA], muestra: ['arreglo.altura.ultima', 'arreglo.altura.fin'] }
			],
			retos: [
				{
					titulo: 'El doble de sitio para uno más', texto: 'Añade un solo valor que obligue a cambiar a un arreglo más grande.', limite: 1,
					pista: 'El arreglo da para tres niveles. Cuelga algo del último.', solucion: [colgar('X', 'E', 'izq')], logrado: ({ claves }) => claves.includes('arreglo.crece')
				},
				{
					titulo: 'Tapar los huecos', texto: 'Haz que este árbol sea completo sin quitar nada, y compruébalo.', parametros: { ejemplo: 'lleno' }, limite: 3,
					pista: 'Faltan los dos hijos del mismo nodo.', solucion: [...rellenar('F', 'G'), CLASIFICAR],
					logrado: ({ modelo, operaciones }) => Boolean(modelo.formas?.completo) && !operaciones.includes('quitar')
				}
			]
		}
	}
});
