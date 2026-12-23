// Lo que comparten el trie y el trie comprimido: un árbol en el que cada rama
// lleva letras y cada nodo es el texto que se lee al llegar a él desde la raíz.

import { Modelo } from '../../../nucleo/modelo.js';
import { texto } from '../../../nucleo/definir.js';

export const MAX_PALABRAS = 10;
export const MAX_LETRAS = 8;

const ALFABETO = 'aábcdeéfghiíjklmnñoópqrstuúüvwxyz';
export const compararLetras = (a, b) => ALFABETO.indexOf(a) - ALFABETO.indexOf(b);

export const leer = letras => letras.map(l => l.v).join('');
export const entreComillas = (escrito, id) => ({ texto: `«${escrito}»`, id });

/**
 * Un nodo guarda las letras de la rama que llega hasta él:
 * { id, letras: [datos], fin, hijos: [nodos, por orden alfabético] }.
 */
export class ArbolDePalabras extends Modelo {
	crear() {
		this.raiz = this.nodo([]);
		this.cuantas = 0;
		this.soltar();
	}

	nodo(letras, fin = false) {
		return { id: this.id(), letras, fin, hijos: [] };
	}

	// ---- La palabra con la que se trabaja ---------------------------------------

	/** Pone la palabra en la cinta y se coloca en la raíz. */
	empezar(palabra, titulo = 'Palabra') {
		this.titulo = titulo;
		this.palabra = [...palabra].map(letra => this.dato(letra));
		this.leidas = 0;
		this.camino = [this.raiz];
	}

	/** Al acabar una operación no queda nada a medias. */
	soltar() {
		this.titulo = null;
		this.palabra = null;
		this.leidas = 0;
		this.camino = null;
		this.zona = null;
		this.salida = null;
	}

	get escrita() {
		return entreComillas(leer(this.palabra));
	}

	get actual() {
		return this.camino.at(-1);
	}

	/** Un nodo se nombra por lo que se lee al llegar a él. */
	nombrar(camino = this.camino) {
		const { id } = camino.at(-1);
		return camino.length === 1 ? { texto: 'la raíz', id } : entreComillas(textoDe(camino), id);
	}

	/** Falta sitio para otra palabra. Volver a guardar una que ya está sí se puede. */
	noCabe(palabra) {
		if (this.cuantas < MAX_PALABRAS || this.palabras().includes(palabra)) {
			return false;
		}
		this.paso('lleno', { maximo: MAX_PALABRAS });
		return true;
	}

	// ---- Ramas ------------------------------------------------------------------

	/** La rama de un nodo que empieza por esa letra. No puede haber dos. */
	rama(nodo, letra) {
		return nodo.hijos.find(h => h.letras[0].v === letra.v);
	}

	colgar(padre, hijo) {
		padre.hijos.push(hijo);
		padre.hijos.sort((a, b) => compararLetras(a.letras[0].v, b.letras[0].v));
	}

	// ---- Recorrer ---------------------------------------------------------------

	/** Apunta todas las palabras que hay desde donde estamos, por orden alfabético. */
	recoger() {
		const partida = this.camino;
		const caminos = caminosDesde(partida);
		const pendientes = caminos.filter(c => c.at(-1).fin);
		this.salida = [];
		for (const camino of caminos) {
			this.contar('visitas');
			if (camino.at(-1).fin) {
				pendientes.shift();
				this.apuntar(camino, pendientes);
			}
		}
		this.camino = partida;
	}

	/** Va del último nodo apuntado al siguiente y dice por dónde se llega. */
	apuntar(camino, pendientes) {
		const anterior = this.camino;
		const nodo = camino.at(-1);
		this.camino = camino;
		this.salida.push({ id: `s${nodo.id}`, v: textoDe(camino), desde: `/${nodo.id}` });
		const datos = { nodo: this.nombrar(), otra: pendientes.length > 0 ? entreComillas(textoDe(pendientes[0])) : '' };
		const marcas = { encontrado: [nodo] };
		if (camino === anterior) {
			this.paso('completar.propia', datos, marcas);
			return;
		}
		const comun = anterior.filter(n => camino.includes(n));
		const clave = comun.length === anterior.length ? 'completar.avanza' : 'completar.vuelve';
		this.paso(clave, { ...datos, desde: this.nombrar(comun) }, marcas, this.elegirEntre(pendientes));
	}

	/** Pregunta cuál sale ahora, si queda más de una. La buena no va siempre primero. */
	elegirEntre(pendientes) {
		if (pendientes.length === 0) {
			return {};
		}
		const correcta = this.salida.length % 2;
		return { respuesta: { correcta, opciones: correcta ? ['{otra}', '{nodo}'] : ['{nodo}', '{otra}'] } };
	}

	listar() {
		if (this.cuantas === 0) {
			this.paso('vacio');
			return;
		}
		this.camino = [this.raiz];
		this.paso('listar.inicio', {}, { activo: [this.raiz] });
		this.recoger();
		this.paso('listar.fin', { cuantas: this.cuantas });
		this.soltar();
	}

	vaciar() {
		this.raiz.hijos = [];
		this.cuantas = 0;
		this.paso('vaciar');
	}

	// ---- Consultas --------------------------------------------------------------

	nodos() {
		return caminosDesde([this.raiz]).map(c => c.at(-1));
	}

	palabras() {
		return caminosDesde([this.raiz]).filter(c => c.at(-1).fin).map(textoDe);
	}

	describir() {
		return this.cuantas === 0 ? 'Solo está la raíz: no hay palabras guardadas.' : `Palabras guardadas: ${this.palabras().join(', ')}. Nodos, con la raíz: ${this.nodos().length}.`;
	}
}

/** Todos los caminos que continúan uno dado, él incluido, por orden alfabético. */
function caminosDesde(camino) {
	return [camino, ...camino.at(-1).hijos.flatMap(hijo => caminosDesde([...camino, hijo]))];
}

const textoDe = camino => leer(camino.flatMap(n => n.letras));

// ---- Piezas para index.js y textos.js -------------------------------------------

const DE_PRUEBA = [
	'casa', 'casas', 'caso', 'casero', 'casco', 'cama', 'camino', 'camisa', 'cosa', 'coser', 'sol', 'sola', 'solo', 'solar', 'sal', 'salsa', 'pan', 'panal', 'pata',
	'mar', 'mares', 'marea', 'marco', 'tren', 'tres', 'trece', 'rosa', 'rosal', 'romano', 'romance', 'árbol', 'niño', 'niña'
];

const campo = (titulo, proponer) => texto('palabra', titulo, {
	largo: MAX_LETRAS, minusculas: true, patron: /^[a-záéíóúüñ]+$/i, ayuda: 'solo letras, sin espacios ni números.', proponer
});

export const palabraNueva = campo('Palabra', (m, azar) => azar.elegir(DE_PRUEBA));

/** Casi siempre una que está; a veces, solo su principio o cualquier otra. */
export const palabraPresente = campo('Palabra', (m, azar) => {
	const dentro = m.palabras();
	const suerte = azar.real();
	if (dentro.length === 0 || suerte < 0.15) {
		return azar.elegir(DE_PRUEBA);
	}
	const elegida = azar.elegir(dentro);
	return suerte < 0.35 ? elegida.slice(0, azar.entre(1, elegida.length)) : elegida;
});

export const prefijo = campo('Prefijo', (m, azar) => {
	const dentro = m.palabras();
	const elegida = azar.elegir(dentro.length > 0 && azar.real() < 0.85 ? dentro : DE_PRUEBA);
	return elegida.slice(0, azar.entre(1, Math.min(3, elegida.length)));
});

export const insertar = (...palabras) => palabras.map(palabra => ['insertar', { palabra }]);

export const ramasDistintas = {
	texto: 'De un nodo nunca salen dos ramas que empiecen por la misma letra.',
	revisar: m => {
		const mal = m.nodos().filter(n => new Set(n.hijos.map(h => h.letras[0].v)).size < n.hijos.length);
		return mal.length === 0 || mal;
	}
};

export const marcasJustas = {
	texto: 'Hay tantas marcas de fin como palabras guardadas.',
	revisar: m => m.nodos().filter(n => n.fin).length === m.cuantas
};

const SIGUIENTE = { t: 'Las ramas se toman por orden alfabético. ¿Qué palabra sale ahora?' };

/** Lo que se cuenta igual en los dos: recorrer, vaciar y quitar la marca. */
export const textosDePalabras = {
	'lleno': { t: 'En el dibujo caben {maximo} palabras. Elimina alguna para seguir.' },
	'vacio': { t: 'Solo está la raíz: no hay ninguna palabra que recorrer.' },
	'vaciar': { t: 'El trie queda vacío: solo está la raíz, sin ninguna palabra guardada.' },
	'completar.zona': {
		t: 'Hemos llegado a {nodo}. Las palabras que empiezan así están todas aquí, desde este nodo en adelante.',
		porque: 'Todo camino que pasa por este nodo empieza por esas letras. Y ninguna otra palabra puede empezar por ellas sin pasar por él.'
	},
	'completar.propia': { t: '{nodo} ya tiene marca de fin: es una palabra completa, y la primera que apuntamos.' },
	'completar.avanza': {
		t: 'Desde {desde} seguimos adelante. Si hay varias ramas, se toma la que va antes en el alfabeto. La siguiente marca de fin es la de {nodo}.',
		pregunta: SIGUIENTE
	},
	'completar.vuelve': {
		t: 'Por ahí no queda nada más. Volvemos hasta {desde} y tomamos su rama siguiente, que lleva a {nodo}.',
		pregunta: SIGUIENTE
	},
	'completar.fin': {
		t: 'No queda nada por recorrer en el recuadro. Hay {cuantas} {cuantas|palabra que empieza|palabras que empiezan} por {palabra}.',
		porque: 'Lo que queda fuera del recuadro ni se ha mirado: ahí no puede haber palabras que empiecen así.'
	},
	'listar.inicio': { t: 'Recorremos el trie entero desde la raíz para leer todas las palabras.' },
	'listar.fin': {
		t: 'Recorrido terminado: {cuantas|ha salido|han salido} {cuantas} {cuantas|palabra|palabras}. El orden alfabético sale solo, sin tener que ordenar nada.',
		porque: 'De cada nodo se toma primero la rama que va antes en el alfabeto. Y una palabra sale antes que las que la continúan. Aquí una vocal con tilde cuenta como otra letra, justo detrás de la que no la lleva.'
	},
	'eliminar.marca': {
		t: 'Quitamos la marca de fin de {nodo}, su contorno doble: ya no es una palabra guardada.',
		porque: 'Con esto ya no se encontraría. Lo que viene ahora es limpiar: borrar los nodos que no sirven a ninguna otra palabra.'
	}
};
