import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

export const esHoja = nodo => nodo.hijos.length === 0;

/** Cómo se llama a un nodo en las frases: por sus claves. */
const nombre = nodo => ({ texto: decir(nodo.claves) || (esHoja(nodo) ? 'vacía' : 'vacío'), id: nodo.id });
const decir = claves => claves.map(c => mostrar(c.v)).join(' · ');

/** Una clave que ya no está en el dibujo. */
const quitada = clave => ({ texto: mostrar(clave.v) });

/** { c0, c1, ... } para nombrar las claves en las opciones de una pregunta. */
const numeradas = claves => Object.fromEntries(claves.map((c, k) => [`c${k}`, c]));

/**
 * Árbol B+ de orden m: cada nodo tiene, como mucho, m hijos y m − 1 claves.
 *
 * Los datos están solo en las hojas, enlazadas de izquierda a derecha con «sig».
 * Las claves de los demás nodos son señales: a la izquierda de cada una, todo es
 * menor; a la derecha, igual o mayor.
 */
export class ArbolBMas extends Modelo {
	crear({ orden = 4 }) {
		this.orden = orden;
		this.raiz = null;
		// Una hoja recién creada, a la que su padre aún no apunta: { nodo, junto }.
		this.suelta = null;
		this.salida = null;
	}

	get maximo() {
		return this.orden - 1;
	}

	/** Las hojas, medio llenas de claves; los demás nodos, con la mitad de los hijos. */
	get minimoHoja() {
		return Math.ceil(this.maximo / 2);
	}

	get minimoSenales() {
		return Math.ceil(this.orden / 2) - 1;
	}

	minimoDe(nodo) {
		return esHoja(nodo) ? this.minimoHoja : this.minimoSenales;
	}

	leFaltan(nodo) {
		return nodo !== this.raiz && nodo.claves.length < this.minimoDe(nodo);
	}

	/** Cuántas claves admite el dibujo sin que las hojas se vean diminutas. */
	get tope() {
		return 4 * this.orden;
	}

	// ---- Bajar ----------------------------------------------------------------

	/** Baja siempre hasta una hoja, aunque por el camino aparezca la clave. */
	bajar(valor) {
		const camino = [];
		let nodo = this.raiz;
		while (!esHoja(nodo)) {
			this.contar('lecturas');
			const i = nodo.claves.filter(c => c.v <= valor).length;
			camino.push(nodo);
			this.contarRama(valor, nodo, i, camino);
			nodo = nodo.hijos[i];
		}
		this.contar('lecturas');
		const i = nodo.claves.filter(c => c.v < valor).length;
		return { hoja: nodo, i, esta: nodo.claves[i]?.v === valor, camino };
	}

	contarRama(valor, nodo, i, camino) {
		const [anterior, siguiente] = [nodo.claves[i - 1], nodo.claves[i]];
		const igual = anterior?.v === valor;
		const cual = igual ? 'igual' : !anterior ? 'primero' : !siguiente ? 'ultimo' : 'medio';
		const ultima = nodo.claves.length - 1;
		const opciones = [
			'Por el de las menores que {c0}', ...nodo.claves.slice(1).map((_, k) => `Por el que va de {c${k}} a {c${k + 1}}`), `Por el que empieza en {c${ultima}}`,
			...(igual ? ['Por ninguno: {valor} ya está aquí'] : [])
		];
		this.paso(`bajar.${cual}`, { valor, nodo: nombre(nodo), anterior, siguiente, ...numeradas(nodo.claves) },
			{ visitado: camino.slice(0, -1), comparando: igual ? [anterior] : [anterior, siguiente], activo: [`${nodo.id}.h${i}`] }, { respuesta: { correcta: i, opciones } });
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ valor }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const { hoja, i, esta, camino } = this.bajar(valor);
		if (!esta) {
			this.noEsta(valor, hoja, camino);
			return;
		}
		const clave = hoja.claves[i];
		this.paso('buscar.si', { clave, hoja: nombre(hoja), lecturas: this.cuenta.lecturas }, { visitado: camino, encontrado: [clave] });
	}

	noEsta(valor, hoja, camino) {
		const senal = camino.flatMap(n => n.claves).find(c => c.v === valor);
		this.paso(senal ? 'buscar.soloSenal' : 'buscar.no', { valor, senal, hoja: nombre(hoja), lecturas: this.cuenta.lecturas },
			{ visitado: camino, activo: [hoja], comparando: [senal] });
	}

	// ---- Leer un tramo --------------------------------------------------------

	/** Baja una sola vez, hasta el principio del tramo, y sigue de hoja en hoja. */
	tramo({ desde, hasta }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		if (desde > hasta) {
			this.paso('tramo.alReves', { desde, hasta });
			return;
		}
		let { hoja } = this.bajar(desde);
		this.salida = [];
		const leidas = [];
		this.empezarTramo(hoja, desde, hasta);
		while (hoja.sig && hoja.claves.at(-1).v < hasta) {
			leidas.push(hoja);
			hoja = this.siguienteHoja(hoja, hasta, leidas);
		}
		this.cerrarTramo(hoja, desde, hasta, leidas);
		this.salida = null;
	}

	empezarTramo(hoja, desde, hasta) {
		const salen = this.sacar(hoja, desde, hasta);
		const datos = { hoja: nombre(hoja), desde, hasta, cuantas: salen.length, salen: { texto: decir(salen) } };
		const clave = salen.length > 0 ? 'tramo.empieza' : hoja.claves.at(-1).v < desde ? 'tramo.todasMenores' : 'tramo.seSalta';
		this.paso(clave, datos, { activo: salen.length > 0 ? salen : [hoja] });
	}

	siguienteHoja(anterior, hasta, leidas) {
		const hoja = anterior.sig;
		const ultima = anterior.claves.at(-1);
		this.contar('lecturas');
		const salen = this.sacar(hoja, -Infinity, hasta);
		this.paso(salen.length > 0 ? 'tramo.sigue' : 'tramo.sePasa', { hasta, ultima, hoja: nombre(hoja), primera: hoja.claves[0], cuantas: salen.length, salen: { texto: decir(salen) } },
			{ visitado: leidas, activo: [`${anterior.id}.sig`, ...(salen.length > 0 ? salen : [hoja])] }, { respuesta: 0 });
		return hoja;
	}

	cerrarTramo(hoja, desde, hasta, leidas) {
		const ultima = hoja.claves.at(-1);
		const n = this.salida.length;
		const clave = n === 0 ? 'tramo.nada' : ultima.v < hasta ? 'tramo.sinMasHojas' : 'tramo.fin';
		this.paso(clave, { desde, hasta, ultima, n, lecturas: this.cuenta.lecturas }, { visitado: [...leidas, hoja] }, clave === 'tramo.fin' ? { respuesta: 1 } : {});
	}

	/** Una copia de cada clave del tramo nace sobre ella y viaja a la salida. */
	sacar(hoja, desde, hasta) {
		const salen = hoja.claves.filter(c => c.v >= desde && c.v <= hasta);
		this.salida.push(...salen.map(c => ({ id: `s${c.id}`, v: c.v, desde: `/${c.id}` })));
		return salen;
	}

	vaciar() {
		this.raiz = null;
		this.paso('vaciar');
	}

	// ---- Insertar -------------------------------------------------------------

	insertar({ valor }) {
		if (this.valores().length >= this.tope) {
			this.paso('lleno', { tope: this.tope });
			return;
		}
		const clave = this.dato(valor);
		if (!this.raiz) {
			this.raiz = this.nuevoNodo([clave]);
			this.paso('insertar.primera', { clave }, { nuevo: [clave] });
			return;
		}
		const { hoja, i, esta, camino } = this.bajar(valor);
		if (esta) {
			this.paso('insertar.repetida', { clave: hoja.claves[i] }, { visitado: camino, encontrado: [hoja.claves[i]] });
			return;
		}
		const antes = nombre(hoja);
		hoja.claves.splice(i, 0, clave);
		const cabe = hoja.claves.length <= this.maximo;
		const caso = !cabe ? 'desborda' : hoja === this.raiz ? 'cabeRaiz' : 'cabe';
		this.paso(`insertar.${caso}`, { clave, hoja: antes, n: hoja.claves.length, maximo: this.maximo },
			{ nuevo: [clave], error: cabe ? [] : [hoja] }, { respuesta: cabe ? 0 : 1 });
		if (!cabe) {
			this.dividirHoja(hoja, camino);
			this.paso('insertar.fin', { clave, divisiones: this.cuenta.divisiones }, { encontrado: [clave] });
		}
	}

	/** La mitad derecha pasa a una hoja nueva y una copia de su primera clave sube. */
	dividirHoja(hoja, camino) {
		const nueva = this.nuevoNodo(hoja.claves.splice(hoja.claves.length >> 1));
		nueva.sig = hoja.sig;
		this.suelta = { nodo: nueva, junto: hoja };
		this.contar('divisiones');
		this.contar('enlaces');
		this.paso(nueva.sig ? 'hoja.parte' : 'hoja.parteUltima', { hoja: nombre(hoja), nueva: nombre(nueva), siguiente: nueva.sig && nombre(nueva.sig) }, { nuevo: [nueva] });
		hoja.sig = nueva;
		this.contar('enlaces');
		this.paso('hoja.enlaza', { hoja: nombre(hoja), nueva: nombre(nueva) }, { nuevo: [nueva], activo: [`${hoja.id}.sig`] });
		this.suelta = null;
		const senal = this.copia(nueva.claves[0]);
		this.dividirSenales(this.colgar('copia', senal, hoja, nueva, camino.pop()), camino);
	}

	/** Un nodo de señales se parte sin copiar nada: la del medio sube y aquí desaparece. */
	dividirSenales(nodo, camino) {
		while (nodo.claves.length > this.maximo) {
			const centro = nodo.claves.length >> 1;
			const senal = nodo.claves[centro];
			this.paso('senales.medio', { senal, nodo: nombre(nodo), n: nodo.claves.length, maximo: this.maximo }, { error: [nodo], activo: [senal] });
			const nuevo = this.nuevoNodo(nodo.claves.splice(centro + 1), nodo.hijos.splice(centro + 1));
			nodo.claves.pop();
			this.contar('divisiones');
			nodo = this.colgar('sube', senal, nodo, nuevo, camino.pop());
		}
	}

	/** Pone la señal en el padre, con el nodo nuevo a su derecha. Devuelve el padre. */
	colgar(caso, senal, nodo, nuevo, padre) {
		const datos = { senal, izquierda: nombre(nodo), derecha: nombre(nuevo), maximo: this.maximo };
		if (!padre) {
			this.raiz = this.nuevoNodo([senal], [nodo, nuevo]);
			this.paso(`${caso}.raiz`, datos, { activo: [senal], nuevo: [nuevo] }, { respuesta: 0 });
			return this.raiz;
		}
		datos.padre = nombre(padre);
		const i = padre.hijos.indexOf(nodo);
		padre.claves.splice(i, 0, senal);
		padre.hijos.splice(i + 1, 0, nuevo);
		const cabe = padre.claves.length <= this.maximo;
		this.paso(`${caso}.${cabe ? 'cabe' : 'desborda'}`, datos, { activo: [senal], nuevo: [nuevo], error: cabe ? [] : [padre] }, { respuesta: 0 });
		return padre;
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminar({ valor }) {
		if (!this.raiz) {
			this.paso('vacio');
			return;
		}
		const { hoja, i, esta, camino } = this.bajar(valor);
		if (!esta) {
			this.noEsta(valor, hoja, camino);
			return;
		}
		const clave = hoja.claves[i];
		this.paso('eliminar.hallada', { clave }, { visitado: camino, borrar: [clave] });
		hoja.claves.splice(i, 1);
		if (hoja === this.raiz) {
			this.quitarDeRaiz(clave);
			return;
		}
		const falta = this.leFaltan(hoja);
		this.paso(`quitar.${falta ? 'falta' : 'basta'}`, { clave: quitada(clave), n: hoja.claves.length, minimo: this.minimoHoja },
			{ [falta ? 'error' : 'activo']: [hoja] }, { respuesta: falta ? 1 : 0 });
		if (falta) {
			this.reponerHoja(hoja, camino);
		}
		const senal = this.senales().find(c => c.v === valor);
		if (senal) {
			this.paso('eliminar.quedaSenal', { senal }, { activo: [senal] }, { respuesta: 0 });
		}
		else if (falta) {
			this.paso('eliminar.fin', { valor });
		}
	}

	quitarDeRaiz(clave) {
		if (this.raiz.claves.length > 0) {
			this.paso('quitar.raiz', { clave: quitada(clave) }, { activo: [this.raiz] });
			return;
		}
		this.raiz = null;
		this.paso('eliminar.vacio', { clave: quitada(clave) });
	}

	/** Un hermano presta una clave o dos hojas se unen. */
	reponerHoja(hoja, camino) {
		const padre = camino.pop();
		const i = padre.hijos.indexOf(hoja);
		const lado = this.quienPresta(padre, i);
		if (lado) {
			this.prestarClave(padre, i, lado);
		}
		else {
			this.unirHojas(padre, i, camino);
		}
	}

	/** Se pregunta primero al hermano izquierdo: −1 o 1, o 0 si ninguno tiene de sobra. */
	quienPresta(padre, i) {
		for (const lado of [-1, 1]) {
			const hermano = padre.hijos[i + lado];
			if (hermano) {
				this.contar('lecturas');
				if (hermano.claves.length > this.minimoDe(hermano)) {
					return lado;
				}
			}
		}
		return 0;
	}

	/** Entre hojas la clave pasa directamente; después hay que cambiar la señal que las separa. */
	prestarClave(padre, i, lado) {
		const [hoja, hermana] = [padre.hijos[i], padre.hijos[i + lado]];
		const s = lado < 0 ? i - 1 : i;
		const separa = padre.claves[s];
		const presta = lado < 0 ? hermana.claves.at(-1) : hermana.claves[0];
		this.paso(lado < 0 ? 'prestar.izquierda' : 'prestar.derecha', { hoja: nombre(hoja), hermana: nombre(hermana), presta, minimo: this.minimoHoja },
			{ error: [hoja], activo: [presta] }, { respuesta: lado < 0 ? 0 : 1 });
		if (lado < 0) {
			hoja.claves.unshift(hermana.claves.pop());
		}
		else {
			hoja.claves.push(hermana.claves.shift());
		}
		this.contar('prestamos');
		this.paso('prestar.pasa', { presta, separa }, { activo: [presta], error: [separa] });
		const primera = padre.hijos[s + 1].claves[0];
		padre.claves[s] = this.copia(primera);
		this.paso('prestar.senal', { separa: quitada(separa), senal: padre.claves[s], derecha: nombre(padre.hijos[s + 1]) }, { activo: [padre.claves[s]] }, { respuesta: 0 });
	}

	/** Todo acaba en la hoja de la izquierda. La señal que las separaba se tira. */
	unirHojas(padre, i, camino) {
		const s = Math.max(0, i - 1);
		const [izquierda, derecha] = [padre.hijos[s], padre.hijos[s + 1]];
		const [hoja, hermana] = i > 0 ? [derecha, izquierda] : [izquierda, derecha];
		this.paso('unir.ver', { hoja: nombre(hoja), hermana: nombre(hermana), minimo: this.minimoHoja }, { error: [hoja], comparando: [hermana] }, { respuesta: 2 });
		const pasan = derecha.claves.splice(0);
		izquierda.claves.push(...pasan);
		izquierda.sig = derecha.sig;
		this.contar('fusiones');
		this.contar('enlaces');
		this.paso(pasan.length > 0 ? 'unir.pasan' : 'unir.yaVacia', { claves: { texto: decir(pasan) }, izquierda: nombre(izquierda) },
			{ activo: izquierda.sig ? [izquierda, `${izquierda.id}.sig`] : [izquierda], borrar: [derecha] });
		const [separa] = padre.claves.splice(s, 1);
		padre.hijos.splice(s + 1, 1);
		this.paso('unir.tira', { separa: quitada(separa), izquierda: nombre(izquierda) }, { activo: [izquierda] }, { respuesta: 0 });
		this.revisarPadre(padre, izquierda, camino);
	}

	/** El padre ha perdido una señal y un hijo: puede que ahora sea él quien se quede corto. */
	revisarPadre(padre, unido, camino) {
		if (padre.claves.length === 0 && padre === this.raiz) {
			this.raiz = unido;
			this.paso('padre.raizVacia', { unido: nombre(unido) }, { activo: [unido] }, { respuesta: 2 });
			return;
		}
		const falta = this.leFaltan(padre);
		const clave = padre === this.raiz ? 'padre.raiz' : falta ? 'padre.falta' : 'padre.basta';
		this.paso(clave, { padre: nombre(padre), minimo: this.minimoSenales }, { [falta ? 'error' : 'activo']: [padre] }, { respuesta: falta ? 1 : 0 });
		if (falta) {
			this.reponerSenal(padre, camino);
		}
	}

	/** Entre nodos de señales se arregla como en un árbol B: pasando por el padre. */
	reponerSenal(nodo, camino) {
		const padre = camino.pop();
		const i = padre.hijos.indexOf(nodo);
		const lado = this.quienPresta(padre, i);
		if (lado) {
			this.girarSenal(padre, i, lado);
		}
		else {
			this.unirSenales(padre, i, camino);
		}
	}

	girarSenal(padre, i, lado) {
		const [nodo, hermano] = [padre.hijos[i], padre.hijos[i + lado]];
		const s = lado < 0 ? i - 1 : i;
		const separa = padre.claves[s];
		const presta = lado < 0 ? hermano.claves.at(-1) : hermano.claves[0];
		this.paso(lado < 0 ? 'girar.izquierda' : 'girar.derecha', { nodo: nombre(nodo), hermano: nombre(hermano), presta }, { error: [nodo], activo: [presta] }, { respuesta: lado < 0 ? 0 : 1 });
		padre.claves[s] = presta;
		if (lado < 0) {
			hermano.claves.pop();
			nodo.claves.unshift(separa);
			nodo.hijos.unshift(hermano.hijos.pop());
		}
		else {
			hermano.claves.shift();
			nodo.claves.push(separa);
			nodo.hijos.push(hermano.hijos.shift());
		}
		this.contar('prestamos');
		const hijo = lado < 0 ? nodo.hijos[0] : nodo.hijos.at(-1);
		this.paso('girar.hecho', { presta, separa, hijo: nombre(hijo) }, { activo: [presta, separa, hijo] });
	}

	/** Aquí la señal del padre sí baja: separa a los hijos que ahora quedan juntos. */
	unirSenales(padre, i, camino) {
		const s = Math.max(0, i - 1);
		const [izquierda, derecha] = [padre.hijos[s], padre.hijos[s + 1]];
		const [nodo, hermano] = i > 0 ? [derecha, izquierda] : [izquierda, derecha];
		const separa = padre.claves[s];
		this.paso('juntar.ver', { nodo: nombre(nodo), hermano: nombre(hermano) }, { error: [nodo], comparando: [hermano] }, { respuesta: 2 });
		izquierda.claves.push(separa, ...derecha.claves);
		izquierda.hijos.push(...derecha.hijos);
		padre.claves.splice(s, 1);
		padre.hijos.splice(s + 1, 1);
		this.contar('fusiones');
		this.paso('juntar.baja', { separa, unido: nombre(izquierda) }, { activo: [separa] }, { respuesta: 0 });
		this.revisarPadre(padre, izquierda, camino);
	}

	// ---- Consultas ------------------------------------------------------------

	nuevoNodo(claves, hijos = []) {
		return { id: this.id(), claves, hijos, sig: null };
	}

	/** Todos los nodos que cuelgan de la raíz, de arriba abajo en cada rama. */
	nodos(nodo = this.raiz) {
		return nodo ? [nodo, ...nodo.hijos.flatMap(h => this.nodos(h))] : [];
	}

	/** Las hojas, de izquierda a derecha, con la recién creada en su sitio. */
	hojas() {
		return this.nodos().filter(esHoja).flatMap(h => (h === this.suelta?.junto ? [h, this.suelta.nodo] : [h]));
	}

	senales() {
		return this.nodos().filter(n => !esHoja(n)).flatMap(n => n.claves);
	}

	/** Las hojas a las que se llega siguiendo los enlaces desde la primera. */
	porEnlaces() {
		const lista = [];
		for (let h = this.hojas()[0]; h; h = h.sig) {
			lista.push(h);
		}
		return lista;
	}

	valores() {
		return this.hojas().flatMap(h => h.claves.map(c => c.v));
	}

	describir() {
		if (!this.raiz) {
			return `Árbol B+ de orden ${this.orden}, vacío.`;
		}
		const contar = n => (decir(n.claves).replaceAll(' ·', ',') || 'vacío') + (n.hijos.length ? ` (${n.hijos.map(contar).join('; ')})` : '');
		return `Árbol B+ de orden ${this.orden}. Raíz ${contar(this.raiz)}. Hojas enlazadas: ${this.porEnlaces().length}.`;
	}
}
