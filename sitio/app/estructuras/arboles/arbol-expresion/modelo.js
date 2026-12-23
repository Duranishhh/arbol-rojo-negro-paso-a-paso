import { Modelo } from '../../../nucleo/modelo.js';
import {
	MAXIMO, separar, esOperando, esOperador, esLetra, prioridad, saleAntes, preorden, postorden, hijosDe, enTexto,
	calcular, conTexto, escribirCuenta, motivoDeParentesis, paresDeOperadores
} from './lectura.js';

const EL_ORDEN_IMPORTA = ['−', '÷', '^'];
const NOTACIONES = ['prefija', 'postfija', 'infija'];

/** Lo que comparten las dos variantes: la pila de árboles y lo que se hace con el árbol terminado. */
class ArbolExpresion extends Modelo {
	crear() {
		this.preparar([]);
	}

	preparar(trozos) {
		this.simbolos = trozos.map(v => ({ id: this.id('s'), v }));
		this.leidos = 0;
		this.leyendo = null;
		this.pila = [];
		this.signos = [];
		// El operador que está recibiendo a sus hijos, fuera de la pila.
		this.montaje = null;
		this.raiz = null;
		this.construyendo = true;
		this.detenida = false;
		this.variables = {};
		// Lo calculado en cada operador, por el identificador del nodo.
		this.valores = {};
		this.notas = null;
	}

	// ---- Construir ----------------------------------------------------------------

	construir({ expresion }) {
		const trozos = separar(expresion);
		if (trozos.length > MAXIMO) {
			this.paso('larga', { cuantos: trozos.length, maximo: MAXIMO });
			return;
		}
		this.preparar(trozos);
		this.paso(`${this.notacion}.inicio`);
		while (this.leidos < this.simbolos.length) {
			this.leyendo = this.leidos;
			if (!this.colocar(this.simbolos[this.leidos])) {
				return;
			}
		}
		this.leyendo = null;
		this.acabar();
	}

	tomarSimbolo() {
		this.leidos++;
		this.contar('leidos');
	}

	/** No se puede seguir. Devuelve false, que corta la lectura. */
	detener(clave, datos, culpables) {
		this.detenida = true;
		this.paso(clave, datos, { error: culpables });
		return false;
	}

	nuevoNodo(v, desde) {
		return { id: this.id(), v, izq: null, der: null, desde };
	}

	ponerHoja(simbolo) {
		const hoja = this.nuevoNodo(simbolo.v, `cinta[${this.leidos}]`);
		this.tomarSimbolo();
		this.pila.push(hoja);
		const esLaPrimera = !this.simbolos.slice(0, this.leidos - 1).some(esOperando);
		this.paso(esLaPrimera ? 'hoja' : 'hoja.otra', { hoja }, { nuevo: [hoja] });
		return true;
	}

	/** El cambio de signo solo tiene un hijo. */
	tomarUnico() {
		const signo = this.montaje;
		signo.der = this.pila.pop();
		this.contar('enlaces');
		this.paso('toma.unico', { signo, hijo: signo.der }, { activo: [signo] });
	}

	apilarMontaje() {
		const signo = this.montaje;
		this.montaje = null;
		this.pila.push(signo);
		this.paso('apila', { signo }, { nuevo: [signo] });
		return true;
	}

	terminar() {
		this.raiz = this.pila[0];
		this.paso(esOperador(this.raiz) ? 'fin' : 'fin.hoja', { raiz: this.raiz }, { encontrado: [this.raiz] });
	}

	// ---- Usar el árbol --------------------------------------------------------------

	/** Deja solo el árbol, sin la cinta ni las pilas. Devuelve false si no hay ninguno. */
	usarArbol() {
		if (!this.raiz) {
			this.paso('sinArbol');
			return false;
		}
		this.construyendo = false;
		this.pila = [];
		this.valores = {};
		this.notas = null;
		return true;
	}

	letras() {
		return this.raiz ? [...new Set(preorden(this.raiz).filter(esLetra).map(n => n.v))].sort() : [];
	}

	hojasDe(letra) {
		return preorden(this.raiz).filter(n => n.v === letra);
	}

	asignar({ variable, valor }) {
		if (!this.usarArbol()) {
			return;
		}
		if (!this.letras().includes(variable)) {
			this.paso('asignar.noEsta', { variable });
			return;
		}
		this.variables[variable] = { id: `valor-${variable}`, ...conTexto({ n: valor, d: 1 }) };
		this.paso('asignar', { variable, valor }, { nuevo: this.hojasDe(variable) });
	}

	/** El valor que ya tiene un nodo. Los números lo llevan escrito. */
	valorDe(n) {
		return esOperador(n) ? this.valores[n.id] : this.variables[n.v] ?? { v: n.v, n: Number(n.v), d: 1, exacto: true };
	}

	evaluar() {
		if (!this.usarArbol()) {
			return;
		}
		const faltan = this.letras().filter(letra => !this.variables[letra]);
		if (faltan.length > 0) {
			this.paso('evaluar.sinValor', { n: faltan.length, letras: faltan }, { error: faltan.flatMap(l => this.hojasDe(l)) });
			return;
		}
		if (!esOperador(this.raiz)) {
			this.paso('evaluar.hoja', { resultado: this.valorDe(this.raiz).v }, { encontrado: [this.raiz] });
			return;
		}
		const operadores = postorden(this.raiz).filter(esOperador);
		this.paso('evaluar.inicio', { signo: operadores[0] }, { activo: [operadores[0]] }, this.preguntarPrimero(operadores));
		if (operadores.every(n => this.evaluarNodo(n))) {
			const resultado = this.valores[this.raiz.id];
			this.paso(resultado.exacto ? 'evaluar.fin' : 'evaluar.fin.redondeado', { raiz: this.raiz, resultado }, { encontrado: [resultado] });
		}
	}

	/** Solo se pregunta si el signo de la raíz no sirve también para uno que ya se pueda calcular. */
	preguntarPrimero(operadores) {
		const listos = operadores.filter(n => !hijosDe(n).some(esOperador)).map(n => n.v);
		if (listos.includes(this.raiz.v)) {
			return {};
		}
		const opciones = ['{signo}', this.raiz.v];
		return { respuesta: this.leidos % 4 === 1 ? { correcta: 0, opciones } : { correcta: 1, opciones: opciones.reverse() } };
	}

	evaluarNodo(signo) {
		const der = this.valorDe(signo.der);
		const izq = signo.izq && this.valorDe(signo.izq);
		const fraccion = calcular(signo.v, izq, der);
		const cuenta = izq ? escribirCuenta(izq, signo.v, der) : '';
		if (fraccion.error) {
			this.paso(`evaluar.${fraccion.error}`, { signo, cuenta }, { error: [signo] });
			return false;
		}
		const resultado = { ...conTexto(fraccion), id: this.id('v'), desde: signo.id };
		this.valores[signo.id] = resultado;
		this.contar('calculos');
		const marcas = { activo: [signo], nuevo: [resultado] };
		if (!izq) {
			this.paso('evaluar.unico', { signo, antes: der.v, resultado }, marcas);
			return true;
		}
		const clave = !resultado.exacto ? 'redondeado' : izq.exacto && der.exacto ? 'cuenta' : 'justo';
		this.paso(`evaluar.${clave}`, { signo, cuenta, resultado }, marcas, clave === 'cuenta' ? this.preguntarCuenta(izq, signo.v, der) : {});
		return true;
	}

	preguntarCuenta(izq, signo, der) {
		if (!EL_ORDEN_IMPORTA.includes(signo) || izq.v === der.v) {
			return {};
		}
		const opciones = [escribirCuenta(izq, signo, der), escribirCuenta(der, signo, izq)];
		return { respuesta: (izq.n + der.n) % 2 ? { correcta: 1, opciones: opciones.reverse() } : { correcta: 0, opciones } };
	}

	// ---- Las tres notaciones ----------------------------------------------------------

	notaciones() {
		if (!this.usarArbol()) {
			return;
		}
		this.notas = { hechas: [], encerrados: [] };
		const pares = paresDeOperadores(this.raiz);
		for (const notacion of NOTACIONES) {
			this.notas.hechas.push(notacion);
			this.contar('visitas', preorden(this.raiz).length);
			this.paso(notacion === 'infija' && pares.length > 0 ? 'notas.infija.parentesis' : `notas.${notacion}`);
		}
		pares.forEach(([padre, hijo]) => this.decidirParentesis(padre, hijo));
		this.paso('notas.fin');
	}

	decidirParentesis(padre, hijo) {
		const motivo = motivoDeParentesis(padre, hijo);
		const mismaPrioridad = prioridad(padre) === prioridad(hijo);
		if (motivo) {
			this.notas.encerrados.push(hijo.id);
		}
		const enDerecha = hijo === padre.der;
		const datos = {
			padre, hijo,
			lado: !padre.izq ? 'único' : enDerecha ? 'derecho' : 'izquierdo',
			primero: padre.v === '^' ? 'derecha' : 'izquierda'
		};
		const clave = motivo ?? (mismaPrioridad ? 'libre.igual' : 'libre');
		this.paso(`notas.${clave}`, datos, { comparando: [padre], activo: [hijo] }, motivo === 'signos' ? {} : { respuesta: motivo ? 0 : 1 });
	}

	// ---- En palabras -----------------------------------------------------------------

	get escrita() {
		return enTexto(this.simbolos.map(s => ({ v: s.escrito ?? s.v })));
	}

	describir() {
		if (this.simbolos.length === 0) {
			return 'Todavía no hay ninguna expresión.';
		}
		if (this.detenida) {
			return `La expresión ${this.escrita} está mal escrita y no da un árbol.`;
		}
		if (!this.raiz) {
			return `Raíces de los árboles de la pila, de base a cima: ${this.pila.map(n => n.v).join(', ') || 'ninguna'}.`;
		}
		const valor = this.valores[this.raiz.id];
		return `Árbol de ${this.escrita}, con raíz ${this.raiz.v}${valor ? ` y valor ${valor.v}` : ''}.`;
	}
}

// ---- Desde una postfija -------------------------------------------------------------

export class DesdePostfija extends ArbolExpresion {
	get notacion() {
		return 'postfija';
	}

	colocar(simbolo) {
		return esOperando(simbolo) ? this.ponerHoja(simbolo) : this.ponerOperador(simbolo);
	}

	ponerOperador(simbolo) {
		const necesita = simbolo.v === '~' ? 1 : 2;
		if (this.pila.length < necesita) {
			return this.detener('faltan', { signo: simbolo, necesita, hay: this.pila.length }, [simbolo]);
		}
		const esElPrimero = !this.simbolos.slice(0, this.leidos).some(esOperador);
		this.montaje = this.nuevoNodo(simbolo.v, `cinta[${this.leidos}]`);
		this.tomarSimbolo();
		if (necesita === 1) {
			this.tomarUnico();
		}
		else {
			this.tomarDerecho(esElPrimero || EL_ORDEN_IMPORTA.includes(simbolo.v));
			this.tomarIzquierdo();
		}
		return this.apilarMontaje();
	}

	tomarDerecho(pregunta) {
		const signo = this.montaje;
		signo.der = this.pila.pop();
		this.contar('enlaces');
		this.paso('toma.derecho', { signo, der: signo.der }, { activo: [signo.der] }, pregunta ? { respuesta: 1 } : {});
	}

	tomarIzquierdo() {
		const signo = this.montaje;
		signo.izq = this.pila.pop();
		this.contar('enlaces');
		this.paso('toma.izquierdo', { signo, izq: signo.izq }, { activo: [signo.izq] });
	}

	acabar() {
		if (this.pila.length > 1) {
			this.detener('sobran', { n: this.pila.length }, this.pila);
			return;
		}
		this.terminar();
	}
}

// ---- Desde una infija ---------------------------------------------------------------

export class DesdeInfija extends ArbolExpresion {
	get notacion() {
		return 'infija';
	}

	get enCima() {
		return this.signos.at(-1);
	}

	/** Al empezar, tras un operador y tras abrir un paréntesis solo puede venir un operando. */
	get tocaOperando() {
		const anterior = this.simbolos[this.leidos - 1];
		return !anterior || esOperador(anterior) || anterior.v === '(';
	}

	colocar(simbolo) {
		if (this.tocaOperando && simbolo.v === '−') {
			return this.ponerCambioDeSigno(simbolo);
		}
		const empiezaOperando = esOperando(simbolo) || simbolo.v === '(';
		if (empiezaOperando !== this.tocaOperando) {
			return this.detener(this.tocaOperando ? 'mal.faltaOperando' : 'mal.faltaOperador', { simbolo }, [simbolo]);
		}
		if (esOperando(simbolo)) {
			return this.ponerHoja(simbolo);
		}
		if (simbolo.v === '(') {
			this.apilarSigno(simbolo, 'abre');
			return true;
		}
		return simbolo.v === ')' ? this.cerrar(simbolo) : this.ponerOperador(simbolo);
	}

	apilarSigno(signo, clave, marcas = {}, extra = {}) {
		const cima = this.enCima;
		this.tomarSimbolo();
		this.signos.push(signo);
		this.paso(clave, cima ? { signo, cima } : { signo }, { nuevo: [signo], ...marcas }, extra);
	}

	ponerCambioDeSigno(simbolo) {
		Object.assign(simbolo, { v: '~', escrito: '−' });
		this.apilarSigno(simbolo, 'espera.cambio');
		return true;
	}

	/** Antes de entrar salen los que van antes que él. */
	ponerOperador(signo) {
		while (esOperador(this.enCima) && saleAntes(this.enCima, signo)) {
			this.contar('comparaciones');
			const caso = prioridad(this.enCima) > prioridad(signo) ? 'mayor' : 'igual';
			this.sacarSigno(caso, { signo }, { comparando: [signo] }, { respuesta: 0 });
		}
		if (!esOperador(this.enCima)) {
			this.apilarSigno(signo, this.enCima ? 'espera.tope' : 'espera.solo');
			return true;
		}
		this.contar('comparaciones');
		const clave = prioridad(this.enCima) === prioridad(signo) ? 'espera.potencia' : 'espera.encima';
		this.apilarSigno(signo, clave, { comparando: [this.enCima] }, { respuesta: 1 });
		return true;
	}

	/** Al operador de la cima le ha llegado el turno: se lleva a sus hijos y vuelve como árbol. */
	sacarSigno(caso, datos = {}, marcas = {}, extra = {}) {
		const { v } = this.signos.pop();
		this.montaje = this.nuevoNodo(v, `signos[${this.signos.length}]`);
		this.paso(`sale.${caso}`, { cima: this.montaje, ...datos }, { activo: [this.montaje], ...marcas }, extra);
		if (v === '~') {
			this.tomarUnico();
		}
		else {
			this.tomarLosDos();
		}
		this.apilarMontaje();
	}

	tomarLosDos() {
		const signo = this.montaje;
		signo.der = this.pila.pop();
		signo.izq = this.pila.pop();
		this.contar('enlaces', 2);
		this.paso('toma.dos', { signo, der: signo.der, izq: signo.izq }, { activo: [signo.der, signo.izq] });
	}

	cerrar(cierre) {
		while (esOperador(this.enCima)) {
			this.sacarSigno('cierra', {}, { comparando: [cierre] });
		}
		if (this.signos.length === 0) {
			return this.detener('cierre.sobra', {}, [cierre]);
		}
		const pareja = this.signos.pop();
		this.tomarSimbolo();
		// Ya no están en la pila ni en la cinta: se señalan las casillas donde estaban escritos.
		this.paso('pareja', {}, { activo: [pareja, cierre].map(p => `cinta[${this.simbolos.indexOf(p)}]`) });
		return true;
	}

	acabar() {
		if (this.tocaOperando) {
			const ultimo = this.simbolos.at(-1);
			this.detener('mal.acaba', { ultimo: { texto: ultimo.escrito ?? ultimo.v } }, [`cinta[${this.simbolos.length - 1}]`]);
			return;
		}
		while (esOperador(this.enCima)) {
			this.sacarSigno('final');
		}
		if (this.signos.length > 0) {
			this.detener('cierre.falta', {}, [this.enCima]);
			return;
		}
		this.terminar();
	}
}
