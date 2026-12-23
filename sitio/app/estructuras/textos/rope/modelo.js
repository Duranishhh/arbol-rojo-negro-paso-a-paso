import { Modelo } from '../../../nucleo/modelo.js';
import { separar, leer, decir } from './letras.js';

export const MAX_LETRAS = 32;
export const MAX_HOJAS = 12;
/** Lo que se procura no pasar en cada hoja al repartir un texto nuevo. */
const LETRAS_POR_HOJA = 6;

// ---- Preguntas a un trozo de cuerda ---------------------------------------------
// Una hoja es { id, letras }. Un nodo es { id, peso, izq, der } y no guarda
// texto: su peso dice cuántas letras hay en su lado izquierdo.

export const esHoja = nodo => Boolean(nodo.letras);
export const hojasDe = nodo => (esHoja(nodo) ? [nodo] : [...hojasDe(nodo.izq), ...hojasDe(nodo.der)]);
export const letrasDe = nodo => hojasDe(nodo).flatMap(hoja => hoja.letras);
export const alturaDe = nodo => (esHoja(nodo) ? 0 : 1 + Math.max(alturaDe(nodo.izq), alturaDe(nodo.der)));
export const nodosDe = nodo => (esHoja(nodo) ? [] : [nodo, ...nodosDe(nodo.izq), ...nodosDe(nodo.der)]);

/** Letras que tiene. Con los pesos basta bajar por la derecha, sin mirar todas las hojas. */
export const largoDe = nodo => (esHoja(nodo) ? nodo.letras.length : nodo.peso + largoDe(nodo.der));

/** Los enlaces que llevan de la raíz a la hoja más lejana. */
function caminoMasLargo(nodo) {
	if (esHoja(nodo)) {
		return [];
	}
	const lado = alturaDe(nodo.izq) >= alturaDe(nodo.der) ? 'izq' : 'der';
	return [`${nodo.id}.${lado}`, ...caminoMasLargo(nodo[lado])];
}

/**
 * Un texto repartido en las hojas de un árbol. Lo normal es que haya un solo
 * árbol; mientras se corta y se une hay varios trozos, siempre en el orden en
 * que se lee el texto.
 */
export class Cuerda extends Modelo {
	crear() {
		this.empezar('Hola me llamo Simón');
	}

	empezar(escrito) {
		this.soltar();
		this.trozos = [this.levantar(this.repartir(separar(escrito)))];
	}

	/** Al acabar una operación no queda nada señalado. */
	soltar() {
		// Posiciones por las que se corta y corchetes bajo el texto.
		this.cortes = [];
		this.tramos = [];
	}

	hoja(letras) {
		return { id: this.id('h'), letras };
	}

	/** Une dos trozos: el nodo nuevo solo apunta cuánto mide el de la izquierda. */
	juntar(izq, der) {
		this.contar('creados');
		return { id: this.id('n'), peso: largoDe(izq), izq, der };
	}

	// ---- Un texto nuevo ----------------------------------------------------------------

	nueva({ frase }) {
		this.empezar(frase);
		const hojas = this.hojas.length;
		this.paso(hojas > 1 ? 'nueva' : 'nueva.hoja', { texto: this.nombrar(this.raiz), hojas, letras: this.largo });
	}

	/** Reparte las letras en hojas cortas, sin partir ninguna palabra. */
	repartir(letras) {
		const hojas = [];
		for (const palabra of letras.join('').match(/[^ ]* ?/g).filter(Boolean)) {
			const ultima = hojas.at(-1);
			if (ultima && ultima.length + palabra.length <= LETRAS_POR_HOJA) {
				ultima.push(...palabra);
			}
			else {
				hojas.push([...palabra]);
			}
		}
		return hojas.map(hoja => this.hoja(hoja.map(v => this.dato(v))));
	}

	/** Un árbol lo más bajo posible con esas hojas. */
	levantar(hojas) {
		if (hojas.length === 1) {
			return hojas[0];
		}
		const mitad = Math.ceil(hojas.length / 2);
		return this.juntar(this.levantar(hojas.slice(0, mitad)), this.levantar(hojas.slice(mitad)));
	}

	// ---- Leer una posición ----------------------------------------------------------------

	leer({ posicion }) {
		if (this.seSale(posicion, this.largo - 1)) {
			return;
		}
		this.dejarUna();
		// El nodo en el que estamos, la posición que buscamos dentro de él y dónde empieza en el texto.
		const sitio = { nodo: this.raiz, quedan: posicion, desde: 0, camino: [] };
		while (!esHoja(sitio.nodo)) {
			this.bajar(sitio);
		}
		const { nodo, quedan, camino } = sitio;
		const letra = nodo.letras[quedan];
		this.paso('leer.hoja', { hoja: this.nombrar(nodo), quedan, letra: decir([letra], letra.id), veces: camino.length }, { visitado: camino, encontrado: [letra] });
		this.soltar();
	}

	/** Un salto: a la izquierda si la posición es menor que el peso; si no, a la derecha, descontándolo. */
	bajar(sitio) {
		const { nodo, quedan, camino } = sitio;
		const izquierda = quedan < nodo.peso;
		const lado = izquierda ? 'izq' : 'der';
		if (!izquierda) {
			sitio.quedan -= nodo.peso;
			sitio.desde += nodo.peso;
		}
		sitio.nodo = nodo[lado];
		sitio.camino = [...camino, `${nodo.id}.${lado}`];
		this.tramos = [{ desde: sitio.desde, hasta: sitio.desde + largoDe(sitio.nodo), texto: `en este trozo, la ${sitio.quedan}` }];
		this.contar('comparaciones');
		const datos = { quedan, peso: nodo.peso, resto: sitio.quedan };
		this.paso(izquierda ? 'leer.izquierda' : 'leer.derecha', datos, { visitado: camino, comparando: [nodo], activo: sitio.camino.slice(-1) }, { respuesta: izquierda ? 0 : 2 });
	}

	// ---- Cortar -------------------------------------------------------------------------------

	partir({ corte: posicion }) {
		if (this.largo === 0) {
			this.paso('partir.vacia');
			return;
		}
		if (this.seSale(posicion, this.largo)) {
			return;
		}
		if (posicion === 0 || posicion === this.largo) {
			this.paso('partir.borde', { posicion });
			return;
		}
		if (!this.cabe(0, this.hojasDeMas(posicion))) {
			return;
		}
		this.dejarUna();
		this.cortes = [posicion];
		this.paso('partir.marca', { posicion });
		this.cortar(posicion, true);
		this.senalarCuerdas();
		this.paso('partir.fin', { primera: this.nombrar(this.trozos[0]), segunda: this.nombrar(this.trozos[1]), creados: this.cuenta.creados || 0 });
	}

	senalarCuerdas() {
		const medio = largoDe(this.trozos[0]);
		this.tramos = [{ desde: 0, hasta: medio, texto: 'primera cuerda' }, { desde: medio, hasta: this.largo, texto: 'segunda cuerda' }];
	}

	/**
	 * Convierte en dos el trozo por el que pasa el corte. Baja desde su raíz
	 * quitando cada nodo que encuentra: uno de sus lados queda entero y suelto, y
	 * por el otro sigue el corte. Después une lo suelto, cada parte por su lado.
	 */
	cortar(posicion, conDetalle) {
		const { sitio, dentro } = this.trozoEn(posicion);
		const [previos, siguientes] = [this.trozos.slice(0, sitio), this.trozos.slice(sitio + 1)];
		const estado = { izquierda: [], derecha: [], centro: this.trozos[sitio], dentro };
		const colocar = () => {
			this.trozos = [...previos, ...estado.izquierda, ...[estado.centro].filter(Boolean), ...estado.derecha, ...siguientes];
		};

		let quitados = 0;
		while (estado.centro && !esHoja(estado.centro)) {
			quitados++;
			this.desmontar(estado, colocar, conDetalle);
		}
		if (quitados > 0 && !conDetalle) {
			this.paso('corte.desmonta', { posicion, quitados }, { activo: [...estado.izquierda, ...estado.derecha] });
		}
		if (estado.centro) {
			this.partirHoja(estado, colocar);
		}
		this.reunir(estado, colocar, conDetalle);
	}

	/** Quita el nodo por el que pasa el corte. Si cae justo en medio, sus dos lados quedan enteros. */
	desmontar(estado, colocar, conDetalle) {
		const { peso, izq, der } = estado.centro;
		const { dentro } = estado;
		if (dentro >= peso) {
			estado.izquierda.push(izq);
		}
		if (dentro <= peso) {
			estado.derecha.unshift(der);
		}
		estado.centro = dentro < peso ? izq : dentro > peso ? der : null;
		estado.dentro = dentro > peso ? dentro - peso : dentro;
		colocar();
		if (conDetalle) {
			const caso = dentro < peso ? 'izquierda' : dentro > peso ? 'derecha' : 'justo';
			const sueltos = caso === 'izquierda' ? [der] : caso === 'derecha' ? [izq] : [izq, der];
			this.paso(`corte.${caso}`, { dentro, peso, resto: estado.dentro, suelto: this.nombrar(sueltos[0]) }, { activo: sueltos, comparando: [estado.centro].filter(Boolean) }, { respuesta: { izquierda: 1, derecha: 0, justo: 2 }[caso] });
		}
	}

	partirHoja(estado, colocar) {
		const { centro, dentro } = estado;
		const entera = this.nombrar(centro).texto;
		const segunda = this.hoja(centro.letras.slice(dentro));
		centro.letras = centro.letras.slice(0, dentro);
		estado.izquierda.push(centro);
		estado.derecha.unshift(segunda);
		estado.centro = null;
		colocar();
		this.contar('copias', segunda.letras.length);
		this.paso('corte.hoja', { hoja: { texto: entera }, primera: this.nombrar(centro), segunda: this.nombrar(segunda) }, { activo: [centro, segunda] });
	}

	/** Une los trozos de cada lado, empezando por los más cercanos al corte. */
	reunir(estado, colocar, conDetalle) {
		const nuevos = [];
		const unir = (lado, i) => {
			const lista = estado[lado];
			const nodo = this.juntar(lista[i], lista[i + 1]);
			lista.splice(i, 2, nodo);
			nuevos.push(nodo);
			colocar();
			if (conDetalle) {
				this.paso('corte.une', { lado, izq: this.nombrar(nodo.izq), der: this.nombrar(nodo.der), peso: nodo.peso }, { nuevo: [nodo] }, this.preguntarPeso(nodo));
			}
		};
		while (estado.izquierda.length > 1) {
			unir('izquierda', estado.izquierda.length - 2);
		}
		while (estado.derecha.length > 1) {
			unir('derecha', 0);
		}
		if (nuevos.length > 0 && !conDetalle) {
			this.paso('corte.reune', { cuantos: nuevos.length }, { nuevo: nuevos });
		}
	}

	/** En qué trozo cae una posición y cuántas letras de ese trozo quedan antes. */
	trozoEn(posicion) {
		let dentro = posicion;
		let sitio = 0;
		while (dentro > largoDe(this.trozos[sitio])) {
			dentro -= largoDe(this.trozos[sitio]);
			sitio++;
		}
		return { sitio, dentro };
	}

	// ---- Unir ------------------------------------------------------------------------------------

	unir() {
		if (this.trozos.length < 2) {
			this.paso('unir.una');
			return;
		}
		this.unirPrimeras('unir');
		this.soltar();
	}

	/** Un nodo nuevo por encima de los dos primeros trozos. */
	unirPrimeras(clave, datos = {}) {
		const [izq, der, ...resto] = this.trozos;
		const nodo = this.juntar(izq, der);
		this.trozos = [nodo, ...resto];
		this.cortes = [];
		this.tramos = [{ desde: 0, hasta: nodo.peso, texto: `peso ${nodo.peso}` }];
		this.paso(clave, { ...datos, izq: this.nombrar(izq), der: this.nombrar(der), peso: nodo.peso }, { nuevo: [nodo] }, this.preguntarPeso(nodo));
	}

	/** Las tres medidas que se confunden: la de la izquierda, la de la derecha y la suma. */
	preguntarPeso({ peso, der }) {
		const medidas = [...new Set([peso, largoDe(der), peso + largoDe(der)])].sort((a, b) => a - b);
		return { respuesta: { correcta: medidas.indexOf(peso), opciones: medidas.map(String) } };
	}

	// ---- Insertar y borrar --------------------------------------------------------------------------

	insertar({ posicion, valor }) {
		const letras = separar(valor).map(v => this.dato(v));
		if (this.seSale(posicion, this.largo)) {
			return;
		}
		if (!this.cabe(letras.length, 1 + this.hojasDeMas(posicion))) {
			return;
		}
		this.dejarUna();
		const siguen = this.largo - posicion;
		const nueva = this.hoja(letras);
		const texto = this.nombrar(nueva);
		if (this.largo === 0) {
			this.trozos = [nueva];
			this.paso('insertar.primera', { texto }, { nuevo: [nueva] });
		}
		else if (posicion === 0) {
			this.trozos = [nueva, this.raiz];
			this.paso('insertar.principio', { texto }, { nuevo: [nueva] });
			this.unirPrimeras('unir');
		}
		else if (siguen === 0) {
			this.trozos = [this.raiz, nueva];
			this.paso('insertar.final', { texto }, { nuevo: [nueva] });
			this.unirPrimeras('unir');
		}
		else {
			this.insertarEnMedio(nueva, posicion, siguen);
		}
		this.soltar();
	}

	insertarEnMedio(nueva, posicion, siguen) {
		this.cortes = [posicion];
		this.paso('insertar.marca', { posicion, texto: { texto: this.nombrar(nueva).texto } });
		this.cortar(posicion, false);
		const [antes, despues] = this.trozos;
		this.trozos = [antes, nueva, despues];
		this.cortes = [posicion, posicion + nueva.letras.length];
		this.paso('insertar.hoja', { texto: this.nombrar(nueva) }, { nuevo: [nueva] });
		this.unirPrimeras('insertar.une');
		this.unirPrimeras('insertar.fin', { siguen });
	}

	borrar({ posicion, cuantas }) {
		const hasta = Math.min(this.largo, posicion + cuantas);
		if (this.seSale(posicion, this.largo - 1)) {
			return;
		}
		// Si se borra por dentro de una hoja quedan sus dos puntas: es una hoja más.
		const porDentro = this.hojaEn(posicion - 1) === this.hojaEn(hasta) && this.hojaEn(hasta);
		if (!this.cabe(0, porDentro ? 1 : 0)) {
			return;
		}
		this.dejarUna();
		const siguen = this.largo - hasta;
		const todas = this.letras;
		const texto = { texto: decir(todas.slice(posicion, hasta)).texto };
		this.cortes = [posicion, hasta].filter(corte => corte > 0 && corte < this.largo);
		this.tramos = [{ desde: posicion, hasta, texto: 'se borra', estado: 'borrar' }];
		this.paso(['borrar.todo', 'borrar.punta', 'borrar.marca'][this.cortes.length], { texto });
		this.cortes.forEach(corte => this.cortar(corte, false));

		this.trozos.splice(posicion > 0 ? 1 : 0, 1);
		// Si hay algo a los dos lados, se ve el sitio que ha dejado.
		this.cortes = this.trozos.length === 2 ? [posicion] : [];
		this.tramos = [];
		this.paso(this.trozos.length > 0 ? 'borrar.suelta' : 'borrar.vacia', { texto });
		if (this.trozos.length === 2) {
			this.unirPrimeras('borrar.fin', { siguen });
		}
		this.soltar();
	}

	/** Si quedaron dos cuerdas tras partir, las une antes de seguir. */
	dejarUna() {
		if (this.trozos.length === 2) {
			this.unirPrimeras('unir.antes');
			this.soltar();
		}
	}

	/** Avisa de que una posición no está en el texto. */
	seSale(posicion, ultima) {
		if (posicion <= ultima) {
			return false;
		}
		this.paso('fuera', { posicion, largo: this.largo });
		return true;
	}

	// ---- Lo que cabe en el dibujo --------------------------------------------------------------------

	cabe(letras, hojas) {
		if (this.largo + letras <= MAX_LETRAS && this.hojas.length + hojas <= MAX_HOJAS) {
			return true;
		}
		this.paso('tope', { letras: MAX_LETRAS, hojas: MAX_HOJAS });
		return false;
	}

	/** Cuántas hojas de más salen al cortar por ahí: una si cae dentro de una hoja, ninguna si cae entre dos. */
	hojasDeMas(posicion) {
		return this.hojaEn(posicion - 1) === this.hojaEn(posicion) ? 1 : 0;
	}

	/** La hoja que tiene la letra de esa posición, si hay alguna. */
	hojaEn(posicion) {
		let quedan = posicion;
		return posicion < 0 ? null : this.hojas.find(hoja => {
			quedan -= hoja.letras.length;
			return quedan < 0;
		}) ?? null;
	}

	// ---- Reequilibrar -----------------------------------------------------------------------------------

	equilibrar() {
		this.dejarUna();
		const hojas = this.hojas;
		if (hojas.length < 2) {
			this.paso('equilibrar.nada');
			return;
		}
		const antes = this.altura;
		const minima = Math.ceil(Math.log2(hojas.length));
		if (antes === minima) {
			this.paso('equilibrar.ya', { altura: antes, hojas: hojas.length });
			return;
		}
		this.paso('equilibrar.mira', { antes, hojas: hojas.length, minima }, { activo: caminoMasLargo(this.raiz) });
		this.trozos = hojas;
		this.paso('equilibrar.recoge', {}, { activo: hojas });
		while (this.trozos.length > 1) {
			const previos = this.trozos;
			this.trozos = this.unirPorParejas(previos);
			const nuevos = this.trozos.filter(trozo => !previos.includes(trozo));
			const clave = this.trozos.length === 1 ? 'raiz' : previos.length % 2 === 0 ? 'parejas' : 'impar';
			this.paso(`equilibrar.${clave}`, { trozos: previos.length, quedan: this.trozos.length, antes, altura: this.altura }, { nuevo: nuevos });
		}
	}

	/** De izquierda a derecha, cada trozo con su vecino. Si son impares, el último espera. */
	unirPorParejas(trozos) {
		const unidos = [];
		for (let i = 0; i < trozos.length; i += 2) {
			unidos.push(i + 1 < trozos.length ? this.juntar(trozos[i], trozos[i + 1]) : trozos[i]);
		}
		return unidos;
	}

	// ---- Consultas ---------------------------------------------------------------------------------------

	get raiz() {
		return this.trozos[0];
	}

	get hojas() {
		return this.trozos.flatMap(hojasDe);
	}

	get letras() {
		return this.trozos.flatMap(letrasDe);
	}

	get largo() {
		return this.trozos.reduce((suma, trozo) => suma + largoDe(trozo), 0);
	}

	get altura() {
		return Math.max(0, ...this.trozos.map(alturaDe));
	}

	/** Un trozo se nombra por el texto que se lee en sus hojas. */
	nombrar(nodo) {
		return decir(letrasDe(nodo), nodo.id);
	}

	describir() {
		if (this.trozos.length === 0) {
			return 'La cuerda está vacía.';
		}
		const decirArbol = nodo => (esHoja(nodo) ? decir(nodo.letras).texto : `peso ${nodo.peso} (${decirArbol(nodo.izq)}; ${decirArbol(nodo.der)})`);
		return `${this.trozos.length > 1 ? 'Trozos' : 'Una cuerda'}: ${this.trozos.map(decirArbol).join(' | ')}. Altura: ${this.altura}.`;
	}
}
