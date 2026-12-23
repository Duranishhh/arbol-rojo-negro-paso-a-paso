import { Modelo } from '../../../nucleo/modelo.js';

export const PALABRAS = ['sol', 'mar', 'pan', 'luz', 'río', 'flor', 'gato', 'tren'];

// Una hoja y un padre se resumen con marcas distintas. Sin ellas, alguien podría
// presentar dos resúmenes juntos como si fueran el contenido de un bloque.
const MARCA_HOJA = 'hoja:';
const MARCA_PADRE = 'padre:';

/** Resumen de juguete: cuatro cifras hexadecimales. Sirve para ver la idea, no para proteger nada. */
function resumir(texto) {
	let h = 0x811c9dc5;
	for (const letra of texto) {
		h = Math.imul(h ^ letra.codePointAt(0), 0x01000193);
	}
	// Se remueven los bits para que un cambio de una letra afecte a todas las cifras.
	h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
	h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
	return ((h ^ (h >>> 16)) & 0xffff).toString(16).padStart(4, '0');
}

export const resumirBloque = palabra => resumir(MARCA_HOJA + palabra);
export const resumirPareja = (izq, der) => resumir(`${MARCA_PADRE}${izq},${der}`);

const separar = palabras => palabras.split(/[\s,]+/).filter(Boolean);
const suyo = n => ({ texto: n.resumen, id: n.id });
const tramoDe = n => ({ texto: n.desde === n.hasta ? `el bloque ${n.desde}` : `los bloques ${n.desde} ${n.hasta === n.desde + 1 ? 'y' : 'a'} ${n.hasta}`, id: n.id });

/**
 * Árbol de Merkle. Cada hoja guarda el resumen de un bloque y cada padre, el de
 * sus dos hijos juntos. En una ronda impar, el último espera a la siguiente: sale
 * el mismo árbol que en RFC 6962, el estándar que usan los certificados web.
 */
export class ArbolMerkle extends Modelo {
	crear({ bloques = 8 } = {}) {
		this.empezar(PALABRAS.slice(0, bloques));
		this.cimas = this.bloques.map((_, i) => this.hoja(i));
		while (this.cimas.length > 1) {
			this.cimas = this.rondaDe(this.cimas);
		}
	}

	empezar(palabras) {
		this.bloques = palabras.map(p => this.dato(p));
		// Los nodos que aún no tienen padre. Con el árbol terminado, solo la raíz.
		this.cimas = [];
		// Lo que guarda la otra copia de los datos.
		this.enLaOtra = [...palabras];
		this.recoger();
	}

	/** Quita lo que solo hace falta durante una operación. */
	recoger() {
		// Lo que tiene quien comprueba un bloque: { posicion, recibido, hermanos, cuentas }.
		this.prueba = null;
		// Los resúmenes que nos ha dicho la otra copia, por nodo.
		this.pedidos = null;
	}

	get raiz() {
		return this.cimas[0];
	}

	/** Todos los nodos, cada uno antes que sus hijos. */
	nodos() {
		const desde = n => (n ? [n, ...desde(n.izq), ...desde(n.der)] : []);
		return this.cimas.flatMap(desde);
	}

	/** Los nodos que dependen de un bloque, de la raíz a su hoja. */
	caminoA(posicion) {
		return this.nodos().filter(n => n.desde <= posicion && posicion <= n.hasta);
	}

	// ---- Construir ------------------------------------------------------------------

	hoja(i) {
		this.contar('calculos');
		return { id: this.id(), desde: i, hasta: i, altura: 0, resumen: resumirBloque(this.bloques[i].v), izq: null, der: null };
	}

	padre(izq, der, altura) {
		return { id: this.id(), desde: izq.desde, hasta: der.hasta, altura, resumen: resumirPareja(izq.resumen, der.resumen), izq, der };
	}

	/** Junta los nodos de dos en dos. Si sobra uno, pasa tal cual. */
	rondaDe(nodos) {
		const altura = Math.max(...nodos.map(n => n.altura)) + 1;
		const salida = [];
		for (let i = 0; i < nodos.length; i += 2) {
			salida.push(i + 1 < nodos.length ? this.padre(nodos[i], nodos[i + 1], altura) : nodos[i]);
		}
		return salida;
	}

	construir({ palabras }) {
		this.empezar(separar(palabras));
		const cuantos = this.bloques.length;
		this.paso('construir.bloques', { cuantos }, { nuevo: this.bloques });
		this.ponerHojas();
		if (cuantos === 1) {
			this.paso('construir.unico', { raiz: suyo(this.raiz) }, { encontrado: [this.raiz] });
			return;
		}
		while (this.cimas.length > 2) {
			this.contarRonda();
		}
		const [izq, der] = this.cimas;
		this.cimas = this.rondaDe(this.cimas);
		this.contar('calculos');
		this.paso('construir.raiz', { izq: suyo(izq), der: suyo(der), raiz: suyo(this.raiz), cuantos }, { comparando: [izq, der], encontrado: [this.raiz] });
	}

	ponerHojas() {
		this.cimas = [this.hoja(0)];
		this.paso('construir.hoja', { palabra: this.bloques[0], resumen: suyo(this.raiz) }, { comparando: [this.bloques[0]], nuevo: [this.raiz] });
		if (this.bloques.length > 1) {
			const resto = this.bloques.slice(1).map((_, i) => this.hoja(i + 1));
			this.cimas.push(...resto);
			this.paso('construir.hojas', { resto: resto.length }, { nuevo: resto });
		}
	}

	/** Una ronda. La primera pareja de todas se cuenta aparte, para verla despacio. */
	contarRonda() {
		const antes = this.cimas;
		const despues = this.rondaDe(antes);
		const nuevos = despues.filter(n => !antes.includes(n));
		if (nuevos[0].altura === 1) {
			const [primero, ...otros] = nuevos;
			this.cimas = [primero, ...antes.slice(2)];
			this.contar('calculos');
			this.paso('construir.pareja', { izq: suyo(primero.izq), der: suyo(primero.der), resumen: suyo(primero) }, { comparando: [primero.izq, primero.der], nuevo: [primero] });
			this.cimas = despues;
			if (otros.length > 0) {
				this.contar('calculos', otros.length);
				this.paso('construir.resto', { otros: otros.length }, { nuevo: otros });
			}
		}
		else {
			this.cimas = despues;
			this.contar('calculos', nuevos.length);
			this.paso('construir.ronda', { antes: antes.length, nuevos: nuevos.length }, { nuevo: nuevos });
		}
		if (antes.length % 2 === 1) {
			const suelto = antes.at(-1);
			this.paso('construir.impar', { suelto: suyo(suelto) }, { frontera: [suelto] });
		}
	}

	// ---- Cambiar un bloque ------------------------------------------------------------

	cambiar({ posicion, palabra }) {
		const viejo = this.bloques[posicion];
		if (viejo.v === palabra) {
			this.paso('cambiar.igual', { posicion, palabra: viejo }, { activo: [viejo] });
			return;
		}
		const camino = this.caminoA(posicion);
		const raizVieja = this.raiz.resumen;
		const total = this.nodos().length;
		const rehechos = camino.length;
		const nuevo = this.dato(palabra);
		this.bloques[posicion] = nuevo;
		// Con un solo bloque, las tres opciones serían la misma.
		const extra = total > 1 ? { respuesta: { correcta: 1, opciones: ['1', String(rehechos), String(total)] } } : {};
		this.paso('cambiar.bloque', { posicion, palabra: nuevo, viejo: { texto: viejo.v }, rehechos }, { nuevo: [nuevo], frontera: [...camino] }, extra);
		this.rehacerHoja(camino.pop(), nuevo, camino);
		while (camino.length > 0) {
			this.rehacerPadre(camino.pop(), camino);
		}
		this.paso('cambiar.fin', { vieja: { texto: raizVieja }, raiz: suyo(this.raiz), rehechos, total }, { encontrado: this.caminoA(posicion) });
	}

	rehacerHoja(n, bloque, pendientes) {
		const antes = n.resumen;
		n.resumen = resumirBloque(bloque.v);
		this.contar('calculos');
		this.paso('cambiar.hoja', { palabra: bloque, resumen: suyo(n), antes: { texto: antes } }, { comparando: [bloque], activo: [n], frontera: [...pendientes] });
	}

	rehacerPadre(n, pendientes) {
		n.resumen = resumirPareja(n.izq.resumen, n.der.resumen);
		this.contar('calculos');
		this.paso('cambiar.padre', { izq: suyo(n.izq), der: suyo(n.der), resumen: suyo(n) }, { comparando: [n.izq, n.der], activo: [n], frontera: [...pendientes] });
	}

	// ---- Prueba de pertenencia ----------------------------------------------------------

	/** Comprueba un bloque recibido de otro, con la raíz y un hermano por nivel. */
	probar({ posicion, palabra }) {
		const recibido = this.dato(palabra);
		this.prueba = { posicion, recibido, hermanos: [], cuentas: {} };
		this.paso('probar.empieza', { posicion, palabra: recibido, raiz: suyo(this.raiz) }, { activo: [recibido] });
		const camino = this.caminoA(posicion);
		const padres = camino.slice(0, -1).reverse();
		const hermanos = padres.map(p => (posicion <= p.izq.hasta ? p.der : p.izq));
		this.pedirPrueba(hermanos);
		this.resumirRecibido(camino.at(-1), recibido, hermanos);
		padres.forEach((p, i) => this.juntarConHermano(p, hermanos[i], hermanos));
		this.concluir(recibido, hermanos.length);
		this.recoger();
	}

	pedirPrueba(hermanos) {
		this.prueba.hermanos = hermanos.map(h => h.id);
		if (hermanos.length > 0) {
			this.contar('lecturas', hermanos.length);
			this.paso('probar.pide', { cuantos: hermanos.length, bloques: this.bloques.length }, { solucion: hermanos });
		}
	}

	resumirRecibido(hoja, recibido, hermanos) {
		const cuenta = this.anotarCuenta(hoja, resumirBloque(recibido.v));
		this.paso('probar.hoja', { palabra: recibido, cuenta }, { solucion: hermanos, comparando: [recibido], activo: [cuenta.id] });
	}

	/** El lado del hermano decide el orden, y con otro orden sale otro resumen. */
	juntarConHermano(p, hermano, hermanos) {
		const hijo = hermano === p.der ? p.izq : p.der;
		const antes = { texto: this.prueba.cuentas[hijo.id], id: hijo.id };
		const aLaDerecha = hermano === p.der;
		const cuenta = this.anotarCuenta(p, aLaDerecha ? resumirPareja(antes.texto, hermano.resumen) : resumirPareja(hermano.resumen, antes.texto));
		const extra = antes.texto === hermano.resumen ? {} : { respuesta: aLaDerecha ? 0 : 1 };
		this.paso(aLaDerecha ? 'probar.derecha' : 'probar.izquierda', { antes, hermano: suyo(hermano), cuenta }, { solucion: hermanos.filter(h => h !== hermano), comparando: [hijo, hermano], activo: [cuenta.id] }, extra);
	}

	/** Apunta lo que sale. En la raíz va aparte, para no tapar la de confianza. */
	anotarCuenta(n, resumen) {
		this.contar('calculos');
		this.prueba.cuentas[n.id] = resumen;
		return { texto: resumen, id: n === this.raiz ? `${n.id}.otro` : n.id };
	}

	concluir(recibido, usados) {
		const cuenta = this.prueba.cuentas[this.raiz.id];
		const vale = cuenta === this.raiz.resumen;
		const lados = [this.raiz, `${this.raiz.id}.otro`];
		this.contar('comparaciones');
		this.paso(vale ? 'probar.vale' : 'probar.falla', { palabra: recibido, cuenta: { texto: cuenta, id: lados[1] }, raiz: suyo(this.raiz), usados, posicion: this.prueba.posicion }, { [vale ? 'encontrado' : 'error']: lados }, { respuesta: vale ? 0 : 1 });
	}

	// ---- Dos copias ---------------------------------------------------------------------

	/** Pone al día la otra copia bajando solo por donde los resúmenes no coinciden. */
	sincronizar() {
		this.pedidos = {};
		const visto = { visitado: [], descartado: [], mandados: 0 };
		this.pedir(this.raiz);
		this.paso('sincronizar.empieza', { otro: this.suOtro(this.raiz), raiz: suyo(this.raiz) }, { nuevo: [`${this.raiz.id}.otro`] });
		this.contar('comparaciones');
		if (this.coincide(this.raiz)) {
			this.paso('sincronizar.iguales', { aqui: suyo(this.raiz), tramo: tramoDe(this.raiz), otro: this.suOtro(this.raiz) }, { encontrado: [this.raiz] }, this.raiz.izq ? { respuesta: 1 } : {});
			this.recoger();
			return;
		}
		this.arreglar(this.raiz, visto);
		const pedidos = Object.keys(this.pedidos).length;
		// La otra copia rehace sus resúmenes con los bloques que le han llegado.
		Object.keys(this.pedidos).forEach(id => { this.pedidos[id] = this.nodos().find(n => n.id === id).resumen; });
		this.paso('sincronizar.fin', { mandados: visto.mandados, pedidos, total: this.nodos().length, raiz: suyo(this.raiz) }, { encontrado: [this.raiz] });
		this.recoger();
	}

	arreglar(n, visto) {
		if (!n.izq) {
			this.mandarBloque(n, visto);
			return;
		}
		const datos = { tramo: tramoDe(n), aqui: suyo(n), otro: this.suOtro(n) };
		this.pedir(n.izq);
		this.pedir(n.der);
		this.paso('sincronizar.baja', datos, { ...soloMarcas(visto), activo: [n], nuevo: [`${n.izq.id}.otro`, `${n.der.id}.otro`] }, { respuesta: 0 });
		visto.visitado.push(n);
		this.mirar(n.izq, visto);
		this.mirar(n.der, visto);
	}

	mirar(n, visto) {
		this.contar('comparaciones');
		if (!this.coincide(n)) {
			this.arreglar(n, visto);
			return;
		}
		this.paso('sincronizar.salta', { tramo: tramoDe(n), aqui: suyo(n), otro: this.suOtro(n), cuantos: n.hasta - n.desde + 1 }, { ...soloMarcas(visto), activo: [n] }, n.izq ? { respuesta: 1 } : {});
		visto.descartado.push(n);
	}

	mandarBloque(n, visto) {
		const viejo = this.enLaOtra[n.desde];
		const bloque = this.bloques[n.desde];
		this.enLaOtra[n.desde] = bloque.v;
		this.pedidos[n.id] = n.resumen;
		visto.mandados++;
		this.contar('copias');
		this.paso('sincronizar.manda', { posicion: n.desde, viejo: { texto: viejo }, palabra: bloque }, { ...soloMarcas(visto), activo: [bloque], nuevo: [`${n.id}.otro`] });
	}

	pedir(n) {
		this.contar('lecturas');
		this.pedidos[n.id] = this.resumenEnCopia(n);
	}

	coincide(n) {
		return this.pedidos[n.id] === n.resumen;
	}

	suOtro(n) {
		return { texto: this.pedidos[n.id], id: `${n.id}.otro` };
	}

	/** El resumen que ese mismo nodo tiene en la otra copia. */
	resumenEnCopia(n) {
		return n.izq ? resumirPareja(this.resumenEnCopia(n.izq), this.resumenEnCopia(n.der)) : resumirBloque(this.enLaOtra[n.desde]);
	}

	describir() {
		if (this.prueba) {
			return this.describirPrueba();
		}
		const bloques = this.bloques.map(b => b.v).join(', ');
		const nodos = this.nodos().map(n => `${tramoDe(n).texto}: ${n.resumen}`).join('; ');
		return `Árbol de Merkle. Bloques: ${bloques}. ${nodos ? `Resúmenes, de la raíz hacia abajo: ${nodos}.` : 'Sin resúmenes todavía.'}`;
	}

	/** Durante una prueba solo se cuenta lo que tiene quien comprueba. */
	describirPrueba() {
		const { posicion, recibido, hermanos, cuentas } = this.prueba;
		const lista = (nodos, resumenDe) => nodos.map(n => `${tramoDe(n).texto}: ${resumenDe(n)}`).join('; ');
		const ajenos = lista(this.nodos().filter(n => hermanos.includes(n.id)), n => n.resumen);
		const propios = lista(this.nodos().filter(n => cuentas[n.id]), n => cuentas[n.id]);
		return [
			`Comprobamos si el bloque ${posicion} es «${recibido.v}». Raíz de confianza: ${this.raiz.resumen}.`,
			ajenos && `Resúmenes recibidos: ${ajenos}.`,
			propios && `Resúmenes que hemos calculado: ${propios}.`
		].filter(Boolean).join(' ');
	}
}

const soloMarcas = ({ visitado, descartado }) => ({ visitado, descartado });
