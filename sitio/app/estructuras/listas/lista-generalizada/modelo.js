import { Modelo } from '../../../nucleo/modelo.js';
import { partir, escribir, abreviar, cierreDe, buscarFallo } from './escritura.js';

/**
 * Cada nodo lleva una marca. Si es «átomo», guarda un dato; si es «lista», un
 * enlace hacia abajo («sub»), al primer elemento de otra lista.
 */
export class ListaGeneralizada extends Modelo {
	crear() {
		this.texto = ['(', ')'];
		this.cabeza = null;
		this.recoger();
	}

	/** Lo que solo existe durante una operación, o hasta la siguiente. */
	recoger() {
		this.leyendo = null;
		// Las listas a medias, de fuera adentro.
		this.pila = null;
		// Qué se va apuntando de cada lista a medias, si se apunta algo.
		this.apunte = null;
		this.vistos = [];
		this.preguntado = [];
		this.plana = null;
		this.medida = null;
	}

	/** Cada pregunta, una vez por operación: las demás serían iguales. */
	preguntar(tema, respuesta) {
		if (this.preguntado.includes(tema)) {
			return {};
		}
		this.preguntado.push(tema);
		return { respuesta };
	}

	// ---- La pila de listas a medias -------------------------------------------

	/** Sin nodo, se entra en la lista principal. */
	entrar(nodo) {
		const lugar = nodo ? nodo.lugar : [0, this.texto.length - 1];
		this.pila.push({ id: this.id('p'), v: nodo ? nodo.v : abreviar(this.texto), nodo, lugar, ultimo: null, lleva: 0 });
	}

	get abierta() {
		return this.pila.at(-1);
	}

	// ---- Construir ------------------------------------------------------------

	construir({ valor }) {
		const piezas = partir(valor);
		const fallo = buscarFallo(piezas);
		this.recoger();
		if (fallo) {
			this.paso(fallo.clave, fallo.datos);
			return;
		}
		this.texto = piezas;
		this.cabeza = null;
		this.pila = [];
		this.leyendo = -1;
		this.paso('construir.empieza', { lista: escribir(piezas) });
		piezas.forEach((pieza, i) => {
			if (pieza !== ',') {
				this.leyendo = i;
				this.leer(pieza, i);
			}
		});
	}

	leer(pieza, i) {
		if (pieza === '(') {
			this.abrir(i);
		}
		else if (pieza === ')') {
			this.cerrar();
		}
		else {
			this.enganchar('atomo', { id: this.id(), marca: 'átomo', v: pieza, lugar: [i, i], sub: null, sig: null });
		}
	}

	abrir(i) {
		if (this.pila.length === 0) {
			this.entrar(null);
			this.paso('construir.abre', {}, { activo: [this.abierta] });
			return;
		}
		const lugar = [i, cierreDe(this.texto, i)];
		const nodo = { id: this.id(), marca: 'lista', v: abreviar(this.texto.slice(i, lugar[1] + 1)), lugar, sub: null, sig: null };
		this.enganchar('sublista', nodo);
		this.entrar(nodo);
		this.paso('sublista.baja', { nodo, fuera: this.pila.at(-2) }, { activo: [this.abierta], frontera: [nodo] });
	}

	/** El nodo entra al final de la lista abierta. Quién lo señala depende de si es el primero. */
	enganchar(tipo, nodo) {
		const { abierta } = this;
		const { ultimo, nodo: dueno } = abierta;
		const caso = ultimo ? 'detras' : dueno ? 'dentro' : 'primero';
		if (ultimo) {
			ultimo.sig = nodo;
		}
		else if (dueno) {
			dueno.sub = nodo;
		}
		else {
			this.cabeza = nodo;
		}
		abierta.ultimo = nodo;
		this.contar('reservas');
		this.contar('enlaces');
		const enlace = ultimo ? `${ultimo.id}.sig` : dueno ? `${dueno.id}.sub` : 'puntero:cabeza';
		const { extra, datos } = this.dondeEntra(tipo, caso, ultimo);
		this.paso(`${tipo}.${caso}`, { nodo, previo: ultimo, dueno, ...datos }, { nuevo: [nodo], activo: [enlace] }, extra);
	}

	/** Se pregunta al bajar por primera vez y al volver de una sublista. */
	dondeEntra(tipo, caso, previo) {
		if (caso === 'dentro' && tipo === 'atomo') {
			return { extra: this.preguntar('dentro', 0) };
		}
		const interior = previo?.sub && this.nodosDesde(previo.sub).at(-1);
		if (interior && interior.v !== previo.v) {
			return { extra: this.preguntar('detras', 1), datos: { interior } };
		}
		return {};
	}

	cerrar() {
		const { nodo, ultimo } = this.pila.pop();
		if (nodo) {
			this.paso(ultimo ? 'cierra.sublista' : 'cierra.vacia', { nodo, ultimo, fuera: this.abierta }, { activo: [nodo] });
			return;
		}
		this.recoger();
		this.paso(ultimo ? 'construir.fin' : 'construir.finVacia');
	}

	// ---- Recorrerla entera, bajando a cada sublista ------------------------------

	empezarRecorrido(apunte) {
		this.recoger();
		this.pila = [];
		this.apunte = apunte;
		this.entrar(null);
	}

	/** Una lista se recorre igual esté donde esté: por eso la función se llama a sí misma. */
	recorrer(primero, { atomo, baja, vuelve }) {
		for (let n = primero; n; n = n.sig) {
			this.contar('visitas');
			if (n.marca === 'átomo') {
				atomo(n);
			}
			else {
				this.entrar(n);
				baja(n);
				this.recorrer(n.sub, { atomo, baja, vuelve });
				vuelve(n);
			}
			this.vistos.push(n.id);
		}
	}

	/** Dónde estamos, por dónde hemos pasado y qué listas están en espera. */
	marcas(actual) {
		const enEspera = this.pila.map(p => p.nodo).filter(n => n && n !== actual);
		return { activo: [actual], visitado: this.vistos, frontera: enEspera };
	}

	profundidad() {
		this.empezarRecorrido('Más hondo');
		this.paso('prof.empieza', { lista: this.abierta }, { activo: [this.abierta] });
		this.recorrer(this.cabeza, {
			atomo: n => this.paso('prof.atomo', { nodo: n, lleva: this.abierta.lleva }, this.marcas(n)),
			baja: n => this.paso('prof.baja', { nodo: n, fuera: this.pila.at(-2) }, this.marcas(n)),
			vuelve: n => this.subirProfundidad(n)
		});
		const mayor = this.abierta.lleva;
		const vacia = this.cabeza === null;
		const extra = vacia ? {} : this.preguntar('sumaUno', 1);
		this.recoger();
		this.medida = { nombre: 'Profundidad', cuanto: mayor + 1 };
		this.paso(vacia ? 'prof.finVacia' : 'prof.fin', { mayor, total: mayor + 1 }, {}, extra);
	}

	subirProfundidad(n) {
		const mayor = this.abierta.lleva;
		const total = mayor + 1;
		this.paso(n.sub ? 'prof.termina' : 'prof.terminaVacia', { nodo: n, mayor, total }, this.marcas(n), n.sub ? this.preguntar('sumaUno', 1) : {});
		this.pila.pop();
		const fuera = this.abierta;
		const antes = fuera.lleva;
		fuera.lleva = Math.max(antes, total);
		this.contar('comparaciones');
		this.paso(total > antes ? 'prof.sube' : 'prof.noSube', { nodo: n, fuera, antes, total }, this.marcas(n));
	}

	atomos() {
		this.empezarRecorrido('Átomos');
		this.paso('atomos.empieza', { lista: this.abierta }, { activo: [this.abierta] });
		this.recorrer(this.cabeza, {
			atomo: n => {
				this.abierta.lleva++;
				this.paso('atomos.atomo', { nodo: n, lista: this.abierta, lleva: this.abierta.lleva }, this.marcas(n));
			},
			baja: n => this.paso('atomos.baja', { nodo: n }, this.marcas(n), this.preguntar('baja', 1)),
			vuelve: n => {
				const dentro = this.pila.pop().lleva;
				this.abierta.lleva += dentro;
				this.paso('atomos.vuelve', { nodo: n, dentro, fuera: this.abierta, lleva: this.abierta.lleva }, this.marcas(n));
			}
		});
		const total = this.abierta.lleva;
		this.recoger();
		this.medida = { nombre: 'Átomos', cuanto: total };
		this.paso('atomos.fin', { total });
	}

	/** Copia los átomos en una lista nueva de un solo nivel. La original no se toca. */
	aplanar() {
		this.empezarRecorrido(null);
		this.plana = { cabeza: null, ultimo: null };
		this.paso('aplanar.empieza', {}, { activo: [this.abierta] });
		this.recorrer(this.cabeza, {
			atomo: n => this.copiarAtomo(n),
			baja: n => this.paso('aplanar.baja', { nodo: n }, this.marcas(n), this.preguntar('baja', 1)),
			vuelve: n => {
				this.pila.pop();
				this.paso('aplanar.vuelve', { nodo: n, fuera: this.abierta }, this.marcas(n));
			}
		});
		const { plana } = this;
		this.recoger();
		this.plana = plana;
		const total = this.nodosDesde(plana.cabeza).length;
		this.paso(total ? 'aplanar.fin' : 'aplanar.finVacia', { total });
	}

	copiarAtomo(n) {
		const { plana } = this;
		const previo = plana.ultimo;
		const nuevo = { id: this.id(), v: n.v, sig: null, desde: `/${n.id}` };
		if (previo) {
			previo.sig = nuevo;
		}
		else {
			plana.cabeza = nuevo;
		}
		plana.ultimo = nuevo;
		this.contar('reservas');
		this.contar('enlaces');
		this.paso(previo ? 'aplanar.copia' : 'aplanar.primero', { nodo: n, previo }, { ...this.marcas(n), nuevo: [nuevo] });
	}

	// ---- Mirarla ----------------------------------------------------------------

	/** Los nodos de una sola lista, sin bajar a las que lleva dentro. */
	nodosDesde(primero) {
		const nodos = [];
		for (let n = primero; n; n = n.sig) {
			nodos.push(n);
		}
		return nodos;
	}

	/** Todos los nodos, también los de las sublistas. */
	todos(primero = this.cabeza) {
		return this.nodosDesde(primero).flatMap(n => [n, ...this.todos(n.sub)]);
	}

	/** La lista vuelta a escribir a partir de sus nodos. */
	escrita(primero = this.cabeza) {
		return `(${this.nodosDesde(primero).map(n => (n.marca === 'lista' ? this.escrita(n.sub) : n.v)).join(', ')})`;
	}

	describir() {
		return this.cabeza ? `Lista ${this.escrita()}.` : 'Lista vacía: la cabeza es nula.';
	}
}
