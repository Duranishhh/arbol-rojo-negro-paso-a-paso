// Los textos se escriben con huecos: 'Comparamos {valor} con {actual}'.
// Aquí se convierten en trozos, para que la página pinte cada valor como una
// ficha enlazada con su dibujo y nunca tenga que interpretar HTML.

/** Reduce un dato del modelo a lo que hace falta para mostrarlo. */
export function resumir(dato) {
	if (dato === null || dato === undefined) {
		return { texto: 'nulo' };
	}
	if (typeof dato === 'object') {
		if ('texto' in dato) {
			return { texto: mostrar(dato.texto), id: dato.id };
		}
		if ('v' in dato) {
			return { texto: mostrar(dato.v), id: dato.id };
		}
		if (Array.isArray(dato)) {
			return { texto: enumerar(dato) };
		}
		throw new Error('Dato sin texto en un paso: ' + JSON.stringify(dato));
	}
	return { texto: mostrar(dato) };
}

/** «8, 7 y 3», como se diría en voz alta. Admite números, textos y datos del modelo. */
export function enumerar(lista) {
	const partes = lista.map(d => resumir(d).texto);
	if (partes.length < 2) {
		return partes.join('');
	}
	// Delante del sonido i se dice «e»: «Ana e Inés».
	const nexo = /^h?[ií](?![aeou])/i.test(partes.at(-1)) ? 'e' : 'y';
	return `${partes.slice(0, -1).join(', ')} ${nexo} ${partes.at(-1)}`;
}

/** Número o texto tal y como se lee en español. */
export function mostrar(v) {
	if (v === Infinity) {
		return '∞';
	}
	if (v === -Infinity) {
		return '−∞';
	}
	if (typeof v === 'number') {
		const redondo = Number.isInteger(v) ? v : Math.round(v * 100) / 100;
		return String(redondo).replace('-', '−').replace('.', ',');
	}
	return String(v);
}

/** 'Va {a} y {b}' → ['Va ', {texto, id}, ' y ', {texto, id}] */
export function trocear(plantilla, datos = {}) {
	const trozos = [];
	let desde = 0;
	for (const hueco of plantilla.matchAll(/\{(\w+)\}/g)) {
		if (hueco.index > desde) {
			trozos.push(plantilla.slice(desde, hueco.index));
		}
		if (!(hueco[1] in datos)) {
			throw new Error(`Falta el dato {${hueco[1]}} en «${plantilla}»`);
		}
		trozos.push(datos[hueco[1]]);
		desde = hueco.index + hueco[0].length;
	}
	if (desde < plantilla.length) {
		trozos.push(plantilla.slice(desde));
	}
	return trozos;
}

/** El mismo texto como una sola cadena. */
export function rellenar(plantilla, datos = {}) {
	return trocear(plantilla, datos).map(t => (typeof t === 'string' ? t : t.texto)).join('');
}
