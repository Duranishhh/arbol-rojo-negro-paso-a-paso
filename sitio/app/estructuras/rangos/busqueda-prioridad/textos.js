const QUE_PASA = {
	t: '{punto} está en ({x}, {y}). Se piden: x, de {x1} a {x2}; y, hasta {techo}. ¿Qué hacemos?',
	opciones: ['Sale, y seguimos por debajo', 'No sale, pero hay que mirar debajo', 'No sale, ni nada de lo que cuelga']
};
const POR_DONDE = {
	t: '{punto} reparte lo que cuelga en la x {sep}, y se pide de {x1} a {x2}. Solo con la x, ¿por dónde seguimos?',
	opciones: ['Solo por la izquierda', 'Solo por la derecha', 'Por los dos lados']
};

export default {
	// ---- Construir
	'construir.unico': { t: 'Con un solo punto, {punto}, el árbol es solo la raíz.' },
	'construir.junta': {
		t: 'Estos son los puntos, ordenados por su x: de {primero} a {ultimo}. Todavía no hay árbol. A la raíz irá el más bajo, el de menor y.'
	},
	'construir.sube': {
		t: '{punto} es el punto más bajo del plano, con una y de {y}: sube a la raíz. {otros|El otro espera|Los demás esperan} debajo.',
		porque: 'Es la regla de un montículo de mínimos: arriba, el menor. Si hay empate en la y, sube el de menor x.',
		pregunta: { t: '¿Cuál de estos puntos va a la raíz?' }
	},
	'construir.parte': {
		t: 'Los demás se reparten por su x en dos mitades: hasta {ultimo}, a la izquierda; desde {primero}, a la derecha. La raíz anota la x de {ultimo}, que es {x}.',
		porque: 'Se parte por la mitad de los que quedan, no por la x de la raíz. Así los dos lados tienen casi los mismos puntos y el árbol sale bajo.'
	},
	'construir.queda': { t: 'Solo queda {punto}. Cuelga debajo, y con uno solo no hay nada que repartir.' },
	'construir.grupo': {
		t: 'En cada mitad se repite lo mismo. El más bajo de este grupo es {punto}: sube. El resto se reparte en la x {x}: hasta {ultimo}, a la izquierda; desde {primero}, a la derecha.'
	},
	'construir.pareja': { t: 'En esta mitad hay dos puntos. El más bajo es {punto}: sube. Debajo cuelga el otro, {otro}, y no queda nada que repartir.' },
	'construir.solo': { t: 'En esta mitad solo está {punto}: ocupa el sitio y no cuelga nada de él.' },
	'construir.nivel': { t: 'Un nivel más abajo, igual en cada grupo: sube el punto más bajo. Si quedan dos, se reparten por su x; si queda uno, cuelga debajo.' },
	'construir.parejas': { t: 'Un nivel más abajo, en cada grupo hay uno o dos puntos. Sube el más bajo y, si hay otro, cuelga debajo: no queda nada que repartir.' },
	'construir.hojas': { t: '{grupos|En el último grupo queda|En cada uno de los últimos grupos queda} un solo punto. {grupos|Es una hoja: de ella|Son hojas: de ellas} no cuelga nada.' },
	'construir.fin': {
		t: 'Terminado. Cada punto está una sola vez en el árbol. Puntos: {puntos}. Niveles: {niveles}.',
		porque: 'En el plano se ve el mismo reparto: cada punto tiene todo lo suyo por encima de su línea horizontal, y la vertical lo parte en dos.'
	},

	// ---- Consultar
	'consultar.pide': {
		t: '¿Qué puntos tienen la x entre {x1} y {x2} sin que la y, su altura, pase de {techo}? Es una zona de tres lados: por abajo no hay límite. Empezamos por la raíz.'
	},
	'mira.sale': { t: '{punto} está en ({x}, {y}). La x cae entre {x1} y {x2}, y la altura no pasa de {techo}: sale.', caso: 'Dentro', pregunta: QUE_PASA },
	'mira.fuera': {
		t: '{punto} está en ({x}, {y}). La altura vale, pero la x no cae entre {x1} y {x2}: no sale. Debajo aún puede haber alguno.',
		caso: 'Fuera por la x',
		porque: 'La x de un punto no dice nada de las x de los que cuelgan de él: los de abajo pueden estar a un lado o al otro.',
		pregunta: QUE_PASA
	},
	'mira.fueraHoja': { t: '{punto} está en ({x}, {y}). La altura vale, pero la x no cae entre {x1} y {x2}: no sale. Y de él no cuelga nada.', caso: 'Fuera por la x' },
	'mira.enteraSale': {
		t: 'Todo lo que cuelga de {punto} tiene la x entre {x1} y {x2}, y él también. Solo cuenta la altura: {y} no pasa de {techo}, así que sale.',
		caso: 'Rama entera entre los lados',
		porque: 'Lo dicen las x en las que se ha repartido por el camino, o el ancho del plano si se pide de lado a lado. Desde aquí se baja sin mirar la x, hasta topar con puntos demasiado altos.',
		pregunta: QUE_PASA
	},
	'mira.alto': {
		t: '{punto} tiene una y de {y} y ya pasa de {techo}: no sale. Lo que cuelga de él está igual de alto o más, así que se descarta la rama entera.',
		caso: 'Demasiado alto',
		porque: 'El más bajo de cada grupo va siempre arriba. Si él no cabe, los de debajo tampoco, y no hace falta mirarlos.',
		pregunta: QUE_PASA
	},
	'mira.altoHoja': { t: '{punto} tiene una y de {y} y pasa de {techo}: no sale. De él no cuelga nada.', caso: 'Demasiado alto' },
	'baja.izq': {
		t: '{punto} reparte en la x {sep}. A la derecha no hay ninguna x menor, y se pide solo hasta {x2}: fuera {sobra}. Seguimos por la izquierda.',
		caso: 'Un lado sobra', pregunta: POR_DONDE
	},
	'baja.der': {
		t: '{punto} reparte en la x {sep}. A la izquierda no hay ninguna x mayor, y se pide desde {x1}: fuera {sobra}. Seguimos por la derecha.',
		caso: 'Un lado sobra', pregunta: POR_DONDE
	},
	'baja.ambos': {
		t: '{punto} reparte en la x {sep}, que está entre {x1} y {x2}: puede haber puntos a los dos lados. Primero, la izquierda; la derecha espera.',
		caso: 'Los dos lados', pregunta: POR_DONDE
	},
	'fin.salen': {
		t: 'No queda ninguna rama por mirar. {cuantos|Sale|Salen} {cuantos} de {puntos}: {salen}. Puntos mirados: {mirados}.',
		porque: 'Con tan pocos puntos el ahorro es pequeño. Con un millón se miran unas decenas, más unos dos por cada punto que sale.'
	},
	'fin.nada': { t: 'No queda ninguna rama por mirar y no sale ningún punto. Puntos mirados: {mirados}. En total hay {puntos}.' }
};
