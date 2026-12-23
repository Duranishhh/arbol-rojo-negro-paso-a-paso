import { Ordenacion, nombreDe } from '../ordenacion-simple/modelo.js';
import { enumerar as enFrase } from '../../../nucleo/textos.js';

/** Varios valores dentro de una frase: «2, 5 y 6». */
const enumerar = datos => enFrase(datos.map(nombreDe));

/**
 * Lo que comparten las dos variantes: mezclar dos tramos vecinos que ya están en
 * orden. Los valores pasan al arreglo auxiliar de menor a mayor.
 */
class Mezcla extends Ordenacion {
	get estable() { return true; }

	reiniciar() {
		this.auxiliar = this.casillas.map(() => null);
		// Los dos punteros, dónde acaba cada tramo y la próxima casilla del auxiliar.
		this.mezcla = null;
	}

	/** El tramo izquierdo va de «desde» a «medio» − 1, y el derecho, de «medio» a «hasta». */
	mezclar(desde, medio, hasta) {
		const m = { izq: desde, finIzq: medio, der: medio, finDer: hasta + 1, destino: desde };
		this.mezcla = m;
		this.presentarMezcla(desde, medio, hasta);
		while (m.izq < m.finIzq && m.der < m.finDer) {
			this.elegir(this.casillas[m.izq], this.casillas[m.der]);
		}
		this.pasarElResto(m);
		this.mezcla = null;
	}

	presentarMezcla(desde, medio, hasta) {
		const izquierdo = this.casillas.slice(desde, medio);
		const derecho = this.casillas.slice(medio, hasta + 1);
		const [a, b] = [izquierdo[0], derecho[0]];
		this.paso(derecho.length === 1 ? 'mezcla.conUno' : 'mezcla.empieza', { izquierdo: enumerar(izquierdo), derecho: enumerar(derecho), a, b }, { comparando: [a, b] });
	}

	/** Compara los dos primeros y pasa el menor. Si empatan, el de la izquierda. */
	elegir(a, b) {
		const m = this.mezcla;
		this.anotar('comparaciones');
		const ganaIzquierda = a.v <= b.v;
		const menor = this.pasarAlAuxiliar(ganaIzquierda ? m.izq++ : m.der++);
		const otro = ganaIzquierda ? b : a;
		const seAcaba = m.izq === m.finIzq || m.der === m.finDer;
		const clave = a.v === b.v ? 'mezcla.igual' : seAcaba ? 'mezcla.agota' : 'mezcla.elige';
		this.paso(clave, { a, b, menor }, { activo: [menor], comparando: [otro] }, { respuesta: ganaIzquierda ? 0 : 1 });
	}

	/** Uno de los tramos se ha acabado: lo que queda del otro ya está en orden. */
	pasarElResto(m) {
		const resto = [];
		while (m.izq < m.finIzq) {
			resto.push(this.pasarAlAuxiliar(m.izq++));
		}
		while (m.der < m.finDer) {
			resto.push(this.pasarAlAuxiliar(m.der++));
		}
		this.paso(resto.length === 1 ? 'mezcla.restoUno' : 'mezcla.resto', { resto: enumerar(resto) }, { activo: resto }, resto.length === 1 ? {} : { respuesta: 1 });
	}

	pasarAlAuxiliar(posicion) {
		const dato = this.casillas[posicion];
		this.casillas[posicion] = null;
		this.auxiliar[this.mezcla.destino++] = dato;
		this.anotar('movimientos');
		return dato;
	}

	/** Lo mezclado vuelve a las casillas de las que salió. */
	devolver(desde, hasta) {
		for (let i = desde; i <= hasta; i++) {
			this.casillas[i] = this.auxiliar[i];
			this.auxiliar[i] = null;
			this.anotar('movimientos');
		}
		return this.casillas.slice(desde, hasta + 1);
	}

	/** Dos valores sueltos: con una comparación basta. Pasan los dos al auxiliar. */
	mezclarPareja(desde) {
		const [a, b] = [this.casillas[desde], this.casillas[desde + 1]];
		this.mezcla = { destino: desde };
		this.anotar('comparaciones');
		const cambian = a.v > b.v;
		this.pasarAlAuxiliar(cambian ? desde + 1 : desde);
		this.pasarAlAuxiliar(cambian ? desde : desde + 1);
		this.mezcla = null;
		return { a, b, cambian };
	}

	describir() {
		const leer = fila => fila.map(d => (d ? nombreDe(d) : 'hueco')).join(', ');
		const auxiliar = this.auxiliar.some(Boolean) ? ` Auxiliar: ${leer(this.auxiliar)}.` : '';
		return `${this.terminado ? 'Arreglo ordenado' : 'Arreglo'}: ${leer(this.casillas)}.${auxiliar}`;
	}
}

/** Recursiva: parte por la mitad hasta quedarse con valores sueltos y mezcla al volver. */
export class ArribaAbajo extends Mezcla {
	get claveFin() { return 'fin.partiendo'; }

	reiniciar() {
		super.reiniciar();
		// El árbol de particiones: solo los tramos que están a medias o esperando.
		this.raiz = this.tramo(0, this.casillas.length - 1);
		this.trabajo.niveles = Math.ceil(Math.log2(this.casillas.length));
	}

	tramo(desde, hasta) {
		return { desde, hasta, enOrden: desde === hasta, partes: null };
	}

	/** Todo de una vez: la recursión no se deja a medias. */
	ronda() {
		this.ordenarTramo(this.raiz, 'inicio');
		this.terminado = true;
	}

	/** turno: por qué toca este tramo. Puede ser el inicio, la mitad izquierda o la derecha. */
	ordenarTramo(tramo, turno) {
		if (tramo.enOrden) {
			return;
		}
		const { desde, hasta } = tramo;
		// Si son impares, la mitad izquierda se queda con uno más.
		const medio = Math.floor((desde + hasta) / 2) + 1;
		tramo.partes = [this.tramo(desde, medio - 1), this.tramo(medio, hasta)];
		this.contarParticion(desde, medio, hasta, turno);
		this.ordenarTramo(tramo.partes[0], 'izquierda');
		this.ordenarTramo(tramo.partes[1], 'derecha');
		this.juntar(tramo, medio);
	}

	contarParticion(desde, medio, hasta, turno) {
		const izquierda = this.casillas.slice(desde, medio);
		const derecha = this.casillas.slice(medio, hasta + 1);
		const todos = enumerar([...izquierda, ...derecha]);
		const extra = turno === 'derecha' ? { respuesta: 0 } : {};
		if (hasta - desde === 1) {
			const [a, b] = [izquierda[0], derecha[0]];
			this.paso(turno === 'derecha' ? 'parte.otraPareja' : 'parte.pareja', { a, b, todos }, { activo: [a, b] }, extra);
			return;
		}
		const clave = { inicio: 'parte.inicio', izquierda: 'parte.sigue', derecha: 'parte.otra' }[turno];
		this.paso(clave, { n: hasta - desde + 1, izquierda: enumerar(izquierda), derecha: enumerar(derecha), todos }, { activo: izquierda }, extra);
	}

	juntar(tramo, medio) {
		const { desde, hasta } = tramo;
		if (hasta - desde === 1) {
			const { a, b, cambian } = this.mezclarPareja(desde);
			this.cerrarTramo(tramo);
			this.paso(cambian ? 'pareja.cambia' : 'pareja.queda', { a, b }, { activo: [a, b] });
			return;
		}
		this.mezclar(desde, medio, hasta);
		const valores = this.cerrarTramo(tramo);
		this.paso('mezcla.vuelve', { valores: enumerar(valores) });
	}

	cerrarTramo(tramo) {
		tramo.partes = null;
		tramo.enOrden = true;
		return this.devolver(tramo.desde, tramo.hasta);
	}
}

/** Sin recursión: tramos de 1, de 2, de 4... mezclados por parejas en cada vuelta. */
export class AbajoArriba extends Mezcla {
	get claveFin() { return 'fin.doblando'; }

	reiniciar() {
		super.reiniciar();
		this.tamano = 1;
		this.trabajo.vueltas = 0;
	}

	/** Una vuelta: mezcla todas las parejas de tramos y deja tramos el doble de largos. */
	ronda() {
		const { tamano } = this;
		const n = this.casillas.length;
		this.trabajo.vueltas++;
		if (tamano === 1) {
			this.paso('vuelta.unos', { n });
		}
		for (let desde = 0; desde < n; desde += 2 * tamano) {
			this.mezclarVecinos(desde, desde + tamano, Math.min(desde + 2 * tamano, n) - 1);
		}
		this.cerrarVuelta(tamano, n);
	}

	mezclarVecinos(desde, medio, hasta) {
		if (medio > hasta) {
			this.pasarSinPareja(desde, hasta);
		}
		else if (hasta - desde === 1) {
			const { a, b, cambian } = this.mezclarPareja(desde);
			this.paso(cambian ? 'pareja.adelanta' : 'pareja.sigue', { a, b }, { activo: [a, b] });
		}
		else {
			this.mezclar(desde, medio, hasta);
		}
	}

	pasarSinPareja(desde, hasta) {
		this.mezcla = { destino: desde };
		const valores = [];
		for (let i = desde; i <= hasta; i++) {
			valores.push(this.pasarAlAuxiliar(i));
		}
		this.mezcla = null;
		this.paso('vuelta.suelto', { valores: enumerar(valores) }, { activo: valores });
	}

	cerrarVuelta(antes, n) {
		this.devolver(0, n - 1);
		this.tamano = 2 * antes;
		this.terminado = this.tamano >= n;
		this.paso(this.terminado ? 'vuelta.ultima' : 'vuelta.fin', { antes, tamano: this.tamano, n }, {}, { respuesta: this.terminado ? 1 : 0 });
	}
}
