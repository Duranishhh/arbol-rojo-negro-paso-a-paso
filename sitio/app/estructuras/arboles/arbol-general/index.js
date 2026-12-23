import { definir, texto, opcion, elemento } from '../../../nucleo/definir.js';
import { ConListaDeHijos, ConHermanos, MAX_NODOS } from './modelo.js';
import { conListado, dibujarHijos, dibujarHermanos, dibujarHermanosCompacto } from './dibujo.js';
import { EJEMPLOS } from './ejemplos.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Operaciones --------------------------------------------------------------

const NOMBRES = ['Viajes', 'Bodas', 'Barcos', 'Fiesta', 'Trenes', 'Cartas', 'Juegos', 'Libros', 'Dibujos', 'Recetas', 'Playa', 'Nieve', 'Gatos', 'Perros', 'Mapas', 'Notas', 'Cuentas', 'Radio'];
const SIN_ARBOL = [['raíz', 'Nadie: será la raíz']];
const nodosDe = m => m.nodos().map(n => [n.id, n.v]);

/** Un nombre sin usar: otra carpeta o, si el árbol es de números, el siguiente. */
function nombreLibre(m, azar) {
	const usados = m.nodos().map(n => n.v);
	const deNumeros = usados.length > 0 && usados.every(v => /^\d+$/.test(v));
	return deNumeros ? String(Math.max(...usados.map(Number)) + 1) : azar.elegir(NOMBRES.filter(v => !usados.includes(v)));
}

const operaciones = {
	agregar: {
		titulo: 'Añadir', principal: true,
		campos: [
			texto('nombre', 'Nombre', { largo: 8, patron: /^[\p{L}\d]+$/u, ayuda: 'usa letras o números, sin espacios.', proponer: nombreLibre }),
			elemento('padre', 'Cuelga de', m => (m.raiz ? nodosDe(m) : SIN_ARBOL)),
			opcion('lugar', 'Entre sus hijos', [['final', 'el último'], ['primero', 'el primero']])
		],
		ayuda: 'Cuelga un nodo de otro. También puedes tocar en el dibujo al que será su padre.'
	},
	quitar: { titulo: 'Quitar', campos: [elemento('nodo', 'Nodo', nodosDe)], ayuda: 'Se va con todo lo que cuelga de él.', frecuencia: 3 },
	recorrer: {
		titulo: 'Recorrer', campos: [opcion('orden', 'En', [['preorden', 'preorden'], ['postorden', 'postorden'], ['niveles', 'orden de niveles']])],
		ayuda: 'Pasa por todos los nodos y los va escribiendo.'
	},
	medirAltura: { titulo: 'Altura', ayuda: 'Cuántos niveles tiene, contando de abajo arriba' },
	verGrado: { titulo: 'Grado', campos: [elemento('nodo', 'Nodo', nodosDe)], ayuda: 'Cuántos hijos tiene un nodo.' }
};

const agregar = (nombre, padre, lugar = 'final') => ['agregar', { nombre, padre, lugar }];
const quitar = nodo => ['quitar', { nodo }];
const recorrer = orden => ['recorrer', { orden }];
const verGrado = nodo => ['verGrado', { nodo }];
const ALTURA = ['medirAltura', {}];
const GIRAR = ['girar', {}];

// ---- Reglas -------------------------------------------------------------------

const seLlegaATodos = {
	texto: 'Desde la raíz se puede llegar a todos los nodos.',
	revisar: m => {
		const alcanzados = m.nodos();
		const perdidos = m.enMemoria().filter(n => !alcanzados.includes(n));
		return perdidos.length === 0 || perdidos;
	}
};

const unSoloEnlace = texto => ({
	texto,
	revisar: m => {
		const nodos = m.enMemoria();
		const senalados = nodos.flatMap(n => m.enlacesDe(n));
		const mal = nodos.filter(n => senalados.filter(s => s === n).length !== (n === m.raiz ? 0 : 1));
		return mal.length === 0 || mal;
	}
});

const unEnlaceMenos = {
	texto: 'Hay justo un enlace menos que nodos.',
	revisar: m => !m.raiz || m.enMemoria().flatMap(n => m.enlacesDe(n)).length === m.enMemoria().length - 1
};

// ---- Variantes ----------------------------------------------------------------

const parametros = { ejemplo: { titulo: 'Árbol', opciones: Object.entries(EJEMPLOS).map(([id, e]) => [id, e.titulo]), inicial: 'carpetas' } };

const RECORRIDOS = ['preorden', 'postorden', 'niveles'].map(recorrer);
const casosLimite = [
	{ parametros: { ejemplo: 'vacio' }, acciones: [quitar('Disco'), verGrado('Disco'), ...RECORRIDOS, ALTURA, agregar('solo', 'raíz'), ...RECORRIDOS, ALTURA, verGrado('Solo'), quitar('Solo')] },
	[agregar('FOTOS', 'Disco'), agregar('Uno', 'Nadie'), quitar('Nadie'), verGrado('Nadie'), quitar('Disco'), agregar('Otro', 'raíz')],
	[agregar('A', 'Notas'), agregar('B', 'A'), agregar('C', 'B'), agregar('D', 'B', 'primero'), ALTURA],
	Array.from({ length: MAX_NODOS + 1 }, (_, i) => agregar(`N${i}`, 'Música', i % 2 ? 'primero' : 'final')),
	[quitar('Playa'), quitar('Gatos'), quitar('Nieve'), quitar('Textos'), quitar('Fotos'), quitar('Música'), ALTURA],
	{ parametros: { ejemplo: 'numeros' }, acciones: [...RECORRIDOS, ALTURA, quitar('4'), agregar('10', '3')] }
];
const conGiro = casos => casos.map(c => (Array.isArray(c) ? [GIRAR, ...c, GIRAR] : { ...c, acciones: [GIRAR, ...c.acciones, GIRAR, GIRAR] }));

/** Las dos vistas. Si nadie ha elegido una, en un teléfono se usa la que cabe. */
const conVistas = (dibujarArbol, compacto = dibujarArbol) => {
	const completo = conListado(dibujarArbol);
	return {
		dibujar: (l, m, ajustes) => (ajustes.estrecho ? compacto : completo)(l, m),
		vistas: { completo: { titulo: 'Árbol y listado', dibujar: completo }, arbol: { titulo: 'Solo el árbol', dibujar: compacto } },
		vistaMovil: 'arbol'
	};
};

const estados = ['activo', 'nuevo', 'borrar', 'visitado', 'solucion'];
const leyenda = { visitado: 'Ya ha salido', solucion: 'El camino o el nodo que da la respuesta' };

export default definir({
	id: 'arbol-general',
	textos,
	guia,
	estados,
	comun: { parametros, leyenda },
	variantes: {
		hijos: {
			titulo: 'Lista de hijos',
			resumen: 'Cada nodo guarda una lista con un enlace a cada uno de sus hijos.',
			modelo: ConListaDeHijos,
			...conVistas(dibujarHijos),
			operaciones,
			reglas: [seLlegaATodos, unSoloEnlace('Cada nodo está en la lista de un solo padre. La raíz, en ninguna.'), unEnlaceMenos],
			costes: [
				{ operacion: 'Ir a un hijo concreto', medio: '1', peor: '1', porque: 'Su enlace está en la lista, en una posición conocida.' },
				{ operacion: 'Añadir el último hijo', medio: '1 amortizado', peor: 'n', porque: 'Solo cuesta si la lista está llena y hay que mudarla a otra más grande.' },
				{ operacion: 'Añadir el primer hijo', medio: 'n', peor: 'n', porque: 'Todos los enlaces de la lista se corren un sitio. Aquí n es el número de hermanos.' },
				{ operacion: 'Buscar al padre de un nodo', medio: 'n', peor: 'n', porque: 'Los enlaces solo bajan: hay que buscarlo desde la raíz, salvo que se guarde también un enlace hacia arriba.' },
				{ operacion: 'Ver el grado de un nodo', medio: '1', peor: '1', porque: 'Es lo larga que es su lista. Para el grado del árbol hay que mirar todos los nodos.' },
				{ operacion: 'Quitar una rama', medio: 'n', peor: 'n', porque: 'Hay que encontrar a su padre y, después, liberar uno a uno todos los nodos de la rama.' },
				{ operacion: 'Recorrerlo o medir su altura', medio: 'n', peor: 'n', porque: 'Hay que pasar una vez por cada nodo.' }
			],
			memoria: 'una lista por nodo, más larga cuantos más hijos tenga.',
			escenarios: [
				{ titulo: 'Listar un disco', texto: 'El preorden escribe cada carpeta y, debajo, lo que contiene. El árbol y el listado dicen lo mismo.', mostrar: [recorrer('preorden')], muestra: ['hijos.pre.baja', 'hijos.pre.hermano', 'hijos.pre.vuelve'] },
				{ titulo: 'Un hijo más', texto: 'Fotos ya tiene tres carpetas dentro. Añadir otra es alargar su lista; ponerla la primera, correr las demás.', mostrar: [agregar('Bodas', 'Fotos'), agregar('Barcos', 'Fotos', 'primero')], muestra: ['hijos.agregar.final', 'hijos.agregar.primero'] },
				{ titulo: 'Quitar una rama', texto: 'Al borrar Textos se va también todo lo que tiene dentro, de abajo arriba.', mostrar: [quitar('Textos')], muestra: ['quitar.rama', 'hijos.quitar.ultimo', 'quitar.libera'] },
				{
					titulo: 'Altura y grado', texto: 'Cuántos niveles tiene el árbol, contando desde las hojas, y cuántos hijos tiene un nodo.', mostrar: [ALTURA, verGrado('Textos')],
					muestra: ['altura.hojas', 'altura.nodo', 'altura.uno', 'hijos.altura.fin', 'hijos.grado', 'grado.arbol']
				},
				{ titulo: 'Primero lo de dentro', texto: 'Para borrar una carpeta hay que vaciarla antes. Es el postorden.', mostrar: [recorrer('postorden')], muestra: ['post.inicio', 'post.hoja', 'post.nodo'] },
				{ titulo: 'Fila a fila', texto: 'Por niveles, los hijos de una fila forman la siguiente. Aquí salen del 1 al 9.', parametros: { ejemplo: 'numeros' }, mostrar: [recorrer('niveles')], muestra: ['niv.raiz', 'niv.nivel', 'niv.fin'] }
			],
			retos: [
				{
					titulo: 'Un nivel más', texto: 'Añade un solo nodo de forma que el árbol gane un nivel.', limite: 1,
					pista: 'Solo crece si cuelgas algo del nodo que está más abajo.', solucion: [agregar('Lunes', 'Notas')], logrado: ({ modelo }) => modelo.altura() === 5
				},
				{
					titulo: 'Que solo quede la raíz', texto: 'Deja el árbol con un único nodo en tres movimientos.', limite: 3,
					pista: 'Al quitar un nodo se va toda su rama.', solucion: ['Fotos', 'Música', 'Textos'].map(quitar), logrado: ({ modelo }) => modelo.nodos().length === 1
				}
			],
			casosLimite
		},
		hermano: {
			titulo: 'Primer hijo y siguiente hermano',
			resumen: 'Cada nodo guarda solo dos enlaces: a su primer hijo y al hermano que va detrás. El mismo árbol se puede ver como binario.',
			modelo: ConHermanos,
			...conVistas(dibujarHermanos, dibujarHermanosCompacto),
			operaciones: { ...operaciones, girar: { titulo: 'Girar', ayuda: 'Ver el mismo árbol como binario, o enderezarlo' } },
			reglas: [
				seLlegaATodos,
				unSoloEnlace('A cada nodo lo señala uno solo: su padre o el hermano que va delante. A la raíz, nadie.'),
				{ texto: 'La raíz no tiene hermanos.', revisar: m => !m.raiz || m.raiz.sig === null || [m.raiz] }
			],
			costes: [
				{ operacion: 'Añadir el primer hijo', medio: '1', peor: '1', porque: 'Son dos enlaces, por muchos hermanos que haya.' },
				{ operacion: 'Añadir el último hijo', medio: 'n', peor: 'n', porque: 'Hay que pasar por todos los hermanos; aquí n es cuántos son. Se evita guardando también un enlace al último.' },
				{ operacion: 'Ir a un hijo concreto', mejor: '1', medio: 'n', peor: 'n', porque: 'Solo se llega directamente al primero. A los demás, de hermano en hermano.' },
				{ operacion: 'Quitar una rama', medio: 'n', peor: 'n', porque: 'Hay que encontrar a quien la señala y, después, liberar uno a uno todos los nodos de la rama.' },
				{ operacion: 'Recorrerlo o medir su altura', medio: 'n', peor: 'n', porque: 'Hay que pasar una vez por cada nodo.' },
				{ operacion: 'Buscar al padre de un nodo', medio: 'n', peor: 'n', porque: 'Ningún enlace vuelve hacia el padre: hay que buscarlo desde la raíz, salvo que se guarde también un enlace hacia arriba.' },
				{ operacion: 'Ver el grado de un nodo', medio: 'n', peor: 'n', porque: 'Hay que contar a sus hijos de hermano en hermano; aquí n es cuántos son.' },
				{ operacion: 'Verlo como binario', medio: '1', peor: '1', porque: 'No cambia ningún enlace, solo la manera de leerlos.' }
			],
			memoria: 'dos enlaces por nodo, tenga los hijos que tenga.',
			escenarios: [
				{ titulo: 'El mismo árbol, visto como binario', texto: 'Con dos enlaces por nodo basta para cualquier árbol. Al ladearlo se ve que ya era binario.', mostrar: [GIRAR], muestra: ['girar.enlaces', 'girar.gira', 'girar.hermanos', 'girar.raiz'] },
				{ titulo: 'Un hijo al final', texto: 'El padre solo conoce al primero: hay que ir de hermano en hermano hasta el último.', mostrar: [agregar('Bodas', 'Fotos')], muestra: ['hermano.agregar.busca', 'hermano.agregar.sigue', 'hermano.agregar.final'] },
				{ titulo: 'Un hijo al principio', texto: 'Dos enlaces y listo, sin mirar a los demás. Eso sí, en el orden correcto.', mostrar: [agregar('Bodas', 'Fotos', 'primero')], muestra: ['hermano.agregar.antes', 'hermano.agregar.primero'] },
				{ titulo: 'Quitar una rama', texto: 'Fotos es el primer hijo y Nieve va en medio: cada uno lo señala alguien distinto.', mostrar: [quitar('Nieve'), quitar('Fotos')], muestra: ['hermano.quitar.busca', 'hermano.quitar.enMedio', 'hermano.quitar.primero', 'hermano.quitar.corta'] },
				{ titulo: 'Muchos hermanos: una cadena', texto: 'Este árbol solo tiene dos niveles. Girado como binario, tiene seis.', parametros: { ejemplo: 'estrella' }, mostrar: [GIRAR, ALTURA], muestra: ['girar.gira', 'altura.hojas.girado', 'hermano.altura.fin'] },
				{ titulo: 'Listar un disco con dos enlaces', texto: 'Primero el hijo, después el hermano: sale el mismo listado de siempre.', mostrar: [recorrer('preorden')], muestra: ['hermano.pre.baja', 'hermano.pre.hermano', 'hermano.pre.vuelve', 'hermano.pre.fin'] }
			],
			retos: [
				{
					titulo: 'Crece uno y el otro no', texto: 'Añade un solo nodo de forma que el binario gane un nivel y el árbol siga midiendo lo mismo.', limite: 1,
					pista: 'En el binario, cada hermano queda un nivel por debajo del anterior.', solucion: [agregar('Listas', 'Clases')],
					logrado: ({ modelo }) => modelo.altura() === 4 && modelo.alturaBinaria() === 8
				},
				{
					titulo: 'Sin molestar a los hermanos', texto: 'Añade un hijo más a Fotos sin pasar por ninguno de los que ya tiene.', limite: 1,
					pista: 'Desde el padre, solo hay uno al que se llega directamente.', solucion: [agregar('Bodas', 'Fotos', 'primero')],
					logrado: ({ modelo, claves }) => claves.includes('hermano.agregar.primero') && modelo.hijosDe(modelo.buscar('Fotos')).length === 4
				}
			],
			casosLimite: [...casosLimite, ...conGiro(casosLimite)]
		}
	}
});
