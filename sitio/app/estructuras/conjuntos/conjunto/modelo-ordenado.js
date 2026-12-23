import { Conjuntos, LETRA, leerOrden } from './modelo.js';

const AMBOS = ['a', 'b'];

/**
 * Cada conjunto es un arreglo que va de menor a mayor. Buscar descarta la mitad
 * en cada mirada, y para combinar dos basta con un cursor en cada uno.
 */
export class ConjuntosOrdenados extends Conjuntos {
	limpiar() {
		super.limpiar();
		// Posición que señala el cursor de cada conjunto mientras se combinan.
		this.cursores = null;
		// Casillas reservadas para el resultado.
		this.tope = 0;
	}

	vacio() {
		return [];
	}

	/** Mientras se abre sitio hay una casilla sin valor: no cuenta. */
	valores(cual) {
		return this[cual].filter(Boolean);
	}

	guardar(cual, dato) {
		const p = this[cual].findIndex(d => d.v > dato.v);
		this[cual].splice(p < 0 ? this[cual].length : p, 0, dato);
	}

	// ---- Buscar por mitades -------------------------------------------------------

	/** Devuelve el valor si está y, si no, la posición p en la que tendría que ir. */
	localizar(valor, cual) {
		const datos = this[cual];
		const dato = this.nuevo(valor, cual);
		let [desde, hasta] = [0, datos.length - 1];
		this.viajera = { dato, donde: cual, i: Math.max(0, (desde + hasta) >> 1) };
		if (datos.length === 0) {
			this.paso('mitad.vacio', { valor: dato, cual: LETRA[cual] }, { activo: [dato] });
			return { igual: null, dato, p: 0 };
		}
		while (desde <= hasta) {
			const p = (desde + hasta) >> 1;
			this.viajera.i = p;
			const lado = this.mirarMedio(cual, desde, p, hasta);
			if (lado === 0) {
				return { igual: datos[p], dato, p };
			}
			[desde, hasta] = lado < 0 ? [desde, p - 1] : [p + 1, hasta];
		}
		return { igual: null, dato, p: desde };
	}

	/** Compara con el del medio de los que quedan. Devuelve −1, 0 o 1: a qué lado seguir. */
	mirarMedio(cual, desde, p, hasta) {
		const datos = this[cual];
		const [valor, medio] = [this.viajera.dato, datos[p]];
		const lado = Math.sign(valor.v - medio.v);
		const marcas = { comparando: [medio], descartado: datos.filter((_, k) => k < desde || k > hasta) };
		this.contar('comparaciones');
		const nadaMas = lado < 0 ? p === desde : p === hasta;
		if (lado !== 0 && nadaMas) {
			this.paso('mitad.ultimo', { valor, medio, comparado: lado < 0 ? 'menor' : 'mayor', lado: lado < 0 ? 'izquierda' : 'derecha' }, marcas);
		}
		else {
			this.paso(['mitad.menor', 'mitad.igual', 'mitad.mayor'][lado + 1], { valor, medio }, marcas, desde === hasta ? {} : { respuesta: lado + 1 });
		}
		return lado;
	}

	contarQueNoEsta(cual) {
		this.paso('orden.no', { valor: this.viajera.dato, cual: LETRA[cual], veces: this.comparaciones }, { descartado: this.valores(cual) });
	}

	/** Abre un hueco corriendo los de detrás y pone el valor en él. */
	entrar(cual, { dato, p }) {
		const datos = this[cual];
		const mueve = datos.length - p;
		if (mueve === 0) {
			this.viajera = null;
			datos.push(dato);
			this.contar('movimientos');
			this.paso(datos.length === 1 ? 'orden.enVacio' : 'orden.alFinal', { valor: dato, cual: LETRA[cual] }, { nuevo: [dato] });
			return;
		}
		const siguiente = datos[p];
		datos.splice(p, 0, null);
		this.viajera.i = p;
		this.contar('movimientos', mueve);
		this.paso('orden.hueco', { valor: dato, siguiente, mueve }, { activo: datos.slice(p + 1) }, { respuesta: opcionesDeCuantos(mueve, datos.length - 1) });
		this.viajera = null;
		datos[p] = dato;
		this.contar('movimientos');
		this.paso('orden.ocupa', { valor: dato, cual: LETRA[cual] }, { nuevo: [dato] });
	}

	sacar(cual, dato, p) {
		const datos = this[cual];
		datos.splice(p, 1);
		const detras = datos.slice(p);
		this.contar('movimientos', detras.length);
		this.paso(detras.length > 0 ? 'orden.cierra' : 'orden.quitaUltimo', { valor: { texto: dato.v }, mueve: detras.length, cual: LETRA[cual] }, { activo: detras });
	}

	// ---- Dos cursores ---------------------------------------------------------------

	/** Pone los cursores en el primero de cada conjunto y reserva sitio para el resultado. */
	colocarCursores(nombre, tope) {
		this.cursores = { a: 0, b: 0 };
		if (nombre) {
			this.r = [];
			this.nombreResultado = nombre;
			this.tope = tope;
		}
	}

	/** El valor que señala el cursor, o undefined si ya ha pasado del último. */
	senalado(cual) {
		return this[cual][this.cursores[cual]];
	}

	restantes(cual) {
		return this[cual].slice(this.cursores[cual]);
	}

	pasar(...originales) {
		const copias = originales.map(d => this.duplicar(d));
		this.r.push(...copias);
		this.contar('copias', copias.length);
		return copias;
	}

	/**
	 * Compara los dos señalados hasta que un conjunto se termina.
	 * decidir(quien, valor) dice qué pasa después: { clave, pasa, para }. quien es
	 * 'a' o 'b', el que tiene el menor, o 'ambos' si coinciden.
	 */
	emparejar(decidir) {
		while (this.senalado('a') && this.senalado('b')) {
			const [x, y] = AMBOS.map(cual => this.senalado(cual));
			const quien = x.v === y.v ? 'ambos' : x.v < y.v ? 'a' : 'b';
			this.compararSenalados(quien, x, y);
			const valor = quien === 'b' ? y : x;
			const { clave, pasa, para } = decidir(quien, valor);
			const copias = pasa ? this.pasar(valor) : [];
			if (!para) {
				AMBOS.filter(cual => quien === 'ambos' || quien === cual).forEach(cual => { this.cursores[cual]++; });
			}
			const datos = quien === 'ambos' ? { valor } : { valor, de: LETRA[quien], otro: LETRA[quien === 'a' ? 'b' : 'a'] };
			this.paso(clave, datos, para ? { error: [valor] } : { nuevo: copias }, para ? {} : { respuesta: ['a', 'b', 'ambos'].indexOf(quien) });
			if (para) {
				return false;
			}
		}
		return true;
	}

	compararSenalados(quien, x, y) {
		this.contar('comparaciones');
		const marcas = { comparando: [x, y] };
		if (quien === 'ambos') {
			this.paso('cursores.igual', { valor: x }, marcas);
			return;
		}
		const [menor, mayor] = quien === 'a' ? [x, y] : [y, x];
		this.paso('cursores.menor', { menor, mayor, otro: LETRA[quien === 'a' ? 'b' : 'a'] }, marcas);
	}

	/** Lo que queda de uno cuando el otro se ha terminado pasa sin comparar nada. */
	pasarResto(cual, clave) {
		const resto = this.restantes(cual);
		if (resto.length === 0) {
			return;
		}
		const copias = this.pasar(...resto);
		this.cursores[cual] = this[cual].length;
		this.paso(clave, { cual: LETRA[cual], otro: LETRA[cual === 'a' ? 'b' : 'a'] }, { nuevo: copias });
	}

	unir() {
		this.limpiar();
		if (this.nadaQueUnir()) {
			return;
		}
		this.colocarCursores('A ∪ B', this.a.length + this.b.length);
		const vacio = AMBOS.find(cual => this[cual].length === 0);
		if (vacio) {
			this.paso('unir.conVacio', { vacio: LETRA[vacio], lleno: LETRA[vacio === 'a' ? 'b' : 'a'] });
		}
		else {
			this.paso('unir.empieza', { tope: this.tope });
		}
		this.emparejar(quien => ({ clave: quien === 'ambos' ? 'unir.unaVez' : 'unir.pasa', pasa: true }));
		AMBOS.forEach(cual => this.pasarResto(cual, 'unir.resto'));
		this.cerrar('unirEnOrden');
	}

	cruzar() {
		this.limpiar();
		if (this.nadaQueCruzar()) {
			return;
		}
		this.colocarCursores('A ∩ B', Math.min(this.a.length, this.b.length));
		this.paso('cruzar.empieza');
		this.emparejar(quien => (quien === 'ambos' ? { clave: 'cruzar.coincide', pasa: true } : { clave: 'cruzar.salta' }));
		const queda = AMBOS.find(cual => this.senalado(cual));
		if (queda) {
			this.paso('cruzar.seAcaba', { cual: LETRA[queda], otro: LETRA[queda === 'a' ? 'b' : 'a'] }, { descartado: this.restantes(queda) });
		}
		this.cerrar('cruzar');
	}

	restar({ orden }) {
		this.limpiar();
		const [de, otro] = leerOrden(orden);
		if (this.nadaQueRestar(de, otro)) {
			return;
		}
		this.colocarCursores(`${LETRA[de]} − ${LETRA[otro]}`, this[de].length);
		this.paso(this[otro].length === 0 ? 'restar.conVacio' : 'restar.cursores', { de: LETRA[de], otro: LETRA[otro] });
		this.emparejar(quien => {
			if (quien === 'ambos') {
				return { clave: 'restar.coincide' };
			}
			return quien === de ? { clave: 'restar.libre', pasa: true } : { clave: 'restar.ajeno' };
		});
		this.pasarResto(de, 'restar.resto');
		this.cerrar('restar', { de: LETRA[de], otro: LETRA[otro] });
	}

	contenido({ orden }) {
		this.limpiar();
		const [de, otro] = leerOrden(orden);
		if (this.contenidoSinMirar(de, otro)) {
			return;
		}
		const letras = { de: LETRA[de], otro: LETRA[otro] };
		this.colocarCursores();
		this.paso('contenido.empieza', letras);
		const sigue = this.emparejar(quien => {
			if (quien === 'ambos') {
				return { clave: 'contenido.coincide' };
			}
			return quien === de ? { clave: 'contenido.falta', para: true } : { clave: 'contenido.sobra' };
		});
		const falta = this.senalado(de);
		if (sigue && falta) {
			this.paso('contenido.seAcaba', { ...letras, valor: falta }, { error: [falta] });
		}
		this.cursores = null;
		if (sigue && !falta) {
			this.paso('contenido.si', letras, { encontrado: this.valores(de) });
		}
	}

	/** Retira los cursores y cuenta cómo ha quedado el resultado. */
	cerrar(operacion, datos) {
		this.cursores = null;
		this.terminar(operacion, datos);
	}
}

/** ¿Cuántos se mueven? La buena, todos y otras dos que se parecen. */
function opcionesDeCuantos(buena, total) {
	const posibles = [buena, total, buena - 1, buena + 1, buena + 2].filter(n => n >= 0);
	const elegidas = [...new Set(posibles)].slice(0, 3).sort((a, b) => a - b);
	return { correcta: elegidas.indexOf(buena), opciones: elegidas.map(n => (n === 0 ? 'Ninguno' : String(n))) };
}
