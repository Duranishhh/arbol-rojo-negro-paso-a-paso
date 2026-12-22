import { Modelo } from '../../../nucleo/modelo.js';
import { mostrar } from '../../../nucleo/textos.js';

/** ¿Es un valor guardado, y no una copia vieja ni un centinela? */
export const esGuardado = dato => Boolean(dato) && !dato.viejo && !dato.centinela;

/**
 * Arreglo de capacidad fija. Mover un valor es copiarlo: en la casilla de la que
 * sale queda una copia vieja, que se ve atenuada hasta que otro la pisa. Solo el
 * tamaño dice qué casillas cuentan.
 */
export class Arreglo extends Modelo {
	crear({ capacidad = 8 }) {
		this.casillas = Array(capacidad).fill(null);
		this.tamano = 0;
		// Lo que está fuera de la fila: el que entra, el que sale o el que se busca.
		this.aparte = null;
		// Una posición que se ha pedido y que el arreglo no tiene.
		this.inexistente = null;
	}

	get capacidad() {
		return this.casillas.length;
	}

	get guardados() {
		return this.casillas.slice(0, this.tamano);
	}

	valores() {
		return this.guardados.map(d => d.v);
	}

	// ---- Insertar -------------------------------------------------------------

	insertarFinal({ valor }) {
		this.insertarEn({ valor, posicion: this.tamano });
	}

	insertarEn({ valor, posicion }) {
		const n = this.tamano;
		if (n === this.capacidad) {
			this.rechazar('lleno', valor, n, { capacidad: n });
			return;
		}
		if (posicion > n) {
			this.rechazar('insertar.fuera', valor, posicion, { posicion, limite: n });
			return;
		}
		const nuevo = this.dato(valor);
		this.apartar(nuevo, posicion, 'entra');
		if (posicion === n) {
			this.paso(n === 0 ? 'insertar.vacio' : 'insertar.final', { valor: nuevo, posicion }, { nuevo: [nuevo] });
		}
		else {
			this.hacerSitio(nuevo, posicion);
		}
		const pisado = this.casillas[posicion];
		this.casillas[posicion] = nuevo;
		this.aparte = null;
		this.paso(posicion === n ? 'insertar.guarda' : 'insertar.tapa', { valor: nuevo, posicion, pisado: valorDe(pisado) }, { nuevo: [nuevo] });
		this.tamano++;
		this.paso('insertar.tamano', { tamano: this.tamano, ultima: n, ...movimientos(n - posicion) }, { nuevo: [nuevo] });
	}

	/** El valor se ve llegar, pero se queda fuera. */
	rechazar(clave, valor, posicion, datos) {
		const dato = this.dato(valor);
		this.apartar(dato, posicion, 'no entra');
		this.paso(clave, { valor: dato, ...datos }, { error: [dato] });
		this.aparte = null;
	}

	/** Mueve a la derecha desde el último hasta la posición, para no pisar a nadie. */
	hacerSitio(nuevo, posicion) {
		const n = this.tamano;
		const ocupante = this.casillas[posicion];
		this.paso('insertar.ocupada', { valor: nuevo, posicion, ocupante, cuantos: n - posicion, valores: plural(n - posicion, 'valor', 'valores') }, { nuevo: [nuevo], comparando: [ocupante] });
		for (let i = n; i > posicion; i--) {
			const dato = this.casillas[i - 1];
			const pisado = this.copiar(i - 1, i);
			if (i === n) {
				const solo = n - posicion === 1;
				this.paso(solo ? 'insertar.soloUno' : 'insertar.ultimo', { dato, a: i, de: i - 1, ocupante, posicion }, { activo: [dato] }, solo ? {} : { respuesta: 1 });
			}
			else {
				this.paso('correr', { dato, a: i, pisado: valorDe(pisado) }, { activo: [dato] });
			}
		}
	}

	// ---- Eliminar -------------------------------------------------------------

	eliminarEn({ posicion }) {
		if (!this.vale(posicion)) {
			return;
		}
		const ultima = this.tamano - 1;
		this.sacar(posicion);
		if (posicion === ultima - 1) {
			this.taparConElUnico(posicion);
		}
		else {
			this.taparEnFila(posicion);
		}
		this.encoger(ultima - posicion);
	}

	/** Mueve a la izquierda desde el vecino hasta el último. */
	taparEnFila(posicion) {
		const ultima = this.tamano - 1;
		for (let i = posicion; i < ultima; i++) {
			const dato = this.casillas[i + 1];
			const pisado = this.copiar(i + 1, i);
			if (i === posicion) {
				this.paso('eliminar.vecino', { dato, a: i, pisado: valorDe(pisado), ultimo: this.casillas[ultima] }, { activo: [dato] }, { respuesta: 0 });
			}
			else {
				this.paso('correr', { dato, a: i, pisado: valorDe(pisado) }, { activo: [dato] });
			}
		}
	}

	/** Si detrás solo hay uno, el vecino es también el último: no hay nada que elegir. */
	taparConElUnico(posicion) {
		const dato = this.casillas[posicion + 1];
		const pisado = this.copiar(posicion + 1, posicion);
		this.paso('eliminar.unico', { dato, a: posicion, pisado: valorDe(pisado) }, { activo: [dato] });
	}

	/** Un solo movimiento, a cambio de perder el orden. */
	eliminarRapido({ posicion }) {
		if (!this.vale(posicion)) {
			return;
		}
		const ultima = this.tamano - 1;
		this.sacar(posicion);
		if (posicion === ultima - 1) {
			this.taparConElUnico(posicion);
		}
		else if (posicion < ultima) {
			const vecino = this.casillas[posicion + 1];
			const ultimo = this.casillas[ultima];
			this.copiar(ultima, posicion);
			this.paso('eliminar.salta', { ultimo, vecino, a: posicion }, { activo: [ultimo] }, { respuesta: 1 });
		}
		this.encoger(posicion < ultima ? 1 : 0);
	}

	sacar(posicion) {
		const dato = this.casillas[posicion];
		this.casillas[posicion] = this.resto(dato);
		this.apartar(dato, posicion, 'sale');
		this.paso(posicion === this.tamano - 1 ? 'eliminar.elUltimo' : 'eliminar.saca', { valor: dato, posicion }, { borrar: [dato] });
	}

	encoger(movidos) {
		this.tamano--;
		this.aparte = null;
		const sobra = this.casillas[this.tamano];
		this.paso('eliminar.tamano', { tamano: this.tamano, sobra, posicion: this.tamano, ...movimientos(movidos) });
	}

	// ---- Leer y escribir ------------------------------------------------------

	leer({ posicion }) {
		if (!this.vale(posicion)) {
			return;
		}
		const dato = this.casillas[posicion];
		this.apartar(this.copia(dato), posicion, 'leído');
		this.contar('accesos');
		this.paso('leer', { posicion, valor: dato }, { encontrado: [dato] });
		this.aparte = null;
	}

	escribir({ valor, posicion }) {
		if (!this.vale(posicion)) {
			return;
		}
		const nuevo = this.dato(valor);
		const viejo = this.casillas[posicion];
		this.apartar(nuevo, posicion, 'entra');
		this.contar('accesos');
		this.paso('escribir.llega', { valor: nuevo, viejo, posicion }, { nuevo: [nuevo], borrar: [viejo] });
		this.casillas[posicion] = nuevo;
		this.aparte = null;
		this.paso('escribir.cambia', { valor: nuevo, viejo: valorDe(viejo), posicion }, { nuevo: [nuevo] });
	}

	// ---- Buscar ---------------------------------------------------------------

	buscar({ valor }) {
		if (this.vacio()) {
			return;
		}
		const buscado = this.dato(valor);
		this.apartar(buscado, 0, 'se busca');
		this.paso('buscar.inicio', { valor: buscado }, { activo: [buscado] });
		for (let i = 0; i < this.tamano; i++) {
			this.contar('finales');
			if (this.comparar(buscado, i)) {
				this.paso('buscar.si', { valor: this.casillas[i], posicion: i, ...miradas(i + 1) }, { encontrado: [this.casillas[i]], visitado: this.casillas.slice(0, i) });
				this.aparte = null;
				return;
			}
		}
		this.contar('finales');
		this.aparte = null;
		// Entre los guardados no está: si aparece, es en una casilla libre.
		const copia = this.casillas.findIndex(d => d?.v === valor);
		this.paso(copia < 0 ? 'buscar.no' : 'buscar.soloCopia', { valor, copia, ...miradas(this.tamano) }, { visitado: this.guardados }, this.tamano < this.capacidad ? { respuesta: 0 } : {});
	}

	/** Con el valor puesto al final, ya no hay que preguntar si quedan casillas. */
	buscarCentinela({ valor }) {
		if (this.vacio()) {
			return;
		}
		if (this.tamano === this.capacidad) {
			this.paso('centinela.lleno', { capacidad: this.capacidad });
			this.buscar({ valor });
			return;
		}
		const n = this.tamano;
		const buscado = this.dato(valor);
		const centinela = { ...this.copia(buscado), centinela: true };
		this.apartar(buscado, 0, 'se busca');
		this.casillas[n] = centinela;
		this.paso('centinela.pone', { valor: centinela, posicion: n }, { nuevo: [centinela] });
		let i = 0;
		while (!this.comparar(buscado, i)) {
			i++;
		}
		this.contar('finales');
		const esta = i < n;
		this.paso(esta ? 'centinela.si' : 'centinela.no', { valor: this.casillas[i], posicion: i, tamano: n },
			{ [esta ? 'encontrado' : 'activo']: [this.casillas[i]], visitado: this.casillas.slice(0, i) }, { respuesta: esta ? 0 : 1 });
		this.aparte = null;
		// Ya ha hecho su trabajo: se queda dentro como una copia vieja más.
		this.casillas[n] = { id: centinela.id, v: valor, viejo: true };
	}

	/** Mira una casilla. Solo cuenta el paso si no es la buscada. */
	comparar(buscado, i) {
		const actual = this.casillas[i];
		this.apartar(buscado, i, 'se busca');
		this.contar('comparaciones');
		if (actual.v === buscado.v) {
			return true;
		}
		this.paso('buscar.distinto', { valor: buscado, actual, posicion: i }, { comparando: [actual, buscado], visitado: this.casillas.slice(0, i) });
		return false;
	}

	// ---- Lo común -------------------------------------------------------------

	vaciar() {
		if (this.vacio()) {
			return;
		}
		this.casillas = this.casillas.map(d => (esGuardado(d) ? { ...d, viejo: true } : d));
		this.tamano = 0;
		this.paso('vaciar');
	}

	vacio() {
		if (this.tamano === 0) {
			this.paso('vacio');
		}
		return this.tamano === 0;
	}

	/** Comprueba que en esa posición hay un valor guardado y, si no, dice por qué. */
	vale(posicion) {
		if (this.vacio()) {
			return false;
		}
		if (posicion >= this.capacidad) {
			this.inexistente = posicion;
			this.paso('posicion.noExiste', { posicion, capacidad: this.capacidad, ultima: this.capacidad - 1 }, { error: ['inexistente'] });
			this.inexistente = null;
			return false;
		}
		if (posicion >= this.tamano) {
			this.paso('posicion.libre', { posicion, tamano: this.tamano, ultima: this.tamano - 1 }, { error: [`a[${posicion}]`] });
			return false;
		}
		return true;
	}

	/** Copia una casilla en otra y devuelve lo que había en la de destino. */
	copiar(de, a) {
		const pisado = this.casillas[a];
		const dato = this.casillas[de];
		this.casillas[a] = dato;
		this.casillas[de] = this.resto(dato);
		this.contar('movimientos');
		return pisado;
	}

	resto(dato) {
		return { ...this.copia(dato), viejo: true };
	}

	apartar(dato, posicion, papel) {
		this.aparte = { dato, posicion, papel };
	}

	describir() {
		if (!this.casillas.some(esGuardado)) {
			return `Arreglo vacío, con ${this.capacidad} casillas.`;
		}
		// A mitad de una operación puede haber una copia vieja entre los valores.
		const hasta = this.casillas.findLastIndex(esGuardado) + 1;
		const contenido = this.casillas.slice(0, hasta).map(d => (d.viejo ? '(copia vieja)' : mostrar(d.v)));
		return `Arreglo de ${this.capacidad} casillas, con tamaño ${this.tamano}: ${contenido.join(', ')}.`;
	}
}

// Solo el número, sin enlazarlo con un dibujo que ya no está.
const valorDe = dato => dato?.v ?? '';
const plural = (n, uno, varios) => (n === 1 ? uno : varios);
const movimientos = n => ({ movidos: n, movimientos: plural(n, 'movimiento', 'movimientos') });
const miradas = n => ({ miradas: n, casillas: plural(n, 'casilla', 'casillas') });

const INICIALES = [12, 7, 30, 5, 21, 18, 9, 40];

/**
 * El arreglo visto como memoria: cada valor ocupa los mismos bytes, así que una
 * cuenta dice en qué dirección empieza cualquier posición.
 */
export class ArregloEnMemoria extends Modelo {
	crear({ capacidad = 6, bytes = 4, base = 1000 }) {
		this.base = base;
		this.bytes = bytes;
		this.casillas = INICIALES.slice(0, capacidad).map(v => this.dato(v));
		// { posicion, paso } mientras se hace la cuenta; paso: base, salto o suma.
		this.calculo = null;
		this.salto = null;
	}

	get capacidad() {
		return this.casillas.length;
	}

	direccion(posicion) {
		return this.base + posicion * this.bytes;
	}

	leer({ posicion }) {
		if (this.calcular(posicion)) {
			const dato = this.casillas[posicion];
			this.contar('accesos');
			this.paso('memoria.lee', { ...this.suma(posicion), bytes: this.bytes, valor: dato }, { encontrado: [dato, 'direccion'] });
		}
		this.calculo = null;
	}

	escribir({ valor, posicion }) {
		if (this.calcular(posicion)) {
			const viejo = this.casillas[posicion];
			const nuevo = this.dato(valor);
			this.casillas[posicion] = nuevo;
			this.contar('accesos');
			this.paso('memoria.escribe', { ...this.suma(posicion), valor: nuevo, viejo: valorDe(viejo) }, { nuevo: [nuevo, 'direccion'] });
		}
		this.calculo = null;
	}

	/** Los pasos de la cuenta. Devuelve false si la dirección cae fuera del arreglo. */
	calcular(posicion) {
		this.calculo = { posicion, paso: 'base' };
		this.paso('memoria.base', { posicion, base: this.base }, { activo: ['base'] });
		this.calculo.paso = 'salto';
		this.contar('calculos');
		if (posicion === 0) {
			this.paso('memoria.sinSalto', { base: this.base }, { activo: ['posicion'] });
		}
		else {
			this.paso('memoria.salto', { ...this.suma(posicion), bytes: this.bytes, valores: plural(posicion, 'valor', 'valores'), ...this.opciones(posicion) }, { activo: ['posicion', 'bytes'] }, { respuesta: this.respuesta(posicion) });
		}
		this.calculo.paso = 'suma';
		if (posicion < this.capacidad) {
			return true;
		}
		this.paso('memoria.fuera', { ...this.suma(posicion), fin: this.direccion(this.capacidad) - 1, ultima: this.capacidad - 1 }, { error: ['ajena', 'direccion'] });
		return false;
	}

	suma(posicion) {
		return { base: this.base, posicion, salto: posicion * this.bytes, direccion: this.direccion(posicion) };
	}

	/** El salto bueno y los dos despistes típicos: no multiplicar y contar desde 1. */
	opciones(posicion) {
		const posibles = [posicion * this.bytes, posicion, (posicion + 1) * this.bytes];
		const giro = posicion % 3;
		return Object.fromEntries(['a', 'b', 'c'].map((letra, i) => [letra, posibles[(i + giro) % 3]]));
	}

	respuesta(posicion) {
		return { correcta: (3 - posicion % 3) % 3, opciones: ['{a}', '{b}', '{c}'] };
	}

	recorrer() {
		this.casillas.forEach((dato, i) => {
			this.salto = i;
			this.contar('accesos');
			this.paso(i === 0 ? 'recorrer.empieza' : 'recorrer.sigue', { valor: dato, bytes: this.bytes, direccion: this.direccion(i) }, { activo: [dato], visitado: this.casillas.slice(0, i) });
		});
		this.salto = null;
		this.paso('recorrer.fin', { bytes: this.bytes }, { visitado: this.casillas });
	}

	describir() {
		return `Arreglo de ${this.capacidad} valores de ${this.bytes} bytes, desde la dirección ${this.base}: ${this.casillas.map(d => mostrar(d.v)).join(', ')}.`;
	}
}
