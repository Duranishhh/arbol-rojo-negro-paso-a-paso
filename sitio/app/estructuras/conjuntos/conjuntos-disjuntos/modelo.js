import { Modelo } from '../../../nucleo/modelo.js';
import { enumerar } from '../../../nucleo/textos.js';

export const MAXIMO = 12;

/**
 * Lo que comparten las cuatro versiones: un arreglo con una casilla por elemento.
 * Qué significa el número escrito en ella (el grupo o el padre) lo dice cada una.
 */
class Particion extends Modelo {
	crear({ elementos = 8 } = {}) {
		this.elementos = [];
		this.casillas = [];
		this.grupos = 0;
		for (let i = 0; i < elementos; i++) {
			this.nuevoElemento();
		}
	}

	/** Todo elemento empieza solo: en su casilla está su propio número. */
	nuevoElemento() {
		const v = this.elementos.length;
		const nuevo = { id: String(v), v };
		this.elementos.push(nuevo);
		this.casillas.push(this.dato(v));
		this.grupos++;
		return nuevo;
	}

	/** El elemento que hay escrito en la casilla de otro. */
	escrito(elemento) {
		return this.elementos[this.casillas[elemento.v].v];
	}

	/** Copia en la casilla de uno el número que hay en la casilla de otro. */
	copiarCasilla(destino, origen) {
		this.casillas[destino.v] = this.copia(this.casillas[origen.v]);
	}

	/** Los que se han pedido, o null si falta alguno (y se cuenta). */
	pedidos(...ids) {
		const lista = ids.map(id => this.elementos[Number(id)]);
		const falta = lista.findIndex(e => !e);
		if (falta >= 0) {
			this.paso('noExiste', { cual: ids[falta], ultimo: this.elementos.length - 1 });
			return null;
		}
		if (lista.length === 2 && lista[0] === lista[1]) {
			this.paso('elMismo', { x: lista[0] }, { activo: [lista[0]] });
			return null;
		}
		return lista;
	}

	agregar() {
		if (this.elementos.length >= MAXIMO) {
			this.paso('lleno', { maximo: MAXIMO });
			return;
		}
		const nuevo = this.nuevoElemento();
		this.paso(this.textoAlAgregar, { nuevo, grupos: this.grupos }, { nuevo: [nuevo, casilla(nuevo)] });
	}

	get textoAlAgregar() { return 'agregar'; }

	/** No existe lo contrario de unir: solo se puede volver a empezar. */
	reiniciar() {
		this.crear({ elementos: this.elementos.length });
		this.paso('reiniciar', { grupos: this.grupos });
	}

	/** Los grupos como listas de elementos: [{ jefe, miembros }], por orden del jefe. */
	conjuntos() {
		const porJefe = new Map();
		for (const e of this.elementos) {
			const jefe = this.jefeDe(e);
			porJefe.set(jefe, [...(porJefe.get(jefe) || []), e]);
		}
		return [...porJefe].map(([jefe, miembros]) => ({ jefe, miembros })).sort((p, q) => p.jefe.v - q.jefe.v);
	}

	describir() {
		const partes = this.conjuntos().map(({ jefe, miembros }) => `${enumerar(miembros)} (${this.nombreJefe} ${jefe.v})`);
		return `Grupos: ${this.grupos}. ${partes.join('; ')}.`;
	}
}

/** Búsqueda rápida: en cada casilla está escrito directamente el número del grupo. */
export class BusquedaRapida extends Particion {
	crear(parametros) {
		// El cambio de número que está en marcha: { viejo, nuevo }.
		this.cambio = null;
		super.crear(parametros);
	}

	get nombreJefe() { return 'grupo'; }

	jefeDe(elemento) {
		return this.escrito(elemento);
	}

	buscar({ x }) {
		const [e] = this.pedidos(x) || [];
		if (!e) {
			return;
		}
		this.contar('accesos');
		this.paso('grupo.mira', { x: e, grupo: this.grupoDe(e) }, { activo: [e], encontrado: [casilla(e), caja(this.escrito(e))] });
	}

	juntos({ a, b }) {
		const pareja = this.mirarDos(a, b);
		if (!pareja) {
			return;
		}
		const [x, y] = pareja;
		const cajas = [this.escrito(x), this.escrito(y)];
		const si = cajas[0] === cajas[1];
		this.paso(si ? 'grupo.juntos' : 'grupo.separados', { x, y, grupo: this.grupoDe(x), otro: this.grupoDe(y) },
			{ [si ? 'encontrado' : 'comparando']: [...cajas.map(caja), casilla(x), casilla(y)] });
	}

	unir({ a, b }) {
		const pareja = this.mirarDos(a, b);
		if (!pareja) {
			return;
		}
		const [x, y] = pareja;
		const viejo = this.escrito(x);
		const nuevo = this.escrito(y);
		if (viejo === nuevo) {
			this.paso('grupo.yaJuntos', { x, y, grupo: this.grupoDe(x) }, { encontrado: [caja(viejo), casilla(x), casilla(y)] }, { respuesta: 0 });
			return;
		}
		this.cambio = { viejo: viejo.v, nuevo: nuevo.v };
		const datos = { x, viejo: viejo.v, nuevo: nuevo.v };
		this.paso('grupo.apunta', datos, { activo: ['viejo', 'nuevo'] }, { respuesta: 1 });
		this.repasar(viejo, nuevo, datos);
		this.grupos--;
		this.cambio = null;
		this.paso('grupo.fin', { ...datos, repasadas: this.elementos.length, grupos: this.grupos }, { encontrado: [caja(nuevo)] });
	}

	/** Mira todas las casillas en orden. Las seguidas que no cambian se cuentan juntas. */
	repasar(viejo, nuevo, datos) {
		const yaMiradas = hasta => ({ visitado: this.elementos.slice(0, hasta.v).map(casilla) });
		let seguidas = [];
		const contarSeguidas = () => {
			if (seguidas.length > 0) {
				this.paso(seguidas.length === 1 ? 'grupo.deja' : 'grupo.dejan', { ...datos, cuales: enumerar(seguidas) }, { ...yaMiradas(seguidas[0]), descartado: seguidas.map(casilla) });
				seguidas = [];
			}
		};
		for (const e of this.elementos) {
			if (this.escrito(e) !== viejo) {
				this.contar('accesos');
				seguidas.push(e);
				continue;
			}
			contarSeguidas();
			this.contar('accesos', 2);
			this.copiarCasilla(e, nuevo);
			this.paso('grupo.cambia', { ...datos, e }, { ...yaMiradas(e), activo: [e, casilla(e)] });
		}
		contarSeguidas();
	}

	mirarDos(a, b) {
		const pareja = this.pedidos(a, b);
		if (pareja) {
			const [x, y] = pareja;
			this.contar('accesos', 2);
			this.paso('grupo.miraDos', { x, y, grupo: this.grupoDe(x), otro: this.grupoDe(y) }, { comparando: [x, y, casilla(x), casilla(y)] });
		}
		return pareja;
	}

	/** El número escrito, enlazado con su casilla para poder señalarla desde el texto. */
	grupoDe(elemento) {
		return { texto: this.escrito(elemento).v, id: casilla(elemento) };
	}
}

/** Unión rápida: en cada casilla está el padre. Los grupos son árboles. */
export class UnionRapida extends Particion {
	get nombreJefe() { return 'raíz'; }

	jefeDe(elemento) {
		let e = elemento;
		while (!this.esRaiz(e)) {
			e = this.escrito(e);
		}
		return e;
	}

	esRaiz(elemento) {
		return this.escrito(elemento) === elemento;
	}

	buscar({ x }) {
		const [e] = this.pedidos(x) || [];
		if (e) {
			this.raizDe(e);
		}
	}

	juntos({ a, b }) {
		const pareja = this.pedidos(a, b);
		if (!pareja) {
			return;
		}
		const [x, y] = pareja;
		const raizX = this.raizDe(x);
		const raizY = this.raizDe(y, [raizX]);
		const si = raizX === raizY;
		this.paso(si ? 'raiz.juntos' : 'raiz.separados', { x, y, raizX, raizY }, { encontrado: [raizX, raizY], comparando: [x, y].filter(e => e !== raizX && e !== raizY) }, { respuesta: si ? 0 : 1 });
	}

	unir({ a, b }) {
		const pareja = this.pedidos(a, b);
		if (!pareja) {
			return;
		}
		const [x, y] = pareja;
		const raizX = this.raizDe(x);
		const raizY = this.raizDe(y, [raizX]);
		if (raizX === raizY) {
			this.paso('raiz.yaJuntos', { x, y, raizX, raizY }, { encontrado: [raizX] }, { respuesta: { correcta: 0, opciones: ['No tocar nada', '{x} pasa a señalar a {y}'] } });
			return;
		}
		this.enlazar(raizX, raizY, { x, y, raizX, raizY });
	}

	/** Siempre cuelga la raíz del primero, sin mirar nada más. */
	enlazar(raizX, raizY, datos) {
		const trampa = raizX === datos.x && raizY === datos.y ? 'No tocar nada: ya están juntos' : '{x} pasa a señalar a {y}';
		this.colgar(raizX, raizY);
		this.paso('raiz.cuelga', { ...datos, grupos: this.grupos }, { activo: [raizX, enlace(raizX), casilla(raizX)], encontrado: [raizY] },
			{ respuesta: { correcta: 1, opciones: [trampa, '{raizX} pasa a señalar a {raizY}'] } });
	}

	colgar(hija, madre) {
		this.copiarCasilla(hija, madre);
		this.contar('accesos');
		this.contar('enlaces');
		this.grupos--;
	}

	/** La raíz de un elemento. «halladas» son las raíces que ya se conocen. */
	raizDe(elemento, halladas = []) {
		return this.subir(elemento, halladas).at(-1);
	}

	/** Sube de padre en padre y devuelve el camino: del elemento a la raíz. */
	subir(elemento, halladas) {
		const camino = [elemento];
		while (!this.esRaiz(camino.at(-1))) {
			const actual = camino.at(-1);
			const padre = this.escrito(actual);
			this.contar('accesos');
			this.paso(camino.length === 1 ? 'subir.primero' : 'subir.sigue', { actual, padre },
				{ encontrado: halladas, visitado: camino.slice(0, -1), activo: [actual, enlace(actual), casilla(actual)] });
			camino.push(padre);
		}
		const raiz = camino.at(-1);
		this.contar('accesos');
		this.paso(camino.length === 1 ? 'subir.esRaiz' : 'subir.raiz', { raiz, x: elemento }, { visitado: camino.slice(0, -1), encontrado: [...halladas, raiz, casilla(raiz)] });
		return camino;
	}

	/** Saltos que hay de cada elemento a su raíz. */
	saltos(elemento) {
		let n = 0;
		for (let e = elemento; !this.esRaiz(e); e = this.escrito(e)) {
			n++;
		}
		return n;
	}
}

/** Unión por tamaño: cada raíz sabe cuántos tiene debajo y cuelga la que tiene menos. */
export class PorTamano extends UnionRapida {
	crear(parametros) {
		// Solo cuenta el de las raíces: los demás quedan vacíos.
		this.tamanos = [];
		super.crear(parametros);
	}

	nuevoElemento() {
		this.tamanos.push(this.dato(1));
		return super.nuevoElemento();
	}

	get textoAlAgregar() { return 'agregar.tamano'; }

	enlazar(raizX, raizY, datos) {
		const [tamanoX, tamanoY] = [raizX, raizY].map(r => this.tamanos[r.v]);
		this.contar('accesos', 2);
		const cuelgaX = tamanoX.v < tamanoY.v;
		const [hija, madre] = cuelgaX ? [raizX, raizY] : [raizY, raizX];
		const suyos = { ...datos, hija, madre, tamanoX, tamanoY };
		const marcas = { encontrado: [raizX, raizY], comparando: [tamano(raizX), tamano(raizY)] };
		if (tamanoX.v === tamanoY.v) {
			this.paso('tamano.empate', suyos, marcas);
		}
		else {
			this.paso('tamano.compara', suyos, marcas, { respuesta: cuelgaX ? 0 : 1 });
		}
		this.colgar(hija, madre);
		this.paso('tamano.cuelga', suyos, { activo: [hija, enlace(hija), casilla(hija)], encontrado: [madre] });
		this.sumarTamanos(hija, madre);
	}

	sumarTamanos(hija, madre) {
		const [suma, resto] = [madre, hija].map(r => this.tamanos[r.v].v);
		this.tamanos[madre.v] = this.dato(suma + resto);
		this.tamanos[hija.v] = null;
		this.contar('accesos');
		this.paso('tamano.suma', { hija, madre, suma, resto, total: suma + resto, grupos: this.grupos }, { activo: [madre, tamano(madre)] });
	}
}

/** Además de colgar por tamaño, cada búsqueda deja el camino pegado a la raíz. */
export class Comprimida extends PorTamano {
	raizDe(elemento, halladas = []) {
		const camino = this.subir(elemento, halladas);
		this.comprimir(camino, halladas);
		return camino.at(-1);
	}

	comprimir(camino, halladas) {
		const raiz = camino.at(-1);
		const ultimo = camino.at(-2);
		const cambian = camino.slice(0, -2);
		if (cambian.length === 0) {
			return;
		}
		const lista = enumerar(cambian);
		this.paso('comprimir.inicio', { raiz, ultimo, cambian: lista, camino: enumerar(camino) }, { visitado: camino.slice(0, -1), encontrado: [...halladas, raiz] },
			{ respuesta: { correcta: 1, opciones: [enumerar(camino.slice(0, -1)), lista] } });
		cambian.forEach((e, i) => {
			const antes = this.escrito(e);
			this.copiarCasilla(e, raiz);
			this.contar('accesos');
			this.contar('enlaces');
			this.paso('comprimir.engancha', { e, antes, raiz }, { visitado: camino.slice(i + 1, -1), encontrado: [...halladas, raiz], activo: [e, enlace(e), casilla(e)] });
		});
	}
}

// ---- Nombres de las piezas del dibujo -------------------------------------------

export const casilla = e => `casilla[${e.v}]`;
export const tamano = e => `tamano[${e.v}]`;
export const enlace = e => `${e.id}.padre`;
export const caja = jefe => `caja[${jefe.v}]`;
