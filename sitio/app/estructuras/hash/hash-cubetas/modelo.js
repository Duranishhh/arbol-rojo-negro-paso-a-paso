import { Modelo } from '../../../nucleo/modelo.js';

export const ocupadas = plazas => plazas.filter(Boolean);
const estaLlena = plazas => plazas.every(Boolean);
const ultimaOcupada = plazas => plazas.findLastIndex(Boolean);

/**
 * Tabla hash en la que cada casilla es una cubeta con sitio para varias claves.
 * Las variantes se distinguen en qué hacen cuando una cubeta se llena.
 *
 * En una cubeta, y también en el desbordamiento, las claves van siempre juntas
 * al principio. Una plaza libre significa que detrás ya no hay nada.
 */
class HashCubetas extends Modelo {
	crear({ cubetas = 5, plazas = 3 } = {}) {
		this.plazas = plazas;
		this.cubetas = Array.from({ length: cubetas }, () => this.pagina());
		// La clave en curso: { dato, papel, natural }.
		this.viaje = null;
		// Las que esperan para entrar. Al colocar una, su sitio se queda vacío.
		this.pendientes = [];
	}

	pagina() {
		return { id: this.id('p'), claves: Array(this.plazas).fill(null), sig: null };
	}

	get m() {
		return this.cubetas.length;
	}

	get claves() {
		return [...this.cubetas.flatMap(c => ocupadas(c.claves)), ...this.desbordadas];
	}

	cubetaDe(clave) {
		return clave % this.m;
	}

	// ---- Encontrar la cubeta --------------------------------------------------

	partir(clave, papel) {
		const dato = this.dato(clave);
		const natural = this.cubetaDe(clave);
		this.viaje = { dato, papel, natural };
		this.contar('calculos');
		const respuesta = this.candidatas(natural, Math.floor(clave / this.m), clave % 10);
		this.paso('natural', { clave: dato, m: this.m, i: natural, ultima: this.m - 1 }, { activo: ['resto', `cubeta${natural}`] }, { respuesta });
	}

	/** Opciones de la pregunta: la buena y los despistes típicos que existan. */
	candidatas(buena, ...despistes) {
		const posibles = [buena, ...despistes, (buena + 1) % this.m, (buena + 2) % this.m].filter(c => c < this.m);
		const elegidas = [...new Set(posibles)].slice(0, 3).sort((a, b) => a - b);
		return { correcta: elegidas.indexOf(buena), opciones: elegidas.map(c => `En la ${c}`) };
	}

	// ---- Operaciones ----------------------------------------------------------

	insertar({ clave }) {
		this.partir(clave, 'entra');
		const sitio = this.localizar();
		if (sitio) {
			const igual = sitio.plazas[sitio.k];
			this.paso('insertar.repetida', { clave: igual, donde: sitio.donde }, { encontrado: [igual] });
		}
		else {
			this.guardar();
		}
		this.viaje = null;
	}

	buscar({ clave }) {
		this.partir(clave, 'busca');
		const sitio = this.localizar();
		if (sitio) {
			const hallada = sitio.plazas[sitio.k];
			this.paso(sitio.texto, { clave: hallada, donde: sitio.donde, n: sitio.n }, { encontrado: [hallada] });
		}
		this.viaje = null;
	}

	eliminar({ clave }) {
		this.partir(clave, 'sale');
		const sitio = this.localizar();
		if (sitio) {
			const { plazas, k, donde } = sitio;
			const sale = plazas[k];
			this.paso('eliminar.esta', { clave: sale, donde }, { borrar: [sale] });
			this.quitar(sitio);
		}
		this.viaje = null;
	}

	/** Deja vacía la plaza, sin arreglar todavía nada más. */
	sacar({ plazas, k, donde, casilla }) {
		const clave = { texto: plazas[k].v };
		plazas[k] = null;
		this.paso('eliminar.sale', { clave, donde }, { activo: [casilla] });
	}

	/** Pone la clave en curso en la primera plaza libre. */
	ocupar(plazas) {
		const { dato } = this.viaje;
		plazas[plazas.indexOf(null)] = dato;
		return dato;
	}

	/** La última clave pasa al hueco. La pregunta solo tiene gracia si hay varias para elegir. */
	contarCierre(otra, siguiente, donde) {
		this.contar('movimientos');
		const opciones = [siguiente.v, otra.v].sort((a, b) => a - b);
		const extra = siguiente === otra ? {} : { respuesta: { correcta: opciones.indexOf(otra.v), opciones: opciones.map(String) } };
		this.paso('hueco.cierra', { otra, donde }, { activo: [otra] }, extra);
	}

	// ---- Insertar varias ------------------------------------------------------

	cargar({ claves }) {
		const datos = claves.map(v => this.dato(v));
		this.pendientes = [...datos];
		this.paso('cargar.inicio', { cuantas: datos.length });
		datos.forEach((dato, k) => {
			const i = this.cubetaDe(dato.v);
			const { como, clave } = this.colocar(dato);
			if (como !== this.sinSitio) {
				this.pendientes[k] = null;
			}
			this.paso(`cargar.${como}`, { clave, i, sitio: this.nombreDesborde }, { [{ repetida: 'encontrado', [this.sinSitio]: 'descartado' }[como] || 'nuevo']: [clave] });
			this.pendientes[k] = null;
		});
		this.pendientes = [];
		const desbordadas = this.desbordadas.length;
		this.paso('cargar.fin', { cuantas: datos.length, propio: this.nombrePropio, dentro: this.claves.length - desbordadas, desbordadas });
	}

	/** Mete una clave sin contar los pasos y dice cómo ha acabado. */
	colocar(dato) {
		const { grabador } = this;
		const repetida = this.claves.find(d => d.v === dato.v);
		this.grabador = null;
		try {
			this.partir(dato.v, 'entra');
			this.viaje.dato = dato;
			if (!this.localizar()) {
				this.guardar();
			}
		}
		finally {
			this.grabador = grabador;
			this.viaje = null;
		}
		if (repetida) {
			return { como: 'repetida', clave: repetida };
		}
		const como = this.desbordadas.includes(dato) ? 'desborda' : this.claves.includes(dato) ? 'cabe' : this.sinSitio;
		return { como, clave: dato };
	}

	vaciar() {
		this.cubetas = this.cubetas.map(() => this.pagina());
		this.paso('vaciar');
	}

	describirCubetas(una) {
		return `${this.m} cubetas. Plazas en cada ${una}: ${this.plazas}. `;
	}
}

const enumerar = plazas => ocupadas(plazas).map(d => d.v).join(', ') || 'vacía';

/** Las claves que no caben van a una zona común, mezcladas con las de otras cubetas. */
export class ZonaComun extends HashCubetas {
	crear({ cubetas = 5, plazas = 3, sobra = 6 } = {}) {
		super.crear({ cubetas, plazas });
		this.zona = Array(sobra).fill(null);
	}

	get desbordadas() {
		return ocupadas(this.zona);
	}

	get nombreDesborde() {
		return 'la zona de desbordamiento';
	}

	get nombrePropio() {
		return 'las cubetas';
	}

	/** Texto que cuenta por qué una clave de la carga se queda sin entrar. */
	get sinSitio() {
		return 'fuera';
	}

	/** Busca la clave en curso y cuenta por qué se para o por qué sigue. */
	localizar() {
		const { dato: clave, papel, natural: i } = this.viaje;
		const { claves: plazas, id } = this.cubetas[i];
		const k = this.comparar(plazas);
		const donde = `la cubeta ${i}`;
		if (k >= 0) {
			return { plazas, k, donde, casilla: `${id}[${k}]`, enCubeta: true, texto: 'buscar.enCubeta' };
		}
		const datos = { clave, i, donde };
		if (estaLlena(plazas)) {
			this.paso(papel === 'entra' ? 'insertar.llena' : 'buscar.llena', datos, { comparando: [id] }, this.preguntarLlena());
			return this.recorrerZona();
		}
		if (papel !== 'entra') {
			const vacia = ocupadas(plazas).length === 0;
			this.paso(vacia ? 'buscar.vacia' : 'buscar.conSitio', datos, { comparando: [id] }, vacia || this.desbordadas.length === 0 ? {} : { respuesta: 0 });
		}
		else if (ocupadas(plazas).length > 0) {
			this.paso('insertar.conSitio', datos, { comparando: [id] });
		}
		return null;
	}

	/** Compara hasta dar con la clave. Devuelve su plaza, o -1. */
	comparar(plazas) {
		const k = plazas.findIndex(d => d?.v === this.viaje.dato.v);
		this.contar('comparaciones', k < 0 ? ocupadas(plazas).length : k + 1);
		return k;
	}

	/** Al insertar solo se pregunta si de verdad va a acabar en la zona. */
	preguntarLlena() {
		const { dato, papel } = this.viaje;
		if (papel !== 'entra') {
			return this.desbordadas.length > 0 ? { respuesta: 1 } : {};
		}
		const acabaEnLaZona = !estaLlena(this.zona) && !this.desbordadas.some(d => d.v === dato.v);
		return acabaEnLaZona ? { respuesta: 1 } : {};
	}

	recorrerZona() {
		const { dato: clave, papel, natural } = this.viaje;
		const hay = this.desbordadas;
		for (const [k, otra] of hay.entries()) {
			this.contar('comparaciones');
			if (otra.v === clave.v) {
				return { plazas: this.zona, k, donde: 'la zona', casilla: `z[${k}]`, enCubeta: false, texto: 'buscar.enZona' };
			}
			const suya = this.cubetaDe(otra.v);
			this.paso(suya === natural ? 'zona.hermana' : 'zona.ajena', { clave, otra, suya }, { comparando: [otra] });
		}
		if (papel !== 'entra') {
			this.paso(hay.length > 0 ? 'buscar.zonaFin' : 'buscar.zonaVacia', { clave }, { comparando: ['zona'] });
		}
		return null;
	}

	guardar() {
		const { dato: clave, natural: i } = this.viaje;
		const { claves: plazas } = this.cubetas[i];
		if (!estaLlena(plazas)) {
			const primera = ocupadas(plazas).length === 0;
			this.ocupar(plazas);
			this.paso(primera ? 'insertar.estrena' : 'insertar.entra', { clave, donde: `la cubeta ${i}` }, { nuevo: [clave] });
			return;
		}
		if (estaLlena(this.zona)) {
			this.paso('insertar.fuera', { clave }, { descartado: [clave] });
			return;
		}
		const primera = this.desbordadas.length === 0;
		this.ocupar(this.zona);
		this.paso(primera ? 'insertar.zonaVacia' : 'insertar.desborda', { clave }, { nuevo: [clave] });
	}

	quitar(sitio) {
		const { plazas, k, donde, enCubeta } = sitio;
		const puedeHaberFuera = enCubeta && estaLlena(plazas) && this.desbordadas.length > 0;
		this.sacar(sitio);
		if (puedeHaberFuera && this.traerDeLaZona(plazas, k)) {
			return;
		}
		this.cerrarHueco(plazas, k, donde);
	}

	/** Si en la zona espera una clave de esta cubeta, vuelve a casa. */
	traerDeLaZona(plazas, k) {
		const { natural: i } = this.viaje;
		const desde = this.zona.findIndex(d => d && this.cubetaDe(d.v) === i);
		this.contar('calculos', desde < 0 ? this.desbordadas.length : desde + 1);
		if (desde < 0) {
			this.paso('eliminar.nadieVuelve', { i }, { comparando: ['zona'] }, { respuesta: 1 });
			return false;
		}
		const vuelve = this.zona[desde];
		plazas[k] = vuelve;
		this.zona[desde] = null;
		this.contar('movimientos');
		this.paso('eliminar.vuelve', { otra: vuelve, i }, { activo: [vuelve] }, { respuesta: 0 });
		this.cerrarHueco(this.zona, desde, 'la zona');
		return true;
	}

	cerrarHueco(plazas, k, donde) {
		const ultima = ultimaOcupada(plazas);
		if (ultima < k) {
			return;
		}
		const siguiente = plazas[k + 1];
		plazas[k] = plazas[ultima];
		plazas[ultima] = null;
		this.contarCierre(plazas[k], siguiente, donde);
	}

	vaciar() {
		this.zona = Array(this.zona.length).fill(null);
		super.vaciar();
	}

	describir() {
		const cubetas = this.cubetas.map((c, i) => `Cubeta ${i}: ${enumerar(c.claves)}`).join('. ');
		return `${this.describirCubetas('cubeta')}${cubetas}. Zona de desbordamiento: ${enumerar(this.zona)}.`;
	}
}

/** Las claves que no caben van a páginas nuevas, enlazadas a su cubeta. */
export class PaginasEncadenadas extends HashCubetas {
	/** Páginas que caben en el dibujo. La estructura de verdad no tiene límite. */
	get tope() {
		return this.plazas === 1 ? 4 : 3;
	}

	get desbordadas() {
		return this.cubetas.flatMap((_, i) => this.cadena(i).slice(1).flatMap(p => ocupadas(p.claves)));
	}

	get nombreDesborde() {
		return 'una página de desbordamiento';
	}

	get nombrePropio() {
		return 'la primera página de las cubetas';
	}

	get sinSitio() {
		return 'tope';
	}

	/** Las páginas de una cubeta, siguiendo los enlaces. */
	cadena(i) {
		const paginas = [];
		for (let p = this.cubetas[i]; p; p = p.sig) {
			paginas.push(p);
		}
		return paginas;
	}

	/** Lee páginas hasta dar con la clave o hasta que no queden. Cada una es una lectura. */
	localizar() {
		const { dato: clave, papel, natural: i } = this.viaje;
		for (const [indice, pagina] of this.cadena(i).entries()) {
			const { claves: plazas, id, sig } = pagina;
			const n = indice + 1;
			const donde = `la página ${n} de la cubeta ${i}`;
			this.contar('lecturas');
			const k = plazas.findIndex(d => d?.v === clave.v);
			if (k >= 0) {
				return { plazas, k, donde, n, casilla: `${id}[${k}]`, texto: 'buscar.enPagina' };
			}
			const texto = sig ? 'pagina.sigue' : this.textoDelFinal(plazas, papel);
			this.paso(texto, { clave, donde, i, n }, { comparando: [id] });
		}
		return null;
	}

	textoDelFinal(plazas, papel) {
		const vacia = ocupadas(plazas).length === 0;
		if (papel !== 'entra') {
			return vacia ? 'pagina.vacia' : 'pagina.fin';
		}
		return vacia ? 'pagina.libre' : estaLlena(plazas) ? 'pagina.llena' : 'pagina.conSitio';
	}

	guardar() {
		const { dato: clave, natural: i } = this.viaje;
		const paginas = this.cadena(i);
		let ultima = paginas.at(-1);
		if (estaLlena(ultima.claves)) {
			if (paginas.length === this.tope) {
				this.paso('pagina.tope', { clave, n: paginas.length }, { descartado: [clave] });
				return;
			}
			ultima.sig = this.pagina();
			ultima = ultima.sig;
			paginas.push(ultima);
			this.contar('reservas');
			this.paso('pagina.nueva', { clave, i, n: paginas.length }, { nuevo: [ultima.id] }, { respuesta: 1 });
		}
		this.ocupar(ultima.claves);
		this.paso('insertar.entra', { clave, donde: `la página ${paginas.length} de la cubeta ${i}` }, { nuevo: [clave] });
	}

	quitar(sitio) {
		const { natural: i } = this.viaje;
		this.sacar(sitio);
		const paginas = this.cadena(i);
		// Para saber cuál es la última clave hay que leer lo que queda de cadena.
		this.contar('lecturas', paginas.length - sitio.n);
		this.cerrarHueco(sitio, paginas);
		const ultima = paginas.at(-1);
		if (paginas.length > 1 && ocupadas(ultima.claves).length === 0) {
			paginas.at(-2).sig = null;
			this.contar('enlaces');
			this.paso('pagina.suelta', { n: paginas.length, i }, { activo: [paginas.at(-2).id] });
		}
	}

	cerrarHueco({ plazas, k, n }, paginas) {
		const { claves: finales } = paginas.at(-1);
		const ultima = ultimaOcupada(finales);
		const detras = [...plazas.slice(k + 1), ...paginas.slice(n).flatMap(p => p.claves)].filter(Boolean);
		if (detras.length === 0) {
			return;
		}
		plazas[k] = finales[ultima];
		finales[ultima] = null;
		this.contarCierre(plazas[k], detras[0], `la cubeta ${this.viaje.natural}`);
	}

	describir() {
		const cubetas = this.cubetas.map((_, i) => `Cubeta ${i}: ${this.cadena(i).map(p => enumerar(p.claves)).join(' y después ')}`);
		return `${this.describirCubetas('página')}${cubetas.join('. ')}.`;
	}
}
